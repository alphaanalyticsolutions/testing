// Yashraj Sharma, portfolio. No libraries: every chart on the site is drawn here.
{
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.append(n);
    return n;
  };

  /* ── Small page behaviours ───────────────────────────── */

  // Red-pen strike-throughs draw themselves when they scroll into view
  const penWatch = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('on'); penWatch.unobserve(e.target); }
  }), { threshold: 0.9 });
  $$('.pen').forEach(p => penWatch.observe(p));

  // Copy email
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const was = b.textContent;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Email copied'; }
    catch { b.textContent = b.dataset.copy; }
    setTimeout(() => { b.textContent = was; }, 2600);
  }));

  // Colours and brightness
  const root = document.documentElement;
  const pal = $('#themes');
  if (pal) {
    const sws = $$('.sw', pal), modes = $$('.mode', pal), meta = $('meta[name="theme-color"]');
    const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } };
    const sync = () => {
      const p = root.dataset.palette || 'tea', m = root.dataset.theme || 'auto';
      sws.forEach(b => { const on = b.dataset.p === p; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
      modes.forEach(b => { const on = b.dataset.m === m; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
      if (meta) meta.content = getComputedStyle(root).getPropertyValue('--cover-0').trim() || '#047258';
      if (nm) nm.textContent = (sws.find(b => b.dataset.p === p) || sws[0]).getAttribute('aria-label');
    };
    const nm = $('.sw-name', pal);
    sws.forEach(b => {
      b.addEventListener('pointerenter', () => { if (nm) nm.textContent = b.getAttribute('aria-label'); });
      b.addEventListener('pointerleave', sync);
    });
    const change = fn => {
      const run = () => { fn(); sync(); };
      if (document.startViewTransition && !still) document.startViewTransition(run); else run();
    };
    const setPal = p => change(() => { if (p === 'tea') delete root.dataset.palette; else root.dataset.palette = p; save('ys-palette', p); });
    const setMode = m => change(() => { if (m === 'auto') delete root.dataset.theme; else root.dataset.theme = m; save('ys-theme', m); });
    const radios = (list, key, set) => {
      list.forEach((b, i) => {
        b.addEventListener('click', () => set(b.dataset[key]));
        b.addEventListener('keydown', e => {
          const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (!step) return;
          e.preventDefault();
          const n = list[(i + step + list.length) % list.length];
          n.focus(); set(n.dataset[key]);
        });
      });
    };
    radios(sws, 'p', setPal);
    radios(modes, 'm', setMode);
    $('[data-shuffle]', pal).addEventListener('click', () => {
      const others = sws.filter(b => b.getAttribute('aria-checked') !== 'true');
      const pick = others[Math.floor(Math.random() * others.length)];
      setPal(pick.dataset.p); pick.scrollIntoView({ block: 'nearest' });
    });
    pal.addEventListener('toggle', e => { if (e.newState === 'open') { sync(); (sws.find(b => b.tabIndex === 0) || sws[0]).focus({ preventScroll: true }); } });
    sync();
  }

  // Tooltip shared by the charts
  const tip = document.createElement('div');
  tip.className = 'tip';
  tip.setAttribute('aria-hidden', 'true');
  document.body.append(tip);
  const tipOn = (el, text) => {
    const show = () => {
      tip.textContent = text;
      const r = el.getBoundingClientRect(), t = tip.getBoundingClientRect();
      const x = Math.max(8, Math.min(innerWidth - t.width - 8, r.left + r.width / 2 - t.width / 2));
      const y = r.top - t.height - 8 < 8 ? r.bottom + 8 : r.top - t.height - 8;
      tip.style.transform = `translate(${x}px, ${y}px)`;
      tip.classList.add('on');
    };
    const hide = () => tip.classList.remove('on');
    el.addEventListener('pointerenter', show);
    el.addEventListener('pointerleave', hide);
  };
  addEventListener('scroll', () => tip.classList.remove('on'), { passive: true });

  /* ── Hero: 10,000 customers ──────────────────────────── */

  const heroBox = $('#field');
  if (heroBox) {
    const N = 10000;
    // Counts from the bank churn dataset. Dots are numbered: leavers first, then stayers.
    const LEFT = 2037;
    const CARD_LEFT = 1424, CARD_STAY = 5631;              // held the bank's credit card
    const PROD_LEFT = [1409, 348, 280], PROD_STAY = [3675, 4242, 46]; // 1, 2, 3+ products

    const cv = $('canvas', heroBox), ctx = cv.getContext('2d');
    const say = $('#say'), next = $('#say-next');
    const x0 = new Float32Array(N), y0 = new Float32Array(N), x1 = new Float32Array(N), y1 = new Float32Array(N), wait = new Float32Array(N);

    let seed = 7;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const shuffled = n => { const a = Uint16Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const scatter = shuffled(N);

    // Four groups: 0 left+card, 1 left+no card, 2 stayed+card, 3 stayed+no card
    const group = new Uint8Array(N);
    for (let i = 0; i < N; i++) group[i] = i < LEFT ? (i < CARD_LEFT ? 0 : 1) : (i - LEFT < CARD_STAY ? 2 : 3);

    let W = 0, H = 0, dpr = 1, size = 4;
    let alpha = [1, 1, 0.34, 0.34], a0 = alpha.slice(), a1 = alpha.slice();
    let mode = still ? 'claim' : 'all', t0 = 0, raf = 0, tags = [];

    const steps = {
      all: { say: say.textContent, btn: next.textContent, to: 'check', alpha: [1, 1, 0.34, 0.34] },
      claim: { say: say.textContent, btn: next.textContent, to: 'check', alpha: [1, 0.6, 0.32, 0.32] },
      check: { say: '71% of the customers who stayed had that card too. It isn’t why people leave.', btn: 'So what is?', to: 'answer', alpha: [1, 0.6, 0.6, 0.32] },
      answer: { say: 'How many products they hold. With two, 8% leave. With three or four, 86% do.', btn: 'Start again', to: 'claim', alpha: [1, 1, 0.34, 0.34] }
    };

    // Largest dot spacing for which fits(spacing) is true
    const fit = fits => { let s = 14; while (s > 1.5 && !fits(s)) s -= 0.05; return s; };
    const narrow = () => W < 560;

    const layouts = {
      all() {
        const s = fit(s => Math.floor(W / s) * Math.floor(H / s) >= N);
        const cols = Math.floor(W / s);
        const pitch = W / cols;
        for (let i = 0; i < N; i++) { const k = scatter[i]; x1[i] = (k % cols) * pitch; y1[i] = Math.floor(k / cols) * s; }
        return { s, tags: [] };
      },
      bands(split) {
        const head = narrow() ? 26 : 32, mid = narrow() ? 22 : 24;
        const plan = s => {
          const cols = Math.floor(W / s), gapC = Math.max(1, Math.round(12 / s));
          const use = cols - gapC, ca = Math.round(use * CARD_LEFT / LEFT);
          const rl = Math.max(Math.ceil(CARD_LEFT / ca), Math.ceil((LEFT - CARD_LEFT) / (use - ca)));
          const STAY = N - LEFT, cb = Math.round(use * CARD_STAY / STAY);
          const rs = Math.max(Math.ceil(CARD_STAY / cb), Math.ceil((STAY - CARD_STAY) / (use - cb)));
          return { cols, gapC, use, ca, rl, cb, rs, h: head + rl * s + mid + head + rs * s };
        };
        const s = fit(s => plan(s).h <= H), p = plan(s), pitch = W / p.cols;
        const yl = head, ys = head + p.rl * s + mid + head;
        const put = (i, k, c, col, y) => { x1[i] = (col + k % c) * pitch; y1[i] = y + Math.floor(k / c) * s; };
        for (let i = 0; i < N; i++) {
          if (i < CARD_LEFT) put(i, i, p.ca, 0, yl);
          else if (i < LEFT) put(i, i - CARD_LEFT, p.use - p.ca, p.ca + p.gapC, yl);
          else {
            const k = i - LEFT;
            if (!split) put(i, k, p.cols, 0, ys);
            else if (k < CARD_STAY) put(i, k, p.cb, 0, ys);
            else put(i, k - CARD_STAY, p.use - p.cb, p.cb + p.gapC, ys);
          }
        }
        const n = narrow(), ty = y => y - (n ? 22 : 28);
        const t = [
          { x: 0, y: ty(yl), h: '<b>70%</b> of leavers had the card' },
          { x: (p.ca + p.gapC) * pitch, y: ty(yl), h: '<b>30%</b> didn’t' }
        ];
        if (split) t.push(
          { x: 0, y: ty(ys), h: '<b>71%</b> of stayers had it too' },
          { x: (p.cb + p.gapC) * pitch, y: ty(ys), h: '<b>29%</b> didn’t' });
        else t.push({ x: 0, y: ty(ys), h: '7,963 stayed', dim: 1 });
        return { s, tags: t };
      },
      claim() { return this.bands(false); },
      check() { return this.bands(true); },
      answer() {
        const head = narrow() ? 48 : 34, n = [0, 1, 2].map(k => PROD_LEFT[k] + PROD_STAY[k]);
        const plan = s => {
          const rows = Math.floor((H - head) / s), g = Math.max(2, Math.round(16 / s));
          const c = n.map(v => Math.ceil(v / rows));
          return { rows, g, c, cols: c[0] + c[1] + c[2] + 2 * g };
        };
        const s = fit(s => { const p = plan(s); return p.cols * s <= W; }), p = plan(s), pitch = W / p.cols;
        const col = [0, p.c[0] + p.g, p.c[0] + p.c[1] + 2 * p.g];
        const base = head + (p.rows - 1) * s;
        const place = (start, counts, offs) => {
          let i = start;
          counts.forEach((cnt, k) => { for (let j = 0; j < cnt; j++, i++) { const q = j + offs[k]; x1[i] = (col[k] + q % p.c[k]) * pitch; y1[i] = base - Math.floor(q / p.c[k]) * s; } });
        };
        place(0, PROD_LEFT, [0, 0, 0]);
        place(LEFT, PROD_STAY, PROD_LEFT);
        const br = narrow() ? '<br>' : ' ';
        const t = [
          { x: 0, h: `<b>28%</b>${br}left with 1 product` }, { x: col[1] * pitch, h: `<b>8%</b>${br}left with 2` },
          { x: W, h: `<b>86%</b>${br}with 3 or 4`, end: 1 }];
        t.forEach(v => { v.y = head - (narrow() ? 42 : 30); });
        return { s, tags: t };
      }
    };

    const sprite = document.createElement('canvas');
    const makeSprite = () => {
      const d = Math.max(1.4, size) * dpr;
      sprite.width = sprite.height = Math.ceil(d) + 2;
      const c = sprite.getContext('2d');
      c.fillStyle = '#fff'; c.beginPath(); c.arc(sprite.width / 2, sprite.width / 2, d / 2, 0, 7); c.fill();
    };

    const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const MOVE = 900, SPREAD = 450;
    const draw = now => {
      const el = now - t0, done = el >= MOVE + SPREAD;
      ctx.clearRect(0, 0, cv.width, cv.height);
      const k = Math.min(1, el / (MOVE + SPREAD));
      for (let g = 0; g < 4; g++) alpha[g] = a0[g] + (a1[g] - a0[g]) * k;
      let last = -1;
      for (let i = N - 1; i >= 0; i--) {
        const g = group[i];
        if (g !== last) { ctx.globalAlpha = alpha[g]; last = g; }
        const t = done ? 1 : ease(Math.max(0, Math.min(1, (el - wait[i] * SPREAD) / MOVE)));
        ctx.drawImage(sprite, (x0[i] + (x1[i] - x0[i]) * t) * dpr, (y0[i] + (y1[i] - y0[i]) * t) * dpr);
      }
      if (done) { x0.set(x1); y0.set(y1); raf = 0; $$('.field-tag', heroBox).forEach(n => n.classList.add('on')); }
      else raf = requestAnimationFrame(draw);
    };

    const go = (name, jump) => {
      mode = name;
      const st = steps[name];
      say.textContent = st.say; next.textContent = st.btn;
      a0 = alpha.slice(); a1 = st.alpha;
      if (raf) { // freeze where the dots are now
        const el = performance.now() - t0;
        for (let i = 0; i < N; i++) { const t = ease(Math.max(0, Math.min(1, (el - wait[i] * SPREAD) / MOVE))); x0[i] += (x1[i] - x0[i]) * t; y0[i] += (y1[i] - y0[i]) * t; }
        cancelAnimationFrame(raf);
      }
      const r = layouts[name]();
      size = Math.max(1.3, r.s * 0.64); makeSprite();
      $$('.field-tag', heroBox).forEach(n => n.remove());
      r.tags.forEach(t => {
        const n = document.createElement('div');
        n.className = 'field-tag' + (t.end ? ' end' : '');
        n.innerHTML = t.h; n.style.left = t.x + 'px'; n.style.top = t.y + 'px';
        if (t.dim) n.style.color = 'var(--on-red-soft)';
        heroBox.append(n);
      });
      for (let i = 0; i < N; i++) wait[i] = jump ? 0 : 0.75 * x1[i] / W + 0.25 * rnd();
      if (jump || still) { x0.set(x1); y0.set(y1); t0 = performance.now() - 1e5; draw(performance.now()); }
      else { t0 = performance.now(); raf = requestAnimationFrame(draw); }
    };

    let started = false;
    const measure = () => {
      const r = heroBox.getBoundingClientRect();
      if (!r.width || (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1)) return;
      W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      go(mode, true);
      if (!started && !still) {
        started = true;
        setTimeout(() => { if (mode === 'all') go('claim'); }, 1100);
      }
    };
    const heroWatch = new ResizeObserver(measure);
    heroWatch.observe(heroBox);
    next.hidden = false;
    next.addEventListener('click', () => go(steps[mode].to));
  }

  /* ── Loan cut-off slider ─────────────────────────────── */

  // [cut-off, risky refused, risky approved, good refused, good approved], from the project notebook
  const CUTS = [
    [0.42, 28, 37, 2, 118], [0.55, 35, 30, 24, 96], [0.60, 44, 21, 37, 83], [0.65, 48, 17, 50, 70], [0.70, 54, 11, 83, 37],
    [0.72, 56, 9, 90, 30], [0.73, 56, 9, 94, 26], [0.75, 56, 9, 101, 19], [0.78, 59, 6, 111, 9], [0.80, 60, 5, 112, 8]
  ];
  const loanVerdict = [
    'Almost everyone gets a loan, including most of the risky applicants.',
    'Fewer risky loans, but approvals are no more reliable than before.',
    'A fair trade: risky approvals nearly halve and four in five approvals are good.',
    'This is as reliable as it gets. Every step past here makes approvals worse.',
    'Now it backfires. Most good customers are refused and approvals get less reliable.',
    'Only 9 risky loans, which looks great until you see the 90 good customers turned away.',
    'Stricter again, and approvals are now less reliable than at the start.',
    'One in three approvals is risky. Being strict has stopped helping.',
    'Fifteen loans approved, and six of them are risky.',
    'Thirteen loans approved, and five of them are risky.'
  ];

  const loan = $('#loan');
  if (loan) {
    const svg = $('svg', loan), range = $('input', loan), out = $('.loan-out', loan);
    const yes = $('[data-yes]', loan), no = $('[data-no]', loan);
    const GOOD = 120, RISK = 65;
    const dots = [];
    for (let i = 0; i < GOOD; i++) dots.push({ risk: false, rank: i, el: svgEl('circle', { class: 'g' }, svg) });
    for (let i = 0; i < RISK; i++) dots.push({ risk: true, rank: i, el: svgEl('rect', { class: 'r' }, svg) });

    const paint = () => {
      const i = +range.value, [cut, rn, ry, gn, gy] = CUTS[i];
      const W = svg.clientWidth; if (!W) return;
      const gap = W < 480 ? 16 : Math.min(36, Math.max(16, innerWidth * 0.03)), zone = (W - gap) / 2;
      const cols = W < 480 ? 11 : 14, step = zone / cols, r = step * 0.36;
      const H = Math.ceil(172 / cols) * step;
      svg.style.height = H + 'px';
      const spot = (x, k) => [x + (k % cols) * step + step / 2, Math.floor(k / cols) * step + step / 2];
      dots.forEach(d => {
        const ok = d.risk ? d.rank < ry : d.rank < gy;
        const k = d.risk ? (ok ? d.rank : d.rank - ry) : (ok ? ry + d.rank : rn + d.rank - gy);
        const [x, y] = spot(ok ? 0 : zone + gap, k);
        if (d.risk) {
          const q = r * 1.62; d.el.setAttribute('width', q); d.el.setAttribute('height', q); d.el.setAttribute('rx', 1.5);
          d.el.setAttribute('x', -q / 2); d.el.setAttribute('y', -q / 2);
          d.el.style.transform = `translate(${x}px, ${y}px) rotate(45deg)`;
        } else { d.el.setAttribute('r', r); d.el.style.transform = `translate(${x}px, ${y}px)`; }
      });
      yes.textContent = ry + gy; no.textContent = rn + gn;
      const prec = Math.round(100 * gy / (gy + ry));
      range.style.setProperty('--p', (i / (CUTS.length - 1) * 100) + '%');
      range.setAttribute('aria-valuetext', `Cut-off ${cut.toFixed(2)}: ${ry + gy} approved, ${ry} of them risky, ${gn} good customers refused`);
      out.innerHTML = `At a cut-off of <span class="num">${cut.toFixed(2)}</span>, <b>${ry} risky</b> applicants get a loan, <b>${gn} good</b> ones are turned away, and <b>${prec}%</b> of approvals are good. ${loanVerdict[i]}`;
    };
    range.max = CUTS.length - 1;
    range.addEventListener('input', paint);
    const loanWatch = new ResizeObserver(paint);
    loanWatch.observe(svg.parentElement);
    paint();
  }

  /* ── Year calendar: the swapped dates ────────────────── */

  const cal = $('#cal');
  if (cal) {
    const svg = $('svg', cal), btn = $('button', cal), text = $('.cal-bar p', cal);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const days = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; // 2024
    const said = [text.textContent, 'Swap day and month back on the red ones and all eleven land in the first twelve days of November.'];
    const label = ['Fix the dates', 'Show the mistake'];
    let fixed = false, strays = [], geo = null;

    const settle = () => {
      svg.classList.toggle('fixed', fixed);
      strays.forEach(s => {
        const [m, d] = fixed ? [10, s.m + 1] : [s.m, 11];
        s.el.style.transform = `translate(${geo.x(d)}px, ${geo.y(m)}px)`;
      });
    };
    const build = () => {
      const W = svg.clientWidth; if (!W) return;
      svg.replaceChildren(); strays = [];
      const left = W < 560 ? 32 : 48, top = 24, gap = W < 560 ? 1.5 : 4;
      const cw = (W - left + gap) / 31, ch = Math.min(cw, W < 560 ? 22 : 30), w = cw - gap, h = (W < 560 ? 20 : ch) - gap, rh = h + gap;
      svg.style.height = top + rh * 12 + 'px';
      geo = { x: d => left + (d - 1) * cw, y: m => top + m * rh };
      const cell = (cls, x, y) => svgEl('rect', { class: cls, width: w, height: h, rx: W < 560 ? 1.5 : 3, x, y }, svg);
      for (const d of [1, 11, 21, 31]) { const t = svgEl('text', { x: geo.x(d) + w / 2, y: 13, 'text-anchor': 'middle', class: d === 11 ? 'hot' : '' }, svg); t.textContent = d; }
      months.forEach((n, m) => {
        const t = svgEl('text', { x: 0, y: geo.y(m) + h / 2 + 5, class: m === 10 ? 'hot' : '' }, svg); t.textContent = n;
        for (let d = 1; d <= days[m]; d++) {
          const c = cell(m === 10 ? 'c1' : 'c0', geo.x(d), geo.y(m));
          if (m === 10) tipOn(c, `${d} November 2024: ads ran`);
        }
      });
      months.forEach((n, m) => {
        if (m === 10) return;
        const el = cell('c2', 0, 0);
        strays.push({ m, el });
        tipOn(el, `Read as 11 ${n}, really ${m + 1} November`);
      });
      settle();
    };
    btn.hidden = false;
    btn.addEventListener('click', () => { fixed = !fixed; text.textContent = said[+fixed]; btn.textContent = label[+fixed]; settle(); });
    const calWatch = new ResizeObserver(() => { if (svg.clientWidth !== (geo && geo.W)) { build(); if (geo) geo.W = svg.clientWidth; } });
    calWatch.observe(cal);
  }

  /* ── Strip plot: what moves churn ────────────────────── */

  const strip = $('#strip');
  if (strip) {
    const svg = $('svg', strip);
    const rows = [
      ['Credit card', [[20.2, 'Has card'], [20.8, 'No card']], 1],
      ['Credit score', [[19.3, 'Good'], [20.6, 'Moderate'], [22.0, 'Bad']], 1],
      ['Activity', [[14.3, 'Active', 'end'], [26.9, 'Inactive', 'start']]],
      ['Country', [[16.2, 'France', 'end'], [16.7, 'Spain', ''], [32.4, 'Germany', 'start']]],
      ['Products held', [[7.6, 'Two', 'mid'], [27.7, 'One', 'mid'], [82.7, 'Three', 'mid'], [100, 'Four', 'mid']]]
    ];
    const build = () => {
      const W = svg.clientWidth; if (!W) return;
      svg.replaceChildren();
      const small = W < 560, left = small ? 0 : 148, right = 18, top = 34, rh = small ? 84 : 68;
      const H = top + rh * rows.length + 30;
      svg.style.height = H + 'px';
      const x = v => left + 14 + (W - left - 14 - right) * v / 100;
      const put = (tag, attrs, str, parent = svg) => { const n = svgEl(tag, attrs, parent); if (str !== undefined) n.textContent = str; return n; };
      [0, 25, 50, 75, 100].forEach(v => put('text', { class: 'ax', x: x(v), y: H - 6, 'text-anchor': v === 100 ? 'end' : 'middle' }, v + '%'));
      put('line', { class: 'avg', x1: x(20.4), x2: x(20.4), y1: top - 14, y2: H - 26 });
      put('text', { x: x(20.4) + 8, y: top - 4 }, 'Average: 20% of customers left');
      rows.forEach(([name, pts, nil], i) => {
        const y = top + rh * i + (small ? 50 : 34), g = put('g', { class: nil ? 'null' : '' });
        put('line', { class: 'rule', x1: left ? 0 : 0, x2: W, y1: y + rh - (small ? 50 : 34), y2: y + rh - (small ? 50 : 34) });
        put('text', { class: 'row', x: 0, y: small ? y - 22 : y + 6 }, name, g);
        const vs = pts.map(p => p[0]);
        put('line', { class: 'span', x1: x(Math.min(...vs)), x2: x(Math.max(...vs)), y1: y, y2: y }, undefined, g);
        pts.forEach(([v, n]) => {
          const c = put('circle', { class: 'dot', cx: x(v), cy: y, r: 8 }, undefined, g);
          tipOn(c, `${n}: ${v < 100 ? v.toFixed(1) : 100}% left`);
        });
        const t = (v, s, anchor, dx = 0, dy = 5) => put('text', { x: x(v) + dx, y: y + dy, 'text-anchor': anchor }, s, g);
        if (nil) t(Math.max(...vs), 'No difference' + (name === 'Credit score' ? ' to speak of' : ''), 'start', 16);
        else if (name === 'Activity') { t(14.3, 'Active', 'end', -14); t(26.9, 'Inactive, 27%', 'start', 14); }
        else if (name === 'Country') { small ? t(16.4, 'France, Spain', 'middle', 0, 27) : t(16.2, 'France, Spain', 'end', -14); t(32.4, 'Germany, 32%', 'start', 14); }
        else pts.forEach(([v, n]) => t(v, small ? n : `${n}, ${Math.round(v)}%`, v > 50 ? 'end' : 'middle', v > 50 ? 8 : 0, 27));
      });
    };
    const stripWatch = new ResizeObserver(build);
    stripWatch.observe(strip);
  }

  /* ── Precision by cut-off ────────────────────────────── */

  const line = $('#precision');
  if (line) {
    const svg = $('svg', line);
    const build = () => {
      const W = svg.clientWidth; if (!W) return;
      svg.replaceChildren();
      const H = W < 560 ? 300 : 360, l = 46, r = 18, t = 30, b = 52;
      svg.style.height = H + 'px';
      const x = v => l + (W - l - r) * (v - 0.4) / 0.42, y = v => t + (H - t - b) * (90 - v) / 40;
      const put = (tag, attrs, str) => { const n = svgEl(tag, attrs, svg); if (str !== undefined) n.textContent = str; return n; };
      [50, 60, 70, 80, 90].forEach(v => { put('line', { class: 'rule', x1: l, x2: W - r, y1: y(v), y2: y(v) }); put('text', { class: 'ax', x: l - 10, y: y(v) + 5, 'text-anchor': 'end' }, v + '%'); });
      [0.4, 0.5, 0.6, 0.7, 0.8].forEach(v => put('text', { class: 'ax', x: x(v), y: H - 26, 'text-anchor': 'middle' }, v.toFixed(1)));
      put('text', { class: 'ax', x: W - r, y: H - 4, 'text-anchor': 'end' }, 'Approval cut-off, stricter to the right');
      const pts = CUTS.map(([c, , ry, gn, gy]) => ({ c, p: 100 * gy / (gy + ry), n: gy + ry, ry, gn }));
      put('path', { d: 'M' + pts.map(p => `${x(p.c)},${y(p.p)}`).join('L') });
      pts.forEach(p => {
        put('circle', { cx: x(p.c), cy: y(p.p), r: 5.5 });
        tipOn(put('circle', { class: 'hit', cx: x(p.c), cy: y(p.p), r: 14 }), `Cut-off ${p.c.toFixed(2)}: ${p.p.toFixed(0)}% of ${p.n} approvals are good`);
      });
      put('text', { class: 'lab', x: x(0.65), y: y(80.5) - 16, 'text-anchor': 'middle' }, 'Best: 80% at 0.65');
      put('text', { class: 'lab', x: x(0.42) - 2, y: y(76.1) - 14, 'text-anchor': 'start' }, '76%');
      put('text', { class: 'lab', x: x(0.80) + 6, y: y(60) + 28, 'text-anchor': 'end' }, '62% at 0.80');
    };
    const lineWatch = new ResizeObserver(build);
    lineWatch.observe(line);
  }

  /* ── QuickBite: totals against per day ───────────────── */

  const pb = $('#pb');
  if (pb) {
    const btn = $('button', pb), say = $('.pb-say', pb), unit = $('.pb-unit', pb);
    const bars = $$('.b i', pb), vals = $$('li > b', pb);
    const modes = [
      { w: [100, 7.94, 22.28], k: 't', unit: 'Orders in each phase', btn: 'Count per day instead', say: 'Counted per phase, recovery looks almost three times bigger than the crisis.' },
      { w: [100, 39.95, 36.57], k: 'd', unit: 'Orders per day', btn: 'Count per phase again', say: 'Per day it flips: 268 orders in recovery against 293 in June, 9% fewer.' }
    ];
    let m = 0;
    btn.hidden = false;
    btn.addEventListener('click', () => {
      m = 1 - m; const c = modes[m];
      bars.forEach((b, i) => { b.style.width = c.w[i] + '%'; });
      vals.forEach(v => { v.textContent = v.dataset[c.k]; });
      unit.textContent = c.unit; say.textContent = c.say; btn.textContent = c.btn;
    });
  }

  /* ── Dashboard tabs ──────────────────────────────────── */

  const dash = $('#dash');
  if (dash) {
    const tabs = $$('[role="tab"]', dash);
    const pick = t => tabs.forEach(x => {
      const on = x === t;
      x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
      $('#' + x.getAttribute('aria-controls')).hidden = !on;
    });
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      t.addEventListener('keydown', e => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const n = tabs[(i + step + tabs.length) % tabs.length]; n.focus(); pick(n);
      });
    });
  }

  /* ── Notebook gallery ────────────────────────────────── */

  const gal = $('#gal');
  if (gal) {
    const track = $('.gal-track', gal);
    const go = dir => {
      const item = $('.gal-item', track);
      track.scrollBy({ left: dir * (item.getBoundingClientRect().width + 20), behavior: still ? 'auto' : 'smooth' });
    };
    $$('[data-dir]', gal).forEach(b => b.addEventListener('click', () => go(+b.dataset.dir)));
    track.addEventListener('keydown', e => {
      const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (dir) { e.preventDefault(); go(dir); }
    });
  }

  /* ── Attrition: alone against held equal ─────────────── */

  const dumb = $('#dumb');
  if (dumb) {
    const btn = $('button', dumb), say = $('.pb-say', dumb), rows = $$('.dumb-list li', dumb);
    const text = [
      ['One factor at a time, young, new and low-paid staff look like the biggest risk.', 'Hold the other factors equal'],
      ['Held equal, overtime, travel, commute and engagement keep their gaps. Age, tenure, a new manager and pay shrink, and promotion flips.', 'Show each factor alone']
    ];
    let m = 0;
    const put = () => rows.forEach(r => {
      const [a, b] = r.dataset[m ? 'adj' : 'raw'].split(',').map(Number);
      const pa = a / 40 * 100, pb2 = b / 40 * 100;
      $('.da', r).style.left = pa + '%'; $('.db', r).style.left = pb2 + '%';
      $('.seg', r).style.left = Math.min(pa, pb2) + '%'; $('.seg', r).style.width = Math.abs(pa - pb2) + '%';
      $('.va', r).textContent = a.toFixed(1) + '%'; $('.vb', r).textContent = b.toFixed(1) + '%';
    });
    btn.hidden = false;
    btn.addEventListener('click', () => { m = 1 - m; put(); say.textContent = text[m][0]; btn.textContent = text[m][1]; });
  }

  /* ── Delegation: scorecard calculator ────────────────── */

  const calc = $('#calc');
  if (calc) {
    const on = $('#c-on'), done = $('#c-done'), flag = $('#c-flag'), o = k => $(`[data-o="${k}"]`, calc);
    const band = s => s >= 80 ? 'Top performer' : s >= 60 ? 'Target met' : s >= 40 ? 'Needs review' : 'Critical risk';
    const run = () => {
      const score = Math.max(0, Math.min(100, Math.round(0.6 * on.value + 0.4 * done.value - 5 * flag.value)));
      [on, done, flag].forEach(r => r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%'));
      o('on').textContent = on.value + '%'; o('done').textContent = done.value + '%'; o('flag').textContent = flag.value;
      o('score').textContent = score; o('band').textContent = band(score); o('mark').style.left = score + '%';
    };
    [on, done, flag].forEach(r => r.addEventListener('input', run));
    run();
  }
  const inbox = $('#inbox');
  if (inbox) {
    const tabs = $$('[role="tab"]', inbox), view = $('#mail-view', inbox), stage = $('.inbox-stage', inbox);
    const to = $('.inbox-to', inbox), size = $('.inbox-size', inbox), sizes = $$('button', size);
    const wide = matchMedia('(min-width: 801px)');
    const fit = () => { try { const d = view.contentDocument; if (d && d.body) view.style.height = Math.ceil(d.body.getBoundingClientRect().height) + 'px'; } catch (e) {} };
    const show = (t, focus) => {
      tabs.forEach(b => { const on = b === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
      const key = t.id.slice(3);
      view.setAttribute('aria-labelledby', t.id);
      view.title = 'Email preview: ' + $('b', t).textContent;
      to.innerHTML = t.dataset.to;
      view.srcdoc = '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0}</style></head><body>' + $('#mail-' + key).innerHTML + '</body></html>';
      if (focus) t.focus();
      if (!wide.matches) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    view.addEventListener('load', () => { fit(); setTimeout(fit, 300); });
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => {
        show(t);
        const top = stage.getBoundingClientRect().top;
        if (top < 0) stage.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      });
      t.addEventListener('keydown', e => {
        const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (k) { e.preventDefault(); show(tabs[(i + k + tabs.length) % tabs.length], true); }
        else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); show(tabs[e.key === 'Home' ? 0 : tabs.length - 1], true); }
      });
    });
    const setSize = b => {
      sizes.forEach(x => x.setAttribute('aria-pressed', x === b));
      stage.classList.toggle('phone', !!b.dataset.w && wide.matches);
      fit(); setTimeout(fit, 50);
    };
    sizes.forEach(b => b.addEventListener('click', () => setSize(b)));
    const onWidth = () => { size.hidden = !wide.matches; if (!wide.matches) setSize(sizes[0]); };
    wide.addEventListener('change', onWidth); onWidth();
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(fit, 120); });
    show(tabs[0]);
  }
}
