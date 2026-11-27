/* ==========================================================================
   game.js — the engine. No personal text lives here; see content.js.
   Plain script, no modules, no build step. Works from disk and from a host.
   ========================================================================== */
(function () {
  'use strict';

  var C = window.CONTENT;
  var N = C.levels.length;
  var KEY = 'ctd-progress-v2';
  var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var main = document.getElementById('main');

  /* ------------------------------------------------------------ helpers */
  function el(tag, attrs, kids) {
    var node = document.createElement(tag), k;
    attrs = attrs || {};
    for (k in attrs) {
      if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
      if (k === 'class') node.className = attrs[k];
      else if (k === 'text') node.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
      else node.setAttribute(k, attrs[k]);
    }
    if (kids != null) {
      (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
        if (c == null) return;
        node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      });
    }
    return node;
  }
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  // A shuffle with nothing left in its original place (so nothing starts "solved").
  function scramble(n) {
    if (n < 2) return range(n);
    var a, tries = 0;
    do { a = shuffle(range(n)); tries++; }
    while (tries < 200 && a.some(function (v, i) { return v === i; }));
    return a;
  }
  function shake(node) {
    if (reduced) return;
    node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake');
  }

  /* -------------------------------------------------------------- state */
  // level/phase = the screen she is looking at; max = how many levels she has solved.
  // Keeping them apart lets her go back to an earlier level without losing progress.
  var state = { level: -1, phase: 'intro', max: 0, revealed: false, picks: [] };
  // Progress lives only in this tab (sessionStorage): a refresh or a trip to another app
  // keeps her place, but every fresh open of the link starts from the beginning.
  try { localStorage.removeItem(KEY); } catch (e) { /* older builds kept progress here for good */ }
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ } }
  function load() {
    try {
      if (/[?&]reset\b/.test(location.search)) { sessionStorage.removeItem(KEY);
        try { history.replaceState(null, '', location.pathname); } catch (e2) { /* file:// */ }
        return;
      }
      var s = JSON.parse(sessionStorage.getItem(KEY));
      if (s && typeof s.level === 'number' && s.level >= -1 && s.level < N) {
        state.level = s.level;
        state.phase = s.level < 0 ? 'intro' : (s.phase === 'reward' ? 'reward' : 'play');
        var earned = state.level < 0 ? 0 : state.level + (state.phase === 'reward' ? 1 : 0);
        state.max = Math.max(earned, typeof s.max === 'number' ? Math.min(N, Math.max(0, s.max)) : 0);
        state.revealed = !!s.revealed;
        state.picks = Array.isArray(s.picks) ? s.picks : [];
      }
    } catch (e) { /* ignore */ }
  }
  function doneCount() {
    // The last step only counts once she has opened the final reveal.
    if (state.max >= N) return state.revealed ? N : N - 1;
    return state.max;
  }

  /* ---------------------------------------------------------------- map */
  var RAD = Math.PI / 180;
  function toVec(p) {
    var la = p.lat * RAD, lo = p.lon * RAD;
    return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)];
  }
  function fromVec(v) {
    return { lat: Math.atan2(v[2], Math.sqrt(v[0] * v[0] + v[1] * v[1])) / RAD, lon: Math.atan2(v[1], v[0]) / RAD };
  }
  function angle(a, b) {
    var va = toVec(a), vb = toVec(b);
    return Math.acos(Math.max(-1, Math.min(1, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2])));
  }
  // Distance in km on the WGS-84 ellipsoid (Vincenty), the same figure surveyors and
  // airlines quote. Falls back to a sphere if it ever fails to converge.
  function km(p1, p2) {
    var A = 6378137, F = 1 / 298.257223563, B = A * (1 - F);
    var L = (p2.lon - p1.lon) * RAD;
    var U1 = Math.atan((1 - F) * Math.tan(p1.lat * RAD)), U2 = Math.atan((1 - F) * Math.tan(p2.lat * RAD));
    var sU1 = Math.sin(U1), cU1 = Math.cos(U1), sU2 = Math.sin(U2), cU2 = Math.cos(U2);
    var l = L, lp, it = 0, sS, cS, S, sA, c2A, c2M, C;
    do {
      var sl = Math.sin(l), cl = Math.cos(l);
      sS = Math.sqrt(Math.pow(cU2 * sl, 2) + Math.pow(cU1 * sU2 - sU1 * cU2 * cl, 2));
      if (sS === 0) return 0;
      cS = sU1 * sU2 + cU1 * cU2 * cl; S = Math.atan2(sS, cS);
      sA = cU1 * cU2 * sl / sS; c2A = 1 - sA * sA;
      c2M = c2A ? cS - 2 * sU1 * sU2 / c2A : 0;
      C = F / 16 * c2A * (4 + F * (4 - 3 * c2A));
      lp = l;
      l = L + (1 - C) * F * sA * (S + C * sS * (c2M + C * cS * (-1 + 2 * c2M * c2M)));
    } while (Math.abs(l - lp) > 1e-12 && ++it < 200);
    if (it >= 200) return 6371.0088 * angle(p1, p2);
    var u2 = c2A * (A * A - B * B) / (B * B);
    var AA = 1 + u2 / 16384 * (4096 + u2 * (-768 + u2 * (320 - 175 * u2)));
    var BB = u2 / 1024 * (256 + u2 * (-128 + u2 * (74 - 47 * u2)));
    var dS = BB * sS * (c2M + BB / 4 * (cS * (-1 + 2 * c2M * c2M) - BB / 6 * c2M * (-3 + 4 * sS * sS) * (-3 + 4 * c2M * c2M)));
    return B * AA * (S - dS) / 1000;
  }
  // Point a fraction t of the way along the great circle from a to b.
  function along(a, b, t) {
    var w = angle(a, b);
    if (w < 1e-9) return { lat: a.lat, lon: a.lon };
    var va = toVec(a), vb = toVec(b);
    var s1 = Math.sin((1 - t) * w) / Math.sin(w), s2 = Math.sin(t * w) / Math.sin(w);
    return fromVec([s1 * va[0] + s2 * vb[0], s1 * va[1] + s2 * vb[1], s1 * va[2] + s2 * vb[2]]);
  }

  var SVGNS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs, text) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }

  var map = (function () {
    var M = C.map, pts = [M.you, M.her, M.dest];
    // Pacific-centred plate carree, cropped to fit the three places and both routes.
    function shift(lon) { return ((lon - 20) % 360 + 360) % 360; }
    var samples = [], i;
    for (i = 0; i <= 40; i++) { samples.push(along(M.you, M.dest, i / 40)); samples.push(along(M.her, M.dest, i / 40)); }
    var xs = samples.map(function (p) { return shift(p.lon); });
    var ys = samples.map(function (p) { return p.lat; });
    var x0 = Math.min.apply(null, xs) - 14, x1 = Math.max.apply(null, xs) + 14;
    var y0 = Math.min.apply(null, ys) - 12, y1 = Math.max.apply(null, ys) + 8;
    var S = 2, W = (x1 - x0) * S, H = (y1 - y0) * S;
    function proj(p) { return [(shift(p.lon) - x0) * S, (y1 - p.lat) * S]; }
    function path(a, b, t) {
      var d = '', steps = Math.max(2, Math.round(40 * t));
      for (var j = 0; j <= steps; j++) {
        var q = proj(along(a, b, t * j / steps));
        d += (j ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1);
      }
      return d;
    }

    var root = svg('svg', { viewBox: '0 0 ' + W.toFixed(0) + ' ' + H.toFixed(0), role: 'presentation' });
    for (var gx = Math.ceil(x0 / 20) * 20; gx < x1; gx += 20) root.appendChild(svg('line', { class: 'grat', x1: (gx - x0) * S, x2: (gx - x0) * S, y1: 0, y2: H }));
    for (var gy = Math.ceil(y0 / 20) * 20; gy < y1; gy += 20) root.appendChild(svg('line', { class: 'grat', y1: (y1 - gy) * S, y2: (y1 - gy) * S, x1: 0, x2: W }));
    root.appendChild(svg('path', { class: 'route', d: path(M.you, M.dest, 1) }));
    root.appendChild(svg('path', { class: 'route', d: path(M.her, M.dest, 1) }));
    var doneYou = root.appendChild(svg('path', { class: 'done' }));
    var doneHer = root.appendChild(svg('path', { class: 'done' }));
    pts.forEach(function (p, idx) {
      var q = proj(p);
      root.appendChild(svg('circle', { class: idx === 2 ? 'place dest' : 'place', cx: q[0], cy: q[1], r: idx === 2 ? 4 : 3 }));
      var anchor = q[0] < 50 ? 'start' : (q[0] > W - 50 ? 'end' : 'middle');
      root.appendChild(svg('text', { x: q[0], y: q[1] + 15, 'text-anchor': anchor }, p.label));
    });
    var pinYou = root.appendChild(svg('circle', { class: 'pin', r: 4.5 }));
    var pinHer = root.appendChild(svg('circle', { class: 'pin', r: 4.5 }));
    var dq = proj(M.dest);
    root.appendChild(svg('text', { class: 'heart', x: dq[0], y: dq[1] + 5, 'text-anchor': 'middle' }, '❤️'));
    document.getElementById('map').appendChild(root);

    var distEl = document.getElementById('distance');
    var cur = null, raf = 0;
    function draw(f) {
      cur = f;
      var a = along(M.you, M.dest, f), b = along(M.her, M.dest, f);
      var qa = proj(a), qb = proj(b);
      pinYou.setAttribute('cx', qa[0]); pinYou.setAttribute('cy', qa[1]);
      pinHer.setAttribute('cx', qb[0]); pinHer.setAttribute('cy', qb[1]);
      doneYou.setAttribute('d', f > 0 ? path(M.you, M.dest, f) : '');
      doneHer.setAttribute('d', f > 0 ? path(M.her, M.dest, f) : '');
      var d = f >= 1 ? 0 : Math.round(km(a, b));
      distEl.textContent = '';
      distEl.appendChild(el('b', { text: d.toLocaleString('en-US') }));
      distEl.appendChild(document.createTextNode(' ' + M.unit + (f >= 1 && M.together ? ' · ' + M.together : '')));
      root.classList.toggle('met', f >= 1);
    }
    function set(f, animate) {
      cancelAnimationFrame(raf);
      if (cur === null || !animate || reduced || Math.abs(f - cur) < 1e-6) { draw(f); return; }
      var from = cur, t0 = null, dur = 1600;
      function step(ts) {
        if (t0 === null) t0 = ts;
        var t = Math.min(1, (ts - t0) / dur), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        draw(from + (f - from) * e);
        if (t < 1) raf = requestAnimationFrame(step); else draw(f);
      }
      raf = requestAnimationFrame(step);
    }
    return { set: set };
  })();

  function header(animate) {
    var dots = document.getElementById('dots'), done = doneCount();
    dots.textContent = '';
    // Each dot is a way back: any level she has reached can be opened again.
    for (var i = 0; i < N; i++) {
      (function (i) {
        var open = i <= state.max && i < N;
        var b = el('button', {
          type: 'button',
          'aria-label': 'Level ' + (i + 1) + (i < done ? ', done' : '') + (open ? '' : ', locked'),
          onclick: function () { if (open) go(i, 'play'); }
        });
        if (!open) b.disabled = true;
        if (i === state.level) b.setAttribute('aria-current', 'step');
        dots.appendChild(el('li', { class: (i < done ? 'done' : '') + (i === state.level ? ' now' : '') }, b));
      })(i);
    }
    map.set(done / N, animate);
    // The whole page turns from the beach to Japan at dusk while the last reveal is open.
    document.body.classList.toggle('japan', done === N && state.level === N - 1 && state.phase === 'reward');
  }

  /* -------------------------------------------------------------- photo */
  // Loads the level-1 photo; if it is missing, paints a stand-in so the puzzle still works.
  var photoCache = {};
  function getPhoto(path, cb) {
    if (photoCache[path]) { cb(photoCache[path]); return; }
    var img = new Image();
    img.onload = function () {
      photoCache[path] = { src: path, ratio: img.naturalWidth / img.naturalHeight, missing: false };
      cb(photoCache[path]);
    };
    img.onerror = function () {
      photoCache[path] = { src: paintStandIn(), ratio: 4 / 3, missing: true };
      cb(photoCache[path]);
    };
    img.src = path;
  }
  function paintStandIn() {
    var c = document.createElement('canvas'); c.width = 800; c.height = 600;
    var g = c.getContext('2d');
    var sky = g.createLinearGradient(0, 0, 0, 600);
    sky.addColorStop(0, '#24345c'); sky.addColorStop(.55, '#c2504f'); sky.addColorStop(.8, '#e7a94a'); sky.addColorStop(1, '#f3d58a');
    g.fillStyle = sky; g.fillRect(0, 0, 800, 600);
    g.fillStyle = '#fbe9b0'; g.beginPath(); g.arc(560, 380, 70, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2b2440'; g.beginPath(); g.moveTo(0, 470);
    g.bezierCurveTo(180, 380, 320, 520, 480, 440); g.bezierCurveTo(600, 390, 700, 470, 800, 420);
    g.lineTo(800, 600); g.lineTo(0, 600); g.fill();
    g.fillStyle = '#161226';
    [[250, 430], [290, 436]].forEach(function (p) {            // two small figures
      g.beginPath(); g.arc(p[0], p[1] - 62, 13, 0, Math.PI * 2); g.fill();
      g.fillRect(p[0] - 11, p[1] - 48, 22, 60);
    });
    g.fillStyle = 'rgba(255,255,255,.8)';
    [[90, 70], [200, 140], [330, 60], [470, 120], [640, 60], [730, 170], [130, 230], [400, 220]].forEach(function (s) {
      g.beginPath(); g.arc(s[0], s[1], 3, 0, Math.PI * 2); g.fill();
    });
    g.fillStyle = 'rgba(255,255,255,.9)'; g.textAlign = 'center';
    g.font = 'bold 34px Georgia, serif'; g.fillText('PLACEHOLDER PHOTO', 400, 300);
    return c.toDataURL('image/jpeg', .85);
  }

  // Full-screen view of a photo; a tap anywhere closes it.
  function zoom(src, caption) {
    var z = el("button", { class: "zoom", type: "button", "aria-label": "Close photo" }, [
      el("img", { src: src, alt: caption || "" }),
      caption ? el("span", { class: "zcap", text: caption }) : null,
      el("span", { class: "zclose", text: "Tap to close" })
    ]);
    z.addEventListener("click", function () { z.remove(); });
    document.body.appendChild(z); z.focus();
  }

  /* ------------------------------------------------------------- levels */
  var LEVELS = {};

  /* 1. Photo swap puzzle -------------------------------------------------- */
  LEVELS.puzzle = function (body, cfg, api) {
    var n = cfg.grid || 4, total = n * n;
    var order = scramble(total);            // order[pos] = tile that currently sits at pos
    var sel = -1, tiles = [], ready = false, finished = false;
    var wasHome = [], suppressClick = false;   // set up before getPhoto, which answers at once when the photo is cached
    var grid = el('div', { class: 'puzzle' });
    var loading = el('p', { class: 'loading', text: '…' });
    body.appendChild(loading);

    getPhoto(cfg.photo, function (photo) {
      if (!body.isConnected) return;
      loading.remove();
      grid.style.gridTemplateColumns = 'repeat(' + n + ', 1fr)';
      grid.style.aspectRatio = String(photo.ratio);
      grid.style.width = "min(100%, " + (58 * photo.ratio).toFixed(1) + "vh)";   // keep a tall photo on one screen
      for (var pos = 0; pos < total; pos++) {
        (function (pos) {
          var b = el('button', { class: 'tile', type: 'button' });
          wire(b, pos);
          b.style.backgroundImage = 'url("' + photo.src + '")';
          b.style.backgroundSize = (n * 100) + '% ' + (n * 100) + '%';
          tiles.push(b); grid.appendChild(b);
        })(pos);
      }
      grid.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      body.appendChild(grid);
      draw(); ready = true;
    });

    // Slide a tile from an offset back to its own cell.
    function glide(b, dx, dy) {
      if (reduced || (!dx && !dy)) { b.style.transform = ''; return; }
      b.classList.add('moving');
      b.style.transition = 'none';
      b.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      void b.offsetWidth;
      b.style.transition = 'transform .24s cubic-bezier(.2,.8,.2,1)';
      b.style.transform = '';
      setTimeout(function () { b.style.transition = ''; b.classList.remove('moving'); }, 280);
    }
    // Swap the pictures at cells a and b. `drop` is where a's picture was let go, relative to a.
    function swap(a, b, drop) {
      var vx = tiles[b].offsetLeft - tiles[a].offsetLeft, vy = tiles[b].offsetTop - tiles[a].offsetTop;
      var t = order[a]; order[a] = order[b]; order[b] = t; sel = -1;
      draw();
      glide(tiles[b], (drop ? drop.x : 0) - vx, (drop ? drop.y : 0) - vy);
      glide(tiles[a], vx, vy);
    }
    // Which cell is under this point?
    function cellAt(x, y) {
      var r = grid.getBoundingClientRect();
      for (var i = 0; i < tiles.length; i++) {
        var l = r.left + tiles[i].offsetLeft, t = r.top + tiles[i].offsetTop;
        if (x >= l && x < l + tiles[i].offsetWidth && y >= t && y < t + tiles[i].offsetHeight) return i;
      }
      return -1;
    }
    // Drag a tile onto another to swap them. A plain tap still selects (tap two to swap),
    // so it also works with a keyboard or if dragging is awkward.
    function wire(b, pos) {
      var id = null, sx = 0, sy = 0, dragging = false, over = -1;
      function setOver(t) {
        if (t === over) return;
        if (over >= 0) tiles[over].classList.remove('over');
        over = t;
        if (over >= 0) tiles[over].classList.add('over');
      }
      b.addEventListener('pointerdown', function (e) {
        if (finished || order[pos] === pos || id !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
        id = e.pointerId; sx = e.clientX; sy = e.clientY; dragging = false;
        try { b.setPointerCapture(id); } catch (x) { /* older browsers */ }
      });
      b.addEventListener('pointermove', function (e) {
        if (e.pointerId !== id) return;
        var dx = e.clientX - sx, dy = e.clientY - sy;
        if (!dragging) {
          if (dx * dx + dy * dy < 64) return;
          dragging = true; sel = -1; draw();
          b.classList.add('drag'); b.style.transition = 'none';
        }
        b.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.08)';
        var t = cellAt(e.clientX, e.clientY);
        setOver((t === pos || (t >= 0 && order[t] === t)) ? -1 : t);
      });
      function end(e, cancelled) {
        if (e.pointerId !== id) return;
        id = null;
        if (!dragging) return;                 // a plain tap; the click handler takes it
        dragging = false;
        suppressClick = true; setTimeout(function () { suppressClick = false; }, 60);
        var t = cancelled ? -1 : over, dx = e.clientX - sx, dy = e.clientY - sy;
        setOver(-1);
        b.classList.remove('drag');
        if (t >= 0) swap(pos, t, { x: dx, y: dy }); else glide(b, dx, dy);
      }
      b.addEventListener('pointerup', function (e) { end(e, false); });
      b.addEventListener('pointercancel', function (e) { end(e, true); });
      b.addEventListener('click', function () { if (!suppressClick) tap(pos); });
    }
    function buzz(pattern) { try {
      var ua = navigator.userActivation;
      if (navigator.vibrate && (!ua || ua.hasBeenActive)) navigator.vibrate(pattern);
    } catch (e) { /* no haptics */ } }

    function draw() {
      var home = 0, fresh = false;
      tiles.forEach(function (b, pos) {
        var t = order[pos], col = t % n, row = Math.floor(t / n), ok = t === pos;
        if (ok && !wasHome[pos] && ready && !reduced) {
          fresh = true; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
        }
        wasHome[pos] = ok;
        b.style.backgroundPosition = (col * 100 / (n - 1)) + '% ' + (row * 100 / (n - 1)) + '%';
        b.classList.toggle('locked', ok);
        b.classList.toggle('sel', pos === sel);
        b.setAttribute('aria-label', 'Row ' + (Math.floor(pos / n) + 1) + ', column ' + (pos % n + 1) + (ok ? ', in place' : ''));
        if (ok) home++;
      });
      if (home === total && !finished) {
        finished = true; buzz([20, 50, 30]);
        setTimeout(function () { grid.classList.add('solved'); }, reduced ? 0 : 300);
        api.solved();
      } else if (!finished) {
        if (fresh) buzz(15);
        api.say(home ? home + ' of ' + total + ' in place' : '', fresh);
      }
    }
    function tap(pos) {
      if (finished || order[pos] === pos) return;
      if (sel === -1) { sel = pos; draw(); }
      else if (sel === pos) { sel = -1; draw(); }
      else swap(sel, pos);
    }
    return {
      assist: function () {
        if (!ready || finished) return;
        for (var pos = 0; pos < total; pos++) {
          if (order[pos] !== pos) { swap(order.indexOf(pos), pos); return; }
        }
      }
    };
  };

  /* 2. Put the moments in order: tap photos onto a timeline ------------- */
  LEVELS.order = function (body, cfg, api) {
    var items = cfg.items, n = items.length;
    var show = scramble(n);                 // display order of the photos in the pool
    var slots = range(n).map(function () { return null; });   // slots[pos] = item index
    var used = range(n).map(function () { return false; });
    var locked = range(n).map(function () { return false; });
    var finished = false;
    var line = el('ol', { class: 'timeline' }), pool = el('div', { class: 'tpool' });
    body.appendChild(line); body.appendChild(pool);

    function pic(src) {
      var img = el('img', { src: src, alt: '', draggable: 'false' });
      img.onerror = function () { img.replaceWith(el('span', { class: 'nopic', text: '📷' })); };
      return img;
    }
    // Build each node once so images are not reloaded on every tap.
    var slotNodes = range(n).map(function (pos) {
      var b = el('button', { class: 'tslot', type: 'button', onclick: function () {
        if (locked[pos]) zoom(items[pos].photo, items[pos].date); else takeBack(pos);
      } });
      var li = el('li', null, [b, el('span', { class: 'tdate' })]);
      line.appendChild(li);
      return { li: li, btn: b, date: li.lastChild };
    });
    var poolNodes = [];
    show.forEach(function (it) {
      var b = el('button', { class: 'tphoto', type: 'button', 'aria-label': 'Moment', onclick: function () { place(it); } }, pic(items[it].photo));
      poolNodes[it] = b; pool.appendChild(b);
    });

    function draw() {
      slots.forEach(function (it, pos) {
        var s = slotNodes[pos];
        s.btn.textContent = '';
        if (it === null) s.btn.appendChild(el('span', { class: 'tnum', text: String(pos + 1) }));
        else s.btn.appendChild(pic(items[it].photo));
        s.btn.classList.toggle('filled', it !== null);
        s.btn.classList.toggle('locked', locked[pos]);
        s.btn.disabled = it === null;
        s.btn.setAttribute('aria-label', 'Place ' + (pos + 1) + (locked[pos] ? ', ' + items[pos].date : ''));
        s.date.textContent = locked[pos] ? (items[pos].date || '') : '';
      });
      poolNodes.forEach(function (b, it) {
        b.classList.toggle('used', used[it]);
        b.disabled = used[it];
      });
    }
    function evaluate() {
      var c = 0;
      slots.forEach(function (it, pos) {
        if (it === pos) { locked[pos] = true; c++; }
        else if (it !== null) { used[it] = false; slots[pos] = null; }
      });
      if (c === n) { draw(); finished = true; api.solved(); return; }
      api.say(c + ' of ' + n + ' in the right place');
      shake(line);
      draw();
    }
    function place(it) {
      if (finished || used[it]) return;
      var pos = slots.indexOf(null);
      if (pos < 0) return;
      slots[pos] = it; used[it] = true; api.say('');
      if (slots.indexOf(null) < 0) {
        draw();
        setTimeout(evaluate, reduced ? 0 : 450);   // let her see the last one land
      } else draw();
    }
    function takeBack(pos) {
      if (finished || locked[pos] || slots[pos] === null) return;
      used[slots[pos]] = false; slots[pos] = null; draw();
    }
    draw();
    return {
      assist: function () {
        if (finished) return;
        var pos = locked.indexOf(false);
        if (slots[pos] !== null) { used[slots[pos]] = false; slots[pos] = null; }
        var k = slots.indexOf(pos);
        if (k >= 0) slots[k] = null;
        slots[pos] = pos; used[pos] = true; locked[pos] = true;
        if (locked.every(Boolean)) { draw(); finished = true; api.solved(); }
        else if (slots.indexOf(null) < 0) evaluate();
        else { api.say(''); draw(); }
      }
    };
  };

  /* 3. Code lock ---------------------------------------------------------- */
  LEVELS.code = function (body, cfg, api) {
    var code = String(cfg.code).replace(/\D/g, ''), n = code.length;
    var digits = range(n).map(function () { return 0; });
    var locked = range(n).map(function () { return false; });
    var finished = false, dials = [];
    var groups = (cfg.groups && cfg.groups.length) ? cfg.groups : [{ label: '', size: n }];
    var lock = el('div', { class: 'lock' }), i = 0;

    groups.forEach(function (g) {
      var row = el('div', { class: 'dials' });
      for (var k = 0; k < g.size && i < n; k++, i++) {
        (function (idx) {
          var d = el('div', { class: 'dial' }, [
            el('button', { type: 'button', 'aria-label': 'Up', text: '▲', onclick: function () { turn(idx, 1); } }),
            el('div', { class: 'digit', text: '0' }),
            el('button', { type: 'button', 'aria-label': 'Down', text: '▼', onclick: function () { turn(idx, -1); } })
          ]);
          dials[idx] = d; row.appendChild(d);
        })(i);
      }
      lock.appendChild(el('div', { class: 'group' }, [el('div', { class: 'glabel', text: g.label || '' }), row]));
    });
    body.appendChild(lock);
    body.appendChild(el('div', { class: 'actions' }, el('button', { class: 'btn wide', type: 'button', text: cfg.button || 'Check', onclick: check })));

    function draw() {
      dials.forEach(function (d, idx) {
        d.children[1].textContent = String(digits[idx]);
        d.classList.toggle('locked', locked[idx]);
      });
    }
    function turn(idx, dir) {
      if (finished || locked[idx]) return;
      digits[idx] = (digits[idx] + dir + 10) % 10; api.say(''); draw();
    }
    function check() {
      if (finished) return;
      var c = 0;
      digits.forEach(function (d, idx) { if (String(d) === code[idx]) { locked[idx] = true; c++; } });
      draw();
      if (c === n) { finished = true; api.solved(); }
      else { api.say(c + ' of ' + n + ' digits right'); shake(lock); }
    }
    draw();
    return {
      assist: function () {
        if (finished) return;
        for (var idx = 0; idx < n; idx++) {
          if (!locked[idx]) { digits[idx] = Number(code[idx]); locked[idx] = true; break; }
        }
        draw();
        if (locked.every(Boolean)) { finished = true; api.solved(); }
      }
    };
  };

  /* 4. Memory match: each nicknamed photo card pairs with a city card ----- */
  LEVELS.memory = function (body, cfg, api) {
    var cards = [];
    cfg.pairs.forEach(function (p, id) { cards.push({ id: id, kind: 'photo' }); cards.push({ id: id, kind: 'city' }); });
    shuffle(cards);
    var up = [], matched = {}, timer = 0, finished = false, found = 0;
    var grid = el('div', { class: 'memory' });

    cards.forEach(function (card, idx) {
      var pair = cfg.pairs[card.id], back, face;
      if (card.kind === 'photo') {
        back = el('span', { class: 'back label' }, el('span', { text: pair.label }));
        face = el('span', { class: 'face photo' });
        var img = el('img', { alt: pair.label, draggable: 'false' });
        img.onerror = function () { img.replaceWith(el('span', { class: 'fallback', text: '📷' })); };
        img.src = pair.photo;
        face.appendChild(img);
        face.appendChild(el('span', { class: 'tag', text: pair.label }));
      } else {
        back = el('span', { class: 'back stamp', text: cfg.cityBack || '✈' });
        face = el('span', { class: 'face city' }, [
          el('span', { class: 'cityname', text: pair.city }),
          el('span', { class: 'citysub', text: pair.label })
        ]);
      }
      card.node = el('button', {
        class: 'mcard ' + card.kind, type: 'button',
        'aria-label': card.kind === 'photo' ? pair.label : 'City card ' + (idx + 1),
        onclick: function () { tap(idx); }
      }, [back, face]);
      grid.appendChild(card.node);
    });
    body.appendChild(grid);

    function close() {
      clearTimeout(timer); timer = 0;
      up.forEach(function (i) { cards[i].node.classList.remove('up'); });
      up = [];
    }
    function match(i, j) {
      [i, j].forEach(function (k) { cards[k].node.classList.remove('up'); cards[k].node.classList.add('matched'); matched[k] = true; });
      found++;
      if (found === cfg.pairs.length) { finished = true; api.solved(); }
      else api.say(found + ' of ' + cfg.pairs.length + ' pairs found', true);
    }
    function tap(idx) {
      if (matched[idx] && cards[idx].kind === 'photo') { var p = cfg.pairs[cards[idx].id]; zoom(p.photo, p.label + ' · ' + p.city); return; }
      if (finished || matched[idx] || up.indexOf(idx) >= 0) return;
      if (up.length === 2) close();           // tapping on moves things along; no waiting
      up.push(idx); cards[idx].node.classList.add('up');
      if (up.length < 2) return;
      var a = cards[up[0]], b = cards[up[1]];
      if (a.id === b.id && a.kind !== b.kind) { var i = up[0], j = up[1]; up = []; match(i, j); }
      else timer = setTimeout(close, 1800);
    }
    return {
      assist: function () {
        if (finished) return;
        close();
        for (var i = 0; i < cards.length; i++) {
          if (matched[i]) continue;
          for (var j = i + 1; j < cards.length; j++) {
            if (cards[j].id === cards[i].id) { match(i, j); return; }
          }
        }
      }
    };
  };

  /* 5. Unscramble the sentence -------------------------------------------- */
  LEVELS.words = function (body, cfg, api) {
    var words = cfg.sentence.trim().split(/\s+/), n = words.length;
    var show = scramble(n);                 // display order of the chips in the pool
    var slots = range(n).map(function () { return null; });   // slots[pos] = word index
    var used = range(n).map(function () { return false; });
    var locked = range(n).map(function () { return false; });
    var finished = false;
    var slotBox = el('div', { class: 'slots' }), pool = el('div', { class: 'pool' });
    body.appendChild(slotBox); body.appendChild(pool);

    function draw() {
      slotBox.textContent = ''; pool.textContent = '';
      slots.forEach(function (w, pos) {
        if (w === null) { slotBox.appendChild(el('span', { class: 'chip empty', 'aria-hidden': 'true' })); return; }
        var b = el('button', { class: 'chip' + (locked[pos] ? ' locked' : ''), type: 'button', text: words[w], onclick: function () { takeBack(pos); } });
        slotBox.appendChild(b);
      });
      show.forEach(function (w) {
        var b = el('button', { class: 'chip' + (used[w] ? ' used' : ''), type: 'button', text: words[w], onclick: function () { place(w); } });
        if (used[w]) { b.disabled = true; b.setAttribute('aria-hidden', 'true'); }
        pool.appendChild(b);
      });
    }
    function evaluate() {
      var c = 0;
      slots.forEach(function (w, pos) {
        if (w !== null && words[w] === words[pos]) { locked[pos] = true; c++; }
        else if (w !== null) { used[w] = false; slots[pos] = null; }
      });
      draw();
      if (c === n) { finished = true; api.solved(); }
      else { api.say(c + ' of ' + n + ' words in the right place'); shake(slotBox); }
    }
    function place(w) {
      if (finished || used[w]) return;
      var pos = slots.indexOf(null);
      if (pos < 0) return;
      slots[pos] = w; used[w] = true; api.say('');
      if (slots.indexOf(null) < 0) evaluate(); else draw();
    }
    function takeBack(pos) {
      if (finished || locked[pos] || slots[pos] === null) return;
      used[slots[pos]] = false; slots[pos] = null; draw();
    }
    draw();
    return {
      assist: function () {
        if (finished) return;
        var pos = locked.indexOf(false), w, k;
        if (slots[pos] !== null) { used[slots[pos]] = false; slots[pos] = null; }
        // Find a copy of the right word that is not already locked somewhere.
        for (w = 0; w < n; w++) {
          if (words[w] !== words[pos]) continue;
          k = slots.indexOf(w);
          if (k >= 0 && locked[k]) continue;
          if (k >= 0) slots[k] = null;
          break;
        }
        slots[pos] = w; used[w] = true; locked[pos] = true;
        if (locked.every(Boolean)) { draw(); finished = true; api.solved(); }
        else if (slots.indexOf(null) < 0) evaluate();
        else { api.say(''); draw(); }
      }
    };
  };

  /* ------------------------------------------------------------ rewards */
  var REWARDS = {};

  function missingNote(r) {
    return el('div', { class: 'missing' }, [
      r.missing || '',
      C.placeholderMode ? el('small', { text: 'missing file: ' + r.file }) : null
    ]);
  }

  REWARDS.photo = function (box, r, cfg, done) {
    var fig = el('figure', { class: 'polaroid' });
    box.appendChild(fig);
    getPhoto(cfg.photo, function (photo) {
      fig.appendChild(el('img', { src: photo.src, alt: r.caption || '' }));
      fig.appendChild(el('figcaption', { text: r.caption || '' }));
    });
    if (r.note) box.appendChild(el('p', { class: 'center', text: r.note }));
    done();
  };

  REWARDS.letter = function (box, r, cfg, done) {
    var env = el('button', { class: 'envelope', type: 'button', onclick: open }, [
      el('span', { class: 'seal', text: '♥' }),
      el('span', { class: 'lbl', text: r.envelope || '' })
    ]);
    box.appendChild(env);
    function open() {
      var kids = [el('p', { text: r.greeting || '' })];
      (r.paragraphs || []).forEach(function (p) { kids.push(el('p', { text: p })); });
      kids.push(el('p', { text: r.signoff || '' }));
      kids.push(el('p', { class: 'sig', text: r.signature || '' }));
      env.replaceWith(el('div', { class: 'letter' }, kids));
      done();
    }
  };

  function media(tag) {
    return function (box, r, cfg, done) {
      var wrap = el('div', { class: 'media' });
      var m = el(tag, { controls: '', preload: 'metadata', playsinline: '' });   // playback only ever starts from her tap
      if (tag === 'video' && r.poster) m.setAttribute('poster', r.poster);
      m.addEventListener('error', function () { wrap.textContent = ''; wrap.appendChild(missingNote(r)); });
      m.src = r.file;
      wrap.appendChild(m);
      box.appendChild(wrap);
      if (r.note) box.appendChild(el('p', { class: 'center', text: r.note }));
      done();
    };
  }
  REWARDS.audio = media('audio');
  REWARDS.video = media('video');

  // The finale: a postcard "from the future", then a wish list she builds and sends back.
  REWARDS.postcard = function (box, r) {
    function back() {
      var card = el('div', { class: 'postcard back' }, [
        el('span', { class: 'postmark', text: r.postmark || '' }),
        el('span', { class: 'stamp', text: r.stamp || '' }),
        r.to ? el('p', { class: 'addr', text: r.to }) : null,
        r.from ? el('p', { class: 'addr', text: r.from }) : null,
        el('h3', { class: 'place', text: r.place || '' })
      ]);
      (r.lines || []).forEach(function (l) { card.appendChild(el('p', { class: 'msg', text: l })); });
      return card;
    }
    function wishList() {
      var out = el('div');
      var chips = el('div', { class: 'wishes' });
      (r.wishes || []).forEach(function (w) {
        var b = el('button', { class: 'wishchip', type: 'button', text: w, 'aria-pressed': String(state.picks.indexOf(w) >= 0) });
        b.addEventListener('click', function () {
          var i = state.picks.indexOf(w);
          if (i >= 0) state.picks.splice(i, 1); else state.picks.push(w);
          b.setAttribute('aria-pressed', String(i < 0)); save();
        });
        chips.appendChild(b);
      });
      function message() {
        return state.picks.length ? r.shareIntro + '\n' + state.picks.join('\n') : r.shareEmpty;
      }
      function fallback(text) {
        out.textContent = '';
        var ta = el('textarea', { class: 'sharetext', readonly: '' }); ta.value = text;
        out.appendChild(ta); ta.focus(); ta.select();
      }
      function send() {
        var text = message();
        if (navigator.share) {
          navigator.share({ text: text }).catch(function (e) { if (!e || e.name !== 'AbortError') copy(text); });
        } else copy(text);
      }
      function copy(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            out.textContent = ''; out.appendChild(el('p', { class: 'feedback good', text: r.copied || '' }));
          }, function () { fallback(text); });
        } else fallback(text);
      }
      return el('section', { class: 'wish' }, [
        el('h3', { text: r.wishTitle || '' }),
        el('p', { class: 'prompt', text: r.wishPrompt || '' }),
        chips,
        el('div', { class: 'actions' }, el('button', { class: 'btn wide', type: 'button', text: r.shareButton || 'Share', onclick: send })),
        out,
        el('p', { class: 'closing', text: r.closing || '' })
      ]);
    }
    function reveal(animate) {
      box.textContent = '';
      if (window.SCENES && window.SCENES.japan) {
        var hero = el('div', { class: 'jp-hero' });
        hero.innerHTML = window.SCENES.japan;      // fixed illustration markup, not user content
        box.appendChild(hero);
      }
      box.appendChild(back());
      box.appendChild(wishList());
      if (!state.revealed) { state.revealed = true; save(); }
      header(animate);
    }
    if (state.revealed) { reveal(false); return; }
    box.appendChild(el('button', { class: 'postcard front', type: 'button', onclick: function () { reveal(true); window.scrollTo(0, 0); } }, [
      el('span', { class: 'big', text: r.frontEmoji || '' }),
      el('span', { class: 'ttl', text: r.frontTitle || '' }),
      el('span', { class: 'tap', text: r.frontHint || '' })
    ]));
  };

  /* ------------------------------------------------------------ screens */
  function go(level, phase) {
    state.level = level; state.phase = phase;
    if (phase === 'reward') state.max = Math.max(state.max, level + 1);
    save(); render(true);
  }

  // Back / Next row at the top of each card. Back always works; Next only
  // appears for a step she has already unlocked, so nothing can be skipped.
  function navRow() {
    var idx = state.level, play = state.phase === 'play';
    var back = play ? (idx > 0 ? [idx - 1, 'reward'] : [-1, 'intro']) : [idx, 'play'];
    var next = play && idx < state.max ? [idx, 'reward'] : null;
    return el('div', { class: 'nav' }, [
      el('button', { class: 'navbtn', type: 'button', text: '‹ Back', onclick: function () { go(back[0], back[1]); } }),
      next ? el('button', { class: 'navbtn', type: 'button', text: 'What it unlocked ›', onclick: function () { go(next[0], next[1]); } }) : null
    ]);
  }

  function renderIntro() {
    var I = C.intro, kids = [el('p', { class: 'eyebrow', text: I.eyebrow || '' }), el('h2', { text: C.title })];
    (I.lines || []).forEach(function (l) { kids.push(el('p', { text: l })); });
    kids.push(el('div', { class: 'actions' }, el('button', { class: 'btn wide', type: 'button', text: I.button || 'Start', onclick: function () { go(0, 'play'); } })));
    main.appendChild(el('section', { class: 'card' }, kids));
  }

  function renderLevel() {
    var idx = state.level, cfg = C.levels[idx];
    var body = el('div', { class: 'body' });
    var feedback = el('p', { class: 'feedback', role: 'status' });
    var hintText = el('p', { class: 'hinttext', role: 'status' });
    var hintBtn = el('button', { class: 'btn ghost wide', type: 'button', text: 'Need a hint?' });
    var hints = cfg.hints || [], asked = 0, over = false;

    main.appendChild(el('section', { class: 'card' }, [
      navRow(),
      el('p', { class: 'eyebrow', text: 'Level ' + (idx + 1) + ' of ' + N }),
      el('h2', { text: cfg.title }),
      el('p', { class: 'prompt', text: cfg.prompt }),
      body, feedback,
      el('div', { class: 'hintbox' }, [hintBtn, hintText])
    ]));

    var api = {
      say: function (msg, good) { if (over) return; feedback.textContent = msg; feedback.classList.toggle('good', !!good); },
      solved: function () {
        if (over) return;
        feedback.textContent = '✓'; feedback.classList.add('good');
        over = true; hintBtn.disabled = true;
        setTimeout(function () { if (state.level === idx && state.phase === 'play') go(idx, 'reward'); }, reduced ? 300 : 1100);
      }
    };
    var level = LEVELS[cfg.type](body, cfg, api);

    // Written hints first; after that every press does one more piece for her,
    // so pressing it enough times always finishes the level.
    hintBtn.addEventListener('click', function () {
      if (over) return;
      if (asked < hints.length) {
        hintText.textContent = hints[asked];
        asked++;
        if (asked === hints.length) hintBtn.textContent = 'Still stuck? Do one for me';
      } else {
        level.assist();
        hintBtn.textContent = 'Do another one for me';
      }
    });
    if (!hints.length) hintBtn.textContent = 'Stuck? Do one for me';
  }

  function renderReward() {
    var idx = state.level, cfg = C.levels[idx], r = cfg.reward;
    var box = el('div', { class: 'reward' });
    var actions = el('div', { class: 'actions' });
    main.appendChild(el('section', { class: 'card' }, [
      navRow(),
      el('p', { class: 'eyebrow', text: 'Level ' + (idx + 1) + ' of ' + N + ' · unlocked' }),
      el('h2', { text: r.heading || '' }),
      box, actions
    ]));
    REWARDS[r.kind](box, r, cfg, function () {
      if (idx < N - 1 && !actions.firstChild) {
        actions.appendChild(el('button', { class: 'btn wide', type: 'button', text: 'Continue', onclick: function () { go(idx + 1, 'play'); } }));
      }
    });
    if (idx === N - 1) {
      main.appendChild(el('button', { class: 'again', type: 'button', text: 'Start again from the beginning', onclick: function () {
        state.max = 0; state.revealed = false; state.picks = []; go(-1, 'intro');
      } }));
    }
  }

  function render(animate) {
    main.textContent = '';
    if (state.level < 0) renderIntro();
    else if (state.phase === 'play') renderLevel();
    else renderReward();
    header(animate);
    window.scrollTo(0, 0);
  }

  /* --------------------------------------------------------------- boot */
  document.getElementById('site-title').textContent = C.title;
  if (C.placeholderMode) document.body.appendChild(el('div', { class: 'ribbon', text: 'Prototype · placeholder content' }));
  load();
  render(false);
})();
