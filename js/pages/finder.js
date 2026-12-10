/*
  The 4 quick questions and how matches are picked.
  Builds the values the page file uses. "c" holds things shared between pages
  (the data, the words, what the visitor picked) and "out" is what the page reads.
*/

Object.assign(Component.prototype, {
  renderFinder(c) {
    const { D, s, st, out, r } = c;
    {
      const fd = st.fd,
        setFd = (p) => this.setState({ fd: Object.assign({}, fd, p) });
      const togg = (key, v) => {
        const a = fd[key].slice(),
          i = a.indexOf(v);
        if (i > -1) a.splice(i, 1);
        else a.push(v);
        const p = { err: false };
        p[key] = a;
        setFd(p);
      };
      const opt = (type, name, v, on, label, toggle) => ({
        type: type,
        name: name,
        id: 'fd-' + name + '-' + (v || 'any'),
        checked: on,
        label: label,
        toggle: toggle,
        bg: on ? '#E5F0F1' : '#FFFFFF',
        border: on ? '#0B6475' : '#DCE5E3',
      });
      let opts = [];
      if (fd.step === 0)
        opts = D.cats.map((c) =>
          opt('checkbox', 'need', c.id, fd.needs.indexOf(c.id) > -1, this.L(c.name), () =>
            togg('needs', c.id),
          ),
        );
      if (fd.step === 1)
        opts = [{ id: '', name: s.anyTown }]
          .concat(this.regions())
          .map((t) => opt('radio', 'town', t.id, fd.town === t.id, t.name, () => setFd({ town: t.id })));
      if (fd.step === 2)
        opts = D.aud.map((a) =>
          opt('checkbox', 'aud', a.id, fd.aud.indexOf(a.id) > -1, this.L(a.name), () => togg('aud', a.id)),
        );
      if (fd.step === 3)
        opts = [
          ['free', s.pFree],
          ['walk', s.pWalk],
          ['english', s.pEnglish],
          ['wheel', s.pWheel],
          ['weekend', s.pWeekend],
        ].map((p) =>
          opt('checkbox', 'pref', p[0], fd.prefs.indexOf(p[0]) > -1, p[1], () => togg('prefs', p[0])),
        );
      const matches = [];
      if (fd.step === 4)
        D.res.forEach((x) => {
          if (fd.needs.indexOf(x.cat) === -1) return;
          if (fd.town && x.town !== 'islandwide' && this.regOf(x.town) !== fd.town) return;
          let sc = 50;
          const why = [this.fmt(s.rNeed, { x: this.L(D.catById[x.cat].name).toLowerCase() })];
          if (x.town === 'islandwide') {
            sc += 10;
            why.push(s.rIsland);
          } else if (fd.town) {
            sc += 25;
            why.push(this.fmt(s.rTown, { x: this.townName(x.town) + ' (' + this.townName(fd.town) + ')' }));
          }
          fd.aud.forEach((a) => {
            if (x.aud.indexOf(a) > -1) {
              sc += 10;
              why.push(
                this.fmt(s.rAud, { x: this.L(D.aud.filter((y) => y.id === a)[0].name).toLowerCase() }),
              );
            }
          });
          const p = fd.prefs;
          if (p.indexOf('free') > -1 && x.cost === 'free') {
            sc += 6;
            why.push(s.rFree);
          }
          if (p.indexOf('walk') > -1 && !x.appt) {
            sc += 6;
            why.push(s.rWalk);
          }
          if (p.indexOf('english') > -1 && x.langs.indexOf('en') > -1) {
            sc += 6;
            why.push(s.rEnglish);
          }
          if (p.indexOf('wheel') > -1 && x.access.indexOf('wheelchair') > -1) {
            sc += 6;
            why.push(s.rWheel);
          }
          if (p.indexOf('weekend') > -1 && this.evening(x.hours)) {
            sc += 6;
            why.push(s.rWeekend);
          }
          if (x.id === 'linea-pas' && fd.needs.length > 1) sc -= 15;
          matches.push({ x: x, sc: sc, why: why });
        });
      matches.sort((a, b) => b.sc - a.sc || this.L(a.x.name).localeCompare(this.L(b.x.name)));
      const qs = [
        [s.q1, s.h1],
        [s.q2, s.h2],
        [s.q3, s.h3],
        [s.q4, s.h4],
      ];
      out.fd = {
        asking: fd.step < 4,
        done: fd.step === 4,
        pct: (fd.step + 1) * 25 + '%',
        stepText: this.fmt(s.stepOf, { n: fd.step + 1 }),
        q: fd.step < 4 ? qs[fd.step][0] : '',
        hint: fd.step < 4 ? qs[fd.step][1] : '',
        opts: opts,
        hasErr: !!fd.err,
        err: s.needOne,
        canBack: fd.step > 0,
        nextLabel: fd.step === 3 ? s.seeMatches : s.next,
        next: () => {
          if (fd.step === 0 && !fd.needs.length) {
            setFd({ err: true });
            return;
          }
          setFd({ step: fd.step + 1, err: false });
          this.toTop();
        },
        back: () => {
          setFd({ step: fd.step - 1, err: false });
          this.toTop();
        },
        restart: () =>
          this.setState({ fd: { step: 0, needs: [], town: '', aud: [], prefs: [], err: false } }),
        matchText: matches.length ? this.fmt(s.matchN, { n: matches.length }) : s.noMatch,
        showCrisis: fd.needs.indexOf('health') > -1,
        saveAll: () => {
          const pr = st.plan.r.slice();
          matches.forEach((m) => {
            if (pr.indexOf(m.x.id) === -1) pr.push(m.x.id);
          });
          this.setState({ plan: { r: pr, e: st.plan.e } });
          this.say(s.savedAll);
        },
        results: matches.map((m) =>
          Object.assign(
            {
              name: this.L(m.x.name),
              summary: this.L(m.x.summary),
              town: this.townName(m.x.town),
              catName: this.L(D.catById[m.x.cat].name),
              catColor: this.catColor(m.x.cat),
              reasons: m.why.map((w) => ({ text: w })),
              open: () => this.go('detail', m.x.id),
              toggleSave: () => this.toggleSave('r', m.x.id),
            },
            this.saveLook(st.plan.r.indexOf(m.x.id) > -1),
          ),
        ),
      };
    }
  },
});
