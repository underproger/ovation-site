/* Ovation SEO: scroll motion layer (pairs with assets/css/motion.css).
   Scroll-linked effects share one requestAnimationFrame loop and only touch elements near the viewport.
   Nothing here moves buttons with the cursor. With reduced motion only the page stays as is. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const smooth = (t) => t * t * (3 - 2 * t);

  /* ---------- 1. page transitions: a violet curtain between pages ---------- */
  const KEY = 'ov-pt';
  const store = {
    set(v) { try { sessionStorage.setItem(KEY, v); } catch (e) { /* storage off */ } },
    del() { try { sessionStorage.removeItem(KEY); } catch (e) { /* storage off */ } },
  };
  const curtain = document.createElement('div');
  curtain.className = 'pt';
  curtain.setAttribute('aria-hidden', 'true');
  const logo = document.querySelector('.site-header .logo img');
  if (logo) {
    const m = document.createElement('img');
    m.className = 'pt__logo';
    m.alt = '';
    m.src = logo.getAttribute('src').replace('ovation-logo.svg', 'ovation-logo-white.svg');
    curtain.appendChild(m);
  }
  document.body.appendChild(curtain);
  const resetCurtain = () => {
    curtain.classList.add('is-instant');
    curtain.classList.remove('is-cover', 'is-leave');
    requestAnimationFrame(() => curtain.classList.remove('is-instant'));
  };
  const intro = root.classList.contains('pt-intro');
  if (root.classList.contains('pt-in') && !reduce) {
    curtain.classList.add('is-instant', 'is-cover');
    if (intro) curtain.classList.add('is-intro');
    root.classList.remove('pt-in', 'pt-intro');
    const lift = () => requestAnimationFrame(() => {
      curtain.classList.remove('is-instant');
      curtain.classList.add('is-leave');
      setTimeout(() => root.classList.remove('m-hold'), 180); // the hero plays its entrance as the curtain lifts
      setTimeout(resetCurtain, 950);
    });
    setTimeout(lift, intro ? 750 : 60);
  } else {
    root.classList.remove('pt-in', 'pt-intro', 'm-hold');
  }
  store.del();
  if (!reduce) {
    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest('a[href]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || /^(mailto|tel|javascript):/i.test(href) || href.indexOf('{') !== -1) return;
      if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      let url;
      try { url = new URL(a.href, location.href); } catch (err) { return; }
      if (url.protocol !== location.protocol || url.host !== location.host) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      e.preventDefault();
      store.set(String(Date.now()));
      curtain.classList.remove('is-leave', 'is-instant');
      curtain.classList.add('is-cover');
      setTimeout(() => { location.href = a.href; }, 560);
      setTimeout(resetCurtain, 4000); // navigation blocked or cancelled: uncover the page again
    });
    window.addEventListener('pageshow', (e) => { if (e.persisted) resetCurtain(); });
  }

  if (reduce) return;

  /* ---------- scroll engine: effects get the element's rect every frame while it is near the viewport ---------- */
  let vh = window.innerHeight;
  const effects = new Map();
  const live = new Set();
  const velFns = [];
  const layoutFns = [];
  let raf = 0;
  const run = (el, r) => { const list = effects.get(el); if (list) list.forEach((fn) => fn(r)); };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) live.add(en.target);
      else { live.delete(en.target); run(en.target, en.target.getBoundingClientRect()); }
    });
    kick();
  }, { rootMargin: '35% 0px 35% 0px' }) : null;
  const on = (el, fn) => {
    if (!el) return;
    if (!effects.has(el)) {
      effects.set(el, []);
      if (io) io.observe(el); else live.add(el);
    }
    effects.get(el).push(fn);
  };
  let lastY = window.scrollY;
  let vel = 0;
  const tick = () => {
    raf = 0;
    const y = window.scrollY;
    vel += ((y - lastY) - vel) * 0.22;
    lastY = y;
    const rects = [];
    live.forEach((el) => rects.push([el, el.getBoundingClientRect()]));
    rects.forEach(([el, r]) => run(el, r));
    if (Math.abs(vel) < 0.04) vel = 0;
    velFns.forEach((fn) => fn(vel));
    if (vel !== 0) raf = requestAnimationFrame(tick);
  };
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }
  window.addEventListener('scroll', kick, { passive: true });
  let rw = window.innerWidth;
  window.addEventListener('resize', () => {
    vh = window.innerHeight;
    if (Math.abs(window.innerWidth - rw) > 2) { rw = window.innerWidth; layoutFns.forEach((fn) => fn()); }
    kick();
  });
  // progress helpers (r = getBoundingClientRect)
  const through = (r) => clamp((vh - r.top) / (vh + r.height));
  const entering = (r, span = 0.72) => clamp((vh - r.top) / (vh * span));

  /* ---------- 2. hero: headline lines split apart, copy lifts away, the visual tips back in 3D ---------- */
  const hero = document.querySelector('main > .hero');
  if (hero) {
    const h1 = hero.querySelector('.h1');
    const copy = hero.querySelector('.hero__copy');
    const vis = hero.querySelector('.hero__grid > .stage, .hero__vis');
    const ripple = hero.querySelector(':scope > .ripple');
    let lines = [];
    const measure = () => {
      if (!h1) return;
      lines = [];
      let top = null;
      $$('.fx-w', h1).forEach((w) => {
        w.style.translate = '';
        const t = w.offsetTop;
        if (top === null || Math.abs(t - top) > 6) { top = t; lines.push([]); }
        lines[lines.length - 1].push(w);
      });
    };
    measure();
    layoutFns.push(measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); kick(); });
    if (h1) setTimeout(() => h1.classList.add('m-done'), 1700);
    on(hero, (r) => {
      const e = ease(clamp(-r.top / Math.max(r.height * 0.85, 1)));
      const shift = Math.min(170, window.innerWidth * 0.13) * e;
      lines.forEach((ws, i) => {
        const x = (i % 2 ? shift : -shift).toFixed(1) + 'px 0';
        ws.forEach((w) => { w.style.translate = e ? x : ''; });
      });
      if (copy) {
        copy.style.translate = e ? `0 ${(-e * 60).toFixed(1)}px` : '';
        copy.style.opacity = e ? (1 - e * 0.85).toFixed(3) : '';
      }
      if (vis) {
        vis.style.rotate = e ? `x ${(e * 14).toFixed(2)}deg` : '';
        vis.style.scale = e ? (1 - e * 0.1).toFixed(4) : '';
        vis.style.translate = e ? `0 ${(e * 70).toFixed(1)}px` : '';
      }
      if (ripple) ripple.style.translate = e ? `0 ${(e * 140).toFixed(1)}px` : '';
    });
  }

  /* ---------- 3. key paragraphs light up word by word as you read down ---------- */
  const splitWords = (el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const words = [];
    nodes.forEach((n) => {
      if (!n.textContent.trim()) return;
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        const s = document.createElement('span');
        s.className = 'mw';
        s.textContent = part;
        frag.appendChild(s);
        words.push(s);
      });
      n.replaceWith(frag);
    });
    return words;
  };
  $$('main .lead, main .body-lg, .definition p, .angle__text p, .angle > div > p').forEach((p) => {
    if (p.closest('.hero, form, .mnav, .rv') || p.textContent.trim().split(/\s+/).length < 8) return;
    const words = splitWords(p);
    if (!words.length) return;
    p.classList.add('m-read');
    let lit = -1;
    on(p, (r) => {
      const t = clamp((vh * 0.9 - r.top) / (vh * 0.42 + r.height));
      const n = Math.round(t * words.length);
      if (n === lit) return;
      words.forEach((w, i) => w.classList.toggle('on', i < n));
      lit = n;
    });
  });

  /* ---------- 4. pictures open from a rounded mask while the image rises into place ---------- */
  $$('.vis-ph, .scene, .hero-stack, .wstack, .report, .inc, .why-award').forEach((el) => {
    if (el.closest('.hero')) { el.classList.add('m-intro'); return; }
    const img = el.matches('.vis-ph, .hero-stack, .wstack') ? el.querySelector('img') : null;
    const framed = el.classList.contains('vis-ph--card');
    const clipTarget = framed && img ? img : el;
    let done = false;
    on(el, (r) => {
      const p = ease(entering(r, 0.75));
      if (p >= 0.999) {
        if (!done) { clipTarget.style.clipPath = ''; if (img) img.style.translate = ''; done = true; }
        return;
      }
      done = false;
      const a = 1 - p;
      clipTarget.style.clipPath = `inset(${(a * 24).toFixed(2)}% ${(a * 9).toFixed(2)}% ${(a * 3).toFixed(2)}% ${(a * 9).toFixed(2)}% round ${(a * 44).toFixed(1)}px)`;
      if (img && !framed) img.style.translate = `0 ${(a * 70).toFixed(1)}px`;
    });
  });

  /* ---------- 5. "How it works" steps stack on top of each other ---------- */
  $$('.process').forEach((ol) => {
    const steps = $$(':scope > li', ol);
    if (steps.length < 3) return;
    ol.classList.add('m-stack');
    steps.forEach((li, i) => li.style.setProperty('--k', i));
    steps.slice(0, -1).forEach((li, i) => {
      on(steps[i + 1], (rn) => {
        const r = li.getBoundingClientRect();
        const q = clamp(1 - (rn.top - r.top) / Math.max(r.height, 1));
        li.style.scale = q ? (1 - q * 0.05).toFixed(4) : '';
        li.style.setProperty('--q', q.toFixed(3));
      });
    });
  });

  /* ---------- 6. dark bands open from a rounded card to full width ---------- */
  $$('.glow-wrap, .section--deep').forEach((el) => {
    el.classList.add('m-band');
    on(el, (r) => {
      const p = through(r);
      const edge = Math.min(vh * 0.6, r.height * 0.5) / (vh + r.height);
      const a = 1 - smooth(clamp(Math.min(p, 1 - p) / edge));
      if (a < 0.003) { el.style.clipPath = ''; return; }
      const side = a * Math.min(72, window.innerWidth * 0.05);
      el.style.clipPath = `inset(0 ${side.toFixed(1)}px round ${(a * 56).toFixed(1)}px)`;
    });
  });

  /* ---------- 7. results ledger: rows slide in from alternate sides ---------- */
  $$('.ledger .result').forEach((row, i) => {
    on(row, (r) => {
      const a = 1 - ease(entering(r, 0.8));
      row.style.translate = a ? `${((i % 2 ? 1 : -1) * a * 90).toFixed(1)}px 0` : '';
    });
  });

  /* ---------- 8. depth: decorative pieces drift at their own speed ---------- */
  $$('.why-vis, .wchart, .rv__bigmark').forEach((el) => {
    on(el, (r) => { el.style.translate = `0 ${((0.5 - through(r)) * 40).toFixed(1)}px`; });
  });
  $$('.what__blob, .cited__blob, .rv__blob').forEach((el, i) => {
    on(el, (r) => { el.style.translate = `0 ${((0.5 - through(r)) * (i % 2 ? -140 : 110)).toFixed(1)}px`; });
  });

  /* ---------- 9. how it works (home): the card in the middle of the screen takes focus ---------- */
  const hs = document.querySelector('.hscroll');
  if (hs) {
    const cards = $$('.hstep', hs);
    on(hs, () => {
      if (!hs.classList.contains('hscroll--pin')) { cards.forEach((c) => { c.style.scale = ''; c.style.opacity = ''; }); return; }
      const cx = window.innerWidth / 2;
      cards.forEach((c) => {
        const r = c.getBoundingClientRect();
        const d = clamp(Math.abs(r.left + r.width / 2 - cx) / (window.innerWidth * 0.62));
        c.style.scale = (1 - d * 0.08).toFixed(4);
        c.style.opacity = (1 - d * 0.5).toFixed(3);
        c.classList.toggle('is-focus', d < 0.22);
      });
    });
  }

  /* ---------- 10. footer rises into place ---------- */
  const foot = document.querySelector('.site-footer');
  if (foot) {
    const inner = foot.querySelector(':scope > .container');
    on(foot, (r) => {
      const a = 1 - ease(clamp((vh - r.top) / (Math.min(r.height, vh) * 0.85)));
      if (inner) inner.style.translate = a ? `0 ${(a * 70).toFixed(1)}px` : '';
    });
  }

  /* ---------- 11. scroll speed: marquees speed up and follow the scroll direction, big type leans ---------- */
  const marquees = $$('.trust--marquee .marquee, .kinetic__row');
  const kinetic = $$('.kinetic');
  let lastRate = 1;
  velFns.push((v) => {
    const rate = (v < -0.6 ? -1 : 1) * (1 + clamp(Math.abs(v) / 5, 0, 6));
    if (Math.abs(rate - lastRate) > 0.02 || v === 0) {
      marquees.forEach((m) => m.getAnimations().forEach((an) => { an.playbackRate = v === 0 ? 1 : rate; }));
      lastRate = v === 0 ? 1 : rate;
    }
    const sk = clamp(-v * 0.3, -9, 9);
    kinetic.forEach((k) => { k.style.setProperty('--m-skew', sk.toFixed(2) + 'deg'); });
  });

  /* ---------- 12. cursor ring (mouse only): grows over links, turns into an arrow over cards ---------- */
  if (fine) {
    const ring = document.createElement('div');
    ring.className = 'cur';
    ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>';
    const dot = document.createElement('div');
    dot.className = 'cur-dot';
    dot.setAttribute('aria-hidden', 'true');
    document.body.append(ring, dot);
    let x = -100, y = -100, rx = -100, ry = -100, craf = 0;
    const follow = () => {
      rx += (x - rx) * 0.2;
      ry += (y - ry) * 0.2;
      ring.style.transform = `translate3d(${rx.toFixed(1)}px,${ry.toFixed(1)}px,0)`;
      craf = Math.abs(x - rx) + Math.abs(y - ry) > 0.2 ? requestAnimationFrame(follow) : 0;
    };
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      dot.style.transform = `translate3d(${x}px,${y}px,0)`;
      if (!root.classList.contains('has-cur')) { rx = x; ry = y; root.classList.add('has-cur'); }
      if (!craf) craf = requestAnimationFrame(follow);
    }, { passive: true });
    document.addEventListener('mouseleave', () => root.classList.remove('has-cur'));
    const CARD = 'a.card, a.result, .post, a.inp, a.inf, .inp, .inf, a.wcard, a.gcard';
    const LINK = 'a[href], button, summary, label, select, [role="button"], [role="combobox"], [role="option"]';
    const DARK = '.section--deep, .glow-wrap, .site-footer, .pl--hot, .plan--featured, .result-card, .mnav__cta.btn--primary';
    document.addEventListener('pointerover', (e) => {
      const t = e.target instanceof Element ? e.target : null;
      if (!t) return;
      const text = t.closest('input, textarea');
      const link = !text && t.closest(LINK);
      const card = link && t.closest(CARD);
      ring.classList.toggle('is-text', !!text);
      ring.classList.toggle('is-card', !!card);
      ring.classList.toggle('is-link', !!link && !card);
      ring.classList.toggle('is-dark', !!t.closest(DARK));
      dot.classList.toggle('is-hide', !!link || !!text);
    });
    window.addEventListener('pointerdown', () => ring.classList.add('is-down'));
    window.addEventListener('pointerup', () => ring.classList.remove('is-down'));
  }

  requestAnimationFrame(tick);
  window.addEventListener('load', kick);
})();
