/*
  Events: works out the real dates of repeating events (like "every Saturday") for the next days.
*/

Object.assign(Component.prototype, {
  // Turns a date into "2026-12-06".
  ymd(dt) {
    const m = dt.getUTCMonth() + 1,
      d = dt.getUTCDate();
    return dt.getUTCFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d;
  },

  // All the dates a repeating event happens in the next few days.
  occ(rule, days) {
    const n = this.now(),
      start = Date.UTC(n.y, n.m, n.d),
      out = [];
    for (let i = 0; i < days; i++) {
      const dt = new Date(start + i * 86400000);
      if (dt.getUTCDay() !== rule.dow) continue;
      if (rule.type === 'weekly') {
        out.push(dt);
        continue;
      }
      const dom = dt.getUTCDate(),
        nth = Math.ceil(dom / 7),
        dim = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
      const ns = Array.isArray(rule.nth) ? rule.nth : [rule.nth];
      if (ns.some((k) => (k > 0 && nth === k) || (k === -1 && dom + 7 > dim))) out.push(dt);
    }
    return out;
  },

  // Writes a date in the visitor's language, like "Sat, Dec 6".
  dfmt(dt, opts) {
    try {
      return dt.toLocaleDateString(
        this.state.lang === 'es' ? 'es-PR' : 'en-US',
        Object.assign({ timeZone: 'UTC' }, opts),
      );
    } catch (e) {
      return this.ymd(dt);
    }
  },

  // Every upcoming event date, sorted by day and start time.
  allOcc(days) {
    const list = [];
    this.D().ev.forEach((e) =>
      this.occ(e.rule, days).forEach((dt) => list.push({ e: e, dt: dt, key: this.ymd(dt) })),
    );
    list.sort((a, b) =>
      a.key === b.key ? this.toMin(a.e.start) - this.toMin(b.e.start) : a.key < b.key ? -1 : 1,
    );
    return list;
  },

  // The data for one row in an events list.
  evRow(o, i) {
    const e = o.e,
      sv = this.saveLook(this.state.plan.e.indexOf(e.id) > -1);
    return Object.assign(
      {
        mon: this.dfmt(o.dt, { month: 'short' }).replace('.', ''),
        day: o.dt.getUTCDate(),
        title: this.L(e.title),
        desc: this.L(e.desc).split(/(?<=[.!?])\s+/)[0],
        when:
          this.dfmt(o.dt, { weekday: 'long' }) +
          ', ' +
          (e.end
            ? this.time(e.start) + ' – ' + this.time(e.end)
            : this.fmt(this.S().evStarts, { t: this.time(e.start) })),
        town: this.townName(e.town),
        catName: this.L(this.D().catById[e.cat].name),
        catColor: this.catColor(e.cat),
        border: i ? '1px solid #DCE5E3' : '0',
        open: () => this.go('event', e.id),
        toggleSave: () => this.toggleSave('e', e.id),
      },
      sv,
    );
  },
});
