/* Ovation SEO — site behaviour: menus, forms, smooth scroll, reveals and home animations */
{
  const root = document.documentElement;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- smooth scroll (Lenis when available, CSS smooth scroll otherwise) ---------- */
  let lenis = null;
  if (!reduce && typeof window.Lenis === 'function') {
    try { lenis = new window.Lenis({ autoRaf: true, lerp: 0.09, smoothWheel: true }); } catch (e) { lenis = null; }
  }
  const scrollToEl = (el) => {
    if (lenis) lenis.scrollTo(el, { offset: -((document.querySelector('.site-header') || {}).offsetHeight || 90) - 20 });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="#"]');
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || !url.hash) return;
    const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!target) return;
    e.preventDefault();
    scrollToEl(target);
  });

  /* ---------- header: compact card once the page scrolls ---------- */
  const hdr = document.querySelector('.site-header');
  if (hdr) {
    const onScroll = () => hdr.classList.toggle('is-scrolled', (window.scrollY || document.documentElement.scrollTop) > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- mega menus ---------- */
  const triggers = Array.from(document.querySelectorAll('[data-mega]'));
  const panelOf = (t) => document.getElementById(t.getAttribute('aria-controls'));
  let hoverTimer = null;
  let hoverOpenedAt = 0;
  const closeAll = () => {
    triggers.forEach((t) => {
      t.setAttribute('aria-expanded', 'false');
      const p = panelOf(t);
      if (p) p.classList.remove('is-open');
    });
  };
  const open = (t) => {
    closeAll();
    t.setAttribute('aria-expanded', 'true');
    const p = panelOf(t);
    if (p) p.classList.add('is-open');
  };
  triggers.forEach((t) => {
    const p = panelOf(t);
    t.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = t.getAttribute('aria-expanded') === 'true';
      if (isOpen && Date.now() - hoverOpenedAt < 450) return;
      if (isOpen) closeAll(); else open(t);
    });
    if (fine && p) {
      const later = () => { hoverTimer = setTimeout(closeAll, 200); };
      t.addEventListener('mouseenter', () => {
        clearTimeout(hoverTimer);
        if (t.getAttribute('aria-expanded') !== 'true') { open(t); hoverOpenedAt = Date.now(); }
      });
      t.addEventListener('mouseleave', later);
      p.addEventListener('mouseenter', () => clearTimeout(hoverTimer));
      p.addEventListener('mouseleave', later);
    }
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.mega')) closeAll(); });

  /* ---------- mobile menu: full-screen sheet that opens as a circle from the burger ---------- */
  const burger = document.querySelector('.burger');
  const mobile = document.getElementById('mobile-nav');
  let mobileOpen = false;
  let mobileTimer = 0;
  let inerted = [];
  const sheetFocusables = () => Array.from(mobile.querySelectorAll('a[href], button:not([disabled])'))
    .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  const placeSheet = () => {
    const r = burger.getBoundingClientRect();
    mobile.style.setProperty('--ox', Math.round(r.left + r.width / 2) + 'px');
    mobile.style.setProperty('--oy', Math.round(r.top + r.height / 2) + 'px');
    const bar = document.querySelector('.site-header__bar');
    if (bar) {
      const b = bar.getBoundingClientRect();
      mobile.style.setProperty('--bar-top', Math.round(b.top) + 'px');
      mobile.style.setProperty('--bar-h', Math.round(b.height) + 'px');
    }
  };
  const openMobile = () => {
    if (!burger || !mobile || mobileOpen) return;
    mobileOpen = true;
    clearTimeout(mobileTimer);
    closeAll();
    placeSheet();
    mobile.hidden = false;
    mobile.scrollTop = 0;
    void mobile.offsetWidth; // paint the closed state first, so the circle can grow from the burger
    mobile.classList.add('is-open');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Close menu');
    document.body.classList.add('no-scroll');
    inerted = Array.from(document.body.children).filter((el) => el !== mobile && !el.inert && el.tagName !== 'SCRIPT');
    inerted.forEach((el) => { el.inert = true; });
    if (lenis) lenis.stop();
    const x = mobile.querySelector('.mnav__close');
    if (x) x.focus({ preventScroll: true });
  };
  const closeMobile = (restoreFocus = true) => {
    if (!burger || !mobile || !mobileOpen) return;
    mobileOpen = false;
    placeSheet();
    mobile.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Open menu');
    document.body.classList.remove('no-scroll');
    inerted.forEach((el) => { el.inert = false; });
    inerted = [];
    if (lenis) lenis.start();
    mobileTimer = setTimeout(() => {
      mobile.hidden = true;
      mobile.querySelectorAll('.mnav__link[aria-expanded]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    }, reduce ? 0 : 560);
    if (restoreFocus) burger.focus({ preventScroll: true });
  };
  if (burger && mobile) {
    burger.addEventListener('click', () => { if (mobileOpen) closeMobile(); else openMobile(); });
    const x = mobile.querySelector('.mnav__close');
    if (x) x.addEventListener('click', () => closeMobile());
    // accordions: one section open at a time
    const accs = Array.from(mobile.querySelectorAll('.mnav__link[aria-controls]'));
    accs.forEach((b) => b.addEventListener('click', () => {
      const was = b.getAttribute('aria-expanded') === 'true';
      accs.forEach((o) => o.setAttribute('aria-expanded', 'false'));
      if (!was) b.setAttribute('aria-expanded', 'true');
    }));
    // keep Tab inside the open sheet
    mobile.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const f = sheetFocusables();
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    mobile.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (a && a.getAttribute('href').charAt(0) === '#') closeMobile(false);
    });
    window.addEventListener('resize', () => { if (mobileOpen && window.innerWidth > 1080) closeMobile(false); });
    window.addEventListener('pageshow', (e) => { if (e.persisted && mobileOpen) closeMobile(false); });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const openTrigger = triggers.find((t) => t.getAttribute('aria-expanded') === 'true');
    closeAll();
    closeMobile();
    if (openTrigger) openTrigger.focus();
  });

  /* ---------- custom selects: native <select> stays in the form (submission + validation), a listbox is drawn on top ---------- */
  const CHECK = '<svg class="cs__check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  let csOpen = null;
  document.querySelectorAll('.field select').forEach((sel, n) => {
    const field = sel.closest('.field');
    const uid = (sel.id || 'cs' + n);
    const opts = Array.from(sel.options).filter((o) => o.value !== '' || !o.disabled);
    const ph = Array.from(sel.options).find((o) => o.value === '' && o.disabled);
    // the visible label text gets its own id so the combobox can be named by it
    let lbl = null;
    if (field) {
      const tn = Array.from(field.childNodes).find((c) => c.nodeType === 3 && c.textContent.trim());
      if (tn) { lbl = document.createElement('span'); lbl.className = 'field__label'; lbl.id = uid + '-lbl'; tn.replaceWith(lbl); lbl.textContent = tn.textContent.trim(); }
      if (field.tagName === 'LABEL') field.removeAttribute('for');
    }
    const wrap = document.createElement('div');
    wrap.className = 'cs';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cs__btn';
    btn.id = uid + '-btn';
    btn.setAttribute('role', 'combobox');
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', uid + '-list');
    if (sel.required) btn.setAttribute('aria-required', 'true');
    const val = document.createElement('span');
    val.className = 'cs__val';
    val.id = uid + '-val';
    btn.appendChild(val);
    btn.setAttribute('aria-labelledby', (lbl ? lbl.id + ' ' : '') + val.id);
    const list = document.createElement('ul');
    list.className = 'cs__list';
    list.id = uid + '-list';
    list.setAttribute('role', 'listbox');
    list.tabIndex = -1;
    if (lbl) list.setAttribute('aria-labelledby', lbl.id);
    const items = opts.map((o, k) => {
      const li = document.createElement('li');
      li.className = 'cs__opt';
      li.id = uid + '-opt' + k;
      li.setAttribute('role', 'option');
      li.dataset.value = o.value;
      li.innerHTML = '<span></span>' + CHECK;
      li.firstChild.textContent = o.textContent;
      list.appendChild(li);
      return li;
    });
    const err = document.createElement('span');
    err.className = 'cs__err';
    err.id = uid + '-err';
    err.setAttribute('aria-live', 'polite');
    sel.classList.add('cs__native');
    sel.tabIndex = -1;
    sel.setAttribute('aria-hidden', 'true');
    sel.after(wrap);
    wrap.append(sel, btn, list);
    wrap.after(err);

    let active = -1;
    const selected = () => items.findIndex((li) => li.dataset.value === sel.value && sel.value !== '');
    const paint = () => {
      const i = selected();
      val.textContent = i >= 0 ? items[i].firstChild.textContent : (ph ? ph.textContent : '');
      wrap.classList.toggle('is-empty', i < 0);
      items.forEach((li, k) => li.setAttribute('aria-selected', k === i ? 'true' : 'false'));
    };
    const setActive = (k) => {
      active = Math.max(0, Math.min(items.length - 1, k));
      items.forEach((li, j) => li.classList.toggle('is-active', j === active));
      btn.setAttribute('aria-activedescendant', items[active].id);
      const li = items[active];
      if (li.offsetTop < list.scrollTop) list.scrollTop = li.offsetTop - 6;
      else if (li.offsetTop + li.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = li.offsetTop + li.offsetHeight - list.clientHeight + 6;
    };
    const room = () => {
      // space below / above, limited by the viewport and by any ancestor that clips overflow
      const r = btn.getBoundingClientRect();
      let top = 0, bottom = window.innerHeight;
      for (let a = wrap.parentElement; a && a !== document.body; a = a.parentElement) {
        const cs = getComputedStyle(a);
        if (/(hidden|clip|auto|scroll)/.test(cs.overflowY)) {
          const ar = a.getBoundingClientRect();
          top = Math.max(top, ar.top); bottom = Math.min(bottom, ar.bottom);
        }
      }
      return { below: bottom - r.bottom - 12, above: r.top - top - 12 };
    };
    const open = (k) => {
      if (csOpen && csOpen !== close) csOpen();
      const need = Math.min(list.scrollHeight || 320, 320);
      const sp = room();
      const up = sp.below < need && sp.above > sp.below;
      wrap.classList.toggle('cs--up', up);
      list.style.maxHeight = Math.max(160, Math.min(320, up ? sp.above : sp.below)) + 'px';
      wrap.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
      setActive(k != null ? k : (selected() >= 0 ? selected() : 0));
      csOpen = close;
    };
    function close() {
      wrap.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      btn.removeAttribute('aria-activedescendant');
      if (csOpen === close) csOpen = null;
    }
    const choose = (k) => {
      if (k < 0) return;
      sel.value = items[k].dataset.value;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      wrap.classList.remove('is-invalid');
      btn.removeAttribute('aria-invalid');
      btn.removeAttribute('aria-describedby');
      err.textContent = '';
      paint();
    };
    let typed = '', typedAt = 0;
    const typeahead = (ch) => {
      const now = Date.now();
      typed = (now - typedAt > 700 ? '' : typed) + ch.toLowerCase();
      typedAt = now;
      // one key cycles through matches; a longer string searches from the current option
      const step = typed.length === 1 ? 1 : 0;
      for (let j = 0; j < items.length; j++) {
        const k = (Math.max(active, 0) + step + j) % items.length;
        if (items[k].firstChild.textContent.toLowerCase().startsWith(typed)) return k;
      }
      return -1;
    };
    btn.addEventListener('click', () => (wrap.classList.contains('is-open') ? close() : open()));
    btn.addEventListener('keydown', (e) => {
      const isOpen = wrap.classList.contains('is-open');
      const k = e.key;
      if (!isOpen) {
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(k)) { e.preventDefault(); open(k === 'ArrowUp' ? (selected() >= 0 ? selected() : items.length - 1) : null); return; }
        if (k === 'Home') { e.preventDefault(); open(0); return; }
        if (k === 'End') { e.preventDefault(); open(items.length - 1); return; }
        if (k.length === 1 && /\S/.test(k) && !e.ctrlKey && !e.metaKey && !e.altKey) { const t = typeahead(k); if (t >= 0) { e.preventDefault(); open(t); } }
        return;
      }
      if (k === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (k === 'ArrowUp') { e.preventDefault(); if (e.altKey) { choose(active); close(); } else setActive(active - 1); }
      else if (k === 'Home') { e.preventDefault(); setActive(0); }
      else if (k === 'End') { e.preventDefault(); setActive(items.length - 1); }
      else if (k === 'PageDown') { e.preventDefault(); setActive(active + 5); }
      else if (k === 'PageUp') { e.preventDefault(); setActive(active - 5); }
      else if (k === 'Enter' || k === ' ') { e.preventDefault(); choose(active); close(); }
      else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (k === 'Tab') { choose(active); close(); }
      else if (k.length === 1 && /\S/.test(k) && !e.ctrlKey && !e.metaKey && !e.altKey) { const t = typeahead(k); if (t >= 0) setActive(t); }
    });
    items.forEach((li, k) => {
      li.addEventListener('pointermove', () => { if (wrap.classList.contains('is-open') && active !== k) setActive(k); });
      li.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus on the combobox
      li.addEventListener('click', () => { choose(k); close(); btn.focus(); });
    });
    btn.addEventListener('blur', () => setTimeout(() => { if (!wrap.contains(document.activeElement)) close(); }, 0));
    // the label must never hand focus to the hidden native select
    if (field && field.tagName === 'LABEL') field.addEventListener('click', (e) => {
      if (e.target.closest('.cs__btn')) return;
      e.preventDefault();
      if (!wrap.contains(e.target)) btn.focus();
    });
    // required: show the browser's own message on the custom control instead of an unfocusable native bubble
    sel.addEventListener('invalid', (e) => {
      e.preventDefault();
      wrap.classList.add('is-invalid');
      btn.setAttribute('aria-invalid', 'true');
      err.textContent = sel.validationMessage;
      btn.setAttribute('aria-describedby', err.id);
      const first = sel.form && Array.from(sel.form.elements).find((el) => el.willValidate && !el.validity.valid);
      if (first === sel) btn.focus();
    });
    if (sel.form) sel.form.addEventListener('reset', () => setTimeout(paint, 0));
    paint();
  });
  document.addEventListener('pointerdown', (e) => { if (csOpen && !e.target.closest('.cs')) csOpen(); });
  window.addEventListener('resize', () => { if (csOpen) csOpen(); });

  /* ---------- forms: no backend yet, so the page only confirms. Hook form[data-form] up before launch. ---------- */
  document.querySelectorAll('form[data-form]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (typeof form.reportValidity === 'function' && !form.reportValidity()) return;
      form.classList.add('is-sent');
      const done = form.querySelector('[data-done]');
      if (done) { done.setAttribute('tabindex', '-1'); done.focus(); }
      form.dispatchEvent(new CustomEvent('ov:sent', { bubbles: true }));
    });
  });

  /* ---------- count-up numbers ---------- */
  const countUp = (el) => {
    if (!el || el.dataset.counted) return;
    el.dataset.counted = '1';
    const text = el.textContent.trim();
    const m = text.match(/^([^\d]*)([\d,]+)(.*)$/);
    if (!m || reduce) return;
    const [, pre, num, post] = m;
    const target = parseInt(num.replace(/,/g, ''), 10);
    const comma = num.includes(',');
    const fmt = (v) => (comma ? v.toLocaleString('en-US') : String(v));
    const t0 = performance.now();
    const dur = 1400;
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - k, 3);
      el.textContent = pre + fmt(Math.round(target * eased)) + post;
      if (k < 1) requestAnimationFrame(tick);
    };
    el.textContent = pre + '0' + post;
    requestAnimationFrame(tick);
  };

  /* ---------- scroll reveal ---------- */
  const SEL = '.reveal,.head,.card,.problem,.signal,.quote,.plan,.stair,.process li,.result,.chat,.report,.definition,.angle,.result-card,.metric,.faq details,.checks li,.post,.bento__item,.step,.hint,.note-line,.orbit';
  const items = Array.from(document.querySelectorAll(SEL));
  items.forEach((el) => {
    if (el.closest('.mega,.mobile-nav,.site-footer,.hero')) { el.classList.add('is-in'); return; }
    const sibs = Array.from(el.parentElement.children).filter((c) => c.matches(SEL));
    const i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty('--d', Math.min(i, 6) * 0.09 + 's');
  });
  const shown = (el) => {
    el.classList.add('is-in');
    if (el.matches('.result')) countUp(el.querySelector('.result__num'));
    el.querySelectorAll('[data-count]').forEach(countUp);
    if (el.matches('[data-count]')) countUp(el);
    setTimeout(() => el.style.removeProperty('--d'), 1400);
  };
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        shown(en.target);
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach((el) => { if (!el.classList.contains('is-in')) io.observe(el); });
  }

  /* ---------- hero: pointer spotlight ---------- */
  const hero = document.querySelector('.hero');
  if (hero && fine && !reduce) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      hero.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  }

  /* ---------- hero: the AI answer types itself, assistant by assistant ---------- */
  const live = document.querySelector('.answer--live');
  if (live) {
    const q = live.querySelector('[data-type]');
    const full = q.getAttribute('data-type');
    const label = live.querySelector('[data-assistant]');
    const steps = Array.from(live.querySelectorAll('[data-step]'));
    const chips = Array.from(document.querySelectorAll('.stage .orbit-chip'));
    let names = [];
    try { names = JSON.parse(live.getAttribute('data-assistants')); } catch (e) { names = []; }
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const setActive = (i) => {
      chips.forEach((c, j) => c.classList.toggle('is-active', j === i));
      if (label && names[i]) label.textContent = 'AI ANSWER · ' + names[i].toUpperCase();
    };
    if (reduce) {
      steps.forEach((s) => s.classList.add('is-on'));
      setActive(0);
    } else {
      const loop = async () => {
        let k = 0;
        while (true) {
          setActive(k % Math.max(names.length, 1));
          steps.forEach((s) => s.classList.remove('is-on'));
          q.textContent = '';
          await wait(500);
          for (let i = 1; i <= full.length; i++) {
            q.textContent = full.slice(0, i);
            await wait(26 + Math.random() * 30);
          }
          await wait(450);
          for (const s of steps) { s.classList.add('is-on'); await wait(380); }
          await wait(3400);
          k++;
        }
      };
      loop();
    }
  }


  /* ---------- how it works: pinned horizontal scroll on wide screens, swipe on phones ---------- */
  const hs = document.querySelector('.hscroll');
  if (hs) {
    const track = hs.querySelector('.hscroll__track');
    const prog = hs.querySelector('.hscroll__wave .prog');
    let len = 0;
    try { len = prog ? prog.getTotalLength() : 0; } catch (e) { len = 0; }
    if (prog && len) { prog.style.strokeDasharray = len; prog.style.strokeDashoffset = reduce ? 0 : len; }
    let pinned = false;
    let dist = 0;
    const update = () => {
      let p = 1;
      if (pinned) {
        const r = hs.getBoundingClientRect();
        const total = hs.offsetHeight - window.innerHeight;
        p = Math.min(1, Math.max(0, -r.top / Math.max(total, 1)));
        track.style.transform = 'translate3d(' + (-p * dist).toFixed(1) + 'px,0,0)';
      } else if (!reduce) {
        p = track.scrollLeft / Math.max(1, track.scrollWidth - track.clientWidth);
      }
      if (prog && len) prog.style.strokeDashoffset = (len * (1 - p)).toFixed(1);
    };
    const setup = () => {
      const want = !reduce && window.innerWidth >= 900;
      track.style.transform = '';
      hs.classList.toggle('hscroll--pin', want);
      pinned = want;
      if (want) {
        dist = Math.max(0, track.scrollWidth - track.clientWidth);
        hs.style.setProperty('--h', (window.innerHeight + dist) + 'px');
      } else {
        hs.style.removeProperty('--h');
      }
      update();
    };
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { update(); ticking = false; });
    }, { passive: true });
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', setup);
    window.addEventListener('load', setup);
    setup();
  }

  /* ---------- testimonials: one review at a time ---------- */
  document.querySelectorAll('.rv__slider').forEach((rv) => {
    let auto = null;
    const slides = Array.from(rv.querySelectorAll('.rv__slide'));
    const dots = Array.from(rv.querySelectorAll('.rv__dot'));
    const count = rv.querySelector('.rv__count');
    let cur = 0;
    const show = (n, dir) => {
      const next = (n + slides.length) % slides.length;
      if (next === cur) return;
      rv.style.setProperty('--dir', dir || (next > cur ? 1 : -1));
      cur = next;
      slides.forEach((s, k) => {
        const on = k === cur;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', on ? 'false' : 'true');
        s.inert = !on;
      });
      dots.forEach((d, k) => {
        d.classList.toggle('is-active', k === cur);
        if (k === cur) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      });
      if (count) count.textContent = (cur + 1) + ' / ' + slides.length;
      if (auto) auto.reset();
    };
    rv.querySelectorAll('.rv__btn').forEach((b) => b.addEventListener('click', () => show(cur + Number(b.dataset.dir), Number(b.dataset.dir))));
    dots.forEach((d, k) => d.addEventListener('click', () => show(k)));
    rv.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1, 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1, -1); }
    });
    const stage = rv.querySelector('.rv__stage');
    let x0 = null;
    stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') x0 = e.clientX; }, { passive: true });
    stage.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    }, { passive: true });
    stage.addEventListener('pointercancel', () => { x0 = null; });

    // autoplay: the active dot fills up; pauses on hover, focus, off-screen and hidden tabs
    if (!reduce && slides.length > 1) {
      const DUR = 7000;
      let remain = DUR, started = 0, timer = null, inView = false, hold = 0;
      rv.style.setProperty('--rv-dur', DUR + 'ms');
      rv.classList.add('rv--auto');
      const paused = () => hold > 0 || !inView || document.hidden;
      const sync = () => rv.classList.toggle('is-paused', paused());
      const arm = () => { sync(); if (timer || paused()) return; started = performance.now(); timer = setTimeout(() => { timer = null; show(cur + 1, 1); }, remain); };
      const halt = () => { sync(); if (!timer) return; clearTimeout(timer); timer = null; remain = Math.max(0, remain - (performance.now() - started)); };
      auto = {
        reset() {
          if (timer) { clearTimeout(timer); timer = null; }
          remain = DUR;
          dots.forEach((d) => { d.classList.remove('is-run'); void d.offsetWidth; });
          if (dots[cur]) dots[cur].classList.add('is-run');
          arm();
        },
      };
      const pause = () => { hold++; halt(); };
      const resume = () => { hold = Math.max(0, hold - 1); arm(); };
      rv.addEventListener('pointerenter', pause);
      rv.addEventListener('pointerleave', resume);
      rv.addEventListener('focusin', pause);
      rv.addEventListener('focusout', resume);
      document.addEventListener('visibilitychange', () => (document.hidden ? halt() : arm()));
      if ('IntersectionObserver' in window) {
        new IntersectionObserver((en) => { inView = en[0].isIntersecting; if (inView) arm(); else halt(); }, { threshold: 0.4 }).observe(rv);
      } else inView = true;
      if (dots[cur]) dots[cur].classList.add('is-run');
      arm();
    }
  });

  /* ---------- reduced motion: stop SVG path animations ---------- */
  if (reduce) document.querySelectorAll('animateMotion').forEach((a) => a.parentElement.remove());

  /* ---------- trust marquee: enough copies for any screen width, seamless loop ---------- */
  if (!reduce) {
    document.querySelectorAll('.trust--marquee').forEach((box) => {
      const track = box.querySelector('.marquee');
      const first = track && track.querySelector('ul');
      if (!first) return;
      const fit = () => {
        track.querySelectorAll('ul[data-clone]').forEach((u) => u.remove());
        let uls = track.querySelectorAll('ul');
        const unit = uls.length > 1 ? uls[1].getBoundingClientRect().left - first.getBoundingClientRect().left : first.getBoundingClientRect().width;
        if (unit < 50) return;
        const need = Math.ceil(box.clientWidth / unit) + 1;
        for (let n = uls.length; n < need; n++) {
          const c = first.cloneNode(true);
          c.setAttribute('aria-hidden', 'true');
          c.setAttribute('data-clone', '');
          track.appendChild(c);
        }
        track.style.setProperty('--mq-shift', unit.toFixed(2) + 'px');
        track.style.setProperty('--mq-dur', (unit / 32).toFixed(1) + 's');
        track.classList.add('is-fit');
      };
      fit();
      let lastW = box.clientWidth;
      if ('ResizeObserver' in window) {
        new ResizeObserver(() => { if (Math.abs(box.clientWidth - lastW) > 1) { lastW = box.clientWidth; fit(); } }).observe(box);
      }
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    });
  }

  /* ---------- back to top, with the scroll progress as a ring ---------- */
  const toTop = document.querySelector('.to-top');
  if (toTop) {
    toTop.hidden = false;
    const ring = toTop.querySelector('.to-top__bar');
    let queued = false;
    const paint = () => {
      queued = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY || document.documentElement.scrollTop;
      const pct = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      ring.style.strokeDashoffset = (100 - pct * 100).toFixed(2);
      toTop.classList.toggle('is-on', y > Math.min(600, window.innerHeight * 0.75));
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    paint();
    toTop.addEventListener('click', () => {
      if (lenis) lenis.scrollTo(0, { duration: 1.1 });
      else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      const home = document.querySelector('.site-header a');
      if (home) home.focus({ preventScroll: true });
    });
  }

  window.__ovReady = true;
  root.classList.remove('reveal-all');
}
