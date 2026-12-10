/*
  The Events page.
  Builds the values the page file uses. "c" holds things shared between pages
  (the data, the words, what the visitor picked) and "out" is what the page reads.
*/

Object.assign(Component.prototype, {
  renderEvents(c) {
    const { s, st, count, out, pill } = c;
    {
      const ev = st.ev,
        setEv = (p) => this.setState({ ev: Object.assign({}, ev, p) });
      const all = this.allOcc(31).filter((o) => !ev.town || this.regOf(o.e.town) === ev.town);
      out.evTownBtns = [{ id: '', name: s.allTowns }]
        .concat(this.regions())
        .map((t) =>
          Object.assign(
            { label: t.name, pick: () => setEv({ town: t.id, limit: 10 }) },
            pill(ev.town === t.id),
          ),
        );
      const n = this.now(),
        base = Date.UTC(n.y, n.m, n.d);
      out.strip = [];
      for (let i = 0; i < 14; i++) {
        const dt = new Date(base + i * 86400000),
          key = this.ymd(dt),
          c = all.filter((o) => o.key === key).length,
          on = ev.day === key;
        out.strip.push({
          dow: i === 0 ? s.today : s.dshort[dt.getUTCDay()],
          num: dt.getUTCDate(),
          count: c ? (c === 1 ? s.ev1 : this.fmt(s.evN, { n: c })) : '—',
          aria:
            this.dfmt(dt, { weekday: 'long', month: 'long', day: 'numeric' }) +
            ', ' +
            (c === 1 ? s.ev1 : this.fmt(s.evN, { n: c })),
          on: on ? 'true' : 'false',
          disabled: c === 0,
          bg: on ? '#0B6475' : c ? '#FFFFFF' : '#F0F4F3',
          fg: on ? '#FFFFFF' : '#10262E',
          border: on ? '#0B6475' : '#DCE5E3',
          cursor: c ? 'pointer' : 'default',
          opacity: c ? '1' : '0.6',
          pick: () => setEv({ day: on ? null : key, limit: 10 }),
        });
      }
      const shown = ev.day ? all.filter((o) => o.key === ev.day) : all;
      const lim = ev.day ? shown.length : ev.limit;
      out.evHeading = ev.day
        ? this.fmt(s.evOn, {
            d: this.dfmt(
              new Date(Date.UTC(+ev.day.slice(0, 4), +ev.day.slice(5, 7) - 1, +ev.day.slice(8, 10))),
              { weekday: 'long', month: 'long', day: 'numeric' },
            ),
          })
        : s.evAll;
      out.evCount = '(' + (shown.length === 1 ? s.ev1 : this.fmt(s.evN, { n: shown.length })) + ')';
      out.evHasDay = !!ev.day;
      out.clearDay = () => setEv({ day: null });
      out.evHasList = shown.length > 0;
      out.evEmpty = shown.length === 0;
      out.evList = shown.slice(0, lim).map((o, i) => this.evRow(o, i));
      out.evMore = shown.length > lim;
      out.evMoreLabel = this.fmt(s.showMore, { n: Math.min(10, shown.length - lim) });
      out.showMore = () => setEv({ limit: ev.limit + 10 });
      out.evAllTowns = () => setEv({ town: '', day: null, limit: 10 });
    }
  },
});
