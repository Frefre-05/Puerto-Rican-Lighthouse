/*
  Loads the places, events and sources from data/data.json and prepares them for searching.
*/

Object.assign(Component.prototype, {
  // Gets the data once, then reuses it. Also builds the word list used to fix typos.
  D() {
    if (this._D) return this._D;
    const D = window.PRL_DATA;
    const norm = (x) =>
      String(x || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9ñ\s-]/g, ' ');
    const both = (o) => (o ? (o.en || '') + ' ' + (o.es || '') : '');
    const cat = {};
    D.cats.forEach((c) => {
      cat[c.id] = c;
    });
    D.res.forEach((r) => {
      r._name = norm(both(r.name));
      r._tags = norm((r.tags || []).join(' ') + ' ' + both(cat[r.cat].name));
      r._hay = norm(
        [
          both(r.name),
          both(r.summary),
          both(r.desc),
          (r.services || []).map(both).join(' '),
          both(r.elig),
        ].join(' '),
      );
    });
    const vocab = {};
    D.res.forEach((r) =>
      (r._tags + ' ' + r._name).split(/\s+/).forEach((w) => {
        if (w.length > 3) vocab[w] = 1;
      }),
    );
    Object.keys(D.syn).forEach((k) =>
      D.syn[k].forEach((w) =>
        norm(w)
          .split(/\s+/)
          .forEach((x) => {
            if (x.length > 3) vocab[x] = 1;
          }),
      ),
    );
    D.vocab = Object.keys(vocab);
    D.norm = norm;
    D.catById = cat;
    this._D = D;
    return D;
  },
});
