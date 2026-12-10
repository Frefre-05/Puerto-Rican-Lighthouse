/*
  My plan: saved places and events, notes, checklist, share and clear.
  Builds the values the page file uses. "c" holds things shared between pages
  (the data, the words, what the visitor picked) and "out" is what the page reads.
*/

Object.assign(Component.prototype, {
  renderPlan(c) {
    const { D, s, st, out, r } = c;
    {
      const items = [];
      st.plan.r.forEach((id) => {
        const x = D.res.filter((y) => y.id === id)[0];
        if (!x) return;
        const sts = this.status(x.hours);
        items.push({
          key: 'r:' + id,
          kind: s.kRes,
          meta: this.townName(x.town),
          name: this.L(x.name),
          share: [x.phone || '', this.L(x.addr), sts.unknown ? s.callForHours : sts.word + ' ' + sts.detail]
            .filter(Boolean)
            .join('\n'),
          line: (x.phone ? x.phone + ' · ' : '') + sts.word + ' ' + sts.detail,
          open: () => this.go('detail', id),
          remove: () => this.toggleSave('r', id),
        });
      });
      st.plan.e.forEach((id) => {
        const x = D.ev.filter((y) => y.id === id)[0];
        if (!x) return;
        const nx = this.occ(x.rule, 56)[0];
        items.push({
          key: 'e:' + id,
          kind: s.kEv,
          meta: this.townName(x.town),
          name: this.L(x.title),
          share: [
            (nx ? this.dfmt(nx, { weekday: 'long', month: 'long', day: 'numeric' }) + ', ' : '') +
              this.time(x.start),
            this.L(x.venue),
          ].join('\n'),
          line:
            (nx ? this.dfmt(nx, { weekday: 'long', month: 'long', day: 'numeric' }) + ', ' : '') +
            this.time(x.start),
          open: () => this.go('event', id),
          remove: () => this.toggleSave('e', id),
        });
      });
      items.forEach((it) => {
        it.noteId = 'note-' + it.key.replace(':', '-');
        it.note = st.notes[it.key] || '';
        it.onNote = (ev) => {
          const nn = Object.assign({}, st.notes);
          nn[it.key] = ev.target.value;
          this.setState({ notes: nn });
        };
      });
      out.planItems = items;
      out.planEmpty = items.length === 0;
      out.planHas = items.length > 0;
      out.confirming = st.confirming;
      out.askClear = () => this.setState({ confirming: true });
      out.clearTap = () => {
        if (st.confirming) {
          clearTimeout(this._clearT);
          out.doClear();
        } else {
          this.setState({ confirming: true });
          clearTimeout(this._clearT);
          this._clearT = setTimeout(() => this.setState({ confirming: false }), 4000);
        }
      };
      out.clearOn = st.confirming ? 'true' : 'false';
      out.clearLabel = st.confirming ? s.clearAgain : s.clearPlan;
      out.clearBg = st.confirming ? '#A33A22' : '#FFFFFF';
      out.clearFg = st.confirming ? '#FFFFFF' : '#10262E';
      out.clearBorder = st.confirming ? '#A33A22' : '#C9D6D4';
      out.cancelClear = () => this.setState({ confirming: false });
      out.doClear = () => {
        this.setState({ plan: { r: [], e: [] }, notes: {}, confirming: false });
        this.say(s.cleared);
      };
      out.copyPlan = () =>
        this.copyShow(
          [s.planHeader, '']
            .concat(
              items.map(
                (it) =>
                  it.name +
                  ' (' +
                  it.meta +
                  ')\n' +
                  it.share +
                  (st.notes[it.key] ? '\n' + s.note + ': ' + st.notes[it.key] : '') +
                  '\n',
              ),
            )
            .join('\n')
            .trim(),
        );
    }
  },
});
