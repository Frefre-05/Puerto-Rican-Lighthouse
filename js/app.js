/*
  The heart of the site. "Component" remembers everything the visitor has done
  (which page, what they searched, what they saved) in this.state.
  Its other abilities are added by the other js files.
*/

class Component extends DCLogic {
  // Starting values. My plan is loaded back from this browser's storage if it was saved before.
  constructor(props) {
    super(props);
    this.state = {
      lang: 'en',
      big: false,
      route: 'home',
      id: null,
      homeQ: '',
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
        sort: 'relevance',
      },
      fd: { step: 0, needs: [], town: '', aud: [], prefs: [], err: false },
      ev: { town: '', day: null, limit: 10 },
      plan: { r: [], e: [] },
      notes: {},
      bring: {},
      confirming: false,
      toast: '',
      tab: 'sources',
      srcAll: false,
      copyBox: null,
      navHover: null,
      searched: false,
      questions: false,
      mapTown: '',
      mapArea: '',
      mapPan: { x: 0, y: 0 },
      mapDrag: false,
      mapFocus: '',
      catsOpen: false,
      loading: false,
      sg: { org: '', town: '', desc: '', contact: '', email: '', tried: false, sent: false },
      inbox: [],
    };
    try {
      const ib = JSON.parse(window.localStorage.getItem('prl-suggestions-v1') || '[]');
      if (Array.isArray(ib)) this.state.inbox = ib.slice(0, 50);
    } catch (e) {
      /* storage blocked: start with an empty inbox */
    }
    try {
      const raw = window.localStorage.getItem('prl-plan-v1');
      if (raw) {
        const sv = JSON.parse(raw),
          D = this.D(),
          rid = {},
          eid = {};
        D.res.forEach((x) => {
          rid[x.id] = 1;
        });
        D.ev.forEach((x) => {
          eid[x.id] = 1;
        });
        const pr = (sv.plan && Array.isArray(sv.plan.r) ? sv.plan.r : []).filter((id) => rid[id]);
        const pe = (sv.plan && Array.isArray(sv.plan.e) ? sv.plan.e : []).filter((id) => eid[id]);
        this.state.plan = { r: pr, e: pe };
        this.state.notes = sv.notes && typeof sv.notes === 'object' ? sv.notes : {};
        this.state.bring = sv.bring && typeof sv.bring === 'object' ? sv.bring : {};
      }
    } catch (e) {
      /* storage blocked or bad data: start with an empty plan */
    }
  }
}
