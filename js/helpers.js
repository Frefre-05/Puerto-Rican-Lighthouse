/*
  Small tools used all over the site: open/closed hours, colors and icons for each topic, saving, copying, and moving between pages.
*/

Object.assign(Component.prototype, {
  // Picks the English or Spanish version of a piece of text.
  L(o) {
    return o ? o[this.state.lang] || o.en : '';
  },

  // Fills in blanks like "{n} places" with real values.
  fmt(s, v) {
    return String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m));
  },

  // The current day and time in Puerto Rico (UTC-4).
  now() {
    const d = new Date(Date.now() - 4 * 3600 * 1000);
    return {
      dow: d.getUTCDay(),
      min: d.getUTCHours() * 60 + d.getUTCMinutes(),
      y: d.getUTCFullYear(),
      m: d.getUTCMonth(),
      d: d.getUTCDate(),
    };
  },

  // Turns "14:30" into minutes after midnight, so times are easy to compare.
  toMin(h) {
    const p = h.split(':');
    return +p[0] * 60 + +p[1];
  },

  // Turns "14:30" into "2:30 PM" (or "2:30 p. m." in Spanish).
  time(h) {
    const es = this.state.lang === 'es';
    const mm = this.toMin(h);
    const hh = Math.floor(mm / 60) % 24;
    const m = mm % 60;
    return (
      (hh % 12 === 0 ? 12 : hh % 12) +
      ':' +
      (m < 10 ? '0' : '') +
      m +
      ' ' +
      (hh < 12 ? (es ? 'a. m.' : 'AM') : es ? 'p. m.' : 'PM')
    );
  },

  // True when a place is open 24 hours, 7 days a week.
  is247(H) {
    if (!H) return false;
    for (let d = 0; d < 7; d++) {
      const r = H[d];
      if (!(r.length === 1 && r[0][0] === '00:00' && r[0][1] === '24:00')) return false;
    }
    return true;
  },

  // Says if a place is open now, closed, or when it opens next.
  status(H) {
    const s = this.S(),
      n = this.now();
    if (!H) return { open: false, unknown: true, word: s.callHours, detail: s.callHoursDetail };
    if (this.is247(H)) return { open: true, word: s.openNow, detail: s.open247 };
    for (const r of H[n.dow])
      if (n.min >= this.toMin(r[0]) && n.min < this.toMin(r[1]))
        return { open: true, word: s.openNow, detail: this.fmt(s.closesAt, { t: this.time(r[1]) }) };
    for (let a = 0; a < 8; a++) {
      const dow = (n.dow + a) % 7;
      for (const r of H[dow]) {
        if (a === 0 && this.toMin(r[0]) <= n.min) continue;
        const dl =
          a === 0 ? s.today : a === 1 ? s.tomorrow : (this.state.lang === 'es' ? 'el ' : '') + s.days[dow];
        return { open: false, word: s.closedNow, detail: this.fmt(s.opensAt, { d: dl, t: this.time(r[0]) }) };
      }
    }
    return { open: false, word: s.closedNow, detail: '' };
  },

  // True when a place is open evenings or weekends.
  evening(H) {
    if (!H) return false;
    if (this.is247(H) || H[0].length || H[6].length) return true;
    for (let d = 1; d <= 5; d++) for (const r of H[d]) if (this.toMin(r[1]) > 17 * 60 + 30) return true;
    return false;
  },

  // Which region (north, south, east, west) a town belongs to.
  regOf(id) {
    if (id === 'islandwide') return 'all';
    const m = {
      aguadilla: 'west',
      isabela: 'west',
      aguada: 'west',
      rincon: 'west',
      moca: 'west',
      sansebastian: 'west',
      anasco: 'west',
      lasmarias: 'west',
      mayaguez: 'west',
      maricao: 'west',
      hormigueros: 'west',
      sangerman: 'west',
      caborojo: 'west',
      sabanagrande: 'west',
      lajas: 'west',
      quebradillas: 'north',
      camuy: 'north',
      hatillo: 'north',
      arecibo: 'north',
      lares: 'north',
      utuado: 'north',
      barceloneta: 'north',
      florida: 'north',
      ciales: 'north',
      manati: 'north',
      morovis: 'north',
      vegabaja: 'north',
      vegaalta: 'north',
      dorado: 'north',
      corozal: 'north',
      naranjito: 'north',
      toaalta: 'north',
      toabaja: 'north',
      bayamon: 'north',
      catano: 'north',
      guaynabo: 'north',
      sanjuan: 'north',
      trujilloalto: 'north',
      carolina: 'north',
      adjuntas: 'south',
      jayuya: 'south',
      penuelas: 'south',
      guayanilla: 'south',
      yauco: 'south',
      guanica: 'south',
      ponce: 'south',
      juanadiaz: 'south',
      villalba: 'south',
      orocovis: 'south',
      barranquitas: 'south',
      comerio: 'south',
      aibonito: 'south',
      coamo: 'south',
      santaisabel: 'south',
      salinas: 'south',
      cayey: 'south',
      guayama: 'south',
      arroyo: 'south',
      patillas: 'south',
      aguasbuenas: 'east',
      caguas: 'east',
      cidra: 'east',
      canovanas: 'east',
      loiza: 'east',
      riogrande: 'east',
      luquillo: 'east',
      fajardo: 'east',
      ceiba: 'east',
      naguabo: 'east',
      humacao: 'east',
      laspiedras: 'east',
      juncos: 'east',
      gurabo: 'east',
      sanlorenzo: 'east',
      yabucoa: 'east',
      maunabo: 'east',
      vieques: 'east',
      culebra: 'east',
    };
    return m[id] || '';
  },

  // The four regions, with their names in the right language.
  regions() {
    const s = this.S();
    return [
      { id: 'north', name: s.rgN },
      { id: 'south', name: s.rgS },
      { id: 'east', name: s.rgE },
      { id: 'west', name: s.rgW },
    ];
  },

  // The display name of a town or region.
  townName(id) {
    const rg = this.regions().filter((x) => x.id === id)[0];
    if (rg) return rg.name;
    if (id === 'islandwide') return this.S().island;
    const t = this.D().towns.filter((x) => x.id === id)[0];
    return t ? t.name : '';
  },

  // The main color for each topic.
  catColor(id) {
    return {
      food: '#A84213',
      health: '#A8284A',
      housing: '#6E5210',
      education: '#2A57A6',
      jobs: '#5447A6',
      family: '#972658',
      seniors: '#246A5D',
      legal: '#4A5866',
      transport: '#0C6382',
      emergency: '#A54A16',
    }[id];
  },

  // The light background color for each topic.
  catTint(id) {
    return {
      food: '#FBEDE6',
      health: '#FBEAEE',
      housing: '#F6F0E2',
      education: '#EAF0FA',
      jobs: '#EFEDFA',
      family: '#FAEAF1',
      seniors: '#E7F3F0',
      legal: '#EDF0F3',
      transport: '#E5F2F7',
      emergency: '#FBEFE6',
    }[id];
  },

  // The small drawing (SVG) for each topic.
  icon(id) {
    return {
      food: 'M4 11h16a8 8 0 0 1-16 0Z M8.5 7.5c0-1.5 1-2 1-3.5 M12 7.5c0-1.5 1-2 1-3.5 M15.5 7.5c0-1.5 1-2 1-3.5',
      health:
        'M20.4 8.8A4.8 4.8 0 0 0 12 5.6a4.8 4.8 0 0 0-8.4 3.2C3.6 14.3 12 20 12 20s8.4-5.7 8.4-11.2Z M6.5 12h3l1.5-2.5 2 4.5 1.5-2h3',
      housing: 'M3 11.5 12 4l9 7.5 M5.5 10v10h13V10 M10 20v-5.5h4V20',
      education: 'M3 6.5 12 3l9 3.5-9 3.5Z M7 8.5V14c0 1.7 2.2 3 5 3s5-1.3 5-3V8.5 M21 6.5v6',
      jobs: 'M3.5 8h17v11.5h-17Z M8.5 8V5.5h7V8 M3.5 13h17 M11 13v2h2v-2',
      family:
        'M8.5 10.5a2.75 2.75 0 1 0 0-5.5 2.75 2.75 0 0 0 0 5.5Z M16.5 11a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5Z M3 20c0-3.2 2.4-5.8 5.5-5.8S14 16.8 14 20 M14.2 15c.7-.5 1.4-.7 2.3-.7 2.5 0 4.5 2.1 4.5 5.2',
      seniors:
        'M10 6.5a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5Z M10 8.5 8 14.5l3 2.5.5 4.5 M8 14.5 6 21 M11 9.5l3.5 2.5 M17 11.5V21 M17 11.5c0-1 1.5-1 1.5 0',
      legal: 'M12 3.5V20 M5 7h14 M7.5 7 4.5 13.5a3 3 0 0 0 6 0Z M16.5 7l-3 6.5a3 3 0 0 0 6 0Z M8 20.5h8',
      transport:
        'M4.5 5.5h15a1 1 0 0 1 1 1V16h-17V6.5a1 1 0 0 1 1-1Z M3.5 11h17 M7.5 19.5a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5Z M16.5 19.5a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5Z',
      emergency: 'M12 3 19.5 6v5.6c0 4.4-3.1 8.1-7.5 9.4-4.4-1.3-7.5-5-7.5-9.4V6Z M12 8.5v6 M9 11.5h6',
    }[id];
  },

  // The small label on a place, like "Verified".
  badge(r) {
    const s = this.S();
    if (r.real)
      return { text: s.realBadge, style: 'color: #1B6B3F; background: #EEF7F1; border: 1px solid #1B6B3F' };
    return r.verified
      ? { text: s.verified, style: 'color: #1B6B3F; background: #EEF7F1; border: 1px solid #1B6B3F' }
      : { text: s.demo, style: 'color: #8E2C5A; background: #FBF1F5; border: 1px dashed #8E2C5A' };
  },

  // How the Save button looks when something is saved or not.
  saveLook(on) {
    const s = this.S();
    return on
      ? { saveLabel: s.saved, saveBorder: '#1B6B3F', saveBg: '#EEF7F1', saveFg: '#1B6B3F', saved: 'true' }
      : { saveLabel: s.save, saveBorder: '#C9D6D4', saveBg: '#FFFFFF', saveFg: '#10262E', saved: 'false' };
  },

  // Shows a short pop-up message at the bottom, then hides it.
  say(msg) {
    this.setState({ toast: msg });
    clearTimeout(this._t);
    this._t = setTimeout(() => this.setState({ toast: '' }), 3000);
  },

  // Moves to another page of the site.
  go(route, id) {
    if (route === 'directory') {
      route = 'home';
    }
    if (route === 'finder') {
      route = 'home';
      this.setState({
        questions: true,
        fd: { step: 0, needs: [], town: '', aud: [], prefs: [], err: false },
      });
    }
    this.setState({ route: route, id: id || null, confirming: false, copyBox: null });
    this.toTop();
  },

  // Scrolls back to the top after changing pages (also inside the phone preview).
  toTop() {
    setTimeout(() => {
      try {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (e) {
        try {
          window.scrollTo(0, 0);
        } catch (e2) {
          /* ignore */
        }
      }
      try {
        let el = this._root ? this._root.parentElement : null;
        while (el) {
          const cs = getComputedStyle(el);
          if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight) {
            try {
              el.scrollTo({ top: 0, behavior: 'smooth' });
            } catch (e) {
              el.scrollTop = 0;
            }
          }
          el = el.parentElement;
        }
      } catch (e) {
        /* ignore */
      }
    }, 0);
  },

  // Adds or removes a place or event from My plan.
  toggleSave(kind, id) {
    const p = { r: this.state.plan.r.slice(), e: this.state.plan.e.slice() };
    const list = p[kind];
    const i = list.indexOf(id);
    const s = this.S();
    if (i > -1) {
      list.splice(i, 1);
      this.say(s.removedToast);
    } else {
      list.push(id);
      this.say(s.savedToast);
    }
    this.setState({ plan: p });
  },

  // Copies text the old way, which works in every browser.
  copyLegacy(text) {
    let ok = false;
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '0';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      ok = !!document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) {
      ok = false;
    }
    return ok;
  },

  // Copies text and shows a box with the result.
  copyShow(text) {
    const done = (ok) => this.setState({ copyBox: { text: text, ok: ok } });
    const fade = () => {
      clearTimeout(this._cpt);
      this._cpt = setTimeout(() => {
        if (this.state.copyBox && this.state.copyBox.ok === true) this.setState({ copyBox: null });
      }, 2500);
    };
    if (this.copyLegacy(text)) {
      done(true);
      fade();
      return;
    }
    this.setState({ copyBox: { text: text, ok: null } });
    try {
      if (navigator.clipboard && navigator.clipboard.writeText)
        navigator.clipboard.writeText(text).then(
          () => {
            done(true);
            fade();
          },
          () => done(false),
        );
      else done(false);
    } catch (e) {
      done(false);
    }
  },

  // Copies text and shows a short message.
  copy(text) {
    const s = this.S();
    if (this.copyLegacy(text)) {
      this.say(s.copied);
      return;
    }
    try {
      navigator.clipboard.writeText(text).then(
        () => this.say(s.copied),
        () => this.say(s.copyFail),
      );
    } catch (e) {
      this.say(s.copyFail);
    }
  },

  // Changes one search filter and keeps the others.
  setF(patch) {
    this.setState({ f: Object.assign({}, this.state.f, patch) });
  },
});
