/*
  The engine. It reads the page files (with their {{blanks}}), fills them in with values
  from the JavaScript, and puts the result on screen. When something changes, it updates
  only the parts of the page that changed, so typing and scrolling are not interrupted.
*/
(function () {
  'use strict';
  function DCLogic(props) {
    this.props = props || {};
    this.state = {};
  }
  var app = null;
  DCLogic.prototype.setState = function (u, cb) {
    app.queue(u, cb);
  };
  DCLogic.prototype.forceUpdate = function () {
    app.queue(null);
  };
  window.DCLogic = DCLogic;

  var BOOL = {
    checked: 1,
    disabled: 1,
    readonly: 0,
    selected: 1,
    hidden: 1,
    open: 1,
    multiple: 1,
    required: 1,
  };
  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ---- template compile (string -> node list) ----
  function compile(t) {
    var out = [],
      i = 0;
    while (i < t.length) {
      var a = t.indexOf('<sc-', i);
      if (a < 0) {
        out.push({ k: 's', v: t.slice(i) });
        break;
      }
      if (a > i) out.push({ k: 's', v: t.slice(i, a) });
      var tag = t.startsWith('<sc-for', a) ? 'sc-for' : 'sc-if',
        close = '</' + tag + '>';
      var he = t.indexOf('>', a),
        head = t.slice(a, he + 1),
        depth = 1,
        k = he + 1;
      while (depth) {
        var o = t.indexOf('<' + tag, k),
          cl = t.indexOf(close, k);
        if (o > -1 && o < cl) {
          depth++;
          k = o + 1;
        } else {
          depth--;
          k = cl + close.length;
        }
      }
      var inner = compile(t.slice(he + 1, k - close.length));
      if (tag === 'sc-if')
        out.push({ k: 'if', p: head.match(/value="\{\{\s*([^}]*?)\s*\}\}"/)[1], c: inner });
      else
        out.push({
          k: 'for',
          p: head.match(/list="\{\{\s*([^}]*?)\s*\}\}"/)[1],
          as: head.match(/as="(\w+)"/)[1],
          c: inner,
        });
      i = k;
    }
    // split string parts into tags & holes once
    out.forEach(function (n) {
      if (n.k === 's') n.v = n.v.replace(/\shint-placeholder-[a-z-]+="[^"]*"/g, '');
    });
    return out;
  }

  function Runtime(tpl, Comp, mount) {
    app = this;
    this.tree = compile(tpl);
    this.mount = mount;
    this.pending = [];
    this.cbs = [];
    this.sched = false;
    this.c = new Comp({});
    this.render();
  }
  Runtime.prototype.queue = function (u, cb) {
    if (u) this.pending.push(u);
    if (cb) this.cbs.push(cb);
    if (!this.sched) {
      this.sched = true;
      var me = this;
      Promise.resolve().then(function () {
        me.flush();
      });
    }
  };
  Runtime.prototype.flush = function () {
    this.sched = false;
    var s = Object.assign({}, this.c.state),
      p = this.pending;
    this.pending = [];
    for (var i = 0; i < p.length; i++)
      Object.assign(s, typeof p[i] === 'function' ? p[i](s, this.c.props) : p[i]);
    this.c.state = s;
    this.render();
    var cbs = this.cbs;
    this.cbs = [];
    cbs.forEach(function (f) {
      try {
        f();
      } catch (e) {
        console.error(e);
      }
    });
  };
  Runtime.prototype.render = function () {
    var V = this.c.renderVals(),
      reg = [];
    function get(p, sc) {
      var parts = p.split('.'),
        v = parts[0] in sc ? sc[parts[0]] : V[parts[0]];
      for (var j = 1; j < parts.length; j++) {
        if (v == null) return undefined;
        v = v[parts[j]];
      }
      return v;
    }
    function str(s, sc) {
      // attributes that are a single hole
      s = s.replace(/\s([a-zA-Z][\w:-]*)="\{\{\s*([^}]*?)\s*\}\}"/g, function (m, name, p) {
        var v = get(p, sc),
          ln = name.toLowerCase();
        if (/^on[A-Z]/.test(name)) {
          if (typeof v !== 'function') return '';
          reg.push(v);
          return ' data-dcev-' + name.slice(2).toLowerCase() + '="' + (reg.length - 1) + '"';
        }
        if (name === 'ref') {
          if (typeof v !== 'function') return '';
          reg.push(v);
          return ' data-dcref="' + (reg.length - 1) + '"';
        }
        if (BOOL[ln]) return v ? ' ' + name : '';
        if (v == null || typeof v === 'function') return '';
        if (v === false && !/^(aria|data)-/.test(ln)) return '';
        return ' ' + name + '="' + esc(v) + '"';
      });
      return s.replace(/\{\{\s*([^}]*?)\s*\}\}/g, function (m, p) {
        var v = get(p, sc);
        return v == null || typeof v === 'function' ? '' : esc(v);
      });
    }
    function run(nodes, sc) {
      var o = '';
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (n.k === 's') o += str(n.v, sc);
        else if (n.k === 'if') {
          if (get(n.p, sc)) o += run(n.c, sc);
        } else {
          var L = get(n.p, sc) || [];
          for (var j = 0; j < L.length; j++) {
            var s2 = Object.assign({}, sc);
            s2[n.as] = L[j];
            o += run(n.c, s2);
          }
        }
      }
      return o;
    }
    var html = run(this.tree, {});
    var t = document.createElement('template');
    t.innerHTML = html;
    this.reg = reg;
    morph(this.mount, t.content);
    var me = this;
    this.mount.querySelectorAll('[data-dcref]').forEach(function (el) {
      var f = reg[+el.getAttribute('data-dcref')];
      try {
        f && f(el);
      } catch (e) {
        console.error(e);
      }
    });
  };

  // ---- events ----
  function evName(n, el) {
    if (n === 'change') {
      var ty = (el.getAttribute('type') || '').toLowerCase();
      return el.tagName === 'SELECT' || ty === 'checkbox' || ty === 'radio' ? 'change' : 'input';
    }
    if (n === 'focus') return 'focusin';
    if (n === 'blur') return 'focusout';
    if (n === 'doubleclick') return 'dblclick';
    return n;
  }
  function bind(el) {
    var h = {},
      has = false;
    for (var i = 0; i < el.attributes.length; i++) {
      var a = el.attributes[i];
      if (a.name.indexOf('data-dcev-') === 0) {
        h[evName(a.name.slice(10), el)] = +a.value;
        has = true;
      }
    }
    if (!has && !el.__dch) return;
    el.__dch = h;
    el.__dcl = el.__dcl || {};
    Object.keys(h).forEach(function (type) {
      if (el.__dcl[type]) return;
      el.__dcl[type] = true;
      el.addEventListener(
        type,
        function (ev) {
          var id = el.__dch && el.__dch[type];
          if (id == null) return;
          var f = app.reg[id];
          if (typeof f === 'function') f(ev);
        },
        type === 'wheel' ? { passive: false } : false,
      );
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
    for (i = x.attributes.length - 1; i >= 0; i--) {
      a = x.attributes[i];
      if (!y.hasAttribute(a.name)) x.removeAttribute(a.name);
    }
    for (i = 0; i < y.attributes.length; i++) {
      a = y.attributes[i];
      if (x.getAttribute(a.name) !== a.value) x.setAttribute(a.name, a.value);
    }
    var tn = x.tagName;
    if (tn === 'INPUT' || tn === 'TEXTAREA' || tn === 'SELECT') {
      if (y.hasAttribute('value')) {
        var v = y.getAttribute('value');
        if (x.value !== v) x.value = v;
      }
      if (tn === 'INPUT') x.checked = y.hasAttribute('checked');
    }
  }
  function patch(x, y) {
    if (x.nodeType !== y.nodeType || (x.nodeType === 1 && x.tagName !== y.tagName)) {
      var yi = document.importNode(y, true);
      x.parentNode.replaceChild(yi, x);
      bindTree(yi);
      initValues(yi);
      return;
    }
    if (x.nodeType === 3 || x.nodeType === 8) {
      if (x.data !== y.data) x.data = y.data;
      return;
    }
    syncAttrs(x, y);
    bind(x);
    if (x.tagName === 'TEXTAREA') return;
    morph(x, y);
  }
  function initValues(root) {
    if (root.nodeType !== 1) return;
    var els = [root].concat([].slice.call(root.querySelectorAll('input,textarea')));
    els.forEach(function (el) {
      if ((el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && el.hasAttribute('value'))
        el.value = el.getAttribute('value');
    });
  }
  function morph(a, b) {
    var bn = [].slice.call(b.childNodes),
      an = a.childNodes;
    for (var i = 0; i < bn.length; i++) {
      if (i >= an.length) {
        var n = document.importNode(bn[i], true);
        a.appendChild(n);
        bindTree(n);
        initValues(n);
      } else patch(an[i], bn[i]);
    }
    while (an.length > bn.length) a.removeChild(a.lastChild);
  }

  window.DCRuntime = Runtime;
})();
