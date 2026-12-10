/*
  The search: splits what people type into words, also looks for words that mean the same, scores each place and fixes small typos.
*/

Object.assign(Component.prototype, {
  // Splits a search into useful words and drops filler words like "the" or "de".
  tokens(q) {
    const STOP =
      'a an and the of for to in on at near me my i need help with find get el la los las un una de del y o para con en por mi necesito ayuda buscar busco que al lo como cerca'.split(
        ' ',
      );
    return this.D()
      .norm(q)
      .split(/\s+/)
      .filter((w) => w.length > 1 && STOP.indexOf(w) === -1);
  },

  // Removes plural endings so "clinics" also finds "clinic".
  stem(w) {
    if (w.length > 4 && /es$/.test(w)) return w.slice(0, -2);
    if (w.length > 3 && /s$/.test(w)) return w.slice(0, -1);
    return w;
  },

  // Checks if a word appears in a piece of text.
  wm(text, tok, s) {
    const p = ' ' + text + ' ';
    if (
      p.indexOf(' ' + tok + ' ') > -1 ||
      p.indexOf(' ' + s + ' ') > -1 ||
      p.indexOf(' ' + s + 's ') > -1 ||
      p.indexOf(' ' + s + 'es ') > -1
    )
      return 1;
    return p.indexOf(' ' + s) > -1 ? 0.5 : 0;
  },

  // Gives each place points for how well it matches the search, including words that mean the same.
  score(r, toks) {
    if (!toks.length) return 1;
    const D = this.D(),
      TW = { aguada: 1, aguadilla: 1, isabela: 1, rincon: 1 };
    let score = 0,
      matched = 0;
    toks.forEach((tok) => {
      if (TW[tok]) {
        if (r.town === tok) {
          matched++;
          score += 4;
        } else if (r.town === 'islandwide') matched++;
        return;
      }
      const s = this.stem(tok);
      let hit = 0;
      const tag = this.wm(r._tags, tok, s);
      hit += 6 * this.wm(r._name, tok, s);
      hit += tag ? 4 * tag : 2 * this.wm(r._hay, tok, s);
      const syn = D.syn[r.cat] || [];
      for (let i = 0; i < syn.length; i++)
        if (this.stem(D.norm(syn[i]).trim()) === s) {
          hit += 3;
          break;
        }
      if (hit) matched++;
      score += hit;
    });
    return matched ? score * (matched / toks.length) : 0;
  },

  // Counts how many letters differ between two words (for typo fixing).
  lev(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    let prev = [];
    for (let j = 0; j <= b.length; j++) prev[j] = j;
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++)
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  },

  // Suggests a corrected search when nothing matches ("Did you mean...?").
  suggest(q) {
    const V = this.D().vocab;
    let changed = false;
    const out = this.tokens(q).map((t) => {
      if (V.indexOf(t) > -1 || t.length < 4) return t;
      let best = null,
        bd = 3;
      V.forEach((w) => {
        const d = this.lev(t, w);
        if (d < bd) {
          bd = d;
          best = w;
        }
      });
      if (best && bd <= 2) {
        changed = true;
        return best;
      }
      return t;
    });
    return changed ? out.join(' ') : null;
  },

  // The list of places that match the search and filters, best first.
  filtered() {
    const f = this.state.f,
      toks = this.tokens(f.q),
      list = [];
    this.D().res.forEach((r) => {
      if (f.cats.length && f.cats.indexOf(r.cat) === -1) return;
      if (f.town && r.town !== 'islandwide' && this.regOf(r.town) !== f.town) return;
      if (f.free && r.cost !== 'free') return;
      if (f.walkin && r.appt) return;
      if (f.real && !r.verified) return;
      if (f.english && r.langs.indexOf('en') === -1) return;
      if (f.wheel && r.access.indexOf('wheelchair') === -1 && r.access.indexOf('phone') === -1) return;
      const st = this.status(r.hours);
      if (f.open && !st.open) return;
      const sc = this.score(r, toks);
      if (toks.length && sc <= 0) return;
      list.push({ r: r, sc: sc, st: st });
    });
    const lc = this.state.lang;
    list.sort((a, b) => {
      if (f.sort === 'az') return this.L(a.r.name).localeCompare(this.L(b.r.name), lc);
      if (f.sort === 'open' && a.st.open !== b.st.open) return a.st.open ? -1 : 1;
      if (b.sc !== a.sc) return b.sc - a.sc;
      if (!!a.r.real !== !!b.r.real) return a.r.real ? -1 : 1;
      if (a.r.verified !== b.r.verified) return a.r.verified ? 1 : -1;
      return this.L(a.r.name).localeCompare(this.L(b.r.name), lc);
    });
    return list;
  },
});
