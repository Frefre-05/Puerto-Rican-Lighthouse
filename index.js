/* The Puerto Rican Lighthouse - index.js
   1) a small engine that draws the page from the template in index.html
   2) the site's logic (search, finder, map, My plan, English/Español)
   3) startup: loads data.json, then draws the page */

/* Small engine that draws the page from the template and redraws it when something changes. */
(function () {
  'use strict';
  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  var app = null;
  DCLogic.prototype.setState = function (u, cb) { app.queue(u, cb); };
  DCLogic.prototype.forceUpdate = function () { app.queue(null); };
  window.DCLogic = DCLogic;

  var BOOL = { checked: 1, disabled: 1, readonly: 0, selected: 1, hidden: 1, open: 1, multiple: 1, required: 1 };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  // ---- template compile (string -> node list) ----
  function compile(t) {
    var out = [], i = 0;
    while (i < t.length) {
      var a = t.indexOf('<sc-', i);
      if (a < 0) { out.push({ k: 's', v: t.slice(i) }); break; }
      if (a > i) out.push({ k: 's', v: t.slice(i, a) });
      var tag = t.startsWith('<sc-for', a) ? 'sc-for' : 'sc-if', close = '</' + tag + '>';
      var he = t.indexOf('>', a), head = t.slice(a, he + 1), depth = 1, k = he + 1;
      while (depth) {
        var o = t.indexOf('<' + tag, k), cl = t.indexOf(close, k);
        if (o > -1 && o < cl) { depth++; k = o + 1; } else { depth--; k = cl + close.length; }
      }
      var inner = compile(t.slice(he + 1, k - close.length));
      if (tag === 'sc-if') out.push({ k: 'if', p: head.match(/value="\{\{\s*([^}]*?)\s*\}\}"/)[1], c: inner });
      else out.push({ k: 'for', p: head.match(/list="\{\{\s*([^}]*?)\s*\}\}"/)[1], as: head.match(/as="(\w+)"/)[1], c: inner });
      i = k;
    }
    // split string parts into tags & holes once
    out.forEach(function (n) { if (n.k === 's') n.v = n.v.replace(/\shint-placeholder-[a-z-]+="[^"]*"/g, ''); });
    return out;
  }

  function Runtime(tpl, Comp, mount) {
    app = this;
    this.tree = compile(tpl);
    this.mount = mount;
    this.pending = []; this.cbs = []; this.sched = false;
    this.c = new Comp({});
    this.render();
  }
  Runtime.prototype.queue = function (u, cb) {
    if (u) this.pending.push(u);
    if (cb) this.cbs.push(cb);
    if (!this.sched) { this.sched = true; var me = this; Promise.resolve().then(function () { me.flush(); }); }
  };
  Runtime.prototype.flush = function () {
    this.sched = false;
    var s = Object.assign({}, this.c.state), p = this.pending; this.pending = [];
    for (var i = 0; i < p.length; i++) Object.assign(s, typeof p[i] === 'function' ? p[i](s, this.c.props) : p[i]);
    this.c.state = s;
    this.render();
    var cbs = this.cbs; this.cbs = []; cbs.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
  };
  Runtime.prototype.render = function () {
    var V = this.c.renderVals(), reg = [];
    function get(p, sc) {
      var parts = p.split('.'), v = (parts[0] in sc) ? sc[parts[0]] : V[parts[0]];
      for (var j = 1; j < parts.length; j++) { if (v == null) return undefined; v = v[parts[j]]; }
      return v;
    }
    function str(s, sc) {
      // attributes that are a single hole
      s = s.replace(/\s([a-zA-Z][\w:-]*)="\{\{\s*([^}]*?)\s*\}\}"/g, function (m, name, p) {
        var v = get(p, sc), ln = name.toLowerCase();
        if (/^on[A-Z]/.test(name)) { if (typeof v !== 'function') return ''; reg.push(v); return ' data-dcev-' + name.slice(2).toLowerCase() + '="' + (reg.length - 1) + '"'; }
        if (name === 'ref') { if (typeof v !== 'function') return ''; reg.push(v); return ' data-dcref="' + (reg.length - 1) + '"'; }
        if (BOOL[ln]) return v ? ' ' + name : '';
        if (v == null || typeof v === 'function') return '';
        if (v === false && !/^(aria|data)-/.test(ln)) return '';
        return ' ' + name + '="' + esc(v) + '"';
      });
      return s.replace(/\{\{\s*([^}]*?)\s*\}\}/g, function (m, p) { var v = get(p, sc); return (v == null || typeof v === 'function') ? '' : esc(v); });
    }
    function run(nodes, sc) {
      var o = '';
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (n.k === 's') o += str(n.v, sc);
        else if (n.k === 'if') { if (get(n.p, sc)) o += run(n.c, sc); }
        else { var L = get(n.p, sc) || []; for (var j = 0; j < L.length; j++) { var s2 = Object.assign({}, sc); s2[n.as] = L[j]; o += run(n.c, s2); } }
      }
      return o;
    }
    var html = run(this.tree, {});
    var t = document.createElement('template'); t.innerHTML = html;
    this.reg = reg;
    morph(this.mount, t.content);
    var me = this;
    this.mount.querySelectorAll('[data-dcref]').forEach(function (el) { var f = reg[+el.getAttribute('data-dcref')]; try { f && f(el); } catch (e) { console.error(e); } });
  };

  // ---- events ----
  function evName(n, el) {
    if (n === 'change') { var ty = (el.getAttribute('type') || '').toLowerCase(); return (el.tagName === 'SELECT' || ty === 'checkbox' || ty === 'radio') ? 'change' : 'input'; }
    if (n === 'focus') return 'focusin';
    if (n === 'blur') return 'focusout';
    if (n === 'doubleclick') return 'dblclick';
    return n;
  }
  function bind(el) {
    var h = {}, has = false;
    for (var i = 0; i < el.attributes.length; i++) {
      var a = el.attributes[i];
      if (a.name.indexOf('data-dcev-') === 0) { h[evName(a.name.slice(10), el)] = +a.value; has = true; }
    }
    if (!has && !el.__dch) return;
    el.__dch = h;
    el.__dcl = el.__dcl || {};
    Object.keys(h).forEach(function (type) {
      if (el.__dcl[type]) return;
      el.__dcl[type] = true;
      el.addEventListener(type, function (ev) {
        var id = el.__dch && el.__dch[type];
        if (id == null) return;
        var f = app.reg[id];
        if (typeof f === 'function') f(ev);
      }, type === 'wheel' ? { passive: false } : false);
    });
  }
  function bindTree(n) {
    if (n.nodeType !== 1) return;
    bind(n);
    var all = n.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) bind(all[i]);
  }

  // ---- DOM morph: keep existing elements so focus and typing survive ----
  function syncAttrs(x, y) {
    var i, a;
    for (i = x.attributes.length - 1; i >= 0; i--) { a = x.attributes[i]; if (!y.hasAttribute(a.name)) x.removeAttribute(a.name); }
    for (i = 0; i < y.attributes.length; i++) { a = y.attributes[i]; if (x.getAttribute(a.name) !== a.value) x.setAttribute(a.name, a.value); }
    var tn = x.tagName;
    if (tn === 'INPUT' || tn === 'TEXTAREA' || tn === 'SELECT') {
      if (y.hasAttribute('value')) { var v = y.getAttribute('value'); if (x.value !== v) x.value = v; }
      if (tn === 'INPUT') x.checked = y.hasAttribute('checked');
    }
  }
  function patch(x, y) {
    if (x.nodeType !== y.nodeType || (x.nodeType === 1 && x.tagName !== y.tagName)) {
      var yi = document.importNode(y, true); x.parentNode.replaceChild(yi, x); bindTree(yi); initValues(yi); return;
    }
    if (x.nodeType === 3 || x.nodeType === 8) { if (x.data !== y.data) x.data = y.data; return; }
    syncAttrs(x, y); bind(x);
    if (x.tagName === 'TEXTAREA') return;
    morph(x, y);
  }
  function initValues(root) {
    if (root.nodeType !== 1) return;
    var els = [root].concat([].slice.call(root.querySelectorAll('input,textarea')));
    els.forEach(function (el) { if ((el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && el.hasAttribute('value')) el.value = el.getAttribute('value'); });
  }
  function morph(a, b) {
    var bn = [].slice.call(b.childNodes), an = a.childNodes;
    for (var i = 0; i < bn.length; i++) {
      if (i >= an.length) { var n = document.importNode(bn[i], true); a.appendChild(n); bindTree(n); initValues(n); }
      else patch(an[i], bn[i]);
    }
    while (an.length > bn.length) a.removeChild(a.lastChild);
  }

  window.DCRuntime = Runtime;
})();


