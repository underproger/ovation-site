/* Ovation SEO: "wow" layer.
   Every effect is progressive: without JS, on touch screens or with reduced motion the page stays fully usable.
   Buttons never follow the cursor (by design). */
(() => {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  // run fn at most once per frame with the latest arguments
  const frame = (fn) => {
    let queued = false, last;
    return (...args) => {
      last = args;
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; fn(...last); });
    };
  };
  const onView = (els, cb, opts = { threshold: 0.25 }) => {
    if (!('IntersectionObserver' in window)) { els.forEach(cb); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { io.unobserve(e.target); cb(e.target); }
    }), opts);
    els.forEach((el) => io.observe(el));
  };

  /* ---------- 1. scroll progress line ---------- */
  const bar = document.createElement('div');
  bar.className = 'fx-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  const setProgress = frame(() => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? clamp(window.scrollY / max, 0, 1) : 0) + ')';
  });
  window.addEventListener('scroll', setProgress, { passive: true });
  window.addEventListener('resize', setProgress);
  setProgress();

  /* ---------- 2. headings rise in word by word ---------- */
  if (!reduce) {
    const heads = $$('main .h2, .shiftx__title, .cta__title');
    heads.forEach((h) => {
      const label = (h.innerText || h.textContent).replace(/\s+/g, ' ').trim();
      const box = document.createElement('span');
      box.className = 'fx-words';
      box.setAttribute('aria-hidden', 'true');
      let i = 0;
      const unit = (node) => {
        const w = document.createElement('span');
        w.className = 'fx-w';
        const inner = document.createElement('span');
        inner.className = 'fx-w__i';
        inner.style.setProperty('--wi', i++);
        inner.appendChild(node);
        w.appendChild(inner);
        return w;
      };
      const words = (text, into, wrapEl) => {
        text.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { into.appendChild(document.createTextNode(' ')); return; }
          if (wrapEl) {
            const c = wrapEl.cloneNode(false);
            c.textContent = part;
            into.appendChild(unit(c));
          } else into.appendChild(unit(document.createTextNode(part)));
        });
      };
      Array.from(h.childNodes).forEach((n) => {
        if (n.nodeType === 3) words(n.textContent, box);
        else if (n.nodeName === 'BR') box.appendChild(document.createElement('br'));
        else if (n.nodeType === 1 && n.children.length === 0) {
          // accent spans (.grad, .serif, .mint): one clone per word so long accents can still wrap
          const block = getComputedStyle(n).display === 'block';
          const host = block ? document.createElement('span') : box;
          if (block) { host.className = 'fx-line'; box.appendChild(host); }
          words(n.textContent, host, n);
        } else if (n.nodeType === 1) box.appendChild(unit(n.cloneNode(true)));
      });
      h.setAttribute('aria-label', label);
      h.textContent = '';
      h.appendChild(box);
      h.classList.add('fx-split');
    });
    onView(heads, (h) => h.classList.add('fx-in'), { threshold: 0.2, rootMargin: '0px 0px -8% 0px' });
  }

  /* ---------- 3. cursor spotlight on cards ---------- */
  if (fine) {
    $$('.why-card, .pl, .wcard, .inp, .inf, .gcard, .rv__slide, .cta--v2 .form, .encore, .fq__panel, .card, .problem, .signal, .chat, .plan, .post, .definition, .angle, .process li, .report, .form--hero').forEach((el) => {
      if (el.classList.contains('fx-spot-host')) return;
      const s = document.createElement('span');
      s.className = 'fx-spot';
      s.setAttribute('aria-hidden', 'true');
      el.prepend(s);
      el.classList.add('fx-spot-host');
      const move = frame((x, y) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (x - r.left) + 'px');
        el.style.setProperty('--my', (y - r.top) + 'px');
      });
      el.addEventListener('pointermove', (e) => move(e.clientX, e.clientY));
    });
  }

  /* ---------- 5. parallax depth under the cursor ---------- */
  const parallax = (host, layers) => {
    const move = frame((x, y) => {
      const r = host.getBoundingClientRect();
      const nx = clamp((x - r.left) / r.width - 0.5, -0.5, 0.5);
      const ny = clamp((y - r.top) / r.height - 0.5, -0.5, 0.5);
      layers.forEach(([el, d, prop]) => {
        const v = (nx * d).toFixed(1) + 'px ' + (ny * d).toFixed(1) + 'px';
        if (prop === 'transform') el.style.transform = 'translate(' + v.replace(' ', ', ') + ')';
        else if (prop === 'vars') { el.style.setProperty('--px', (nx * d).toFixed(1) + 'px'); el.style.setProperty('--py', (ny * d).toFixed(1) + 'px'); }
        else el.style.translate = v;
      });
    });
    host.addEventListener('pointermove', (e) => move(e.clientX, e.clientY));
    host.addEventListener('pointerleave', () => layers.forEach(([el, , prop]) => {
      if (prop === 'transform') el.style.transform = '';
      else if (prop === 'vars') { el.style.removeProperty('--px'); el.style.removeProperty('--py'); }
      else el.style.translate = '';
    }));
  };
  if (fine && !reduce) {
    const hero = document.querySelector('.hero');
    if (hero) {
      const chips = hero.querySelector('.orbit-chips'), answer = hero.querySelector('.stage .answer');
      const layers = [];
      if (chips) { chips.classList.add('fx-depth'); layers.push([chips, -34]); }
      if (answer) { answer.classList.add('fx-depth'); layers.push([answer, 16]); }
      if (layers.length) parallax(hero, layers);
    }
    $$('.fq__vis').forEach((v) => {
      const pills = $$('.fq__pill', v);
      pills.forEach((p) => p.classList.add('fx-depth-t'));
      parallax(v.closest('.fq') || v, pills.map((p, k) => [p, [-26, 18, -14][k % 3], 'transform']));
    });
  }

  /* ---------- 6. dark band: a soft light follows the cursor over the rings ---------- */
  if (fine && !reduce) {
    $$('.glow-wrap').forEach((wrap) => {
      const light = document.createElement('span');
      light.className = 'fx-light';
      light.setAttribute('aria-hidden', 'true');
      const rings = wrap.querySelector('.glow-rings');
      (rings || wrap.firstChild).after(light);
      let tx = 0, ty = 0, cx = 0, cy = 0, run = false, inside = false;
      const loop = () => {
        cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12;
        light.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px)';
        if (rings) rings.style.translate = ((cx - wrap.clientWidth / 2) * -0.012).toFixed(1) + 'px ' + ((cy - wrap.clientHeight / 2) * -0.012).toFixed(1) + 'px';
        if (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.5 || inside) requestAnimationFrame(loop); else run = false;
      };
      wrap.addEventListener('pointermove', (e) => {
        const r = wrap.getBoundingClientRect();
        tx = e.clientX - r.left; ty = e.clientY - r.top;
        if (!inside) { inside = true; wrap.classList.add('fx-lit'); if (!cx && !cy) { cx = tx; cy = ty; } }
        if (!run) { run = true; requestAnimationFrame(loop); }
      });
      wrap.addEventListener('pointerleave', () => { inside = false; wrap.classList.remove('fx-lit'); });
    });
  }

  /* ---------- 7. statement lights up word by word while it scrolls through ---------- */
  if (!reduce) {
    $$('.stmt .statement').forEach((p) => {
      const label = p.textContent.replace(/\s+/g, ' ').trim();
      const box = document.createElement('span');
      box.setAttribute('aria-hidden', 'true');
      const ws = [];
      Array.from(p.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { box.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span');
            s.className = 'fx-fw';
            s.textContent = part;
            box.appendChild(s);
            ws.push(s);
          });
        } else {
          const c = n.cloneNode(true);
          c.classList.add('fx-fw', 'fx-fw--accent');
          box.appendChild(c);
          ws.push(c);
        }
      });
      const sr = document.createElement('span');
      sr.className = 'sr';
      sr.textContent = label;
      p.textContent = '';
      p.append(sr, box);
      p.classList.add('fx-fill');
      const update = frame(() => {
        const r = p.getBoundingClientRect(), vh = window.innerHeight;
        const prog = clamp((vh * 0.88 - r.top) / (vh * 0.55), 0, 1);
        const lit = Math.round(prog * ws.length);
        ws.forEach((w, k) => w.classList.toggle('is-lit', k < lit));
      });
      window.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', update);
      update();
    });
  }

  /* ---------- 8. orbit: hover or focus a platform to light its spoke ---------- */
  $$('.orb').forEach((orb) => {
    const nodes = $$('.orb__node', orb);
    const sphere = orb.querySelector('.orb__sphere');
    const badge = document.createElement('span');
    badge.className = 'orb__cite';
    badge.setAttribute('aria-hidden', 'true');
    badge.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span></span>';
    orb.appendChild(badge);
    const set = (i) => {
      orb.classList.toggle('is-hot', i >= 0);
      $$('.orb__lines', orb).forEach((svg) => {
        $$('.orb__spoke', svg).forEach((l, k) => l.classList.toggle('is-hot', k === i));
        $$('.orb__dot', svg).forEach((d, k) => d.classList.toggle('is-hot', k === i));
      });
      nodes.forEach((n, k) => n.classList.toggle('is-dim', i >= 0 && k !== i));
      if (i >= 0) {
        const mono = nodes[i].querySelector('.orb__mono');
        badge.lastChild.textContent = 'Cited in ' + nodes[i].textContent.replace(mono ? mono.textContent : '', '').trim();
      }
      badge.classList.toggle('is-on', i >= 0);
    };
    nodes.forEach((n, i) => {
      n.addEventListener('pointerenter', () => set(i));
      n.addEventListener('focus', () => set(i));
      n.addEventListener('pointerleave', () => set(-1));
      n.addEventListener('blur', () => set(-1));
    });
    if (fine && !reduce && sphere) { sphere.classList.add('fx-depth-v'); parallax(orb, [[sphere, 22, 'vars']]); }
  });

  /* ---------- 9. "standing ovation" burst when a form is sent ---------- */
  const burst = (x, y) => {
    if (reduce) return;
    const cv = document.createElement('canvas');
    cv.className = 'fx-burst';
    cv.setAttribute('aria-hidden', 'true');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = window.innerWidth * dpr; cv.height = window.innerHeight * dpr;
    document.body.appendChild(cv);
    const ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr);
    const colors = ['#7C3AED', '#A78BFA', '#C4B5FD', '#2DD4BF', '#5EEAD4', '#F0ABFC', '#FDBA74'];
    const parts = Array.from({ length: 90 }, () => {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.15;
      const sp = 7 + Math.random() * 9;
      return { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 3 + Math.random() * 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35,
        c: colors[(Math.random() * colors.length) | 0], k: (Math.random() * 3) | 0, life: 0 };
    });
    const t0 = performance.now();
    const draw = (t) => {
      const el = t - t0;
      ctx.clearRect(0, 0, cv.width, cv.height);
      parts.forEach((p) => {
        p.vy += 0.32; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        ctx.save();
        ctx.globalAlpha = clamp(1 - el / 1900, 0, 1);
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.c; ctx.strokeStyle = p.c;
        if (p.k === 0) ctx.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9);
        else if (p.k === 1) { ctx.beginPath(); ctx.arc(0, 0, p.r * 0.6, 0, Math.PI * 2); ctx.fill(); }
        else { ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-p.r * 1.4, 0); ctx.quadraticCurveTo(-p.r * 0.7, -p.r, 0, 0); ctx.quadraticCurveTo(p.r * 0.7, p.r, p.r * 1.4, 0); ctx.stroke(); }
        ctx.restore();
      });
      if (el < 1900) requestAnimationFrame(draw); else cv.remove();
    };
    requestAnimationFrame(draw);
  };
  document.addEventListener('ov:sent', (e) => {
    const done = e.target.querySelector('[data-done]') || e.target;
    const r = done.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + Math.min(r.height / 2, 60));
  });

  /* ---------- 10. small reveals: footer note writes itself ---------- */
  onView($$('.site-footer__hand, .site-footer__wave'), (el) => el.classList.add('fx-in'), { threshold: 0.4 });
})();
