/*
  One event's page.
  Builds the values the page file uses. "c" holds things shared between pages
  (the data, the words, what the visitor picked) and "out" is what the page reads.
*/

Object.assign(Component.prototype, {
  renderEvent(c) {
    const { D, s, st, out } = c;
    {
      const e = D.ev.filter((x) => x.id === st.id)[0] || D.ev[0],
        host = D.res.filter((x) => x.id === e.rid)[0] || null;
      out.ed = Object.assign(
        {
          title: this.L(e.title),
          desc: this.L(e.desc),
          hasTip: !!e.tip,
          tip: e.tip ? this.L(e.tip) : '',
          todo: (e.todo || []).map((x) => ({ text: this.L(x) })),
          catName: this.L(D.catById[e.cat].name),
          catColor: this.catColor(e.cat),
          time: e.end
            ? this.time(e.start) + ' – ' + this.time(e.end)
            : this.fmt(s.evStarts, { t: this.time(e.start) }),
          venue: this.L(e.venue),
          town: this.townName(e.town),
          hasHost: !!host,
          host: host ? this.L(host.name) : '',
          reg: e.reg ? s.regYes : s.regNo,
          sources: (e.src || [])
            .map((id) => D.src.filter((x) => x.id === id)[0])
            .filter(Boolean)
            .map((x, k, arr) => ({
              url: x.url,
              title: x.title,
              pub: x.pub,
              sep: k < arr.length - 1 ? '; ' : '.',
            })),
          ...(() => {
            const ds = this.occ(e.rule, 56),
              nx = ds[0],
              es = this.state.lang === 'es';
            const DOW = es
                ? ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados']
                : s.days,
              DS = es ? ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'] : s.days;
            const ORD = es
              ? { 1: 'primer', 2: 'segundo', 3: 'tercer', 4: 'cuarto', 5: 'quinto', '-1': 'último' }
              : { 1: '1st', 2: '2nd', 3: '3rd', 4: '4th', 5: '5th', '-1': 'last' };
            const ns = Array.isArray(e.rule.nth) ? e.rule.nth : [e.rule.nth],
              nsTxt = ns.map((k) => ORD[k]),
              join = (a) =>
                a.length > 1 ? a.slice(0, -1).join(', ') + (es ? ' y ' : ' and ') + a[a.length - 1] : a[0];
            const rep =
              e.rule.type === 'weekly'
                ? es
                  ? 'Todos los ' + DOW[e.rule.dow]
                  : 'Every ' + s.days[e.rule.dow]
                : es
                  ? 'El ' + join(nsTxt) + ' ' + DS[e.rule.dow] + ' de cada mes'
                  : 'The ' + join(nsTxt) + ' ' + s.days[e.rule.dow] + ' of every month';
            return {
              repeat: rep,
              hasNext: !!nx,
              nextDow: nx ? this.dfmt(nx, { weekday: 'short' }).replace('.', '').toUpperCase() : '',
              nextDay: nx ? String(nx.getUTCDate()) : '',
              nextMon: nx ? this.dfmt(nx, { month: 'short' }).replace('.', '').toUpperCase() : '',
              nextAria: nx ? this.dfmt(nx, { weekday: 'long', month: 'long', day: 'numeric' }) : '',
              hasMore: ds.length > 1,
              more: ds
                .slice(1, 9)
                .map((d) => ({
                  dow: this.dfmt(d, { weekday: 'short' }).replace('.', '').toUpperCase(),
                  day: String(d.getUTCDate()),
                  mon: this.dfmt(d, { month: 'short' }).replace('.', '').toUpperCase(),
                })),
              regLine: e.reg ? s.regLineYes : s.regLineNo,
              maps:
                'https://www.google.com/maps/search/?api=1&query=' +
                encodeURIComponent(this.L(e.venue) + ', ' + this.townName(e.town) + ', Puerto Rico'),
            };
          })(),
          openHost: () => {
            if (host) this.go('detail', host.id);
          },
          dates: this.occ(e.rule, 56).map((dt) => ({
            text: this.dfmt(dt, { weekday: 'long', month: 'long', day: 'numeric' }),
          })),
          toggleSave: () => this.toggleSave('e', e.id),
        },
        this.saveLook(st.plan.e.indexOf(e.id) > -1),
      );
    }
  },
});