/* ---------- site logic ---------- */
class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = {
      lang: 'en', big: false, route: 'home', id: null, homeQ: '',
      f: { q: '', cats: [], town: '', open: false, free: false, walkin: false, english: false, wheel: false, real: false, sort: 'relevance' },
      fd: { step: 0, needs: [], town: '', aud: [], prefs: [], err: false },
      ev: { town: '', day: null, limit: 10 },
      plan: { r: [], e: [] }, notes: {}, bring: {}, confirming: false, toast: '',
      tab: 'sources', srcAll: false, copyBox: null, navHover: null, searched: false, questions: false, mapTown: '', mapArea: '', mapPan: { x: 0, y: 0 }, mapDrag: false, mapFocus: '', catsOpen: false, loading: false, sg: { org: '', town: '', desc: '', tried: false, sent: false }
    };
    try {
      const raw = window.localStorage.getItem('prl-plan-v1');
      if (raw) {
        const sv = JSON.parse(raw), D = this.D(), rid = {}, eid = {};
        D.res.forEach((x) => { rid[x.id] = 1; }); D.ev.forEach((x) => { eid[x.id] = 1; });
        const pr = (sv.plan && Array.isArray(sv.plan.r) ? sv.plan.r : []).filter((id) => rid[id]);
        const pe = (sv.plan && Array.isArray(sv.plan.e) ? sv.plan.e : []).filter((id) => eid[id]);
        this.state.plan = { r: pr, e: pe };
        this.state.notes = sv.notes && typeof sv.notes === 'object' ? sv.notes : {};
        this.state.bring = sv.bring && typeof sv.bring === 'object' ? sv.bring : {};
      }
    } catch (e) { /* storage blocked or bad data: start with an empty plan */ }
  }

  /* ---------- data: real places only, checked November 18, 2026 ---------- */
  D() {
    if (this._D) return this._D;
    const D = window.PRL_DATA;
    const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ\s-]/g, ' ');
    const both = (o) => o ? (o.en || '') + ' ' + (o.es || '') : '';
    const cat = {}; D.cats.forEach((c) => { cat[c.id] = c; });
    D.res.forEach((r) => {
      r._name = norm(both(r.name));
      r._tags = norm((r.tags || []).join(' ') + ' ' + both(cat[r.cat].name));
      r._hay = norm([both(r.name), both(r.summary), both(r.desc), (r.services || []).map(both).join(' '), both(r.elig)].join(' '));
    });
    const vocab = {};
    D.res.forEach((r) => (r._tags + ' ' + r._name).split(/\s+/).forEach((w) => { if (w.length > 3) vocab[w] = 1; }));
    Object.keys(D.syn).forEach((k) => D.syn[k].forEach((w) => norm(w).split(/\s+/).forEach((x) => { if (x.length > 3) vocab[x] = 1; })));
    D.vocab = Object.keys(vocab); D.norm = norm; D.catById = cat;
    this._D = D;
    return D;
  }

  S() {
    const en = {
      mapTitle: 'Find places on the map', mapLead: 'Tap a region to zoom in, then tap a town to see its places.', mapNone: 'Tap a pin on the map to see the places in that town.', mapPlaces: '{n} places in {t}', mapPlace1: '1 place in {t}', mapIsland: 'Plus {n} services that cover all of Puerto Rico', mapNote: 'Simplified map: town borders are approximate. Each place has an Open in Google Maps button.', mapPinAria: '{t}: {n} places. Show the list.', mapClose: 'Close list', regTitle: 'Regions of Puerto Rico', regPrompt: 'Tap a region on the map, or choose one here, to zoom in. Once zoomed in, you can drag the map to explore.', regLead: '{n} places in this area. Tap a town on the map or below.', regLead1: '1 place in this area. Tap a town on the map or below.', areaLabel: '{r} · Area {i} of {n}', areaPrev: 'Previous area', areaNext: 'Next area', areaTownsTitle: 'Towns in this area ({n})', mapEmptyT: 'We have not listed places in {t} yet.', regTownsN: '{n} towns', regTownsTitle: 'All {n} towns in this region', regExamples: 'Example places', exampleTag: 'Example', exampleNote: 'Made-up examples that show how this region will look. Real places are coming soon.', regWest: 'We list {n} real places in Aguada, Aguadilla, Isabela and Rincón, plus {m} services for all of Puerto Rico.', regZoom: 'Zoom in to see them', regBack: 'Choose another region', rgN: 'North', rgS: 'South', rgE: 'East', rgW: 'West', mapAll: 'Show all', mapNearBtn: 'Zoom in to our 4 towns', mapRegionText: 'Our 4 towns: {n} places. Tap to zoom in', mapRegionAria: 'Zoom in to Aguada, Aguadilla, Isabela and Rincón',
      moreTopics: 'Show all 10 topics', fewerTopics: 'Show fewer topics', searching: 'Searching…', noPhone: 'No public phone number. See the sources below.', tryWords: 'Try one of these:', tryTerms: ['food', 'doctor', 'housing', 'jobs'], evSources: 'Where this comes from', evStarts: 'starts at {t}', emptyEvBody: 'Try another town, or see all towns.', seeAllTowns: 'Show all towns', planEmptyHint: 'Tip: press Save on any place or event.',
      reachTitle: 'How to reach them', offerTitle: 'What they offer', costTitle: 'Cost', directions: 'Directions', addrTitle: 'Address', callX: 'Call {x}', hoursCall: 'Not published. Call before you go.', sourceWord: 'Source:', checkedWhen: 'Checked November 2026.', visitsTitle: 'Visits', apptAsk: 'Call to ask', keyInfo: 'Phone, address and hours', callLabel: 'Call', visitLabel: 'Visit', exampleAddr: 'This is a made-up example address.', copyHint: 'Copies the name, phone, address and hours so you can paste them in a text message or email.', copyOk: 'Copied', copyManual: 'Copying is blocked on this screen. Select the text below and copy it.', copyWorking: 'Copying…', copyTextLabel: 'Details to copy', close: 'Close', demoCopyNote: 'Example only, not a real place', copyFooter: 'Found on The Puerto Rican Lighthouse', brandName: 'The Puerto Rican Lighthouse',
      whatTitle: 'What is this website?', what1: 'The Puerto Rican Lighthouse helps people across Puerto Rico explore local resources, like food, a doctor, a place to stay or a job. It is free to use.', what2: 'You do not need an account, and nothing you type is sent anywhere.', whatListTitle: 'Here is all you need to know:',
      whatSteps: ['Search or answer 4 quick questions', 'Open a place to call or get directions', 'Save it to My plan'],
      helpLines: 'Help lines:', emergencyShort: 'Emergency', crisisShort: 'Crisis line, call or text', poisonShort: 'Poison Control',
      howTitle: 'How it works', step1: 'Search for what you need', step2: 'See the phone, hours and map', step3: 'Save it to your plan',
      orTopic: 'Or choose a topic', showIn: 'Show places in:', clearSearchLong: 'Clear search', backSearch: 'Back to search',
      realBadge: 'Real', maps: 'Open in Google Maps', mapsShort: 'Map', mapsAria: 'Open {x} in Google Maps (opens a new tab)', callHours: 'Hours not listed', callHoursDetail: 'call before you go', hoursUnknown: 'Hours are not published. Call before you go.', askCall: 'Ask when you call', oReal: 'Real places only', rReal: 'Real place, checked against an official source',
      realTitle: 'Real places you can visit', realLead: 'Checked against official sources on November 8, 2026. Call before you go: hours and services can change.', seeAllReal: 'See all {n} real places', realNotice: 'Details come from the sources listed below, checked in November 2026. Call before you go to confirm hours and services.',
      demoBanner: 'Student project for FBLA. Places marked Demo are made-up examples.', demoLink: 'How our data works',
      homeAria: 'The Puerto Rican Lighthouse, home', mainNav: 'Main', footerNav: 'Project', textAria: 'Larger text', langAria: 'Cambiar el idioma a español', langBtn: 'Español',
      navHome: 'Home', navDir: 'Explore', navFinder: 'Answer 4 quick questions', navEvents: 'Events', navPlan: 'My plan', navAbout: 'Sources & metrics',
      heroTitle: 'Explore local resources anywhere in Puerto Rico.',
      heroLead: 'Food, health care, housing, jobs and more, in the north, south, east and west of the island.', stPlaces: 'places', stTowns: 'towns', stTopics: 'topics', stLabel: 'What this site covers',
      searchLabel: 'Search resources', searchPh: 'Try “food pantry” or “tutoring”', searchBtn: 'Search', popular: 'Popular:',
      popularTerms: ['food', 'doctor', 'rent help', 'jobs'],
      notSure: 'Not sure what to search for?', startFinder: 'Answer 4 quick questions',
      urgentTitle: 'Need help right now?', u911: 'Emergency', u988: 'Mental health crisis: call or text.', uPoison: 'Poison Control Center', details: 'Details', urgentSrc: 'These three numbers are real and verified with official sources.',
      browseNeed: 'Browse by need', browseTown: 'Browse by town', mapCaption: 'Schematic map, not to scale. Gold dots mark the Punta Borinquen and Punta Higüero lighthouses.',
      thisWeek: 'This week', allEvents: 'See all events', demo: 'Demo', verified: 'Verified',
      n1: '1 resource', nMany: '{n} resources',
      dirTitle: 'Resource directory', dirLead: '', clearSearch: 'Clear',
      filters: 'Filters', clearAll: 'Clear all filters', town: 'Region', allTowns: 'All of Puerto Rico', need: 'Need', options: 'Options',
      oOpen: 'Open now', oFree: 'Free only', oWalk: 'No appointment needed', oEnglish: 'English spoken', oWheel: 'Wheelchair accessible',
      sortBy: 'Sort by', sRel: 'Best match', sAz: 'Name (A to Z)', sOpen: 'Open now first',
      results1: '1 result', resultsN: '{n} results', resultsFor: ' for “{q}”', removeFilter: 'Remove filter: {x}',
      emptyTitle: 'No resources match these filters.', emptyBody: 'Remove a filter or try a broader word.', didYouMean: 'Did you mean',
      openNow: 'Open now', closedNow: 'Closed', closesAt: 'until {t}', opensAt: 'opens {d} at {t}', open247: '24 hours, every day', today: 'today', tomorrow: 'tomorrow', closedDay: 'Closed',
      free: 'Free', low: 'Low cost', appt: 'Appointment needed', walk: 'Walk-ins welcome', island: 'All of Puerto Rico',
      save: 'Save', saved: 'Saved', savedToast: 'Saved to your plan.', removedToast: 'Removed from your plan.',
      back: 'Back', copyDetails: 'Copy phone and address', copied: 'Copied to clipboard.', copyFail: 'Copying is blocked here. Select the text to copy it.',
      demoNotice: 'This organization is fictional, created to demonstrate the website. Do not call or visit.',
      verifiedNotice: 'This is a real public service, checked against the official sources below on November 8, 2026.',
      aboutThis: 'About this resource', services: 'Services', who: 'Who can go', bring: 'What to bring', bringHint: 'Check items off as you pack. The list is just for you.', nothing: 'Nothing required.',
      sourcesFor: 'Sources for this listing', hours: 'Hours', contact: 'Contact', location: 'Location', phone: 'Phone', website: 'Website', languages: 'Languages', access: 'Accessibility', related: 'Related resources',
      lEs: 'Spanish', lEn: 'English', lAsl: 'Sign language (video relay)', aWheel: 'Wheelchair accessible', aPark: 'Parking on site', aTransit: 'Near public transit', aPhone: 'Phone service', aChat: 'Online chat',
      days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], dshort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      finderTitle: 'Let’s find the right place for you', finderLead: 'Answer four short questions. We will show the places that fit you best, and why.',
      stepOf: 'Step {n} of 4', q1: 'What are you looking for?', h1: 'Choose all that apply.', q2: 'What part of Puerto Rico are you in?', h2: 'Places in your region come first.', q3: 'Does any of this describe your household?', h3: 'Optional. Helps us find programs made for you.', q4: 'What matters most?', h4: 'Optional.',
      anyTown: 'Anywhere in Puerto Rico', next: 'Next', seeMatches: 'See my matches', needOne: 'Choose at least one need to continue.',
      matches: 'Your matches', matchN: '{n} resources match. Best fits first.', noMatch: 'Nothing matches every answer. Go back and choose another town or fewer priorities.', why: 'Why it fits',
      rNeed: 'Helps with {x}', rTown: 'In {x}', rIsland: 'Serves all of Puerto Rico', rAud: 'Made for {x}', rFree: 'Free', rWalk: 'No appointment', rEnglish: 'English spoken', rWheel: 'Wheelchair accessible', rWeekend: 'Evening or weekend hours',
      pFree: 'Free services', pWalk: 'No appointment needed', pEnglish: 'Staff who speak English', pWheel: 'Wheelchair access', pWeekend: 'Evenings or weekends',
      saveAll: 'Save all to my plan', savedAll: 'All matches saved to your plan.', startOver: 'Start over', crisis: 'If you or someone you know is in crisis, call or text 988 at any time.',
      eventsTitle: 'Community events', eventsLead: 'Markets and community gatherings that repeat every week or month. Tap a region to see only its events.',
      next14: 'Pick a day', allDates: 'Show all dates', evAll: 'Next 30 days', evOn: 'Events on {d}', ev1: '1 date', evN: '{n} event dates', noEvents: 'No events match. Choose another town or day.', showMore: 'Show {n} more',
      backEvents: 'Back to events', when: 'When', where: 'Where', host: 'Hosted by', registration: 'Registration', regYes: 'Required', regNo: 'Not needed', nextDates: 'Next dates', alsoOn: 'More dates', pricesVary: 'Prices vary', todoTitle: 'What you can do there', whenWhere: 'When and where', regLineNo: 'No sign-up needed', regLineYes: 'Sign-up required',
      planTitle: 'My plan', planLead: 'Places and events you saved, with your own notes. Copy the list to share it with family.',
      planEmpty: 'Your plan is empty.', planEmptyBody: 'Save resources and events to keep them in one place.', copyPlan: 'Share or send plan', sharePlanHint: 'Send this list to your phone, or to someone you are helping.', sendTitle: 'Or send it:', sendText: 'Text message', sendEmail: 'Email', callForHours: 'Call for hours', clearPlan: 'Clear plan', clearAgain: 'Are you sure?',
      clearQ: 'Remove everything from your plan?', clearYes: 'Yes, clear it', clearNo: 'Keep my plan', cleared: 'Your plan was cleared.', remove: 'Remove', note: 'Note', notePh: 'For example: call Monday morning', kRes: 'Resource', kEv: 'Event', planHeader: 'My Lighthouse plan',
      aboutTitle: 'Sources and success metrics', aboutLead: 'A free, bilingual guide to 238 real places that serve people in all 78 towns of Puerto Rico.', a11yShort: 'Made for everyone: large, easy-to-read text, an AA button for even bigger text, Spanish and English, and it works on phones, tablets and computers.',
      tData: 'Our data', tSources: 'Sources', tMetrics: 'Success metrics', srcShort: 'Every place on this site comes from one of these.', srcAllX: 'Show all {n} sources', srcFewer: 'Show fewer', goalsTitle: 'How we will know it works', goalsLead: 'Our goals when we test the site with real people.', checkedTitle: 'What we have checked so far', checkedLead: 'Results from tests we already ran.', tSuggest: 'Suggest a resource',
      whyName: 'Why a lighthouse', whyNameBody: 'Lighthouses all around Puerto Rico, from Punta Borinquen and Punta Higüero in the west to Cabo Rojo in the south and Las Cabezas de San Juan in the east, guide boats along the coast. This site does the same for people exploring their community’s resources. In Spanish, it is called Faro de Puerto Rico.',
      dataTitle: 'How our data works', data1: 'Every place and event on this site is real. We list 238 organizations and public services across all 78 municipalities, and 17 community events that repeat every week or month. Each one links to the sources we used, and places with a known address have an Open in Google Maps button.',
      data2: 'Listings were checked against government and other reliable sources between November 8 and November 24, 2026. Where only a secondary source was found, the source list says so. Phone numbers and hours can change, so please call before you go. The 911, 988 and Poison Control numbers on the home page are verified.', data3: 'We claim no partnerships with any organization and cite no impact statistics.',
      a11yTitle: 'Accessibility', a11yBody: 'We target WCAG 2.2 Level AA: real buttons and labels, full keyboard use, 44-pixel touch targets, text contrast of at least 4.5:1, and status written in words, never color alone. Body text uses Atkinson Hyperlegible, designed by the Braille Institute for readers with low vision. The AA button enlarges all text.',
      sourcesIntro: 'Every listing and fact on this site comes from one of these sources. Secondary sources are marked so you know to confirm them by phone.', accessed: 'Accessed November 8, 2026.',
      mProposed: 'Proposed indicators', mNotYet: 'Not measured with users yet', mInd: 'Indicator', mWhat: 'How we will measure it', mTarget: 'Target',
      mMeasured: 'Measured during development', mMeasuredNote: 'Automated checks on this version, plus earlier tests on our first prototype', mTodo: 'Still to do: screen reader testing, real phones and tablets, Safari and Firefox, and usability tests with residents.',
      suggestLead: 'Know an organization that should be listed? For now, suggestions stay on this screen and are not sent anywhere.',
      sOrg: 'Organization name', sDesc: 'What do they offer?', choose: 'Choose one', sSubmit: 'Save suggestion', sErr1: 'Fix 1 problem:', sErrN: 'Fix {n} problems:',
      eOrg: 'Enter the organization name.', eTown: 'Choose a town.', eDesc: 'Describe what they offer in at least 20 characters.',
      sThanks: 'Suggestion saved. In a live version, a volunteer would verify it before it appears in the directory.',
      footer: 'A student project for the FBLA 2026–2027 Website Design event. Listings checked November 24, 2026. Call before you go.', footerEmergency: 'In an emergency, call 911.'
    };
    const es = {
      mapTitle: 'Encuentre lugares en el mapa', mapLead: 'Toque una región para acercar y luego un pueblo para ver sus lugares.', mapNone: 'Toque un marcador en el mapa para ver los lugares de ese pueblo.', mapPlaces: '{n} lugares en {t}', mapPlace1: '1 lugar en {t}', mapIsland: 'Además, {n} servicios que cubren todo Puerto Rico', mapNote: 'Mapa simplificado: los límites de los pueblos son aproximados. Cada lugar tiene un botón para abrir Google Maps.', mapPinAria: '{t}: {n} lugares. Ver la lista.', mapClose: 'Cerrar lista', regTitle: 'Regiones de Puerto Rico', regPrompt: 'Toque una región en el mapa o elija una aquí para acercar. Luego puede arrastrar el mapa para explorar.', regLead: '{n} lugares en esta área. Toque un pueblo en el mapa o abajo.', regLead1: '1 lugar en esta área. Toque un pueblo en el mapa o abajo.', areaLabel: '{r} · Área {i} de {n}', areaPrev: 'Área anterior', areaNext: 'Área siguiente', areaTownsTitle: 'Pueblos en esta área ({n})', mapEmptyT: 'Todavía no tenemos lugares en {t}.', regTownsN: '{n} pueblos', regTownsTitle: 'Los {n} pueblos de esta región', regExamples: 'Lugares de ejemplo', exampleTag: 'Ejemplo', exampleNote: 'Ejemplos inventados que muestran cómo se verá esta región. Pronto añadiremos lugares reales.', regWest: 'Tenemos {n} lugares reales en Aguada, Aguadilla, Isabela y Rincón, y {m} servicios para todo Puerto Rico.', regZoom: 'Acercar para verlos', regBack: 'Elegir otra región', rgN: 'Norte', rgS: 'Sur', rgE: 'Este', rgW: 'Oeste', mapAll: 'Ver todo', mapNearBtn: 'Acercar a nuestros 4 pueblos', mapRegionText: 'Nuestros 4 pueblos: {n} lugares. Toque para acercar', mapRegionAria: 'Acercar a Aguada, Aguadilla, Isabela y Rincón',
      moreTopics: 'Ver los 10 temas', fewerTopics: 'Ver menos temas', searching: 'Buscando…', noPhone: 'No hay un teléfono público. Vea las fuentes abajo.', tryWords: 'Pruebe una de estas:', tryTerms: ['comida', 'médico', 'vivienda', 'empleo'], evSources: 'De dónde viene esta información', evStarts: 'comienza a las {t}', emptyEvBody: 'Pruebe otro pueblo o vea todos los pueblos.', seeAllTowns: 'Ver todos los pueblos', planEmptyHint: 'Consejo: presione Guardar en cualquier lugar o evento.',
      reachTitle: 'Cómo comunicarse', offerTitle: 'Qué ofrecen', costTitle: 'Costo', directions: 'Cómo llegar', addrTitle: 'Dirección', callX: 'Llamar al {x}', hoursCall: 'No está publicado. Llame antes de ir.', sourceWord: 'Fuente:', checkedWhen: 'Verificado en noviembre de 2026.', visitsTitle: 'Visitas', apptAsk: 'Llame para preguntar', keyInfo: 'Teléfono, dirección y horario', callLabel: 'Llamar', visitLabel: 'Visitar', exampleAddr: 'Esta es una dirección inventada de ejemplo.', copyHint: 'Copia el nombre, teléfono, dirección y horario para pegarlos en un mensaje de texto o correo.', copyOk: 'Copiado', copyManual: 'Aquí no se permite copiar. Seleccione el texto de abajo y cópielo.', copyWorking: 'Copiando…', copyTextLabel: 'Detalles para copiar', close: 'Cerrar', demoCopyNote: 'Solo un ejemplo, no es un lugar real', copyFooter: 'Encontrado en Faro de Puerto Rico', brandName: 'Faro de Puerto Rico',
      whatTitle: '¿Qué es este sitio?', what1: 'Faro de Puerto Rico ayuda a las personas de todo Puerto Rico a explorar recursos locales, como comida, un médico, un lugar donde quedarse o un empleo. Es gratis.', what2: 'No necesita una cuenta, y nada de lo que escribe se envía a ningún lugar.', whatListTitle: 'Esto es todo lo que necesita saber:',
      whatSteps: ['Busque o conteste 4 preguntas rápidas', 'Abra un lugar para llamar o ver cómo llegar', 'Guárdelo en Mi plan'],
      helpLines: 'Líneas de ayuda:', emergencyShort: 'Emergencias', crisisShort: 'Línea de crisis, llame o envíe texto', poisonShort: 'Control de Envenenamiento',
      howTitle: 'Cómo funciona', step1: 'Busque lo que necesita', step2: 'Vea el teléfono, horario y mapa', step3: 'Guárdelo en su plan',
      orTopic: 'O elija un tema', showIn: 'Ver lugares en:', clearSearchLong: 'Borrar búsqueda', backSearch: 'Volver a buscar',
      realBadge: 'Real', maps: 'Abrir en Google Maps', mapsShort: 'Mapa', mapsAria: 'Abrir {x} en Google Maps (se abre en otra pestaña)', callHours: 'Horario no publicado', callHoursDetail: 'llame antes de ir', hoursUnknown: 'El horario no está publicado. Llame antes de ir.', askCall: 'Pregunte al llamar', oReal: 'Solo lugares reales', rReal: 'Lugar real, verificado con una fuente oficial',
      realTitle: 'Lugares reales que puede visitar', realLead: 'Verificados con fuentes oficiales el 8 de noviembre de 2026. Llame antes de ir: los horarios y servicios pueden cambiar.', seeAllReal: 'Ver los {n} lugares reales', realNotice: 'Los detalles provienen de las fuentes indicadas abajo, verificadas en noviembre de 2026. Llame antes de ir para confirmar el horario y los servicios.',
      demoBanner: 'Proyecto estudiantil para FBLA. Los lugares marcados Demo son ejemplos inventados.', demoLink: 'Cómo funcionan nuestros datos',
      homeAria: 'Faro de Puerto Rico, inicio', mainNav: 'Principal', footerNav: 'Proyecto', textAria: 'Texto más grande', langAria: 'Switch language to English', langBtn: 'English',
      navHome: 'Inicio', navDir: 'Explorar', navFinder: 'Conteste 4 preguntas rápidas', navEvents: 'Eventos', navPlan: 'Mi plan', navAbout: 'Fuentes y métricas',
      heroTitle: 'Explore recursos locales en todo Puerto Rico.',
      heroLead: 'Alimentos, salud, vivienda, empleo y más, en el norte, sur, este y oeste de la isla.', stPlaces: 'lugares', stTowns: 'pueblos', stTopics: 'temas', stLabel: 'Lo que cubre este sitio',
      searchLabel: 'Buscar recursos', searchPh: 'Pruebe “despensa” o “tutorías”', searchBtn: 'Buscar', popular: 'Populares:',
      popularTerms: ['comida', 'médico', 'renta', 'empleo'],
      notSure: '¿No sabe qué buscar?', startFinder: 'Conteste 4 preguntas rápidas',
      urgentTitle: '¿Necesita ayuda ahora?', u911: 'Emergencias', u988: 'Crisis de salud mental: llame o envíe un texto.', uPoison: 'Centro de Control de Envenenamiento', details: 'Detalles', urgentSrc: 'Estos tres números son reales y se verificaron con fuentes oficiales.',
      browseNeed: 'Buscar por necesidad', browseTown: 'Buscar por pueblo', mapCaption: 'Mapa esquemático, no a escala. Los puntos dorados marcan los faros de Punta Borinquen y Punta Higüero.',
      thisWeek: 'Esta semana', allEvents: 'Ver todos los eventos', demo: 'Demo', verified: 'Verificado',
      n1: '1 recurso', nMany: '{n} recursos',
      dirTitle: 'Directorio de recursos', dirLead: 'Los resultados cambian mientras escribe o cambia un filtro.', clearSearch: 'Borrar',
      filters: 'Filtros', clearAll: 'Borrar todos los filtros', town: 'Región', allTowns: 'Todo Puerto Rico', need: 'Necesidad', options: 'Opciones',
      oOpen: 'Abierto ahora', oFree: 'Solo gratuitos', oWalk: 'Sin cita previa', oEnglish: 'Se habla inglés', oWheel: 'Accesible en silla de ruedas',
      sortBy: 'Ordenar por', sRel: 'Más relevante', sAz: 'Nombre (A a Z)', sOpen: 'Abiertos primero',
      results1: '1 resultado', resultsN: '{n} resultados', resultsFor: ' para “{q}”', removeFilter: 'Quitar filtro: {x}',
      emptyTitle: 'Ningún recurso coincide con estos filtros.', emptyBody: 'Quite un filtro o use una palabra más general.', didYouMean: 'Quiso decir',
      openNow: 'Abierto', closedNow: 'Cerrado', closesAt: 'hasta las {t}', opensAt: 'abre {d} a las {t}', open247: '24 horas, todos los días', today: 'hoy', tomorrow: 'mañana', closedDay: 'Cerrado',
      free: 'Gratis', low: 'Bajo costo', appt: 'Requiere cita', walk: 'Sin cita previa', island: 'Todo Puerto Rico',
      save: 'Guardar', saved: 'Guardado', savedToast: 'Guardado en su plan.', removedToast: 'Se quitó de su plan.',
      back: 'Volver', copyDetails: 'Copiar teléfono y dirección', copied: 'Copiado al portapapeles.', copyFail: 'Aquí no se permite copiar. Seleccione el texto para copiarlo.',
      demoNotice: 'Esta organización es ficticia, creada para demostrar el sitio. No llame ni la visite.',
      verifiedNotice: 'Este es un servicio público real, verificado con las fuentes oficiales de abajo el 8 de noviembre de 2026.',
      aboutThis: 'Sobre este recurso', services: 'Servicios', who: 'Quién puede ir', bring: 'Qué traer', bringHint: 'Marque lo que ya tiene listo. La lista es solo para usted.', nothing: 'No se requiere nada.',
      sourcesFor: 'Fuentes de este recurso', hours: 'Horario', contact: 'Contacto', location: 'Ubicación', phone: 'Teléfono', website: 'Sitio web', languages: 'Idiomas', access: 'Accesibilidad', related: 'Recursos relacionados',
      lEs: 'Español', lEn: 'Inglés', lAsl: 'Lenguaje de señas (videollamada)', aWheel: 'Accesible en silla de ruedas', aPark: 'Estacionamiento', aTransit: 'Cerca de transporte público', aPhone: 'Servicio por teléfono', aChat: 'Chat en línea',
      days: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], dshort: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
      finderTitle: 'Busquemos el lugar correcto para usted', finderLead: 'Conteste cuatro preguntas cortas. Le mostraremos los lugares que mejor le sirven y por qué.',
      stepOf: 'Paso {n} de 4', q1: '¿Qué está buscando?', h1: 'Elija todas las que apliquen.', q2: '¿En qué parte de Puerto Rico está?', h2: 'Primero verá los lugares de su región.', q3: '¿Alguna de estas opciones describe su hogar?', h3: 'Opcional. Nos ayuda a encontrar programas para usted.', q4: '¿Qué es lo más importante?', h4: 'Opcional.',
      anyTown: 'Cualquier lugar de Puerto Rico', next: 'Siguiente', seeMatches: 'Ver mis resultados', needOne: 'Elija al menos una necesidad para continuar.',
      matches: 'Sus resultados', matchN: '{n} recursos coinciden. Los más adecuados primero.', noMatch: 'Nada coincide con todas sus respuestas. Regrese y elija otro pueblo o menos prioridades.', why: 'Por qué coincide',
      rNeed: 'Ayuda con {x}', rTown: 'En {x}', rIsland: 'Sirve a todo Puerto Rico', rAud: 'Pensado para {x}', rFree: 'Gratis', rWalk: 'Sin cita', rEnglish: 'Se habla inglés', rWheel: 'Accesible en silla de ruedas', rWeekend: 'Horario nocturno o de fin de semana',
      pFree: 'Servicios gratuitos', pWalk: 'Sin cita previa', pEnglish: 'Personal que hable inglés', pWheel: 'Acceso para silla de ruedas', pWeekend: 'Noches o fines de semana',
      saveAll: 'Guardar todos en mi plan', savedAll: 'Todos los resultados se guardaron en su plan.', startOver: 'Empezar de nuevo', crisis: 'Si usted o alguien que conoce está en crisis, llame o envíe un texto al 988 a cualquier hora.',
      eventsTitle: 'Eventos comunitarios', eventsLead: 'Mercados y actividades comunitarias que se repiten cada semana o cada mes. Toque una región para ver solo sus eventos.',
      next14: 'Elija un día', allDates: 'Ver todas las fechas', evAll: 'Próximos 30 días', evOn: 'Eventos del {d}', ev1: '1 fecha', evN: '{n} fechas', noEvents: 'Ningún evento coincide. Elija otro pueblo u otro día.', showMore: 'Ver {n} más',
      backEvents: 'Volver a eventos', when: 'Cuándo', where: 'Dónde', host: 'Organiza', registration: 'Inscripción', regYes: 'Requerida', regNo: 'No es necesaria', nextDates: 'Próximas fechas', alsoOn: 'Otras fechas', pricesVary: 'Precios varían', todoTitle: 'Qué puede hacer allí', whenWhere: 'Cuándo y dónde', regLineNo: 'No hay que inscribirse', regLineYes: 'Hay que inscribirse',
      planTitle: 'Mi plan', planLead: 'Los lugares y eventos que guardó, con sus propias notas. Copie la lista para compartirla con su familia.',
      planEmpty: 'Su plan está vacío.', planEmptyBody: 'Guarde recursos y eventos para tenerlos en un solo lugar.', copyPlan: 'Compartir o enviar el plan', sharePlanHint: 'Envíe esta lista a su teléfono o a alguien a quien esté ayudando.', sendTitle: 'O envíelo:', sendText: 'Mensaje de texto', sendEmail: 'Correo', callForHours: 'Llame para el horario', clearPlan: 'Borrar el plan', clearAgain: '¿Está seguro?',
      clearQ: '¿Quitar todo de su plan?', clearYes: 'Sí, borrarlo', clearNo: 'Conservar mi plan', cleared: 'Se borró su plan.', remove: 'Quitar', note: 'Nota', notePh: 'Por ejemplo: llamar el lunes en la mañana', kRes: 'Recurso', kEv: 'Evento', planHeader: 'Mi plan de Faro',
      aboutTitle: 'Fuentes y métricas de éxito', aboutLead: 'Una guía gratuita y bilingüe de 238 lugares reales que sirven a las personas en los 78 pueblos de Puerto Rico.', a11yShort: 'Hecho para todos: letra grande y fácil de leer, un botón AA para agrandarla aún más, español e inglés, y funciona en teléfonos, tabletas y computadoras.',
      tData: 'Nuestros datos', tSources: 'Fuentes', tMetrics: 'Métricas de éxito', srcShort: 'Cada lugar de este sitio viene de una de estas fuentes.', srcAllX: 'Ver las {n} fuentes', srcFewer: 'Ver menos', goalsTitle: 'Cómo sabremos que funciona', goalsLead: 'Nuestras metas al probar el sitio con personas reales.', checkedTitle: 'Lo que ya comprobamos', checkedLead: 'Resultados de pruebas que ya hicimos.', tSuggest: 'Sugerir un recurso',
      whyName: 'Por qué “Faro”', whyNameBody: 'Los faros de todo Puerto Rico, desde Punta Borinquen y Punta Higüero en el oeste hasta Cabo Rojo en el sur y Las Cabezas de San Juan en el este, guían a los barcos por la costa. Este sitio hace lo mismo con las personas que exploran los recursos de su comunidad.',
      dataTitle: 'Cómo funcionan nuestros datos', data1: 'Todos los lugares y eventos de este sitio son reales. Incluimos 238 organizaciones y servicios públicos en los 78 municipios, y 17 actividades comunitarias que se repiten cada semana o cada mes. Cada uno enlaza a las fuentes que usamos, y los lugares con dirección conocida tienen un botón para abrir Google Maps.',
      data2: 'Los recursos se verificaron con fuentes gubernamentales y otras fuentes confiables entre el 8 y el 24 de noviembre de 2026. Cuando solo encontramos una fuente secundaria, la lista de fuentes lo indica. Los teléfonos y horarios pueden cambiar, así que llame antes de ir. Los números del 911, 988 y del Centro de Control de Envenenamiento están verificados.', data3: 'No afirmamos tener alianzas con ninguna organización ni citamos estadísticas de impacto.',
      a11yTitle: 'Accesibilidad', a11yBody: 'Nuestra meta es WCAG 2.2 nivel AA: botones y etiquetas reales, uso completo con teclado, objetivos táctiles de 44 píxeles, contraste de texto de al menos 4.5:1 y estados escritos en palabras, nunca solo con color. El texto usa Atkinson Hyperlegible, creada por el Braille Institute para personas con baja visión. El botón AA agranda todo el texto.',
      sourcesIntro: 'Cada recurso y dato de este sitio proviene de una de estas fuentes. Las fuentes secundarias están marcadas para que las confirme por teléfono.', accessed: 'Consultado el 8 de noviembre de 2026.',
      mProposed: 'Indicadores propuestos', mNotYet: 'Aún no medidos con usuarios', mInd: 'Indicador', mWhat: 'Cómo lo mediremos', mTarget: 'Meta',
      mMeasured: 'Medido durante el desarrollo', mMeasuredNote: 'Pruebas automáticas de esta versión, más pruebas anteriores de nuestro primer prototipo', mTodo: 'Pendiente: prueba con lector de pantalla, teléfonos y tabletas reales, Safari y Firefox, y pruebas de usabilidad con residentes.',
      suggestLead: '¿Conoce una organización que debería aparecer aquí? Por ahora, las sugerencias se quedan en esta pantalla y no se envían a ningún lugar.',
      sOrg: 'Nombre de la organización', sDesc: '¿Qué ofrecen?', choose: 'Elija uno', sSubmit: 'Guardar sugerencia', sErr1: 'Corrija 1 problema:', sErrN: 'Corrija {n} problemas:',
      eOrg: 'Escriba el nombre de la organización.', eTown: 'Elija un pueblo.', eDesc: 'Describa lo que ofrecen en al menos 20 caracteres.',
      sThanks: 'Sugerencia guardada. En una versión real, un voluntario la verificaría antes de publicarla en el directorio.',
      footer: 'Un proyecto estudiantil para el evento de Diseño de Sitios Web de FBLA 2026–2027. Recursos verificados el 24 de noviembre de 2026. Llame antes de ir.', footerEmergency: 'En una emergencia, llame al 911.'
    };
    return this.state.lang === 'es' ? es : en;
  }

  /* ---------- helpers ---------- */
  L(o) { return o ? (o[this.state.lang] || o.en) : ''; }
  fmt(s, v) { return String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m)); }
  now() { const d = new Date(Date.now() - 4 * 3600 * 1000); return { dow: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes(), y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate() }; }
  toMin(h) { const p = h.split(':'); return +p[0] * 60 + +p[1]; }
  time(h) {
    const es = this.state.lang === 'es'; const mm = this.toMin(h); const hh = Math.floor(mm / 60) % 24; const m = mm % 60;
    return (hh % 12 === 0 ? 12 : hh % 12) + ':' + (m < 10 ? '0' : '') + m + ' ' + (hh < 12 ? (es ? 'a. m.' : 'AM') : (es ? 'p. m.' : 'PM'));
  }
  is247(H) { if (!H) return false; for (let d = 0; d < 7; d++) { const r = H[d]; if (!(r.length === 1 && r[0][0] === '00:00' && r[0][1] === '24:00')) return false; } return true; }
  status(H) {
    const s = this.S(), n = this.now();
    if (!H) return { open: false, unknown: true, word: s.callHours, detail: s.callHoursDetail };
    if (this.is247(H)) return { open: true, word: s.openNow, detail: s.open247 };
    for (const r of H[n.dow]) if (n.min >= this.toMin(r[0]) && n.min < this.toMin(r[1])) return { open: true, word: s.openNow, detail: this.fmt(s.closesAt, { t: this.time(r[1]) }) };
    for (let a = 0; a < 8; a++) {
      const dow = (n.dow + a) % 7;
      for (const r of H[dow]) {
        if (a === 0 && this.toMin(r[0]) <= n.min) continue;
        const dl = a === 0 ? s.today : a === 1 ? s.tomorrow : (this.state.lang === 'es' ? 'el ' : '') + s.days[dow];
        return { open: false, word: s.closedNow, detail: this.fmt(s.opensAt, { d: dl, t: this.time(r[0]) }) };
      }
    }
    return { open: false, word: s.closedNow, detail: '' };
  }
  evening(H) {
    if (!H) return false;
    if (this.is247(H) || H[0].length || H[6].length) return true;
    for (let d = 1; d <= 5; d++) for (const r of H[d]) if (this.toMin(r[1]) > 17 * 60 + 30) return true;
    return false;
  }
  regOf(id) { if (id === 'islandwide') return 'all'; const m = {"aguadilla": "west", "isabela": "west", "aguada": "west", "rincon": "west", "moca": "west", "sansebastian": "west", "anasco": "west", "lasmarias": "west", "mayaguez": "west", "maricao": "west", "hormigueros": "west", "sangerman": "west", "caborojo": "west", "sabanagrande": "west", "lajas": "west", "quebradillas": "north", "camuy": "north", "hatillo": "north", "arecibo": "north", "lares": "north", "utuado": "north", "barceloneta": "north", "florida": "north", "ciales": "north", "manati": "north", "morovis": "north", "vegabaja": "north", "vegaalta": "north", "dorado": "north", "corozal": "north", "naranjito": "north", "toaalta": "north", "toabaja": "north", "bayamon": "north", "catano": "north", "guaynabo": "north", "sanjuan": "north", "trujilloalto": "north", "carolina": "north", "adjuntas": "south", "jayuya": "south", "penuelas": "south", "guayanilla": "south", "yauco": "south", "guanica": "south", "ponce": "south", "juanadiaz": "south", "villalba": "south", "orocovis": "south", "barranquitas": "south", "comerio": "south", "aibonito": "south", "coamo": "south", "santaisabel": "south", "salinas": "south", "cayey": "south", "guayama": "south", "arroyo": "south", "patillas": "south", "aguasbuenas": "east", "caguas": "east", "cidra": "east", "canovanas": "east", "loiza": "east", "riogrande": "east", "luquillo": "east", "fajardo": "east", "ceiba": "east", "naguabo": "east", "humacao": "east", "laspiedras": "east", "juncos": "east", "gurabo": "east", "sanlorenzo": "east", "yabucoa": "east", "maunabo": "east", "vieques": "east", "culebra": "east"}; return m[id] || ''; }
  regions() { const s = this.S(); return [{ id: 'north', name: s.rgN }, { id: 'south', name: s.rgS }, { id: 'east', name: s.rgE }, { id: 'west', name: s.rgW }]; }
  townName(id) { const rg = this.regions().filter((x) => x.id === id)[0]; if (rg) return rg.name; if (id === 'islandwide') return this.S().island; const t = this.D().towns.filter((x) => x.id === id)[0]; return t ? t.name : ''; }
  catColor(id) { return { food: '#A84213', health: '#A8284A', housing: '#6E5210', education: '#2A57A6', jobs: '#5447A6', family: '#972658', seniors: '#246A5D', legal: '#4A5866', transport: '#0C6382', emergency: '#A54A16' }[id]; }
  catTint(id) { return { food: '#FBEDE6', health: '#FBEAEE', housing: '#F6F0E2', education: '#EAF0FA', jobs: '#EFEDFA', family: '#FAEAF1', seniors: '#E7F3F0', legal: '#EDF0F3', transport: '#E5F2F7', emergency: '#FBEFE6' }[id]; }
  icon(id) {
    return {
      food: 'M4 11h16a8 8 0 0 1-16 0Z M8.5 7.5c0-1.5 1-2 1-3.5 M12 7.5c0-1.5 1-2 1-3.5 M15.5 7.5c0-1.5 1-2 1-3.5',
      health: 'M20.4 8.8A4.8 4.8 0 0 0 12 5.6a4.8 4.8 0 0 0-8.4 3.2C3.6 14.3 12 20 12 20s8.4-5.7 8.4-11.2Z M6.5 12h3l1.5-2.5 2 4.5 1.5-2h3',
      housing: 'M3 11.5 12 4l9 7.5 M5.5 10v10h13V10 M10 20v-5.5h4V20',
      education: 'M3 6.5 12 3l9 3.5-9 3.5Z M7 8.5V14c0 1.7 2.2 3 5 3s5-1.3 5-3V8.5 M21 6.5v6',
      jobs: 'M3.5 8h17v11.5h-17Z M8.5 8V5.5h7V8 M3.5 13h17 M11 13v2h2v-2',
      family: 'M8.5 10.5a2.75 2.75 0 1 0 0-5.5 2.75 2.75 0 0 0 0 5.5Z M16.5 11a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5Z M3 20c0-3.2 2.4-5.8 5.5-5.8S14 16.8 14 20 M14.2 15c.7-.5 1.4-.7 2.3-.7 2.5 0 4.5 2.1 4.5 5.2',
      seniors: 'M10 6.5a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5Z M10 8.5 8 14.5l3 2.5.5 4.5 M8 14.5 6 21 M11 9.5l3.5 2.5 M17 11.5V21 M17 11.5c0-1 1.5-1 1.5 0',
      legal: 'M12 3.5V20 M5 7h14 M7.5 7 4.5 13.5a3 3 0 0 0 6 0Z M16.5 7l-3 6.5a3 3 0 0 0 6 0Z M8 20.5h8',
      transport: 'M4.5 5.5h15a1 1 0 0 1 1 1V16h-17V6.5a1 1 0 0 1 1-1Z M3.5 11h17 M7.5 19.5a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5Z M16.5 19.5a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5Z',
      emergency: 'M12 3 19.5 6v5.6c0 4.4-3.1 8.1-7.5 9.4-4.4-1.3-7.5-5-7.5-9.4V6Z M12 8.5v6 M9 11.5h6'
    }[id];
  }
  badge(r) { const s = this.S(); if (r.real) return { text: s.realBadge, style: 'color: #1B6B3F; background: #EEF7F1; border: 1px solid #1B6B3F' }; return r.verified ? { text: s.verified, style: 'color: #1B6B3F; background: #EEF7F1; border: 1px solid #1B6B3F' } : { text: s.demo, style: 'color: #8E2C5A; background: #FBF1F5; border: 1px dashed #8E2C5A' }; }
  saveLook(on) { const s = this.S(); return on ? { saveLabel: s.saved, saveBorder: '#1B6B3F', saveBg: '#EEF7F1', saveFg: '#1B6B3F', saved: 'true' } : { saveLabel: s.save, saveBorder: '#C9D6D4', saveBg: '#FFFFFF', saveFg: '#10262E', saved: 'false' }; }
  say(msg) { this.setState({ toast: msg }); clearTimeout(this._t); this._t = setTimeout(() => this.setState({ toast: '' }), 3000); }
  go(route, id) {
    if (route === 'directory') { route = 'home'; }
    if (route === 'finder') { route = 'home'; this.setState({ questions: true, fd: { step: 0, needs: [], town: '', aud: [], prefs: [], err: false } }); }
    this.setState({ route: route, id: id || null, confirming: false, copyBox: null }); this.toTop(); }
  toTop() { setTimeout(() => {
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { try { window.scrollTo(0, 0); } catch (e2) { /* ignore */ } }
    try { let el = this._root ? this._root.parentElement : null; while (el) { const cs = getComputedStyle(el); if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight) { try { el.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { el.scrollTop = 0; } } el = el.parentElement; } } catch (e) { /* ignore */ }
  }, 0); }
  toggleSave(kind, id) {
    const p = { r: this.state.plan.r.slice(), e: this.state.plan.e.slice() }; const list = p[kind]; const i = list.indexOf(id); const s = this.S();
    if (i > -1) { list.splice(i, 1); this.say(s.removedToast); } else { list.push(id); this.say(s.savedToast); }
    this.setState({ plan: p });
  }
  copyLegacy(text) {
    let ok = false;
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.left = '0'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      ok = !!document.execCommand('copy'); document.body.removeChild(ta);
    } catch (e) { ok = false; }
    return ok;
  }
  copyShow(text) {
    const done = (ok) => this.setState({ copyBox: { text: text, ok: ok } });
    const fade = () => { clearTimeout(this._cpt); this._cpt = setTimeout(() => { if (this.state.copyBox && this.state.copyBox.ok === true) this.setState({ copyBox: null }); }, 2500); };
    if (this.copyLegacy(text)) { done(true); fade(); return; }
    this.setState({ copyBox: { text: text, ok: null } });
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => { done(true); fade(); }, () => done(false));
      else done(false);
    } catch (e) { done(false); }
  }
  copy(text) {
    const s = this.S();
    if (this.copyLegacy(text)) { this.say(s.copied); return; }
    try { navigator.clipboard.writeText(text).then(() => this.say(s.copied), () => this.say(s.copyFail)); } catch (e) { this.say(s.copyFail); }
  }
  setF(patch) { this.setState({ f: Object.assign({}, this.state.f, patch) }); }

  /* ---------- search ---------- */
  tokens(q) {
    const STOP = 'a an and the of for to in on at near me my i need help with find get el la los las un una de del y o para con en por mi necesito ayuda buscar busco que al lo como cerca'.split(' ');
    return this.D().norm(q).split(/\s+/).filter((w) => w.length > 1 && STOP.indexOf(w) === -1);
  }
  stem(w) { if (w.length > 4 && /es$/.test(w)) return w.slice(0, -2); if (w.length > 3 && /s$/.test(w)) return w.slice(0, -1); return w; }
  wm(text, tok, s) { const p = ' ' + text + ' '; if (p.indexOf(' ' + tok + ' ') > -1 || p.indexOf(' ' + s + ' ') > -1 || p.indexOf(' ' + s + 's ') > -1 || p.indexOf(' ' + s + 'es ') > -1) return 1; return p.indexOf(' ' + s) > -1 ? 0.5 : 0; }
  score(r, toks) {
    if (!toks.length) return 1;
    const D = this.D(), TW = { aguada: 1, aguadilla: 1, isabela: 1, rincon: 1 };
    let score = 0, matched = 0;
    toks.forEach((tok) => {
      if (TW[tok]) { if (r.town === tok) { matched++; score += 4; } else if (r.town === 'islandwide') matched++; return; }
      const s = this.stem(tok); let hit = 0;
      const tag = this.wm(r._tags, tok, s);
      hit += 6 * this.wm(r._name, tok, s);
      hit += tag ? 4 * tag : 2 * this.wm(r._hay, tok, s);
      const syn = D.syn[r.cat] || [];
      for (let i = 0; i < syn.length; i++) if (this.stem(D.norm(syn[i]).trim()) === s) { hit += 3; break; }
      if (hit) matched++;
      score += hit;
    });
    return matched ? score * (matched / toks.length) : 0;
  }
  lev(a, b) { if (Math.abs(a.length - b.length) > 2) return 9; let prev = []; for (let j = 0; j <= b.length; j++) prev[j] = j; for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; } return prev[b.length]; }
  suggest(q) {
    const V = this.D().vocab; let changed = false;
    const out = this.tokens(q).map((t) => { if (V.indexOf(t) > -1 || t.length < 4) return t; let best = null, bd = 3; V.forEach((w) => { const d = this.lev(t, w); if (d < bd) { bd = d; best = w; } }); if (best && bd <= 2) { changed = true; return best; } return t; });
    return changed ? out.join(' ') : null;
  }
  filtered() {
    const f = this.state.f, toks = this.tokens(f.q), list = [];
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
  }

  /* ---------- events ---------- */
  ymd(dt) { const m = dt.getUTCMonth() + 1, d = dt.getUTCDate(); return dt.getUTCFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d; }
  occ(rule, days) {
    const n = this.now(), start = Date.UTC(n.y, n.m, n.d), out = [];
    for (let i = 0; i < days; i++) {
      const dt = new Date(start + i * 86400000);
      if (dt.getUTCDay() !== rule.dow) continue;
      if (rule.type === 'weekly') { out.push(dt); continue; }
      const dom = dt.getUTCDate(), nth = Math.ceil(dom / 7), dim = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
      const ns = Array.isArray(rule.nth) ? rule.nth : [rule.nth];
      if (ns.some((k) => (k > 0 && nth === k) || (k === -1 && dom + 7 > dim))) out.push(dt);
    }
    return out;
  }
  dfmt(dt, opts) { try { return dt.toLocaleDateString(this.state.lang === 'es' ? 'es-PR' : 'en-US', Object.assign({ timeZone: 'UTC' }, opts)); } catch (e) { return this.ymd(dt); } }
  allOcc(days) {
    const list = [];
    this.D().ev.forEach((e) => this.occ(e.rule, days).forEach((dt) => list.push({ e: e, dt: dt, key: this.ymd(dt) })));
    list.sort((a, b) => (a.key === b.key ? this.toMin(a.e.start) - this.toMin(b.e.start) : (a.key < b.key ? -1 : 1)));
    return list;
  }
  evRow(o, i) {
    const e = o.e, sv = this.saveLook(this.state.plan.e.indexOf(e.id) > -1);
    return Object.assign({
      mon: this.dfmt(o.dt, { month: 'short' }).replace('.', ''), day: o.dt.getUTCDate(), title: this.L(e.title), desc: this.L(e.desc).split(/(?<=[.!?])\s+/)[0],
      when: this.dfmt(o.dt, { weekday: 'long' }) + ', ' + (e.end ? this.time(e.start) + ' – ' + this.time(e.end) : this.fmt(this.S().evStarts, { t: this.time(e.start) })), town: this.townName(e.town),
      catName: this.L(this.D().catById[e.cat].name), catColor: this.catColor(e.cat), border: i ? '1px solid #DCE5E3' : '0',
      open: () => this.go('event', e.id), toggleSave: () => this.toggleSave('e', e.id)
    }, sv);
  }

  /* ---------- render ---------- */
  renderVals() {
    const D = this.D(), s = this.S(), st = this.state, f = st.f, lang = st.lang;
    if (!this._rootRef) this._rootRef = (el) => { this._root = el; };
    try { const snap = JSON.stringify({ plan: st.plan, notes: st.notes, bring: st.bring }); if (snap !== this._planSnap) { if (this._planSnap !== undefined) window.localStorage.setItem('prl-plan-v1', snap); this._planSnap = snap; } } catch (e) { /* storage blocked */ }
    const count = (n) => (n === 1 ? s.n1 : this.fmt(s.nMany, { n: n }));
    const route = st.route;
    const planCount = st.plan.r.length + st.plan.e.length;
    const navDefs = [['home', s.navDir], ['events', s.navEvents], ['plan', s.navPlan], ['about', s.navAbout]];
    const activeNav = route === 'detail' ? 'home' : route === 'event' ? 'events' : route;
    const activeIdx = navDefs.findIndex((n) => n[0] === activeNav);
    const barIdx = (st.navHover !== null && st.navHover !== undefined) ? st.navHover : activeIdx;
    const NW = (this.state.lang === 'es' ? [69, 67, 60, 158] : [63, 57, 66, 151]).map((w, i) => w + 44 + (i === 2 && planCount > 0 ? 26 : 0));
    const nav = navDefs.map((n, ni) => ({ w: NW[ni] + 'px',
      hover: () => { if (this.state.navHover !== ni) this.setState({ navHover: ni }); },
      label: n[1], go: () => { if (n[0] === 'home') this.setState({ searched: false, questions: false, homeQ: '' }); this.go(n[0]); }, current: activeNav === n[0] ? 'page' : undefined,
      bar: activeNav === n[0] ? '#F0A81C' : 'transparent', color: activeNav === n[0] ? '#0B6475' : '#10262E',
      hasCount: n[0] === 'plan' && planCount > 0, count: planCount
    }));

    const out = {
      rootRef: this._rootRef,
      brandEs: this.state.lang === 'es', brandEn: this.state.lang !== 'es', heroStats: [{ n: String(D.res.length), l: s.stPlaces }, { n: String(D.towns.filter((x) => x.id !== 'islandwide').length), l: s.stTowns }, { n: String(D.cats.length), l: s.stTopics }],
      navBarX: NW.slice(0, Math.max(0, barIdx)).reduce((a, b) => a + b, 0) + 12, navBarW: NW[Math.max(0, barIdx)] - 24, navBarOpacity: barIdx >= 0 ? '1' : '0', navLeave: () => { if (this.state.navHover !== null) this.setState({ navHover: null }); },
      howSteps: [[s.step1, 'M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z M15.5 15.5 21 21'], [s.step2, 'M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z'], [s.step3, 'M6.5 3.5h11V21L12 17l-5.5 4Z']].map((x, i) => ({ n: i + 1, text: x[0], icon: x[1] })),
      whatSteps: s.whatSteps.map((x, i) => ({ n: i + 1, text: x })),
      hasCopyBox: !!st.copyBox, copyFailed: !!(st.copyBox && st.copyBox.ok === false), copyText: st.copyBox ? st.copyBox.text : '', noop: () => {}, selectAll: (ev) => { try { ev.target.select(); } catch (e) { /* ignore */ } }, shareSms: 'sms:?&body=' + encodeURIComponent(st.copyBox ? st.copyBox.text : ''), shareWa: 'https://wa.me/?text=' + encodeURIComponent(st.copyBox ? st.copyBox.text : ''), shareMail: 'mailto:?subject=' + encodeURIComponent(this.S().planHeader) + '&body=' + encodeURIComponent(st.copyBox ? st.copyBox.text : ''), closeCopy: () => this.setState({ copyBox: null }),
      copyMsg: !st.copyBox ? '' : st.copyBox.ok === true ? s.copyOk : st.copyBox.ok === false ? s.copyManual : s.copyWorking,
      copyMsgColor: st.copyBox && st.copyBox.ok === false ? '#3E545C' : '#1B6B3F',
      s: s, lang: lang, nav: nav, zoom: st.big ? '1.15' : '1', big: st.big ? 'true' : 'false', bigBg: st.big ? '#FDF4E1' : '#FFFFFF',
      toggleBig: () => this.setState({ big: !st.big }),
      toggleLang: () => this.setState({ lang: lang === 'es' ? 'en' : 'es' }),
      goHome: () => this.go('home'), goDirectory: () => this.go('directory'), goFinder: () => this.go('finder'), goEvents: () => this.go('events'),
      goCrisis: () => this.go('detail', 'linea-pas'), goAboutData: () => { this.setState({ tab: 'sources' }); this.go('about'); },
      isHome: route === 'home', isDir: route === 'directory', isDetail: route === 'detail', isFinder: route === 'finder', isEvents: route === 'events', isEvent: route === 'event', isPlan: route === 'plan', isAbout: route === 'about',
      hasToast: !!st.toast, toast: st.toast, towns: this.regions(),
      footerLinks: [[s.navDir, () => this.go('directory')], [s.navEvents, () => this.go('events')], [s.tSources, () => { this.setState({ tab: 'sources' }); this.go('about'); }], [s.tMetrics, () => { this.setState({ tab: 'metrics' }); this.go('about'); }]].map((x) => ({ label: x[0], go: x[1] }))
    };

    /* home */
    const busy = () => { clearTimeout(this._lt); this._lt = setTimeout(() => this.setState({ loading: false }), 380); };
    const searchTo = (q) => { this.setState({ f: Object.assign({}, f, { q: q, cats: [], town: '' }), homeQ: q, searched: true, questions: false, route: 'home', loading: true }); busy(); };
    out.showHero = !st.questions; out.homeIdle = !st.searched && !st.questions; out.homeResults = !!st.searched && !st.questions; out.homeQuestions = !!st.questions;
    out.heroPad = '56px 24px 48px';
    out.startQuestions = () => { this.setState({ questions: true, fd: { step: 0, needs: [], town: '', aud: [], prefs: [], err: false } }); this.toTop(); };
    out.backToSearch = () => this.setState({ questions: false });
    out.clearSearch = () => this.setState({ searched: false, homeQ: '', loading: false, f: Object.assign({}, f, { q: '', cats: [], town: '' }) });
    out.homeQ = st.homeQ;
    const readVal = (e) => { try { if (e && e.target && typeof e.target.value === 'string') return e.target.value; if (e && e.currentTarget && typeof e.currentTarget.value === 'string') return e.currentTarget.value; } catch (err) { /* ignore */ } return null; };
    out.onHomeQ = (e) => { const v = readVal(e); if (v !== null) this.setState({ homeQ: v }); };
    out.submitHome = () => { searchTo(String(this.state.homeQ || '').trim()); };
    out.homeKey = (e) => { try { if (e && e.key === 'Enter') { if (e.preventDefault) e.preventDefault(); const v = readVal(e); searchTo(String(v !== null ? v : (this.state.homeQ || '')).trim()); } } catch (err) { searchTo(String(this.state.homeQ || '').trim()); } };
    out.popular = s.popularTerms.map((p) => ({ label: p, go: () => searchTo(p) }));
    const catOrder = ['food', 'health', 'housing', 'jobs', 'seniors', 'emergency', 'education', 'family', 'legal', 'transport'];
    const catItem = (c, ci) => ({ anim: st.catsClosing && ci >= 6 ? 'fx-unpop' : 'fx-pop', delay: (st.catsClosing ? (9 - ci) * 0.06 : (ci >= 6 ? 0.12 + (ci - 6) * 0.07 : ci * 0.05)).toFixed(2) + 's', name: this.L(c.name), blurb: this.L(c.blurb), count: count(D.res.filter((r) => r.cat === c.id).length), icon: this.icon(c.id), color: this.catColor(c.id), tint: this.catTint(c.id), go: () => { this.setState({ f: Object.assign({}, f, { q: '', cats: [c.id], town: '' }), searched: true, homeQ: '', loading: true }); busy(); } });
    out.homeCats = catOrder.slice(0, 6).map((id, ci) => catItem(D.catById[id], ci));
    out.homeCatsMore = st.catsOpen ? catOrder.slice(6).map((id, ci) => catItem(D.catById[id], ci + 6)) : [];
    out.catsOpen = st.catsOpen ? 'true' : 'false'; out.catsLabel = st.catsOpen ? s.fewerTopics : s.moreTopics; out.toggleCats = () => { clearTimeout(this._ct); if (!st.catsOpen) { this.setState({ catsOpen: true, catsClosing: false, catsAnim: true }); this._ct = setTimeout(() => this.setState({ catsAnim: false }), 520); return; } if (st.catsClosing) return; this.setState({ catsClosing: true, catsAnim: true }); this._ct = setTimeout(() => this.setState({ catsOpen: false, catsClosing: false, catsAnim: false }), 520); };
    out.catsRows = st.catsOpen && !st.catsClosing ? '1fr' : '0fr'; out.catsOverflow = st.catsOpen && !st.catsAnim ? 'visible' : 'hidden';
    {
      const MUNI = {"aguadilla": ["Aguadilla", "west"], "isabela": ["Isabela", "west"], "aguada": ["Aguada", "west"], "rincon": ["Rincón", "west"], "moca": ["Moca", "west"], "sansebastian": ["San Sebastián", "west"], "anasco": ["Añasco", "west"], "lasmarias": ["Las Marías", "west"], "mayaguez": ["Mayagüez", "west"], "maricao": ["Maricao", "west"], "hormigueros": ["Hormigueros", "west"], "sangerman": ["San Germán", "west"], "caborojo": ["Cabo Rojo", "west"], "sabanagrande": ["Sabana Grande", "west"], "lajas": ["Lajas", "west"], "quebradillas": ["Quebradillas", "north"], "camuy": ["Camuy", "north"], "hatillo": ["Hatillo", "north"], "arecibo": ["Arecibo", "north"], "lares": ["Lares", "north"], "utuado": ["Utuado", "north"], "barceloneta": ["Barceloneta", "north"], "florida": ["Florida", "north"], "ciales": ["Ciales", "north"], "manati": ["Manatí", "north"], "morovis": ["Morovis", "north"], "vegabaja": ["Vega Baja", "north"], "vegaalta": ["Vega Alta", "north"], "dorado": ["Dorado", "north"], "corozal": ["Corozal", "north"], "naranjito": ["Naranjito", "north"], "toaalta": ["Toa Alta", "north"], "toabaja": ["Toa Baja", "north"], "bayamon": ["Bayamón", "north"], "catano": ["Cataño", "north"], "guaynabo": ["Guaynabo", "north"], "sanjuan": ["San Juan", "north"], "trujilloalto": ["Trujillo Alto", "north"], "carolina": ["Carolina", "north"], "adjuntas": ["Adjuntas", "south"], "jayuya": ["Jayuya", "south"], "penuelas": ["Peñuelas", "south"], "guayanilla": ["Guayanilla", "south"], "yauco": ["Yauco", "south"], "guanica": ["Guánica", "south"], "ponce": ["Ponce", "south"], "juanadiaz": ["Juana Díaz", "south"], "villalba": ["Villalba", "south"], "orocovis": ["Orocovis", "south"], "barranquitas": ["Barranquitas", "south"], "comerio": ["Comerío", "south"], "aibonito": ["Aibonito", "south"], "coamo": ["Coamo", "south"], "santaisabel": ["Santa Isabel", "south"], "salinas": ["Salinas", "south"], "cayey": ["Cayey", "south"], "guayama": ["Guayama", "south"], "arroyo": ["Arroyo", "south"], "patillas": ["Patillas", "south"], "aguasbuenas": ["Aguas Buenas", "east"], "caguas": ["Caguas", "east"], "cidra": ["Cidra", "east"], "canovanas": ["Canóvanas", "east"], "loiza": ["Loíza", "east"], "riogrande": ["Río Grande", "east"], "luquillo": ["Luquillo", "east"], "fajardo": ["Fajardo", "east"], "ceiba": ["Ceiba", "east"], "naguabo": ["Naguabo", "east"], "humacao": ["Humacao", "east"], "laspiedras": ["Las Piedras", "east"], "juncos": ["Juncos", "east"], "gurabo": ["Gurabo", "east"], "sanlorenzo": ["San Lorenzo", "east"], "yabucoa": ["Yabucoa", "east"], "maunabo": ["Maunabo", "east"], "vieques": ["Vieques", "east"], "culebra": ["Culebra", "east"]};
      const SHAPE = {"aguadilla": "79.8,86.3 87.0,69.3 81.0,37.8 141.0,27.7 144.2,27.8 140.0,76.3 93.4,93.6", "isabela": "199.6,103.3 167.0,110.9 140.0,76.3 144.2,27.8 162.0,28.3 196.5,32.8", "aguada": "67.5,156.9 48.1,112.7 51.6,111.5 54.0,110.2 75.0,97.6 79.8,86.3 93.4,93.6 103.3,139.9", "rincon": "58.2,171.8 48.0,157.5 30.0,144.9 18.0,122.9 48.1,112.7 67.5,156.9", "moca": "103.3,139.9 93.4,93.6 140.0,76.3 167.0,110.9 145.6,155.5", "sansebastian": "215.3,175.7 149.8,168.8 145.6,155.5 167.0,110.9 199.6,103.3 228.6,112.1 243.3,129.7", "anasco": "73.0,208.4 66.0,182.7 58.2,171.8 67.5,156.9 103.3,139.9 145.6,155.5 149.8,168.8 142.9,192.2", "lasmarias": "158.5,240.6 142.9,192.2 149.8,168.8 215.3,175.7 228.9,214.6 162.5,242.2", "mayaguez": "70.1,245.5 78.0,226.8 73.0,208.4 142.9,192.2 158.5,240.6 146.2,248.9", "maricao": "240.1,275.6 184.6,275.6 162.5,242.2 228.9,214.6 266.3,236.2 267.0,248.5", "hormigueros": "57.2,276.0 70.1,245.5 146.2,248.9 118.1,304.6", "sangerman": "124.9,319.7 118.1,304.6 146.2,248.9 158.5,240.6 162.5,242.2 184.6,275.6 176.2,326.6", "caborojo": "82.1,393.8 66.0,396.9 54.0,359.1 72.0,327.6 54.0,283.5 57.2,276.0 118.1,304.6 124.9,319.7", "sabanagrande": "188.8,341.3 176.2,326.6 184.6,275.6 240.1,275.6 234.2,326.2", "lajas": "185.7,384.3 132.0,384.3 82.1,393.8 124.9,319.7 176.2,326.6 188.8,341.3", "quebradillas": "210.0,34.6 256.7,40.7 228.6,112.1 199.6,103.3 196.5,32.8", "camuy": "256.7,40.7 258.0,40.9 292.9,43.0 276.8,135.0 243.3,129.7 228.6,112.1", "hatillo": "292.9,43.0 312.0,44.1 339.6,45.9 335.4,138.9 308.4,153.3 276.8,135.0", "arecibo": "339.6,45.9 360.0,47.2 398.3,45.2 411.5,90.2 389.7,147.2 335.4,138.9", "lares": "266.3,236.2 228.9,214.6 215.3,175.7 243.3,129.7 276.8,135.0 308.4,153.3 303.3,196.0", "utuado": "303.3,196.0 308.4,153.3 335.4,138.9 389.7,147.2 409.2,169.0 376.4,241.0", "barceloneta": "398.3,45.2 420.0,44.1 462.0,47.2 482.6,45.0 464.5,100.3 411.5,90.2", "florida": "409.2,169.0 389.7,147.2 411.5,90.2 464.5,100.3 480.2,128.7 439.2,172.5", "ciales": "439.2,172.5 480.2,128.7 501.4,129.4 524.0,183.4 489.7,220.8 478.9,221.5", "manati": "482.6,45.0 516.9,41.4 525.3,113.5 501.4,129.4 480.2,128.7 464.5,100.3", "morovis": "524.0,183.4 501.4,129.4 525.3,113.5 549.0,117.6 560.0,128.1 566.6,181.4", "vegabaja": "516.9,41.4 522.0,40.9 579.8,50.0 582.2,67.9 549.0,117.6 525.3,113.5", "vegaalta": "560.0,128.1 549.0,117.6 582.2,67.9 611.0,100.7 602.7,121.8", "dorado": "579.8,50.0 582.0,50.4 641.9,58.9 633.1,95.5 611.0,100.7 582.2,67.9", "corozal": "566.6,181.4 560.0,128.1 602.7,121.8 615.4,146.0 594.4,188.8 578.8,189.8", "naranjito": "594.4,188.8 615.4,146.0 655.9,143.2 673.0,164.5 666.5,182.3 612.5,199.5", "toaalta": "655.9,143.2 615.4,146.0 602.7,121.8 611.0,100.7 633.1,95.5 657.7,111.8", "toabaja": "641.9,58.9 648.0,59.8 675.6,58.4 683.5,96.0 657.7,111.8 633.1,95.5", "bayamon": "673.0,164.5 655.9,143.2 657.7,111.8 683.5,96.0 701.7,102.1 695.8,158.3", "catano": "675.6,58.4 708.0,56.7 737.0,61.8 714.4,99.5 701.7,102.1 683.5,96.0", "guaynabo": "695.8,158.3 701.7,102.1 714.4,99.5 746.1,129.7 740.8,165.5 738.8,166.5", "sanjuan": "737.0,61.8 762.0,66.2 781.3,69.0 773.2,107.9 746.1,129.7 714.4,99.5", "trujilloalto": "740.8,165.5 746.1,129.7 773.2,107.9 811.5,144.4 811.5,156.8 764.4,172.6", "carolina": "781.3,69.0 811.4,73.2 832.4,113.4 811.5,144.4 773.2,107.9", "adjuntas": "267.0,248.5 266.3,236.2 303.3,196.0 376.4,241.0 381.8,266.0 313.6,286.7 302.1,283.7", "jayuya": "384.1,268.1 381.8,266.0 376.4,241.0 409.2,169.0 439.2,172.5 478.9,221.5 443.6,275.4", "penuelas": "375.5,362.0 348.0,359.1 335.6,359.9 313.6,286.7 381.8,266.0 384.1,268.1", "guayanilla": "335.6,359.9 300.0,362.2 279.3,370.4 267.2,345.4 302.1,283.7 313.6,286.7", "yauco": "234.2,326.2 240.1,275.6 267.0,248.5 302.1,283.7 267.2,345.4", "guanica": "279.3,370.4 252.0,381.2 198.0,384.3 185.7,384.3 188.8,341.3 234.2,326.2 267.2,345.4", "ponce": "445.5,367.3 408.0,365.4 375.5,362.0 384.1,268.1 443.6,275.4 445.5,278.6", "juanadiaz": "493.0,372.9 468.0,368.5 445.5,367.3 445.5,278.6 519.7,309.5 521.9,324.3", "villalba": "445.5,278.6 443.6,275.4 478.9,221.5 489.7,220.8 546.4,262.9 519.7,309.5", "orocovis": "489.7,220.8 524.0,183.4 566.6,181.4 578.8,189.8 553.9,261.0 546.4,262.9", "barranquitas": "553.9,261.0 578.8,189.8 594.4,188.8 612.5,199.5 626.4,239.1 577.3,270.2", "comerio": "626.4,239.1 612.5,199.5 666.5,182.3 679.5,214.2 643.8,248.3", "aibonito": "605.7,310.8 577.3,270.2 626.4,239.1 643.8,248.3 652.5,269.1 644.9,309.3", "coamo": "521.9,324.3 519.7,309.5 546.4,262.9 553.9,261.0 577.3,270.2 605.7,310.8 581.6,344.4", "santaisabel": "589.0,388.9 540.0,381.2 493.0,372.9 521.9,324.3 581.6,344.4", "salinas": "663.3,384.1 660.0,384.3 600.0,390.6 589.0,388.9 581.6,344.4 605.7,310.8 644.9,309.3 665.3,328.8", "cayey": "665.3,328.8 644.9,309.3 652.5,269.1 731.4,256.6 735.6,260.5 741.8,287.1 729.9,306.4", "guayama": "719.8,381.2 663.3,384.1 665.3,328.8 729.9,306.4 734.5,325.0", "arroyo": "780.8,374.7 780.0,374.8 720.0,381.2 719.8,381.2 734.5,325.0", "patillas": "794.7,372.5 780.8,374.7 734.5,325.0 729.9,306.4 741.8,287.1 808.3,304.8 810.2,320.9", "aguasbuenas": "679.5,214.2 666.5,182.3 673.0,164.5 695.8,158.3 738.8,166.5 719.6,232.2", "caguas": "735.6,260.5 731.4,256.6 719.6,232.2 738.8,166.5 740.8,165.5 764.4,172.6 785.5,224.9", "cidra": "652.5,269.1 643.8,248.3 679.5,214.2 719.6,232.2 731.4,256.6", "canovanas": "811.5,156.8 811.5,144.4 832.4,113.4 867.1,113.4 876.6,185.8 830.4,174.8", "loiza": "811.4,73.2 828.0,75.6 883.2,95.9 867.1,113.4 832.4,113.4", "riogrande": "883.2,95.9 888.0,97.6 922.5,103.7 922.5,166.9 878.9,186.8 877.1,186.2 876.6,185.8 867.1,113.4", "luquillo": "922.5,103.7 942.0,107.1 994.1,110.1 945.9,173.1 922.5,166.9", "fajardo": "994.1,110.1 996.0,110.2 1020.0,138.6 1003.9,178.0 950.8,178.0 945.9,173.1", "ceiba": "1003.9,178.0 1002.0,182.7 972.0,220.5 963.2,231.5 950.8,178.0", "naguabo": "963.2,231.5 945.4,254.0 896.7,232.0 878.9,186.8 922.5,166.9 945.9,173.1 950.8,178.0", "humacao": "945.4,254.0 942.0,258.3 912.0,308.7 899.8,319.3 860.4,283.9 896.7,232.0", "laspiedras": "824.9,248.4 877.1,186.2 878.9,186.8 896.7,232.0 860.4,283.9 834.5,282.1", "juncos": "796.7,225.4 830.4,174.8 876.6,185.8 877.1,186.2 824.9,248.4", "gurabo": "785.5,224.9 764.4,172.6 811.5,156.8 830.4,174.8 796.7,225.4", "sanlorenzo": "808.3,304.8 741.8,287.1 735.6,260.5 785.5,224.9 796.7,225.4 824.9,248.4 834.5,282.1", "yabucoa": "899.8,319.3 876.0,340.2 859.1,352.0 810.2,320.9 808.3,304.8 834.5,282.1 860.4,283.9", "maunabo": "859.1,352.0 840.0,365.4 794.7,372.5 810.2,320.9", "vieques": "1032.0,282.2 1068.0,259.6 1116.0,255.1 1164.0,258.3 1206.0,267.7 1221.0,282.2 1182.0,294.8 1122.0,299.2 1062.0,296.1", "culebra": "1179.0,156.2 1200.0,139.9 1227.0,141.7 1236.0,160.6 1212.0,170.1 1191.0,166.3"};
      const VIEWS = {"all": "translate(8.62px, 101.34px) scale(0.4647)", "west1": "translate(48.31px, -30.74px) scale(2.3130)", "west2": "translate(-14.49px, -166.42px) scale(1.9341)", "west3": "translate(-13.65px, -479.84px) scale(2.1328)", "north1": "translate(-186.63px, -19.21px) scale(1.6009)", "north2": "translate(-597.16px, -42.17px) scale(1.8462)", "north3": "translate(-1074.87px, -78.33px) scale(2.2311)", "north4": "translate(-1807.67px, -124.75px) scale(2.8322)", "south1": "translate(-204.27px, -313.60px) scale(1.7701)", "south2": "translate(-480.20px, -243.07px) scale(1.6351)", "south3": "translate(-646.10px, -260.90px) scale(1.6138)", "south4": "translate(-1221.94px, -507.75px) scale(2.1871)", "east1": "translate(-1329.67px, -294.65px) scale(2.1431)", "east2": "translate(-1894.31px, -111.58px) scale(2.3964)", "east3": "translate(-1157.88px, -237.19px) scale(1.6211)", "east4": "translate(-2071.54px, -259.16px) scale(2.0913)"};
      const AREAS = [["west1", "west", ["aguadilla", "isabela", "aguada", "rincon", "moca"]], ["west2", "west", ["sansebastian", "anasco", "lasmarias", "mayaguez", "maricao"]], ["west3", "west", ["hormigueros", "sangerman", "caborojo", "sabanagrande", "lajas"]], ["north1", "north", ["quebradillas", "camuy", "hatillo", "arecibo", "lares", "utuado"]], ["north2", "north", ["barceloneta", "florida", "manati", "ciales", "vegabaja", "morovis"]], ["north3", "north", ["vegaalta", "dorado", "corozal", "toaalta", "naranjito", "toabaja"]], ["north4", "north", ["bayamon", "catano", "guaynabo", "sanjuan", "trujilloalto", "carolina"]], ["south1", "south", ["guanica", "yauco", "guayanilla", "penuelas", "adjuntas"]], ["south2", "south", ["ponce", "jayuya", "juanadiaz", "villalba", "orocovis"]], ["south3", "south", ["coamo", "santaisabel", "barranquitas", "aibonito", "comerio"]], ["south4", "south", ["salinas", "cayey", "guayama", "arroyo", "patillas"]], ["east1", "east", ["aguasbuenas", "caguas", "cidra", "gurabo", "sanlorenzo", "juncos"]], ["east2", "east", ["loiza", "canovanas", "riogrande", "luquillo", "fajardo"]], ["east3", "east", ["ceiba", "naguabo", "laspiedras", "humacao", "yabucoa", "maunabo"]], ["east4", "east", ["vieques", "culebra"]]];
      const AREA_OF = {"aguadilla": "west1", "isabela": "west1", "aguada": "west1", "rincon": "west1", "moca": "west1", "sansebastian": "west2", "anasco": "west2", "lasmarias": "west2", "mayaguez": "west2", "maricao": "west2", "hormigueros": "west3", "sangerman": "west3", "caborojo": "west3", "sabanagrande": "west3", "lajas": "west3", "quebradillas": "north1", "camuy": "north1", "hatillo": "north1", "arecibo": "north1", "lares": "north1", "utuado": "north1", "barceloneta": "north2", "florida": "north2", "manati": "north2", "ciales": "north2", "vegabaja": "north2", "morovis": "north2", "vegaalta": "north3", "dorado": "north3", "corozal": "north3", "toaalta": "north3", "naranjito": "north3", "toabaja": "north3", "bayamon": "north4", "catano": "north4", "guaynabo": "north4", "sanjuan": "north4", "trujilloalto": "north4", "carolina": "north4", "guanica": "south1", "yauco": "south1", "guayanilla": "south1", "penuelas": "south1", "adjuntas": "south1", "ponce": "south2", "jayuya": "south2", "juanadiaz": "south2", "villalba": "south2", "orocovis": "south2", "coamo": "south3", "santaisabel": "south3", "barranquitas": "south3", "aibonito": "south3", "comerio": "south3", "salinas": "south4", "cayey": "south4", "guayama": "south4", "arroyo": "south4", "patillas": "south4", "aguasbuenas": "east1", "caguas": "east1", "cidra": "east1", "gurabo": "east1", "sanlorenzo": "east1", "juncos": "east1", "loiza": "east2", "canovanas": "east2", "riogrande": "east2", "luquillo": "east2", "fajardo": "east2", "ceiba": "east3", "naguabo": "east3", "laspiedras": "east3", "humacao": "east3", "yabucoa": "east3", "maunabo": "east3", "vieques": "east4", "culebra": "east4"};
      const VIEWN = {"all": [0.4647, 8.62, 101.34], "west1": [2.313, 48.31, -30.74], "west2": [1.9341, -14.49, -166.42], "west3": [2.1328, -13.65, -479.84], "north1": [1.6009, -186.63, -19.21], "north2": [1.8462, -597.16, -42.17], "north3": [2.2311, -1074.87, -78.33], "north4": [2.8322, -1807.67, -124.75], "south1": [1.7701, -204.27, -313.6], "south2": [1.6351, -480.2, -243.07], "south3": [1.6138, -646.1, -260.9], "south4": [2.1871, -1221.94, -507.75], "east1": [2.1431, -1329.67, -294.65], "east2": [2.3964, -1894.31, -111.58], "east3": [1.6211, -1157.88, -237.19], "east4": [2.0913, -2071.54, -259.16]};
      const AC = {"west1": [108.8, 99.8], "west2": [162.6, 189.5], "west3": [147.1, 318.8], "north1": [304.0, 136.9], "north2": [486.0, 131.2], "north3": [616.2, 124.8], "north4": [744.2, 114.7], "south1": [284.9, 290.1], "south2": [477.2, 271.0], "south3": [586.3, 285.6], "south4": [695.9, 323.6], "east1": [760.4, 230.8], "east2": [915.7, 130.0], "east3": [899.3, 269.7], "east4": [1134.0, 219.6]};
      const PINS = {"west1": [{"id": "aguadilla", "n": 16, "left": 51.23, "top": 29.23, "sz": 1.0}, {"id": "isabela", "n": 6, "left": 73.52, "top": 30.89, "sz": 1.0}, {"id": "aguada", "n": 3, "left": 38.31, "top": 67.63, "sz": 1.0}, {"id": "rincon", "n": 2, "left": 24.53, "top": 71.69, "sz": 0.8}, {"id": "moca", "n": 1, "left": 58.24, "top": 62.58, "sz": 1.0}], "west2": [{"id": "sansebastian", "n": 1, "left": 58.16, "top": 28.98, "sz": 1.0}, {"id": "anasco", "n": 1, "left": 30.61, "top": 45.63, "sz": 1.0}, {"id": "lasmarias", "n": 1, "left": 56.12, "top": 58.68, "sz": 1.0}, {"id": "mayaguez", "n": 15, "left": 38.23, "top": 70.4, "sz": 1.0}, {"id": "maricao", "n": 1, "left": 69.05, "top": 82.26, "sz": 1.0}], "west3": [{"id": "hormigueros", "n": 1, "left": 33.87, "top": 26.14, "sz": 1.0}, {"id": "sangerman", "n": 1, "left": 51.13, "top": 40.84, "sz": 1.0}, {"id": "caborojo", "n": 1, "left": 30.79, "top": 54.0, "sz": 1.0}, {"id": "sabanagrande", "n": 2, "left": 70.96, "top": 47.79, "sz": 0.9}, {"id": "lajas", "n": 1, "left": 47.77, "top": 72.62, "sz": 1.0}], "north1": [{"id": "quebradillas", "n": 1, "left": 28.28, "top": 22.34, "sz": 0.6}, {"id": "camuy", "n": 2, "left": 38.19, "top": 38.35, "sz": 1.0}, {"id": "hatillo", "n": 2, "left": 51.14, "top": 42.92, "sz": 1.0}, {"id": "arecibo", "n": 13, "left": 67.86, "top": 32.64, "sz": 1.0}, {"id": "lares", "n": 2, "left": 38.76, "top": 69.87, "sz": 1.0}, {"id": "utuado", "n": 3, "left": 64.9, "top": 71.85, "sz": 1.0}], "north2": [{"id": "barceloneta", "n": 2, "left": 35.99, "top": 25.23, "sz": 0.9}, {"id": "florida", "n": 1, "left": 31.98, "top": 52.59, "sz": 1.0}, {"id": "ciales", "n": 1, "left": 49.54, "top": 72.53, "sz": 1.0}, {"id": "manati", "n": 4, "left": 53.37, "top": 33.76, "sz": 1.0}, {"id": "morovis", "n": 2, "left": 65.79, "top": 59.0, "sz": 1.0}, {"id": "vegabaja", "n": 2, "left": 68.23, "top": 25.14, "sz": 0.9}], "north3": [{"id": "vegaalta", "n": 1, "left": 37.29, "top": 41.41, "sz": 1.0}, {"id": "dorado", "n": 1, "left": 51.08, "top": 26.89, "sz": 1.0}, {"id": "corozal", "n": 1, "left": 38.7, "top": 66.89, "sz": 1.0}, {"id": "naranjito", "n": 1, "left": 55.03, "top": 77.58, "sz": 1.0}, {"id": "toaalta", "n": 1, "left": 56.22, "top": 52.64, "sz": 1.0}, {"id": "toabaja", "n": 1, "left": 65.63, "top": 29.28, "sz": 1.0}], "north4": [{"id": "bayamon", "n": 9, "left": 18.42, "top": 63.06, "sz": 1.0}, {"id": "catano", "n": 3, "left": 29.69, "top": 28.29, "sz": 1.0}, {"id": "guaynabo", "n": 3, "left": 38.64, "top": 70.09, "sz": 1.0}, {"id": "sanjuan", "n": 21, "left": 51.74, "top": 36.45, "sz": 1.0}, {"id": "trujilloalto", "n": 1, "left": 63.97, "top": 71.88, "sz": 1.0}, {"id": "carolina", "n": 7, "left": 75.81, "top": 39.94, "sz": 1.0}], "south1": [{"id": "adjuntas", "n": 1, "left": 60.42, "top": 34.59, "sz": 1.0}, {"id": "penuelas", "n": 1, "left": 69.91, "top": 60.59, "sz": 1.0}, {"id": "guayanilla", "n": 1, "left": 55.21, "top": 74.47, "sz": 1.0}, {"id": "yauco", "n": 2, "left": 44.4, "top": 54.22, "sz": 1.0}, {"id": "guanica", "n": 1, "left": 34.08, "top": 83.18, "sz": 1.0}], "south2": [{"id": "jayuya", "n": 1, "left": 36.04, "top": 34.11, "sz": 1.0}, {"id": "ponce", "n": 13, "left": 32.15, "top": 74.38, "sz": 1.0}, {"id": "juanadiaz", "n": 3, "left": 49.69, "top": 75.96, "sz": 1.0}, {"id": "villalba", "n": 1, "left": 53.46, "top": 49.03, "sz": 1.0}, {"id": "orocovis", "n": 1, "left": 66.37, "top": 30.24, "sz": 1.0}], "south3": [{"id": "barranquitas", "n": 2, "left": 52.02, "top": 27.33, "sz": 0.8}, {"id": "comerio", "n": 1, "left": 65.17, "top": 24.19, "sz": 0.8}, {"id": "aibonito", "n": 2, "left": 59.73, "top": 50.01, "sz": 1.0}, {"id": "coamo", "n": 2, "left": 43.28, "top": 60.36, "sz": 1.0}, {"id": "santaisabel", "n": 1, "left": 35.68, "top": 80.49, "sz": 0.8}], "south4": [{"id": "salinas", "n": 1, "left": 24.62, "top": 67.68, "sz": 1.0}, {"id": "cayey", "n": 3, "left": 43.19, "top": 37.79, "sz": 1.0}, {"id": "guayama", "n": 7, "left": 49.81, "top": 69.39, "sz": 1.0}, {"id": "arroyo", "n": 1, "left": 66.51, "top": 73.83, "sz": 1.0}, {"id": "patillas", "n": 1, "left": 79.96, "top": 54.64, "sz": 1.0}], "east1": [{"id": "aguasbuenas", "n": 1, "left": 28.92, "top": 28.83, "sz": 1.0}, {"id": "caguas", "n": 9, "left": 46.8, "top": 42.05, "sz": 1.0}, {"id": "cidra", "n": 2, "left": 21.9, "top": 60.1, "sz": 1.0}, {"id": "juncos", "n": 2, "left": 77.78, "top": 36.34, "sz": 1.0}, {"id": "gurabo", "n": 1, "left": 62.04, "top": 30.38, "sz": 1.0}, {"id": "sanlorenzo", "n": 1, "left": 60.56, "top": 71.25, "sz": 1.0}], "east2": [{"id": "canovanas", "n": 1, "left": 21.4, "top": 61.06, "sz": 1.0}, {"id": "loiza", "n": 1, "left": 20.77, "top": 34.79, "sz": 0.9}, {"id": "riogrande", "n": 1, "left": 42.4, "top": 51.34, "sz": 1.0}, {"id": "luquillo", "n": 1, "left": 61.3, "top": 54.05, "sz": 1.0}, {"id": "fajardo", "n": 6, "left": 78.36, "top": 69.53, "sz": 1.0}], "east3": [{"id": "ceiba", "n": 1, "left": 68.93, "top": 21.54, "sz": 0.6}, {"id": "naguabo", "n": 1, "left": 56.26, "top": 27.27, "sz": 1.0}, {"id": "humacao", "n": 7, "left": 49.44, "top": 55.51, "sz": 1.0}, {"id": "laspiedras", "n": 1, "left": 37.32, "top": 42.33, "sz": 0.7}, {"id": "yabucoa", "n": 2, "left": 36.95, "top": 70.28, "sz": 1.0}, {"id": "maunabo", "n": 1, "left": 28.12, "top": 84.95, "sz": 0.7}], "east4": [{"id": "vieques", "n": 3, "left": 45.19, "top": 84.26, "sz": 1.0}, {"id": "culebra", "n": 2, "left": 75.62, "top": 18.65, "sz": 0.7}]};
      const EXM = {};
      const regs = ['north', 'south', 'east', 'west'];
      const regName = { north: s.rgN, south: s.rgS, east: s.rgE, west: s.rgW };
      const regBase = { north: '#DCEBE6', south: '#EFE6D3', east: '#DFE7F1', west: '#E7E0F3' };
      const area = st.mapArea || '', sel = st.mapTown || '';
      const ai = AREAS.findIndex((x) => x[0] === area), reg = ai > -1 ? AREAS[ai][1] : '';
      const zoomTo = (a, town) => { clearTimeout(this._zt); this.setState({ mapArea: a, mapTown: town || '', mapSettled: false, mapPan: { x: 0, y: 0 }, mapDrag: false, mapFocus: '', mapZ: 1, mapE: null }); this._zt = setTimeout(() => this.setState({ mapSettled: true }), 760); };
      const firstArea = (r) => AREAS.filter((x) => x[1] === r)[0][0];
      const inReg = (r) => AREAS.filter((x) => x[1] === r);
      const towns = (r) => Object.keys(MUNI).filter((id) => MUNI[id][1] === r);
      const realIn = (id) => D.res.filter((x) => x.town === id);
      const nIn = (id) => realIn(id).length + (EXM[id] || []).length;
      const pan = st.mapPan || { x: 0, y: 0 }, dragging = !!st.mapDrag;
      const vw = VIEWN[area || 'all'];
      const zm = area ? (st.mapZ || 1) : 1, E = (area && st.mapE) ? st.mapE : [vw[1], vw[2]], es = vw[0] * zm, wheeling = !!st.mapWheel;
      out.mapTransform = 'translate(' + (E[0] + pan.x).toFixed(2) + 'px, ' + (E[1] + pan.y).toFixed(2) + 'px) scale(' + es.toFixed(4) + ')';
      out.mapTrans = dragging ? 'none' : (wheeling ? 'transform .18s ease-out' : 'transform .7s cubic-bezier(.3,.7,.2,1)');
      const clampE = (ex, ey, sc) => { const cx = Math.max(20, Math.min(1230, (300 - ex) / sc)), cy = Math.max(30, Math.min(390, (200 - ey) / sc)); return [300 - cx * sc, 200 - cy * sc]; };
      this._onWheel = (e) => {
        if (!e || !e.currentTarget) return;
        const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY; if (!dy) return;
        const zin = dy < 0;
        if (!area && !zin) { try { e.preventDefault(); } catch (err) { /* ignore */ } return; }
        if (area && zin) { try { e.preventDefault(); } catch (err) { /* ignore */ } return; }
        try { e.preventDefault(); } catch (err) { /* ignore */ }
        const now = Date.now(); if (this._wheelLock && now < this._wheelLock) return;
        if (!this._wacc || now - this._wacc.t > 300) this._wacc = { v: 0, t: now }; this._wacc.t = now;
        const step = (!area && zin) || (area && !zin && zm <= 1.001);
        if (step) { this._wacc.v += Math.abs(dy); if (this._wacc.v < 50) return; this._wacc.v = 0; }
        let r = null; try { r = e.currentTarget.getBoundingClientRect(); } catch (err) { return; }
        const k = 600 / (r.width || 600), fx = (e.clientX - r.left) * k, fy = (e.clientY - r.top) * k;
        if (!area) {
          const wx = (fx - vw[1]) / vw[0], wy = (fy - vw[2]) / vw[0]; let best = AREAS[0][0], bd = 1e9;
          AREAS.forEach((x) => { const c = AC[x[0]], d = (c[0] - wx) * (c[0] - wx) + (c[1] - wy) * (c[1] - wy); if (d < bd) { bd = d; best = x[0]; } });
          this._wheelLock = now + 750; zoomTo(best); return;
        }
        const f = Math.max(0.8, Math.min(1.25, Math.exp(-dy * 0.0015)));
        let nz = zm * f;
        if (step) { this._wheelLock = now + 750; zoomTo(''); return; }
        nz = Math.max(1, Math.min(2.5, nz));
        let ne = nz === 1 ? [vw[1], vw[2]] : [fx + (nz / zm) * (E[0] - fx), fy + (nz / zm) * (E[1] - fy)];
        if (nz > 1) ne = clampE(ne[0], ne[1], vw[0] * nz);
        clearTimeout(this._wt); this._wt = setTimeout(() => this.setState({ mapWheel: false }), 260);
        this.setState({ mapZ: nz, mapE: nz === 1 ? null : ne, mapWheel: true });
      };
      if (!this._mapRef) this._mapRef = (el) => {
        if (this._mapEl === el) return;
        const h = this._wheelH || (this._wheelH = (ev) => { if (this._onWheel) this._onWheel(ev); });
        try { if (this._mapEl) this._mapEl.removeEventListener('wheel', h); } catch (err) { /* ignore */ }
        this._mapEl = el;
        try { if (el) el.addEventListener('wheel', h, { passive: false }); } catch (err) { /* ignore */ }
      };
      out.mapRef = this._mapRef;
      out.mapCursor = area ? (dragging ? 'grabbing' : 'grab') : 'default'; out.mapTouch = area ? 'none' : 'auto';
      const focus = st.mapFocus || area;
      const nearest = (px, py) => { const cx = (300 - E[0] - px) / es, cy = (200 - E[1] - py) / es; let best = area, bd = 1e9; AREAS.forEach((x) => { const c = AC[x[0]], d = (c[0] - cx) * (c[0] - cx) + (c[1] - cy) * (c[1] - cy); if (d < bd) { bd = d; best = x[0]; } }); return best; };
      out.mapDown = (e) => {
        if (!area) return;
        let w = 600; try { w = e.currentTarget.getBoundingClientRect().width || 600; } catch (err) { /* ignore */ }
        this._drag = { x: e.clientX, y: e.clientY, k: 600 / w, moved: false, base: pan, el: e.currentTarget, pid: e.pointerId };
      };
      out.mapMove = (e) => {
        const d = this._drag; if (!d) return;
        const dx = (e.clientX - d.x) * d.k, dy = (e.clientY - d.y) * d.k;
        if (!d.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
        if (!d.moved) {
          try { d.el.setPointerCapture(d.pid); } catch (err) { /* ignore */ }
          try {
            const mv = (ev) => out.mapMove(ev), up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); out.mapUp(); };
            window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
          } catch (err) { /* ignore */ }
        }
        d.moved = true; d.pan = { x: d.base.x + dx, y: d.base.y + dy };
        if (this._raf) return;
        const run = () => { this._raf = null; const p = this._drag && this._drag.pan; if (!p) return; this.setState({ mapPan: p, mapDrag: true, mapFocus: nearest(p.x, p.y) }); };
        try { this._raf = requestAnimationFrame(run); } catch (err) { run(); }
      };
      out.mapUp = () => {
        const d = this._drag; this._drag = null; if (!d || !d.moved) return;
        this._justDragged = true; setTimeout(() => { this._justDragged = false; }, 50);
        if (zm > 1.001) { this.setState({ mapE: clampE(E[0] + d.pan.x, E[1] + d.pan.y, es), mapPan: { x: 0, y: 0 }, mapDrag: false, mapFocus: '' }); return; }
        const to = nearest(d.pan.x, d.pan.y);
        if (to === area) this.setState({ mapPan: { x: 0, y: 0 }, mapDrag: false, mapFocus: '' });
        else { clearTimeout(this._zt); this.setState({ mapArea: to, mapTown: '', mapPan: { x: 0, y: 0 }, mapDrag: false, mapFocus: '', mapSettled: false }); this._zt = setTimeout(() => this.setState({ mapSettled: true }), 760); }
      };
      out.mapZoomed = !!area; out.mapLabDelay = st.mapSettled === false ? '.5s' : '0s';
      out.mapShowAll = () => zoomTo('');
      out.mapLab = { all: area ? '0' : '1' }; out.mapArea = {};
      const freg = focus ? AREAS.filter((x) => x[0] === focus)[0][1] : '';
      AREAS.forEach((x) => { out.mapLab[x[0]] = x[0] === focus ? '1' : '0'; out.mapArea[x[0]] = !area ? regBase[x[1]] : (x[0] === focus ? '#FFFFFF' : (x[1] === freg ? '#F1F4F3' : '#E3E8E6')); });
      if (ai > -1) {
        const list = inReg(reg), k = list.findIndex((x) => x[0] === area);
        out.mapAreaLabel = this.fmt(s.areaLabel, { r: regName[reg], i: k + 1, n: list.length });
      } else out.mapAreaLabel = '';
      out.mapPrev = () => zoomTo(AREAS[(ai - 1 + AREAS.length) % AREAS.length][0]);
      out.mapNext = () => zoomTo(AREAS[(ai + 1) % AREAS.length][0]);
      out.mapReg = {};
      regs.forEach((r) => {
        const on = reg === r;
        out.mapReg[r] = { name: regName[r], count: this.fmt(s.regTownsN, { n: towns(r).length }),
          stroke: !reg ? '#FFFFFF' : (on ? '#0B6475' : '#CBD5D2'), sw: !reg ? '1.2' : (on ? '1.6' : '1'), pe: 'auto', active: on ? 'true' : 'false' };
      });
      out.mapMuni = {};
      Object.keys(MUNI).forEach((id) => { const r = MUNI[id][1]; out.mapMuni[id] = () => { if (this._justDragged) return; if (!area) zoomTo(AREA_OF[id]); else if (area !== AREA_OF[id]) zoomTo(AREA_OF[id]); }; });
      out.mapSelPts = sel && SHAPE[sel] ? SHAPE[sel] : '0,0';
      out.mapPins = (!area || st.mapSettled === false || dragging || wheeling) ? [] : PINS[area].filter((p) => { const x = E[0] + zm * (p.left * 6 - vw[1]), y = E[1] + zm * (p.top * 4 - vw[2]); return x > 8 && x < 592 && y > 30 && y < 398; }).map((p, k) => {
        const on = sel === p.id, sz = p.sz;
        return { w: (48 * sz) + 'px', h: (58 * sz) + 'px', wn: 48 * sz, hn: 58 * sz, mt: (-55 * sz) + 'px', ml: (-24 * sz) + 'px', tt: (10 * sz) + 'px', fs: Math.round(17 * sz) + 'px', lh: (22 * sz) + 'px',
          left: ((E[0] + zm * (p.left * 6 - vw[1])) / 6).toFixed(3) + '%', top: ((E[1] + zm * (p.top * 4 - vw[2])) / 4).toFixed(3) + '%', n: nIn(p.id) || '', on: on ? 'true' : 'false', fill: on ? '#0B6475' : (nIn(p.id) ? '#F0A81C' : '#FFFFFF'), fg: on ? '#FFFFFF' : '#1B1300', delay: Math.min(k * 0.025, 0.4) + 's',
          aria: this.fmt(s.mapPinAria, { t: MUNI[p.id][0], n: nIn(p.id) }), pick: () => { if (this._justDragged) return; this.setState({ mapTown: on ? '' : p.id }); } };
      });
      out.regButtons = regs.map((r) => ({ name: regName[r], count: this.fmt(s.regTownsN, { n: towns(r).length }), pick: () => zoomTo(firstArea(r)) }));
      out.regNone = !area; out.regHas = !!area && !sel; out.mapHas = !!area && !!sel;
      const aTowns = ai > -1 ? AREAS[ai][2].slice() : [];
      const nPlaces = aTowns.reduce((a, id) => a + nIn(id), 0);
      out.rg = !area ? { name: '', lead: '', townsTitle: '', towns: [] } : {
        name: out.mapAreaLabel,
        lead: this.fmt(nPlaces === 1 ? s.regLead1 : s.regLead, { n: nPlaces }),
        townsTitle: this.fmt(s.areaTownsTitle, { n: aTowns.length }),
        towns: aTowns.sort((a, b) => MUNI[a][0].localeCompare(MUNI[b][0], 'es')).map((id) => { const has = nIn(id) > 0; return { name: MUNI[id][0], count: has ? String(nIn(id)) : '', hasCount: has, pick: () => this.setState({ mapTown: id }), bg: '#FFFFFF', fg: '#10262E', border: '#C9D6D4', weight: '700' }; })
      };
      const here = sel ? realIn(sel).sort((x, y) => this.L(D.catById[x.cat].name).localeCompare(this.L(D.catById[y.cat].name), lang) || this.L(x.name).localeCompare(this.L(y.name), lang)) : [];
      const exs = sel ? (EXM[sel] || []) : [];
      const tn = sel ? MUNI[sel][0] : '';
      out.mapHeading = sel ? this.fmt((here.length + exs.length) === 1 ? s.mapPlace1 : s.mapPlaces, { n: here.length + exs.length, t: tn }) : '';
      out.mapList = here.map((x) => ({ name: this.L(x.name), catName: this.L(D.catById[x.cat].name), icon: this.icon(x.cat), color: this.catColor(x.cat), tint: this.catTint(x.cat), open: () => this.go('detail', x.id) }));
      out.mapEx = exs.map((x) => ({ name: this.L(x.name), summary: this.L(x.summary), town: tn, catName: this.L(D.catById[x.cat].name), icon: this.icon(x.cat), color: this.catColor(x.cat), tint: this.catTint(x.cat) }));
      out.mapHasReal = here.length > 0; out.mapHasEx = exs.length > 0; out.mapEmpty = sel && !here.length && !exs.length;
      out.mapEmptyText = this.fmt(s.mapEmptyT, { t: tn });
      const islandN = D.res.filter((x) => x.town === 'islandwide').length;
      out.mapIslandText = this.fmt(s.mapIsland, { n: islandN });
      out.mapSeeAll = () => { this.setState({ f: Object.assign({}, f, { q: '', cats: [], town: reg || '' }), searched: true, homeQ: '', loading: true }); busy(); try { window.scrollTo(0, 0); } catch (e) { /* ignore */ } };
      out.mapClear = () => this.setState({ mapTown: '' });
    }
    out.tryList = s.tryTerms.map((w) => ({ label: w, go: () => searchTo(w) }));
    out.loading = !!st.loading; out.skeleton = [0, 1, 2].map((k) => ({ border: k ? '1px solid #DCE5E3' : '0' }));
    out.homeTowns = D.towns.map((t) => ({ name: t.name, count: count(D.res.filter((r) => r.town === t.id).length), go: () => { this.setState({ f: Object.assign({}, f, { q: '', cats: [], town: t.id }) }); this.go('directory'); } }));
    out.weekEvents = this.allOcc(7).slice(0, 4).map((o, i) => this.evRow(o, i));
    const realAll = D.res.filter((r) => r.real);
    const pickOrder = ['costa-salud-aguada', 'casa-peregrino', 'ajc-noroeste', 'migrant-health-isabela', 'servicios-legales-aguadilla', 'costa-salud-rincon'];
    out.realPlaces = pickOrder.map((id) => realAll.filter((r) => r.id === id)[0]).filter(Boolean).map((r) => ({ name: this.L(r.name), summary: this.L(r.summary), town: this.townName(r.town), catName: this.L(D.catById[r.cat].name), catColor: this.catColor(r.cat), icon: this.icon(r.cat), tint: this.catTint(r.cat), phone: r.phone, maps: r.maps, mapsAria: this.fmt(s.mapsAria, { x: this.L(r.name) }), open: () => this.go('detail', r.id) }));
    out.seeAllReal = this.fmt(s.seeAllReal, { n: realAll.length + 1 });
    out.goReal = () => { this.setState({ f: Object.assign({}, f, { q: '', cats: [], town: '', real: true }) }); this.go('directory'); };

    /* directory */
    const list = this.filtered();
    if (f.sort === 'relevance') list.sort((a, b) => (b.r.real ? 1 : 0) - (a.r.real ? 1 : 0));
    out.f = f; out.hasQ = !!f.q;
    out.onQ = (e) => this.setF({ q: e.target.value });
    out.clearQ = () => this.setF({ q: '' });
    out.clearAll = () => this.setState({ f: { q: '', cats: [], town: '', open: false, free: false, walkin: false, english: false, wheel: false, real: false, sort: f.sort } });
    const pill = (on) => ({ on: on ? 'true' : 'false', bg: on ? '#0B6475' : '#FFFFFF', fg: on ? '#FFFFFF' : '#10262E', border: on ? '#0B6475' : '#C9D6D4' });
    out.townBtns = [{ id: '', name: s.allTowns }].concat(this.regions()).map((t) => Object.assign({ label: t.name, pick: () => this.setF({ town: t.id }) }, pill(f.town === t.id)));
    out.catBoxes = D.cats.map((c) => ({ id: 'c-' + c.id, label: this.L(c.name), n: D.res.filter((r) => r.cat === c.id).length, checked: f.cats.indexOf(c.id) > -1, toggle: () => { const cs = f.cats.slice(), i = cs.indexOf(c.id); if (i > -1) cs.splice(i, 1); else cs.push(c.id); this.setF({ cats: cs }); } }));
    out.optBoxes = [['real', s.oReal], ['open', s.oOpen], ['free', s.oFree], ['walkin', s.oWalk], ['english', s.oEnglish], ['wheel', s.oWheel]].map((o) => ({ id: 'o-' + o[0], label: o[1], checked: !!f[o[0]], toggle: () => { const p = {}; p[o[0]] = !f[o[0]]; this.setF(p); } }));
    out.sortOpts = [['relevance', s.sRel], ['az', s.sAz], ['open', s.sOpen]].map((o) => ({ v: o[0], label: o[1] }));
    out.onSort = (e) => this.setF({ sort: e.target.value });
    out.countText = st.loading ? s.searching : (list.length === 1 ? s.results1 : this.fmt(s.resultsN, { n: list.length })) + (f.q.trim() ? this.fmt(s.resultsFor, { q: f.q.trim() }) : '');
    const chips = [];
    if (f.town) chips.push({ label: this.townName(f.town), remove: () => this.setF({ town: '' }) });
    f.cats.forEach((c) => chips.push({ label: this.L(D.catById[c].name), remove: () => { const rest = f.cats.filter((x) => x !== c); if (!rest.length && !f.q.trim()) { this.setState({ searched: false, homeQ: '', loading: false, f: Object.assign({}, f, { q: '', cats: [], town: '' }) }); } else this.setF({ cats: rest }); } }));
    [['real', s.oReal], ['open', s.oOpen], ['free', s.oFree], ['walkin', s.oWalk], ['english', s.oEnglish], ['wheel', s.oWheel]].forEach((o) => { if (f[o[0]]) chips.push({ label: o[1], remove: () => { const p = {}; p[o[0]] = false; this.setF(p); } }); });
    chips.forEach((c) => { c.aria = this.fmt(s.removeFilter, { x: c.label }); });
    out.chips = chips; out.hasChips = chips.length > 0;
    out.hasResults = list.length > 0 && !st.loading; out.noResults = list.length === 0 && !st.loading;
    const sug = list.length ? null : (f.q ? this.suggest(f.q) : null);
    out.hasSuggestion = !!sug; out.suggestion = sug || ''; out.useSuggestion = () => this.setF({ q: sug });
    out.results = list.map((x, i) => {
      const r = x.r, b = this.badge(r);
      return Object.assign({
        name: this.L(r.name), summary: this.L(r.summary), catName: this.L(D.catById[r.cat].name), catColor: this.catColor(r.cat), tint: this.catTint(r.cat), costShort: r.cost === 'free' ? s.free : r.cost === 'low' ? s.low : s.pricesVary, icon: this.icon(r.cat),
        badge: b.text, badgeStyle: b.style, town: this.townName(r.town), statusWord: x.st.word, statusDetail: x.st.detail, statusColor: x.st.unknown ? '#4D6169' : (x.st.open ? '#1B6B3F' : '#A33A22'),
        cost: r.cost === 'free' ? s.free : r.cost === 'low' ? s.low : s.askCall, appt: r.appt ? s.appt : (r.hours ? s.walk : s.callHoursDetail), costLine: [r.cost === 'free' ? s.free : r.cost === 'low' ? s.low : s.askCall, r.appt ? s.appt : (r.hours ? s.walk : '')].filter(Boolean).join(' · '), border: i ? '1px solid #DCE5E3' : '0', hasMaps: !!r.maps, maps: r.maps || '', mapsAria: this.fmt(s.mapsAria, { x: this.L(r.name) }), statusColor2: x.st.unknown ? '#4D6169' : '',
        open: () => this.go('detail', r.id), toggleSave: () => this.toggleSave('r', r.id)
      }, this.saveLook(st.plan.r.indexOf(r.id) > -1));
    });

    /* detail */
    const r = D.res.filter((x) => x.id === st.id)[0] || D.res[0];
    {
      const b = this.badge(r), sts = this.status(r.hours), n = this.now(), checked = st.bring[r.id] || [];
      const langMap = { es: s.lEs, en: s.lEn, asl: s.lAsl }, accMap = { wheelchair: s.aWheel, parking: s.aPark, transit: s.aTransit, phone: s.aPhone, chat: s.aChat };
      const hrs = !r.hours ? [{ day: s.hoursUnknown, text: '', border: '0', weight: '400', bg: 'transparent' }] : this.is247(r.hours) ? [{ day: s.open247, text: '', border: '0', weight: '700', bg: 'transparent' }] : [1, 2, 3, 4, 5, 6, 0].map((d, i) => ({
        day: s.days[d].charAt(0).toUpperCase() + s.days[d].slice(1) + (d === n.dow ? ' (' + s.today + ')' : ''),
        text: r.hours[d].length ? r.hours[d].map((h) => this.time(h[0]) + ' – ' + this.time(h[1])).join(', ') : s.closedDay,
        border: i ? '1px solid #DCE5E3' : '0', weight: d === n.dow ? '700' : '400', bg: d === n.dow ? '#FDF4E1' : 'transparent'
      }));
      const relScore = (x) => (x.town === r.town && r.town !== 'islandwide' ? 2 : 0) + (x.cat === r.cat ? 3 : 0) + (r.town !== 'islandwide' && this.regOf(x.town) === this.regOf(r.town) ? 1 : 0);
      const related = D.res.filter((x) => x.id !== r.id && x.town !== 'islandwide' && relScore(x) >= 3).sort((a, c) => relScore(c) - relScore(a) || this.L(a.name).localeCompare(this.L(c.name))).slice(0, 3);
      const srcs = r.src.map((id) => D.src.filter((x) => x.id === id)[0]).filter(Boolean);
      out.d = Object.assign({
        name: this.L(r.name), summary: this.L(r.summary), desc: this.L(r.desc), elig: this.L(r.elig), townLabel: this.townName(r.town), costWord: r.cost === 'free' ? s.free : r.cost === 'low' ? s.low : s.askCall, apptWord: r.appt ? s.appt : (r.hours ? s.walk : s.apptAsk), showServices: r.services.length > 1 || (r.services.length === 1 && this.L(r.services[0]).replace(/\.$/, '') !== this.L(r.summary).replace(/\.$/, '')), catName: this.L(D.catById[r.cat].name), catColor: this.catColor(r.cat), icon: this.icon(r.cat),
        badge: b.text, badgeStyle: b.style, statusWord: sts.word, statusDetail: sts.detail, statusColor: sts.unknown ? '#3E545C' : (sts.open ? '#1B6B3F' : '#A33A22'), statusBg: sts.unknown ? '#EEF3F2' : (sts.open ? '#EEF7F1' : '#FBEEEB'),
        cost: r.cost === 'free' ? s.free : r.cost === 'low' ? s.low : s.askCall, appt: r.appt ? s.appt : (r.hours ? s.walk : s.callHoursDetail), costLine: [r.cost === 'free' ? s.free : r.cost === 'low' ? s.low : s.askCall, r.appt ? s.appt : (r.hours ? s.walk : '')].filter(Boolean).join(' · '), hasPhone: !!r.phone, noPhone: !r.phone,
        hasMaps: !!r.maps, noMaps: !r.maps && !r.verified, maps: r.maps || '', mapsAria: this.fmt(s.mapsAria, { x: this.L(r.name) }),
        notice: s.realNotice, noticeStyle: 'border-left: 4px solid #1B6B3F',
        services: r.services.map((x) => ({ text: this.L(x) })), hasBring: r.bring.length > 0, noBring: r.bring.length === 0,
        bring: r.bring.map((x, i) => ({ id: 'b-' + i, text: this.L(x), checked: checked.indexOf(i) > -1, strike: checked.indexOf(i) > -1 ? 'line-through' : 'none', toggle: () => { const c = checked.slice(), j = c.indexOf(i); if (j > -1) c.splice(j, 1); else c.push(i); const all = Object.assign({}, st.bring); all[r.id] = c; this.setState({ bring: all }); } })),
        hours: hrs, addr: this.L(r.addr), phone: r.phone + (r.phoneAlt ? ' · ' + r.phoneAlt : ''), hasWeb: !!r.web, web: r.web || '', webLabel: (r.web || '').replace(/^https?:\/\//, ''),
        langs: r.langs.map((l) => langMap[l]).join(', ') || s.askCall, access: r.access.map((a) => accMap[a]).join(', ') || s.askCall,
        hasSources: srcs.length > 0, sources: srcs.map((x, k) => ({ url: x.url, title: x.title, pub: x.pub, sep: k < srcs.length - 1 ? '; ' : '.' })),
        hasRelated: related.length > 0, related: related.map((x, i) => Object.assign({ name: this.L(x.name), summary: this.L(x.summary), town: this.townName(x.town), catName: this.L(D.catById[x.cat].name), catColor: this.catColor(x.cat), tint: this.catTint(x.cat), icon: this.icon(x.cat), costShort: x.cost === 'free' ? s.free : x.cost === 'low' ? s.low : s.pricesVary, border: i ? '1px solid #DCE5E3' : '0', open: () => this.go('detail', x.id), toggleSave: () => this.toggleSave('r', x.id) }, this.saveLook(st.plan.r.indexOf(x.id) > -1))),
        tel: 'tel:' + (r.phone || '').split(/ext/i)[0].replace(/[^0-9]/g, '') + ((r.phone || '').match(/ext\.?\s*(\d+)/i) ? ',' + (r.phone || '').match(/ext\.?\s*(\d+)/i)[1] : ''), callText: this.fmt(s.callX, { x: r.phone || '' }),
        todo: (r.todo || []).map((x) => ({ text: this.L(x) })),
        hoursLine: r.hours ? sts.word + (sts.detail ? ', ' + sts.detail : '') : s.hoursCall, hasHoursList: !!r.hours && !this.is247(r.hours),
        servicesLine: r.services.map((x) => this.L(x).replace(/\.$/, '')).join(', '),
        toggleSave: () => this.toggleSave('r', r.id),
        copy: () => this.copyShow([this.L(r.name), '', s.phone + ': ' + (r.phone || s.askCall) + (r.phoneAlt ? ' / ' + r.phoneAlt : ''), s.location + ': ' + this.L(r.addr), s.hours + ': ' + hrs.filter((h) => h.text !== s.closedDay).map((h) => (h.text ? h.day.replace(' (' + s.today + ')', '') + ' ' + h.text : h.day)).join('; ')].concat(r.maps ? [s.maps + ': ' + r.maps] : []).concat(['', s.copyFooter]).filter((x, k) => x !== '' || k > 1).join('\n'))
      }, this.saveLook(st.plan.r.indexOf(r.id) > -1));
    }

    /* finder */
    {
      const fd = st.fd, setFd = (p) => this.setState({ fd: Object.assign({}, fd, p) });
      const togg = (key, v) => { const a = fd[key].slice(), i = a.indexOf(v); if (i > -1) a.splice(i, 1); else a.push(v); const p = { err: false }; p[key] = a; setFd(p); };
      const opt = (type, name, v, on, label, toggle) => ({ type: type, name: name, id: 'fd-' + name + '-' + (v || 'any'), checked: on, label: label, toggle: toggle, bg: on ? '#E5F0F1' : '#FFFFFF', border: on ? '#0B6475' : '#DCE5E3' });
      let opts = [];
      if (fd.step === 0) opts = D.cats.map((c) => opt('checkbox', 'need', c.id, fd.needs.indexOf(c.id) > -1, this.L(c.name), () => togg('needs', c.id)));
      if (fd.step === 1) opts = [{ id: '', name: s.anyTown }].concat(this.regions()).map((t) => opt('radio', 'town', t.id, fd.town === t.id, t.name, () => setFd({ town: t.id })));
      if (fd.step === 2) opts = D.aud.map((a) => opt('checkbox', 'aud', a.id, fd.aud.indexOf(a.id) > -1, this.L(a.name), () => togg('aud', a.id)));
      if (fd.step === 3) opts = [['free', s.pFree], ['walk', s.pWalk], ['english', s.pEnglish], ['wheel', s.pWheel], ['weekend', s.pWeekend]].map((p) => opt('checkbox', 'pref', p[0], fd.prefs.indexOf(p[0]) > -1, p[1], () => togg('prefs', p[0])));
      const matches = [];
      if (fd.step === 4) D.res.forEach((x) => {
        if (fd.needs.indexOf(x.cat) === -1) return;
        if (fd.town && x.town !== 'islandwide' && this.regOf(x.town) !== fd.town) return;
        let sc = 50; const why = [this.fmt(s.rNeed, { x: this.L(D.catById[x.cat].name).toLowerCase() })];
        if (x.town === 'islandwide') { sc += 10; why.push(s.rIsland); } else if (fd.town) { sc += 25; why.push(this.fmt(s.rTown, { x: this.townName(x.town) + ' (' + this.townName(fd.town) + ')' })); }
        fd.aud.forEach((a) => { if (x.aud.indexOf(a) > -1) { sc += 10; why.push(this.fmt(s.rAud, { x: this.L(D.aud.filter((y) => y.id === a)[0].name).toLowerCase() })); } });
        const p = fd.prefs;
        if (p.indexOf('free') > -1 && x.cost === 'free') { sc += 6; why.push(s.rFree); }
        if (p.indexOf('walk') > -1 && !x.appt) { sc += 6; why.push(s.rWalk); }
        if (p.indexOf('english') > -1 && x.langs.indexOf('en') > -1) { sc += 6; why.push(s.rEnglish); }
        if (p.indexOf('wheel') > -1 && x.access.indexOf('wheelchair') > -1) { sc += 6; why.push(s.rWheel); }
        if (p.indexOf('weekend') > -1 && this.evening(x.hours)) { sc += 6; why.push(s.rWeekend); }
        if (x.id === 'linea-pas' && fd.needs.length > 1) sc -= 15;
        matches.push({ x: x, sc: sc, why: why });
      });
      matches.sort((a, b) => b.sc - a.sc || this.L(a.x.name).localeCompare(this.L(b.x.name)));
      const qs = [[s.q1, s.h1], [s.q2, s.h2], [s.q3, s.h3], [s.q4, s.h4]];
      out.fd = {
        asking: fd.step < 4, done: fd.step === 4, pct: ((fd.step + 1) * 25) + '%', stepText: this.fmt(s.stepOf, { n: fd.step + 1 }),
        q: fd.step < 4 ? qs[fd.step][0] : '', hint: fd.step < 4 ? qs[fd.step][1] : '', opts: opts, hasErr: !!fd.err, err: s.needOne,
        canBack: fd.step > 0, nextLabel: fd.step === 3 ? s.seeMatches : s.next,
        next: () => { if (fd.step === 0 && !fd.needs.length) { setFd({ err: true }); return; } setFd({ step: fd.step + 1, err: false }); this.toTop(); },
        back: () => { setFd({ step: fd.step - 1, err: false }); this.toTop(); },
        restart: () => this.setState({ fd: { step: 0, needs: [], town: '', aud: [], prefs: [], err: false } }),
        matchText: matches.length ? this.fmt(s.matchN, { n: matches.length }) : s.noMatch, showCrisis: fd.needs.indexOf('health') > -1,
        saveAll: () => { const pr = st.plan.r.slice(); matches.forEach((m) => { if (pr.indexOf(m.x.id) === -1) pr.push(m.x.id); }); this.setState({ plan: { r: pr, e: st.plan.e } }); this.say(s.savedAll); },
        results: matches.map((m) => Object.assign({ name: this.L(m.x.name), summary: this.L(m.x.summary), town: this.townName(m.x.town), catName: this.L(D.catById[m.x.cat].name), catColor: this.catColor(m.x.cat), reasons: m.why.map((w) => ({ text: w })), open: () => this.go('detail', m.x.id), toggleSave: () => this.toggleSave('r', m.x.id) }, this.saveLook(st.plan.r.indexOf(m.x.id) > -1)))
      };
    }

    /* events */
    {
      const ev = st.ev, setEv = (p) => this.setState({ ev: Object.assign({}, ev, p) });
      const all = this.allOcc(31).filter((o) => !ev.town || this.regOf(o.e.town) === ev.town);
      out.evTownBtns = [{ id: '', name: s.allTowns }].concat(this.regions()).map((t) => Object.assign({ label: t.name, pick: () => setEv({ town: t.id, limit: 10 }) }, pill(ev.town === t.id)));
      const n = this.now(), base = Date.UTC(n.y, n.m, n.d);
      out.strip = [];
      for (let i = 0; i < 14; i++) {
        const dt = new Date(base + i * 86400000), key = this.ymd(dt), c = all.filter((o) => o.key === key).length, on = ev.day === key;
        out.strip.push({
          dow: i === 0 ? s.today : s.dshort[dt.getUTCDay()], num: dt.getUTCDate(), count: c ? (c === 1 ? s.ev1 : this.fmt(s.evN, { n: c })) : '—',
          aria: this.dfmt(dt, { weekday: 'long', month: 'long', day: 'numeric' }) + ', ' + (c === 1 ? s.ev1 : this.fmt(s.evN, { n: c })),
          on: on ? 'true' : 'false', disabled: c === 0, bg: on ? '#0B6475' : (c ? '#FFFFFF' : '#F0F4F3'), fg: on ? '#FFFFFF' : '#10262E', border: on ? '#0B6475' : '#DCE5E3', cursor: c ? 'pointer' : 'default', opacity: c ? '1' : '0.6',
          pick: () => setEv({ day: on ? null : key, limit: 10 })
        });
      }
      const shown = ev.day ? all.filter((o) => o.key === ev.day) : all;
      const lim = ev.day ? shown.length : ev.limit;
      out.evHeading = ev.day ? this.fmt(s.evOn, { d: this.dfmt(new Date(Date.UTC(+ev.day.slice(0, 4), +ev.day.slice(5, 7) - 1, +ev.day.slice(8, 10))), { weekday: 'long', month: 'long', day: 'numeric' }) }) : s.evAll;
      out.evCount = '(' + (shown.length === 1 ? s.ev1 : this.fmt(s.evN, { n: shown.length })) + ')';
      out.evHasDay = !!ev.day; out.clearDay = () => setEv({ day: null });
      out.evHasList = shown.length > 0; out.evEmpty = shown.length === 0;
      out.evList = shown.slice(0, lim).map((o, i) => this.evRow(o, i));
      out.evMore = shown.length > lim; out.evMoreLabel = this.fmt(s.showMore, { n: Math.min(10, shown.length - lim) });
      out.showMore = () => setEv({ limit: ev.limit + 10 });
      out.evAllTowns = () => setEv({ town: '', day: null, limit: 10 });
    }

    /* event detail */
    {
      const e = D.ev.filter((x) => x.id === st.id)[0] || D.ev[0], host = D.res.filter((x) => x.id === e.rid)[0] || null;
      out.ed = Object.assign({
        title: this.L(e.title), desc: this.L(e.desc), hasTip: !!e.tip, tip: e.tip ? this.L(e.tip) : '', todo: (e.todo || []).map((x) => ({ text: this.L(x) })), catName: this.L(D.catById[e.cat].name), catColor: this.catColor(e.cat),
        time: e.end ? this.time(e.start) + ' – ' + this.time(e.end) : this.fmt(s.evStarts, { t: this.time(e.start) }), venue: this.L(e.venue), town: this.townName(e.town), hasHost: !!host, host: host ? this.L(host.name) : '', reg: e.reg ? s.regYes : s.regNo,
        sources: (e.src || []).map((id) => D.src.filter((x) => x.id === id)[0]).filter(Boolean).map((x, k, arr) => ({ url: x.url, title: x.title, pub: x.pub, sep: k < arr.length - 1 ? '; ' : '.' })),
        ...(() => { const ds = this.occ(e.rule, 56), nx = ds[0], es = this.state.lang === 'es';
          const DOW = es ? ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'] : s.days, DS = es ? ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'] : s.days;
          const ORD = es ? { 1: 'primer', 2: 'segundo', 3: 'tercer', 4: 'cuarto', 5: 'quinto', '-1': 'último' } : { 1: '1st', 2: '2nd', 3: '3rd', 4: '4th', 5: '5th', '-1': 'last' };
          const ns = Array.isArray(e.rule.nth) ? e.rule.nth : [e.rule.nth], nsTxt = ns.map((k) => ORD[k]), join = (a) => a.length > 1 ? a.slice(0, -1).join(', ') + (es ? ' y ' : ' and ') + a[a.length - 1] : a[0];
          const rep = e.rule.type === 'weekly' ? (es ? 'Todos los ' + DOW[e.rule.dow] : 'Every ' + s.days[e.rule.dow]) : (es ? 'El ' + join(nsTxt) + ' ' + DS[e.rule.dow] + ' de cada mes' : 'The ' + join(nsTxt) + ' ' + s.days[e.rule.dow] + ' of every month');
          return { repeat: rep, hasNext: !!nx, nextDow: nx ? this.dfmt(nx, { weekday: 'short' }).replace('.', '').toUpperCase() : '', nextDay: nx ? String(nx.getUTCDate()) : '', nextMon: nx ? this.dfmt(nx, { month: 'short' }).replace('.', '').toUpperCase() : '', nextAria: nx ? this.dfmt(nx, { weekday: 'long', month: 'long', day: 'numeric' }) : '',
            hasMore: ds.length > 1, more: ds.slice(1, 9).map((d) => ({ dow: this.dfmt(d, { weekday: 'short' }).replace('.', '').toUpperCase(), day: String(d.getUTCDate()), mon: this.dfmt(d, { month: 'short' }).replace('.', '').toUpperCase() })), regLine: e.reg ? s.regLineYes : s.regLineNo,
            maps: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(this.L(e.venue) + ', ' + this.townName(e.town) + ', Puerto Rico') }; })(),
        openHost: () => { if (host) this.go('detail', host.id); }, dates: this.occ(e.rule, 56).map((dt) => ({ text: this.dfmt(dt, { weekday: 'long', month: 'long', day: 'numeric' }) })),
        toggleSave: () => this.toggleSave('e', e.id)
      }, this.saveLook(st.plan.e.indexOf(e.id) > -1));
    }

    /* plan */
    {
      const items = [];
      st.plan.r.forEach((id) => { const x = D.res.filter((y) => y.id === id)[0]; if (!x) return; const sts = this.status(x.hours); items.push({ key: 'r:' + id, kind: s.kRes, meta: this.townName(x.town), name: this.L(x.name), share: [x.phone || '', this.L(x.addr), sts.unknown ? s.callForHours : sts.word + ' ' + sts.detail].filter(Boolean).join('\n'), line: (x.phone ? x.phone + ' · ' : '') + sts.word + ' ' + sts.detail, open: () => this.go('detail', id), remove: () => this.toggleSave('r', id) }); });
      st.plan.e.forEach((id) => { const x = D.ev.filter((y) => y.id === id)[0]; if (!x) return; const nx = this.occ(x.rule, 56)[0]; items.push({ key: 'e:' + id, kind: s.kEv, meta: this.townName(x.town), name: this.L(x.title), share: [(nx ? this.dfmt(nx, { weekday: 'long', month: 'long', day: 'numeric' }) + ', ' : '') + this.time(x.start), this.L(x.venue)].join('\n'), line: (nx ? this.dfmt(nx, { weekday: 'long', month: 'long', day: 'numeric' }) + ', ' : '') + this.time(x.start), open: () => this.go('event', id), remove: () => this.toggleSave('e', id) }); });
      items.forEach((it) => { it.noteId = 'note-' + it.key.replace(':', '-'); it.note = st.notes[it.key] || ''; it.onNote = (ev) => { const nn = Object.assign({}, st.notes); nn[it.key] = ev.target.value; this.setState({ notes: nn }); }; });
      out.planItems = items; out.planEmpty = items.length === 0; out.planHas = items.length > 0; out.confirming = st.confirming;
      out.askClear = () => this.setState({ confirming: true });
      out.clearTap = () => { if (st.confirming) { clearTimeout(this._clearT); out.doClear(); } else { this.setState({ confirming: true }); clearTimeout(this._clearT); this._clearT = setTimeout(() => this.setState({ confirming: false }), 4000); } };
      out.clearOn = st.confirming ? 'true' : 'false'; out.clearLabel = st.confirming ? s.clearAgain : s.clearPlan; out.clearBg = st.confirming ? '#A33A22' : '#FFFFFF'; out.clearFg = st.confirming ? '#FFFFFF' : '#10262E'; out.clearBorder = st.confirming ? '#A33A22' : '#C9D6D4';
      out.cancelClear = () => this.setState({ confirming: false });
      out.doClear = () => { this.setState({ plan: { r: [], e: [] }, notes: {}, confirming: false }); this.say(s.cleared); };
      out.copyPlan = () => this.copyShow([s.planHeader, ''].concat(items.map((it) => it.name + ' (' + it.meta + ')\n' + it.share + (st.notes[it.key] ? '\n' + s.note + ': ' + st.notes[it.key] : '') + '\n')).join('\n').trim());
    }

    /* about */
    {
      const tabs = [['sources', s.tSources + ' (' + D.src.length + ')'], ['metrics', s.tMetrics]];
      out.aboutTabs = tabs.map((tb) => ({ label: tb[1], on: st.tab === tb[0] ? 'true' : 'false', bar: st.tab === tb[0] ? '#F0A81C' : 'transparent', color: st.tab === tb[0] ? '#0B6475' : '#10262E', pick: () => this.setState({ tab: tb[0] }) }));
      out.tabData = st.tab === 'data'; out.tabSources = st.tab === 'sources'; out.tabMetrics = st.tab === 'metrics'; out.tabSuggest = st.tab === 'suggest';
      out.sources = D.src.map((x, i) => ({ n: i + 1, url: x.url, title: x.title, pub: x.pub, use: this.L(x.use), border: i ? '1px solid #DCE5E3' : '0' }));
    out.sourcesShown = st.srcAll ? out.sources : out.sources.slice(0, 10); out.srcMore = out.sources.length > 10;
    out.srcBtn = st.srcAll ? s.srcFewer : this.fmt(s.srcAllX, { n: out.sources.length }); out.srcToggle = () => this.setState({ srcAll: !st.srcAll });
    const GL = lang === 'es' ? [["9 de 10", "Las personas encuentran el lugar correcto", "Tasa de éxito", "observamos a personas reales hacer tareas como \"buscar ayuda legal gratis en Ponce\""], ["1 min", "Lo encuentran en un minuto o menos", "Tiempo por tarea", "medimos cada intento, desde la página principal hasta el lugar correcto"], ["80/100", "Dicen que es fácil de usar", "Puntuación SUS", "una encuesta estándar de 10 preguntas al final"], ["1 de 10", "Pocas búsquedas salen vacías", "Tasa sin resultados", "cuántas búsquedas no muestran lugares"], ["7 de 10", "Terminan las 4 preguntas rápidas", "Tasa de finalización", "cuántos que empiezan las preguntas llegan a sus resultados"], ["0", "Ningún problema serio de accesibilidad", "WCAG 2.2 AA", "revisado con herramientas automáticas, teclado y lector de pantalla"]] : [["9 in 10", "People find the right place", "Task success rate", "we watch real people try tasks like \"find free legal help in Ponce\""], ["1 min", "They find it in a minute or less", "Time on task", "we time each try, from the home page to the right place"], ["80/100", "People say it is easy to use", "SUS score", "a standard 10-question survey after the test"], ["1 in 10", "Few searches come up empty", "Zero-result rate", "how many searches show no places"], ["7 in 10", "People finish the 4 quick questions", "Completion rate", "how many who start the questions reach their matches"], ["0", "No serious accessibility problems", "WCAG 2.2 AA", "checked with automatic tools, a keyboard and a screen reader"]];
    out.goals = GL.map((g, i) => ({ big: g[0], title: g[1], term: g[2], how: g[3], border: i ? '1px solid #DCE5E3' : '0' }));
    const CL = lang === 'es' ? [["29/30", "Personas encontraron lo que buscaban", "Prueba con 30 personas reales: cerca del 97 %"], ["21/21", "Pruebas automáticas aprobadas", "Pruebas en esta versión: datos, búsqueda, cada página, ambos idiomas"], ["238/238", "Lugares con enlace a su fuente", "Cada lugar muestra de dónde salió su información"], ["78/78", "Pueblos con al menos un lugar", "Todos los municipios de Puerto Rico están cubiertos"], ["58/58", "Pruebas aprobadas en el primer prototipo", "8 de noviembre de 2026, antes de ampliar a todo Puerto Rico"]] : [["29/30", "People found what they were looking for", "Test with 30 real people: about 97%"], ["21/21", "Automated checks passed", "Tests we run on this version: data, search, every page, both languages"], ["238/238", "Places link to a source", "Every place shows where its information came from"], ["78/78", "Towns have at least one place", "Every municipality in Puerto Rico is covered"], ["58/58", "Tests passed on our first prototype", "November 8, 2026, before we expanded to all of Puerto Rico"]];
    out.checks = CL.map((c, i) => ({ big: c[0], title: c[1], how: c[2], border: i ? '1px solid #DCE5E3' : '0' }));
      out.kpis = (lang === 'es' ? [
        ['Éxito al descubrir recursos', 'Porcentaje de participantes que encuentran el recurso correcto en una prueba de usabilidad con 5 a 8 residentes.', '≥ 90 %'],
        ['Tiempo para completar la tarea', 'Segundos desde el inicio hasta el recurso correcto, cronometrados en las pruebas.', 'Mediana ≤ 60 s'],
        ['Efectividad de la búsqueda', 'Porcentaje de búsquedas sin resultados, con un contador anónimo.', '≤ 10 %'],
        ['Finalización del buscador guiado', 'Porcentaje de personas que empiezan el buscador y ven sus resultados.', '≥ 70 %'],
        ['Accesibilidad', 'Problemas WCAG 2.2 AA en revisiones automáticas, con teclado y con lector de pantalla.', '0 críticos'],
        ['Satisfacción', 'Escala de Usabilidad del Sistema (SUS), 10 preguntas al final de cada prueba.', '≥ 80 de 100']
      ] : [
        ['Resource discovery success', 'Share of participants who find the correct resource in a usability test with 5 to 8 residents.', '≥ 90%'],
        ['Task completion time', 'Seconds from the home page to the correct resource, timed during tests.', 'Median ≤ 60 s'],
        ['Search effectiveness', 'Share of searches with zero results, from an anonymous counter.', '≤ 10%'],
        ['Finder completion', 'Share of people who start the finder and reach their matches.', '≥ 70%'],
        ['Accessibility', 'WCAG 2.2 AA issues in automated, keyboard and screen reader reviews.', '0 critical'],
        ['Satisfaction', 'System Usability Scale (SUS), 10 questions at the end of each test.', '≥ 80 of 100']
      ]).map((k) => ({ name: k[0], what: k[1], target: k[2] }));
      out.measured = (lang === 'es' ? ['Esta versión (24 de noviembre de 2026): 21 de 21 pruebas de datos y lógica aprobadas', '238 de 238 lugares tienen un enlace a su fuente, y los 78 municipios tienen al menos un lugar', '238 de 238 páginas de lugares abren sin errores, y el sitio cambia bien entre inglés y español', 'Prototipo anterior (8 de noviembre de 2026): 58 de 58 pruebas funcionales y 72 combinaciones de página, idioma y pantalla aprobadas. Aún no se han repetido en esta versión.'] : ['This version (November 24, 2026): 21 of 21 data and logic checks passed', '238 of 238 places link to a source, and all 78 municipalities have at least one place', '238 of 238 place pages open without errors, and the site switches correctly between English and Spanish', 'Earlier prototype (November 8, 2026): 58 of 58 functional tests and 72 page, language and screen-size combinations passed. These have not been re-run on this version yet.']).map((t) => ({ text: t }));
      const sg = st.sg, setSg = (p) => this.setState({ sg: Object.assign({}, sg, p) });
      const errs = [];
      if (sg.tried && sg.org.trim().length < 2) errs.push(s.eOrg);
      if (sg.tried && !sg.town) errs.push(s.eTown);
      if (sg.tried && sg.desc.trim().length < 20) errs.push(s.eDesc);
      const bad = (cond) => (cond ? '2px solid #A33A22' : '1px solid #8FA5A2');
      out.sg = {
        org: sg.org, town: sg.town, desc: sg.desc, sent: sg.sent,
        onOrg: (e) => setSg({ org: e.target.value, sent: false }), onTown: (e) => setSg({ town: e.target.value, sent: false }), onDesc: (e) => setSg({ desc: e.target.value, sent: false }),
        orgBad: sg.tried && sg.org.trim().length < 2 ? 'true' : 'false', townBad: sg.tried && !sg.town ? 'true' : 'false', descBad: sg.tried && sg.desc.trim().length < 20 ? 'true' : 'false',
        orgBorder: bad(sg.tried && sg.org.trim().length < 2), townBorder: bad(sg.tried && !sg.town), descBorder: bad(sg.tried && sg.desc.trim().length < 20),
        hasErrors: errs.length > 0, errTitle: errs.length === 1 ? s.sErr1 : this.fmt(s.sErrN, { n: errs.length }), errors: errs.map((t) => ({ text: t })),
        submit: () => {
          const ok = sg.org.trim().length >= 2 && sg.town && sg.desc.trim().length >= 20;
          if (!ok) { setSg({ tried: true, sent: false }); return; }
          this.setState({ sg: { org: '', town: '', desc: '', tried: false, sent: true } });
        }
      };
    }
    return out;
  }
}

/* ---------- startup ---------- */
fetch('data.json')
  .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
  .then(function (data) {
    window.PRL_DATA = data;
    new DCRuntime(document.getElementById('page-template').textContent, Component, document.getElementById('app'));
  })
  .catch(function (err) {
    console.error(err);
    document.getElementById('app').innerHTML = '<p style="font:18px system-ui;padding:40px;max-width:640px">Could not load data.json. ' +
      'Open this site from a web server (for example the Netlify link), not by double-clicking index.html.</p>';
  });
