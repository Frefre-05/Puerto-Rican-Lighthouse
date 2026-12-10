/*
  The main drawing step. Every time something changes (a tap, a search, a language switch)
  this runs again and returns all the values the page files show.
  The parts shared by every page are built here; each page has its own file in js/pages/.
*/

Object.assign(Component.prototype, {
  renderVals() {
    const D = this.D(),
      s = this.S(),
      st = this.state,
      f = st.f,
      lang = st.lang;
    if (!this._rootRef)
      this._rootRef = (el) => {
        this._root = el;
      };
    try {
      const snap = JSON.stringify({ plan: st.plan, notes: st.notes, bring: st.bring });
      if (snap !== this._planSnap) {
        if (this._planSnap !== undefined) window.localStorage.setItem('prl-plan-v1', snap);
        this._planSnap = snap;
      }
    } catch (e) {
      /* storage blocked */
    }
    const count = (n) => (n === 1 ? s.n1 : this.fmt(s.nMany, { n: n }));
    const route = st.route;
    const planCount = st.plan.r.length + st.plan.e.length;
    const navDefs = [
      ['home', s.navDir],
      ['events', s.navEvents],
      ['plan', s.navPlan],
      ['about', s.navAbout],
    ];
    const activeNav = route === 'detail' ? 'home' : route === 'event' ? 'events' : route;
    const activeIdx = navDefs.findIndex((n) => n[0] === activeNav);
    const barIdx = st.navHover !== null && st.navHover !== undefined ? st.navHover : activeIdx;
    const NW = (this.state.lang === 'es' ? [69, 67, 60, 158] : [63, 57, 66, 151]).map(
      (w, i) => w + 44 + (i === 2 && planCount > 0 ? 26 : 0),
    );
    const nav = navDefs.map((n, ni) => ({
      w: NW[ni] + 'px',
      hover: () => {
        if (this.state.navHover !== ni) this.setState({ navHover: ni });
      },
      label: n[1],
      go: () => {
        if (n[0] === 'home') this.setState({ searched: false, questions: false, homeQ: '' });
        this.go(n[0]);
      },
      current: activeNav === n[0] ? 'page' : undefined,
      bar: activeNav === n[0] ? '#F0A81C' : 'transparent',
      color: activeNav === n[0] ? '#0B6475' : '#10262E',
      hasCount: n[0] === 'plan' && planCount > 0,
      count: planCount,
    }));

    const out = {
      rootRef: this._rootRef,
      brandEs: this.state.lang === 'es',
      brandEn: this.state.lang !== 'es',
      heroStats: [
        { n: String(D.res.length), l: s.stPlaces },
        { n: String(D.towns.filter((x) => x.id !== 'islandwide').length), l: s.stTowns },
        { n: String(D.cats.length), l: s.stTopics },
      ],
      navBarX: NW.slice(0, Math.max(0, barIdx)).reduce((a, b) => a + b, 0) + 12,
      navBarW: NW[Math.max(0, barIdx)] - 24,
      navBarOpacity: barIdx >= 0 ? '1' : '0',
      navLeave: () => {
        if (this.state.navHover !== null) this.setState({ navHover: null });
      },
      howSteps: [
        [s.step1, 'M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z M15.5 15.5 21 21'],
        [
          s.step2,
          'M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
        ],
        [s.step3, 'M6.5 3.5h11V21L12 17l-5.5 4Z'],
      ].map((x, i) => ({ n: i + 1, text: x[0], icon: x[1] })),
      whatSteps: s.whatSteps.map((x, i) => ({ n: i + 1, text: x })),
      hasCopyBox: !!st.copyBox,
      copyFailed: !!(st.copyBox && st.copyBox.ok === false),
      copyText: st.copyBox ? st.copyBox.text : '',
      noop: () => {},
      selectAll: (ev) => {
        try {
          ev.target.select();
        } catch (e) {
          /* ignore */
        }
      },
      shareSms: 'sms:?&body=' + encodeURIComponent(st.copyBox ? st.copyBox.text : ''),
      shareWa: 'https://wa.me/?text=' + encodeURIComponent(st.copyBox ? st.copyBox.text : ''),
      shareMail:
        'mailto:?subject=' +
        encodeURIComponent(this.S().planHeader) +
        '&body=' +
        encodeURIComponent(st.copyBox ? st.copyBox.text : ''),
      closeCopy: () => this.setState({ copyBox: null }),
      copyMsg: !st.copyBox
        ? ''
        : st.copyBox.ok === true
          ? s.copyOk
          : st.copyBox.ok === false
            ? s.copyManual
            : s.copyWorking,
      copyMsgColor: st.copyBox && st.copyBox.ok === false ? '#3E545C' : '#1B6B3F',
      s: s,
      lang: lang,
      nav: nav,
      zoom: st.big ? '1.15' : '1',
      big: st.big ? 'true' : 'false',
      bigBg: st.big ? '#FDF4E1' : '#FFFFFF',
      toggleBig: () => this.setState({ big: !st.big }),
      toggleLang: () => this.setState({ lang: lang === 'es' ? 'en' : 'es' }),
      goHome: () => this.go('home'),
      goDirectory: () => this.go('directory'),
      goFinder: () => this.go('finder'),
      goEvents: () => this.go('events'),
      goCrisis: () => this.go('detail', 'linea-pas'),
      goAboutData: () => {
        this.setState({ tab: 'sources' });
        this.go('about');
      },
      isHome: route === 'home',
      isDir: route === 'directory',
      isDetail: route === 'detail',
      isFinder: route === 'finder',
      isEvents: route === 'events',
      isEvent: route === 'event',
      isPlan: route === 'plan',
      isAbout: route === 'about',
      hasToast: !!st.toast,
      toast: st.toast,
      towns: this.regions(),
      footerLinks: [
        [s.navDir, () => this.go('directory')],
        [s.navEvents, () => this.go('events')],
        [
          s.tSources,
          () => {
            this.setState({ tab: 'sources' });
            this.go('about');
          },
        ],
        [
          s.tMetrics,
          () => {
            this.setState({ tab: 'metrics' });
            this.go('about');
          },
        ],
      ].map((x) => ({ label: x[0], go: x[1] })),
    };

    const c = {
      D,
      s,
      st,
      f,
      lang,
      count,
      route,
      planCount,
      navDefs,
      activeNav,
      activeIdx,
      barIdx,
      NW,
      nav,
      out,
    };
    this.renderHome(c);
    this.renderResults(c);
    this.renderPlace(c);
    this.renderFinder(c);
    this.renderEvents(c);
    this.renderEvent(c);
    this.renderPlan(c);
    this.renderSources(c);
    return out;
  },
});
