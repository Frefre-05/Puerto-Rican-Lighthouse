/*
  Search results: filters, sorting and the list of matching places.
  Builds the values the page file uses. "c" holds things shared between pages
  (the data, the words, what the visitor picked) and "out" is what the page reads.
*/

Object.assign(Component.prototype, {
  renderResults(c) {
    const { D, s, st, f, out } = c;
    const list = this.filtered();
    if (f.sort === 'relevance') list.sort((a, b) => (b.r.real ? 1 : 0) - (a.r.real ? 1 : 0));
    out.f = f;
    out.hasQ = !!f.q;
    out.onQ = (e) => this.setF({ q: e.target.value });
    out.clearQ = () => this.setF({ q: '' });
    out.clearAll = () =>
      this.setState({
        f: {
          q: '',
          cats: [],
          town: '',
          open: false,
          free: false,
          walkin: false,
          english: false,
          wheel: false,
          real: false,
          sort: f.sort,
        },
      });
    const pill = (on) => ({
      on: on ? 'true' : 'false',
      bg: on ? '#0B6475' : '#FFFFFF',
      fg: on ? '#FFFFFF' : '#10262E',
      border: on ? '#0B6475' : '#C9D6D4',
    });
    out.townBtns = [{ id: '', name: s.allTowns }]
      .concat(this.regions())
      .map((t) =>
        Object.assign({ label: t.name, pick: () => this.setF({ town: t.id }) }, pill(f.town === t.id)),
      );
    out.catBoxes = D.cats.map((c) => ({
      id: 'c-' + c.id,
      label: this.L(c.name),
      n: D.res.filter((r) => r.cat === c.id).length,
      checked: f.cats.indexOf(c.id) > -1,
      toggle: () => {
        const cs = f.cats.slice(),
          i = cs.indexOf(c.id);
        if (i > -1) cs.splice(i, 1);
        else cs.push(c.id);
        this.setF({ cats: cs });
      },
    }));
    out.optBoxes = [
      ['real', s.oReal],
      ['open', s.oOpen],
      ['free', s.oFree],
      ['walkin', s.oWalk],
      ['english', s.oEnglish],
      ['wheel', s.oWheel],
    ].map((o) => ({
      id: 'o-' + o[0],
      label: o[1],
      checked: !!f[o[0]],
      toggle: () => {
        const p = {};
        p[o[0]] = !f[o[0]];
        this.setF(p);
      },
    }));
    out.sortOpts = [
      ['relevance', s.sRel],
      ['az', s.sAz],
      ['open', s.sOpen],
    ].map((o) => ({ v: o[0], label: o[1] }));
    out.onSort = (e) => this.setF({ sort: e.target.value });
    out.countText = st.loading
      ? s.searching
      : (list.length === 1 ? s.results1 : this.fmt(s.resultsN, { n: list.length })) +
        (f.q.trim() ? this.fmt(s.resultsFor, { q: f.q.trim() }) : '');
    const chips = [];
    if (f.town) chips.push({ label: this.townName(f.town), remove: () => this.setF({ town: '' }) });
    f.cats.forEach((c) =>
      chips.push({
        label: this.L(D.catById[c].name),
        remove: () => {
          const rest = f.cats.filter((x) => x !== c);
          if (!rest.length && !f.q.trim()) {
            this.setState({
              searched: false,
              homeQ: '',
              loading: false,
              f: Object.assign({}, f, { q: '', cats: [], town: '' }),
            });
          } else this.setF({ cats: rest });
        },
      }),
    );
    [
      ['real', s.oReal],
      ['open', s.oOpen],
      ['free', s.oFree],
      ['walkin', s.oWalk],
      ['english', s.oEnglish],
      ['wheel', s.oWheel],
    ].forEach((o) => {
      if (f[o[0]])
        chips.push({
          label: o[1],
          remove: () => {
            const p = {};
            p[o[0]] = false;
            this.setF(p);
          },
        });
    });
    chips.forEach((c) => {
      c.aria = this.fmt(s.removeFilter, { x: c.label });
    });
    out.chips = chips;
    out.hasChips = chips.length > 0;
    out.hasResults = list.length > 0 && !st.loading;
    out.noResults = list.length === 0 && !st.loading;
    const sug = list.length ? null : f.q ? this.suggest(f.q) : null;
    out.hasSuggestion = !!sug;
    out.suggestion = sug || '';
    out.useSuggestion = () => this.setF({ q: sug });
    out.results = list.map((x, i) => {
      const r = x.r,
        b = this.badge(r);
      return Object.assign(
        {
          name: this.L(r.name),
          summary: this.L(r.summary),
          catName: this.L(D.catById[r.cat].name),
          catColor: this.catColor(r.cat),
          tint: this.catTint(r.cat),
          costShort: r.cost === 'free' ? s.free : r.cost === 'low' ? s.low : s.pricesVary,
          icon: this.icon(r.cat),
          badge: b.text,
          badgeStyle: b.style,
          town: this.townName(r.town),
          statusWord: x.st.word,
          statusDetail: x.st.detail,
          statusColor: x.st.unknown ? '#4D6169' : x.st.open ? '#1B6B3F' : '#A33A22',
          cost: r.cost === 'free' ? s.free : r.cost === 'low' ? s.low : s.askCall,
          appt: r.appt ? s.appt : r.hours ? s.walk : s.callHoursDetail,
          costLine: [
            r.cost === 'free' ? s.free : r.cost === 'low' ? s.low : s.askCall,
            r.appt ? s.appt : r.hours ? s.walk : '',
          ]
            .filter(Boolean)
            .join(' · '),
          border: i ? '1px solid #DCE5E3' : '0',
          hasMaps: !!r.maps,
          maps: r.maps || '',
          mapsAria: this.fmt(s.mapsAria, { x: this.L(r.name) }),
          statusColor2: x.st.unknown ? '#4D6169' : '',
          open: () => this.go('detail', r.id),
          toggleSave: () => this.toggleSave('r', r.id),
        },
        this.saveLook(st.plan.r.indexOf(r.id) > -1),
      );
    });

    Object.assign(c, { pill });
  },
});
