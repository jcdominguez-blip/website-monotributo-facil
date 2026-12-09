/* ==========================================================================
   MONOTRIBUTO FÁCIL — motion layer
   GSAP 3.13 (ScrollTrigger + SplitText) · Lenis · Matter.js
   ========================================================================== */
(() => {
  'use strict';

  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const html = document.documentElement;
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mqFine   = matchMedia('(hover: hover) and (pointer: fine)');
  const mqDesk   = matchMedia('(min-width: 861px)');
  const REDUCED  = mqReduce.matches;
  const state    = { motion: !REDUCED, velocity: 0 };
  window.MF = state;

  // Si las librerías no cargaron (sin red), mostrar todo estático.
  if (!window.gsap) { html.classList.remove('is-loading'); $('.preloader')?.remove(); return; }

  gsap.registerPlugin(ScrollTrigger, SplitText);
  gsap.defaults({ ease: 'expo.out', duration: 1 });
  const EASE_POP = 'back.out(1.7)';

  /* ---------------------------------------------------------------------
     1 · Smooth scroll (Lenis) sincronizado con ScrollTrigger
     --------------------------------------------------------------------- */
  let lenis = null;
  if (!REDUCED && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
    lenis.on('scroll', (e) => { state.velocity = e.velocity || 0; ScrollTrigger.update(); });
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  window.MF.lenis = lenis;

  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const target = id === '#top' ? 0 : $(id);
    if (target === null) return;
    e.preventDefault();
    closeMenu();
    if (lenis) lenis.scrollTo(target, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else if (target === 0) scrollTo(0, 0);
    else target.scrollIntoView();
  }));

  /* ---------------------------------------------------------------------
     2 · Roll de caracteres en hover
     --------------------------------------------------------------------- */
  $$('[data-roll]').forEach((el) => {
    const txt = el.textContent;
    el.setAttribute('aria-label', txt.trim());
    el.textContent = '';
    [...txt].forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch'; s.textContent = c; s.style.setProperty('--i', i); s.setAttribute('aria-hidden', 'true');
      el.appendChild(s);
    });
  });

  /* ---------------------------------------------------------------------
     3 · Cursor custom
     --------------------------------------------------------------------- */
  if (mqFine.matches) {
    html.classList.add('has-cursor');
    const cur = $('.cursor'), label = $('.cursor__label');
    const xTo = gsap.quickTo(cur, 'x', { duration: 0.22, ease: 'power3' });
    const yTo = gsap.quickTo(cur, 'y', { duration: 0.22, ease: 'power3' });
    addEventListener('pointermove', (e) => { xTo(e.clientX - 4); yTo(e.clientY - 4); }, { passive: true });
    addEventListener('pointerdown', () => cur.classList.add('is-down'));
    addEventListener('pointerup',   () => cur.classList.remove('is-down'));
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest('[data-cursor]');
      if (t) { label.textContent = t.dataset.cursor; cur.classList.add('is-label'); }
    });
    document.addEventListener('pointerout', (e) => {
      const t = e.target.closest('[data-cursor]');
      if (t && !t.contains(e.relatedTarget)) cur.classList.remove('is-label');
    });
    // Ripple de los orbes desde el punto de entrada
    $$('.btn-orb').forEach((b) => b.addEventListener('pointerenter', (e) => {
      const r = b.getBoundingClientRect();
      b.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
      b.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
    }));
  }

  /* ---------------------------------------------------------------------
     4 · Menú colgante "TIRÁ"
     --------------------------------------------------------------------- */
  const pull = $('.pull'), tab = $('.pull__tab');
  let menuOpen = false;
  function openMenu() {
    menuOpen = true; pull.classList.add('is-open'); tab.setAttribute('aria-expanded', 'true');
    gsap.to(pull, { yPercent: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.62)', overwrite: true });
    gsap.fromTo('.pull__list li', { y: -24, opacity: 0, rotate: -3 }, { y: 0, opacity: 1, rotate: 0, duration: 0.6, ease: EASE_POP, stagger: 0.05, delay: 0.1 });
  }
  function closeMenu() {
    if (!menuOpen) return;
    menuOpen = false; pull.classList.remove('is-open'); tab.setAttribute('aria-expanded', 'false');
    gsap.to(pull, { yPercent: -100, y: 0, duration: 0.7, ease: 'power3.inOut', overwrite: true });
  }
  gsap.set(pull, { yPercent: -100 });
  tab.addEventListener('click', () => (menuOpen ? closeMenu() : openMenu()));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  document.addEventListener('pointerdown', (e) => { if (menuOpen && !pull.contains(e.target)) closeMenu(); });
  // "Tirón" de la pestaña: arrastrar hacia abajo también abre
  let dragY = null;
  tab.addEventListener('pointerdown', (e) => { dragY = e.clientY; });
  addEventListener('pointermove', (e) => {
    if (dragY === null || menuOpen) return;
    const d = Math.max(0, Math.min(60, e.clientY - dragY));
    gsap.set(tab, { y: d * 0.6, rotate: d * -0.08 });
  });
  addEventListener('pointerup', (e) => {
    if (dragY === null) return;
    const d = e.clientY - dragY; dragY = null;
    gsap.to(tab, { y: 0, rotate: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    if (d > 30 && !menuOpen) openMenu();
  });

  /* ---------------------------------------------------------------------
     5 · Interruptor de movimiento
     --------------------------------------------------------------------- */
  const toggle = $('.motion-toggle');
  toggle.setAttribute('aria-pressed', String(state.motion));
  toggle.addEventListener('click', () => {
    state.motion = !state.motion;
    toggle.setAttribute('aria-pressed', String(state.motion));
    html.classList.toggle('motion-off', !state.motion);
    if (lenis) lenis.options.lerp = state.motion ? 0.1 : 1;
    window.dispatchEvent(new CustomEvent('mf:motion', { detail: state.motion }));
  });
  if (!state.motion) html.classList.add('motion-off');

  /* ---------------------------------------------------------------------
     6 · Nav: se esconde al bajar, vuelve al subir
     --------------------------------------------------------------------- */
  const nav = $('.nav');
  ScrollTrigger.create({
    start: 'top -200', end: 'max',
    onUpdate: (self) => nav.classList.toggle('is-hidden', self.direction === 1 && !menuOpen),
  });
  // Barra de fondo: aparece apenas se deja el tope, para que la marca siempre apoye sobre crema
  ScrollTrigger.create({ start: 24, end: 'max', onToggle: (self) => nav.classList.toggle('is-solid', self.isActive) });

  /* ---------------------------------------------------------------------
     7 · Títulos con SplitText (máscara por línea)
     --------------------------------------------------------------------- */
  $$('.js-split').forEach((el) => {
    const split = SplitText.create(el, { type: 'lines,words', mask: 'lines', linesClass: 'sl', wordsClass: 'sw' });
    gsap.from(split.words, {
      yPercent: 115, rotate: 4, duration: 1.1, stagger: 0.05, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 85%', once: true },
    });
  });

  // Statements que se "encienden" palabra por palabra con el scroll
  $$('.js-words').forEach((el) => {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
    if (REDUCED) return;
    gsap.to($$('.w', el), {
      opacity: 1, stagger: 0.12, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 45%', scrub: true },
    });
  });

  /* ---------------------------------------------------------------------
     8 · PRELOADER → intro del hero
     --------------------------------------------------------------------- */
  const heroWords = $$('.hero__title .word');
  const heroSplit = SplitText.create(heroWords, { type: 'chars', charsClass: 'char' });
  const introSet = () => {
    gsap.set(heroSplit.chars, { yPercent: 130, rotate: 14, opacity: 0 });
    gsap.set('.hero__mark', { scale: 0, rotate: -120 });
    gsap.set('.hero__arc', { yPercent: 45, scale: 0.86 });
    gsap.set('.hero__person', { yPercent: 40, opacity: 0 });
    gsap.set('.hero__bubble', { scale: 0, opacity: 0 });
    gsap.set(['.hero__foot .btn-orb', '.nav', '.hero__scroll'], { opacity: 0, y: 24 });
  };
  const intro = () => {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.to('.hero__arc', { yPercent: 0, scale: 1, duration: 1.6, ease: 'expo.out' }, 0)
      .to(heroSplit.chars, { yPercent: 0, rotate: 0, opacity: 1, duration: 1.1, ease: EASE_POP, stagger: { each: 0.028, from: 'start' } }, 0.1)
      .to('.hero__mark', { scale: 1, rotate: 0, duration: 1.2, ease: 'elastic.out(1, 0.5)' }, 0.45)
      .to('.hero__person', { yPercent: 0, opacity: 1, duration: 1.5 }, 0.35)
      .to('.hero__bubble', { scale: 1, opacity: 1, duration: 0.8, ease: EASE_POP, stagger: 0.18 }, 1.0)
      .to(['.nav', '.hero__foot .btn-orb', '.hero__scroll'], { opacity: 1, y: 0, duration: 0.9, stagger: 0.06, clearProps: 'transform' }, 0.7);
    window.dispatchEvent(new Event('mf:intro'));
    return tl;
  };

  const pre = $('.preloader');
  const finishLoad = () => {
    html.classList.remove('is-loading');
    lenis?.start();
    ScrollTrigger.refresh();
  };

  if (REDUCED) {
    gsap.to(pre, { opacity: 0, duration: 0.4, delay: 0.2, onComplete: () => { pre.remove(); finishLoad(); } });
  } else {
    introSet();
    const count = $('.js-count'), counter = { v: 0 };
    const ready = Promise.race([
      Promise.all([document.fonts.ready, new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })))]),
      new Promise((r) => setTimeout(r, 4500)),
    ]);
    const tl = gsap.timeline();
    tl.from('.flip', { scale: 0, rotate: -40, duration: 0.9, ease: EASE_POP })
      .to(counter, { v: 88, duration: 1.6, ease: 'power2.inOut', onUpdate: () => (count.textContent = Math.round(counter.v)) }, 0)
      .to('.flip', { rotateY: 180, duration: 0.8, ease: 'back.inOut(1.6)' }, 0.5)
      .to('.flip', { rotateY: 360, duration: 0.8, ease: 'back.inOut(1.6)' }, 1.3);
    ready.then(() => {
      tl.to(counter, { v: 100, duration: 0.5, ease: 'power2.out', onUpdate: () => (count.textContent = Math.round(counter.v)) })
        .to('.flip', { rotateY: 540, scale: 0.9, duration: 0.7, ease: 'back.in(1.4)' }, '+=0.15')
        .to('.preloader__sheet', { yPercent: -112, duration: 1.15, ease: 'power4.inOut' }, '-=0.2')
        .add(() => intro(), '-=0.55')
        .add(() => { pre.remove(); finishLoad(); });
    });
  }

  const cue = $('.hero__scroll');
  ScrollTrigger.create({ start: 40, end: 'max', onToggle: (self) => cue.classList.toggle('is-gone', self.isActive) });

  /* ---------------------------------------------------------------------
     9 · HERO en scroll
     --------------------------------------------------------------------- */
  if (!REDUCED) {
    const heroST = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
    gsap.to('.hero__arc', { scale: 1.18, yPercent: -8, ease: 'none', scrollTrigger: heroST });
    gsap.to('.hero__person', { yPercent: -14, ease: 'none', scrollTrigger: heroST });
    gsap.to('.hero__title', { yPercent: 35, ease: 'none', scrollTrigger: heroST });
    gsap.to('.hero__bubble--a', { y: -160, rotate: -14, ease: 'none', scrollTrigger: heroST });
    gsap.to('.hero__bubble--b', { y: -90, rotate: 12, ease: 'none', scrollTrigger: heroST });
  }

  /* ---------------------------------------------------------------------
     10 · COLLAGE: parallax a distintas velocidades + lista que se tacha
     --------------------------------------------------------------------- */
  const mm = gsap.matchMedia();
  mm.add({ desk: '(min-width: 861px)', reduce: '(prefers-reduced-motion: reduce)' }, (ctx) => {
    const { desk, reduce } = ctx.conditions;
    $$('.c-item').forEach((el) => {
      const sp = parseFloat(el.dataset.speed || 1), rot = parseFloat(el.dataset.rot || 0);
      gsap.set(el, { rotate: rot });
      if (reduce) return;
      gsap.from(el, { scale: 0.55, opacity: 0, rotate: rot * 3, duration: 1, ease: EASE_POP, scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
      if (!desk) return;
      gsap.fromTo(el, { y: (sp - 1) * 520 }, {
        y: (sp - 1) * -520, ease: 'none',
        scrollTrigger: { trigger: '.collage__board', start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
  });

  const items = $$('.note__list li');
  ScrollTrigger.create({
    trigger: '.note', start: 'top 75%', end: 'bottom 30%', scrub: REDUCED ? false : 0.4,
    onUpdate: (self) => {
      const p = self.progress * (items.length + 0.6);
      items.forEach((li, i) => {
        const v = gsap.utils.clamp(0, 1, p - i);
        li.querySelector('span').style.setProperty('--done', v);
        li.classList.toggle('is-done', v >= 1);
      });
      $('.note__done').style.setProperty('--show', gsap.utils.clamp(0, 1, (p - items.length) / 0.6));
    },
  });

  /* ---------------------------------------------------------------------
     11 · CINTAS: dos tiras rectas con marquesina (texto HTML, sin deformar)
     --------------------------------------------------------------------- */
  const strips = $$('.tape-strip').map((el, i) => {
    const track = $('.tape-strip__track', el);
    const units = i === 0 ? 4 : 5;
    return { el, track, units, dir: i === 0 ? -1 : 1, off: 0, unitW: 0 };
  });
  const measureStrips = () => strips.forEach((st) => { st.unitW = st.track.scrollWidth / st.units; if (st.dir === 1) st.off = -st.unitW; });
  measureStrips(); document.fonts.ready.then(measureStrips); addEventListener('resize', measureStrips);
  gsap.ticker.add((t, dt) => {
    if (!state.motion) return;
    const v = 0.06 + Math.min(Math.abs(state.velocity) * 0.025, 1.2);
    strips.forEach((st) => {
      if (!st.unitW) return;
      st.off += st.dir * v * dt;
      if (st.off < -st.unitW) st.off += st.unitW;
      if (st.off > 0) st.off -= st.unitW;
      st.track.style.transform = `translate3d(${st.off.toFixed(2)}px,0,0)`;
    });
  });
  if (!REDUCED) {
    gsap.fromTo('.tape-strip--a', { xPercent: -6 }, { xPercent: 4, ease: 'none', scrollTrigger: { trigger: '.tapes', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo('.tape-strip--b', { xPercent: 6 }, { xPercent: -4, ease: 'none', scrollTrigger: { trigger: '.tapes', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo('.badge-spin', { scale: 0, rotate: -200 }, { scale: 1, rotate: 0, duration: 1.2, ease: 'elastic.out(1, 0.55)', scrollTrigger: { trigger: '.tapes', start: 'top 70%', once: true } });
  }

  /* ---------------------------------------------------------------------
     12 · PROBLEMA
     --------------------------------------------------------------------- */
  if (!REDUCED) {
    gsap.fromTo('.problem__person', { yPercent: 18 }, { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '.problem', start: 'top bottom', end: 'bottom top', scrub: true } });
    ScrollTrigger.batch('.cost', {
      start: 'top 90%', once: true,
      onEnter: (b) => gsap.from(b, { y: 160, rotate: (i) => (i % 2 ? 22 : -22), opacity: 0, duration: 1.1, ease: EASE_POP, stagger: 0.09 }),
    });
  }

  /* ---------------------------------------------------------------------
     13 · SWAP: del problema a la solución (slider)
     --------------------------------------------------------------------- */
  const swapData = [
    { ghost: 'Portal',  before: 'Hay que entrar al portal de ARCA.',                 after: 'Lo hacés por WhatsApp, sin portales ni apps.' },
    { ghost: 'Avisos',  before: 'Los vencimientos dependen de quién se acuerde.',     after: 'El bot te puede avisar cuando detecta deuda.' },
    { ghost: 'Deuda',   before: 'La deuda aparece recién con la intimación.',         after: 'Consultás tu deuda cuando querés, desde el chat.' },
    { ghost: 'Factura', before: 'Dependés de otra persona para facturar.',            after: 'Facturás vos, en pocos mensajes.' },
    { ghost: 'Dudas',   before: 'Las dudas esperan.',                                  after: 'Escribís ASESOR y te contesta una persona.' },
  ];
  let swapI = 0, swapBusy = false, swapTimer = null, swapVisible = false, swapHover = false;
  const ghost = $('.js-ghost'), disc = $('.swap__disc'), inner = $('.swap__disc-inner');
  const setGhost = (txt) => {
    ghost.textContent = '';
    [...txt].forEach((c) => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; ghost.appendChild(s); });
    return $$('.ch', ghost);
  };
  setGhost(swapData[0].ghost);
  function swapTo(n) {
    if (swapBusy) return;
    n = (n + swapData.length) % swapData.length;
    if (n === swapI) return;
    swapBusy = true; swapI = n;
    const d = swapData[n];
    $$('.swap__rail button').forEach((b, i) => b.setAttribute('aria-selected', String(i === n)));
    $('.js-swap-i').textContent = String(n + 1).padStart(2, '0');
    const tl = gsap.timeline({ onComplete: () => (swapBusy = false) });
    tl.to(inner, { opacity: 0, y: -18, duration: 0.25, ease: 'power2.in' })
      .to($$('.ch', ghost), { yPercent: -110, opacity: 0, stagger: 0.025, duration: 0.35, ease: 'power2.in' }, 0)
      .to(disc, { rotate: '+=360', duration: 1, ease: 'back.inOut(1.4)' }, 0)
      .to('.swap__photo--l', { rotate: gsap.utils.random(-12, -4), duration: 0.9, ease: EASE_POP }, 0)
      .to('.swap__photo--r', { rotate: gsap.utils.random(4, 12), duration: 0.9, ease: EASE_POP }, 0)
      .add(() => {
        $('.js-before').textContent = d.before; $('.js-after').textContent = d.after;
        const chs = setGhost(d.ghost);
        gsap.fromTo(chs, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.035, duration: 0.8, ease: EASE_POP });
      }, 0.4)
      .fromTo(inner, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.6, ease: EASE_POP }, 0.55);
  }
  $('.swap__next').addEventListener('click', () => { swapTo(swapI + 1); restartSwap(); });
  $$('.swap__rail button').forEach((b) => b.addEventListener('click', () => { swapTo(+b.dataset.i); restartSwap(); }));
  const restartSwap = () => {
    clearInterval(swapTimer);
    if (REDUCED) return;
    swapTimer = setInterval(() => { if (swapVisible && !swapHover && state.motion) swapTo(swapI + 1); }, 5200);
  };
  $('.swap__stage').addEventListener('pointerenter', () => (swapHover = true));
  $('.swap__stage').addEventListener('pointerleave', () => (swapHover = false));
  ScrollTrigger.create({ trigger: '.swap', start: 'top 60%', end: 'bottom 40%', onToggle: (s) => (swapVisible = s.isActive) });
  restartSwap();
  if (!REDUCED) {
    gsap.from(disc, { scale: 0.2, rotate: -220, duration: 1.4, ease: 'elastic.out(1, 0.6)', scrollTrigger: { trigger: '.swap__stage', start: 'top 70%', once: true } });
    gsap.fromTo('.swap__ghost', { xPercent: 12 }, { xPercent: -12, ease: 'none', scrollTrigger: { trigger: '.swap', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo('.swap__rail button', { scale: 0 }, { scale: 1, duration: 0.8, ease: EASE_POP, stagger: 0.07, scrollTrigger: { trigger: '.swap__stage', start: 'top 70%', once: true } });
  }

  /* ---------------------------------------------------------------------
     14 · SOLUCIÓN: telón curvo que revela el color
     --------------------------------------------------------------------- */
  if (!REDUCED) {
    gsap.fromTo('.curtain', { clipPath: 'ellipse(80% 100% at 50% 0%)' }, {
      clipPath: 'ellipse(80% 0% at 50% 0%)', ease: 'none',
      scrollTrigger: { trigger: '.solution', start: 'top 85%', end: 'top -15%', scrub: true },
    });
    ScrollTrigger.batch('.channel', {
      start: 'top 88%', once: true,
      onEnter: (b) => gsap.from(b, { y: 120, rotate: (i) => [-6, 3, -2][i % 3], opacity: 0, duration: 1.1, ease: EASE_POP, stagger: 0.1 }),
    });
  } else gsap.set('.curtain', { display: 'none' });

  /* ---------------------------------------------------------------------
     15 · GIANT: scroll horizontal fijado con tarjetas flotantes
     --------------------------------------------------------------------- */
  mm.add('(min-width: 861px) and (prefers-reduced-motion: no-preference)', () => {
    const track = $('.giant__track');
    const dist = () => track.scrollWidth - innerWidth;
    const hor = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '.giant', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 },
    });
    gsap.to('.giant__progress i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.giant', start: 'top top', end: () => '+=' + dist(), scrub: true } });
    $$('.giant__panel').forEach((panel, pi) => {
      gsap.fromTo($('.giant__word', panel), { xPercent: pi === 0 ? 0 : 14 }, { xPercent: -10, ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: hor, start: pi === 0 ? 'left left' : 'left right', end: 'right left', scrub: true } });
      $$('.g-card', panel).forEach((c, i) => {
        gsap.fromTo(c, { y: 220 * (i % 2 ? -1 : 1), rotate: '+=' + (i % 2 ? 14 : -14) }, {
          y: -120 * (i % 2 ? -1 : 1), rotate: '-=' + (i % 2 ? 14 : -14), ease: 'none',
          scrollTrigger: { trigger: panel, containerAnimation: hor, start: 'left right', end: 'right left', scrub: true },
        });
      });
      const arrow = $('.g-note path', panel);
      if (arrow) {
        const L = arrow.getTotalLength();
        gsap.fromTo(arrow, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: hor, start: 'left 60%', end: 'left 5%', scrub: true } });
      }
      gsap.from($$('.g-note, .g-desc', panel), { opacity: 0, y: 30, scrollTrigger: { trigger: panel, containerAnimation: hor, start: 'left 55%', toggleActions: 'play none none reverse' } });
    });
    return () => gsap.set(track, { clearProps: 'transform' });
  });

  /* ---------------------------------------------------------------------
     16 · SERVICIOS: teléfono con conversaciones reales del producto
     --------------------------------------------------------------------- */
  const pdf = (n) => `<span class="pdf">${n}</span>`;
  const CHATS = {
    factura: [
      ['out', 'FACTURA'],
      ['in', '¿A quién le facturás? Pasame el CUIT o escribí <b>CF</b> para consumidor final.'],
      ['out', '30-71234567-8'],
      ['in', 'Encontré a <b>Estudio Ramírez SRL</b> · Responsable Inscripto. ¿Monto y concepto?'],
      ['out', '$120.000 · Diseño web'],
      ['in', '✅ Factura C emitida ante ARCA, con CAE.' + pdf('Factura_C_0003-149.pdf')],
    ],
    deuda: [
      ['out', 'DEUDA'],
      ['in', 'Consultando tu cuenta en ARCA… 🔎'],
      ['in', 'Tenés <span class="warn">$48.320</span> adeudados en 2 períodos, con intereses al día de hoy.'],
      ['in', '¿Querés generar el pago? Escribí <b>VEP</b>.'],
    ],
    vep: [
      ['out', 'VEP'],
      ['in', '¿Cómo querés pagar?<span class="menu"><span>1 · Red Link</span><span>2 · Banelco</span><span>3 · QR de Mercado Pago</span></span>'],
      ['out', '3'],
      ['in', 'Listo ✅ Acá tenés tu VEP con el QR para pagar.' + pdf('VEP_QR_MercadoPago.pdf')],
    ],
    constancia: [
      ['out', 'hola'],
      ['in', '¡Hola Juan! 👋 ¿Qué necesitás?<span class="menu"><span>1 · Hacer una factura</span><span>2 · Ver si tengo deuda con ARCA</span><span>3 · Bajar constancia de CUIT</span><span>4 · Pagarle al contador</span><span>5 · Ayuda / Mi cuenta</span></span>'],
      ['out', '3'],
      ['in', 'Acá está tu constancia de inscripción 📄' + pdf('Constancia_Inscripcion.pdf')],
    ],
    arca: [
      ['in', '🔔 Te llegó una comunicación nueva de ARCA.'],
      ['in', '<b>Asunto:</b> Recategorización semestral' + pdf('Comunicacion_ARCA.pdf')],
      ['out', 'NOTIFICACIONES'],
      ['in', 'No tenés otras comunicaciones pendientes ✅'],
    ],
    categoria: [
      ['out', 'CATEGORIA'],
      ['in', 'Categoría actual: <b>C</b><br>Facturado 12 meses: $25.884.552<br>Tope de la categoría: $21.113.697'],
      ['in', '<span class="warn">Excedido por $4.770.855</span><br>Categoría sugerida: <b>D</b>'],
      ['in', '¿Te ayudamos con el trámite? Escribí <b>ASESOR</b>.'],
    ],
    asesor: [
      ['out', 'ASESOR'],
      ['in', 'Te paso con alguien del equipo 🙋‍♀️'],
      ['in', 'Hola, soy Sofi de Monotributo Fácil. ¿En qué te ayudo?'],
      ['out', '¿Me conviene recategorizarme ahora?'],
      ['in', 'Sí: con lo que facturaste te corresponde la D. Te explico los pasos 👇'],
    ],
  };
  const chatEl = $('.js-chat'), statusEl = $('.js-status');
  let chatToken = 0, activeKey = null;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function playChat(key) {
    if (key === activeKey) return;
    activeKey = key;
    const my = ++chatToken;
    const script = CHATS[key];
    gsap.to(chatEl.children, { opacity: 0, y: -12, duration: 0.25, stagger: 0.02, ease: 'power2.in' });
    await wait(REDUCED ? 0 : 280);
    if (my !== chatToken) return;
    chatEl.innerHTML = '';
    for (const [side, txt] of script) {
      if (my !== chatToken) return;
      if (side === 'in' && !REDUCED) {
        const t = document.createElement('div'); t.className = 'typing'; t.innerHTML = '<i></i><i></i><i></i>';
        chatEl.appendChild(t); statusEl.textContent = 'escribiendo…';
        gsap.from(t, { scale: 0.6, opacity: 0, transformOrigin: '0 100%', duration: 0.3, ease: EASE_POP });
        await wait(650 + Math.min(txt.length * 6, 700));
        t.remove(); statusEl.textContent = 'en línea';
        if (my !== chatToken) return;
      }
      const b = document.createElement('div');
      b.className = 'bubble bubble--' + side; b.innerHTML = txt;
      chatEl.appendChild(b);
      if (!REDUCED) gsap.from(b, { y: 18, scale: 0.85, opacity: 0, transformOrigin: side === 'out' ? '100% 100%' : '0 100%', duration: 0.5, ease: EASE_POP });
      await wait(REDUCED ? 0 : side === 'out' ? 520 : 380);
    }
  }
  const svcs = $$('.svc');
  const setSvc = (el) => { svcs.forEach((s) => s.classList.toggle('is-active', s === el)); playChat(el.dataset.chat); };
  svcs.forEach((s) => {
    ScrollTrigger.create({ trigger: s, start: 'top 55%', end: 'bottom 55%', onToggle: (self) => self.isActive && setSvc(s) });
    s.addEventListener('pointerenter', () => mqFine.matches && setSvc(s));
  });
  ScrollTrigger.create({ trigger: '.services', start: 'top 70%', once: true, onEnter: () => !activeKey && setSvc(svcs[0]) });
  if (!REDUCED) gsap.from('.phone', { y: 140, rotate: -9, opacity: 0, duration: 1.3, ease: EASE_POP, scrollTrigger: { trigger: '.services__grid', start: 'top 80%', once: true } });

  /* ---------------------------------------------------------------------
     17 · SEGURIDAD: insignias que caen con rebote
     --------------------------------------------------------------------- */
  if (!REDUCED) {
    gsap.from('.badge-drop', {
      y: -520, rotate: () => gsap.utils.random(-40, 40), opacity: 0, duration: 1.4, ease: 'bounce.out', stagger: 0.14,
      scrollTrigger: { trigger: '.badges', start: 'top 80%', once: true },
    });
    gsap.from('.security__banner', { scale: 0.6, opacity: 0, duration: 0.9, ease: EASE_POP, scrollTrigger: { trigger: '.security__banner', start: 'top 92%', once: true } });
  }

  /* ---------------------------------------------------------------------
     18 · PLANES: contador + tilt 3D
     --------------------------------------------------------------------- */
  const price = $('.js-price');
  if (price) {
    const o = { v: 0 }, fmt = new Intl.NumberFormat('es-AR');
    ScrollTrigger.create({
      trigger: price, start: 'top 85%', once: true,
      onEnter: () => REDUCED ? null : gsap.fromTo(o, { v: 0 }, { v: +price.dataset.to, duration: 1.8, ease: 'expo.out', onUpdate: () => (price.textContent = fmt.format(Math.round(o.v))) }),
    });
  }
  if (!REDUCED) {
    ScrollTrigger.batch('.plan', { start: 'top 88%', once: true, onEnter: (b) => gsap.from(b, { y: 140, rotateX: -25, opacity: 0, duration: 1.2, ease: EASE_POP, stagger: 0.1 }) });
    if (mqFine.matches) $$('[data-tilt]').forEach((card) => {
      const rx = gsap.quickTo(card, 'rotateX', { duration: 0.6, ease: 'power3' });
      const ry = gsap.quickTo(card, 'rotateY', { duration: 0.6, ease: 'power3' });
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 12);
        rx(((e.clientY - r.top) / r.height - 0.5) * -12);
      });
      card.addEventListener('pointerleave', () => { rx(0); ry(0); });
    });
    ScrollTrigger.batch('.who-card', { start: 'top 90%', once: true, onEnter: (b) => gsap.from(b, { y: 120, rotate: (i) => (i % 2 ? 8 : -8), opacity: 0, duration: 1.1, ease: EASE_POP, stagger: 0.09 }) });
  }

  /* ---------------------------------------------------------------------
     19 · POSTURA: tachado que se dibuja con el scroll
     --------------------------------------------------------------------- */
  $$('.strike span').forEach((s) => {
    if (REDUCED) { s.style.setProperty('--strike', 1); return; }
    gsap.fromTo(s, { '--strike': 0 }, { '--strike': 1, ease: 'none', scrollTrigger: { trigger: s, start: 'top 80%', end: 'top 45%', scrub: true } });
  });

  /* ---------------------------------------------------------------------
     20 · FAQ: apertura animada
     --------------------------------------------------------------------- */
  $$('.faq details').forEach((d) => {
    const sum = $('summary', d), body = $('p', d);
    sum.addEventListener('click', (e) => {
      if (REDUCED) return;
      e.preventDefault();
      if (d.open) {
        gsap.to(body, { height: 0, opacity: 0, duration: 0.45, ease: 'power3.inOut', onComplete: () => { d.open = false; gsap.set(body, { clearProps: 'all' }); ScrollTrigger.refresh(); } });
        d.querySelector('summary svg').style.transform = 'rotate(0deg)';
      } else {
        d.open = true;
        gsap.from(body, { height: 0, opacity: 0, duration: 0.6, ease: 'expo.out', onComplete: () => { gsap.set(body, { clearProps: 'all' }); ScrollTrigger.refresh(); } });
        d.querySelector('summary svg').style.transform = '';
      }
    });
  });

  /* ---------------------------------------------------------------------
     21 · HABLEMOS
     --------------------------------------------------------------------- */
  if (!REDUCED) {
    gsap.fromTo('.stick__img img', { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.stick', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.stick__img', { clipPath: 'inset(30% 30% 30% 30% round 48px)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.stick', start: 'top 80%', once: true } });
    gsap.from('.stick__card', { y: 120, rotate: 4, opacity: 0, duration: 1.2, ease: EASE_POP, scrollTrigger: { trigger: '.stick', start: 'top 80%', once: true } });
    gsap.from('.stick__card .btn-orb', { scale: 0, rotate: -180, duration: 1.2, ease: 'elastic.out(1, .5)', scrollTrigger: { trigger: '.stick__card', start: 'top 60%', once: true } });
  }

  /* ---------------------------------------------------------------------
     22 · FOOTER: pelotas con física (Matter.js)
     --------------------------------------------------------------------- */
  const footer = $('.footer');
  const balls = $$('.ball');
  function staticBalls() {
    footer.classList.add('has-physics');
    const floor = footer.clientHeight - $('.footer__legal').offsetHeight - 24;
    let x = 20;
    balls.forEach((b) => { const w = b.offsetWidth; gsap.set(b, { x, y: floor - w, rotate: gsap.utils.random(-20, 20) }); x += w * 0.92; });
  }
  function startPhysics() {
    if (!window.Matter) return staticBalls();
    const { Engine, Bodies, Composite, Runner, Mouse, MouseConstraint, Body } = Matter;
    const engine = Engine.create({ gravity: { y: 1.1 } });
    const W = () => footer.clientWidth, H = () => footer.clientHeight - $('.footer__legal').offsetHeight - 16;
    let walls = [];
    const buildWalls = () => {
      Composite.remove(engine.world, walls);
      const t = 200;
      walls = [
        Bodies.rectangle(W() / 2, H() + t / 2, W() * 3, t, { isStatic: true }),
        Bodies.rectangle(-t / 2, H() / 2, t, H() * 4, { isStatic: true }),
        Bodies.rectangle(W() + t / 2, H() / 2, t, H() * 4, { isStatic: true }),
      ];
      Composite.add(engine.world, walls);
    };
    buildWalls();
    const pairs = balls.map((el, i) => {
      const r = el.offsetWidth / 2;
      const body = Bodies.circle(gsap.utils.random(r, W() - r), -r * 2 - i * 140, r, { restitution: 0.55, friction: 0.08, frictionAir: 0.012, density: 0.002 });
      Body.setAngularVelocity(body, gsap.utils.random(-0.08, 0.08));
      return { el, body, r };
    });
    Composite.add(engine.world, pairs.map((p) => p.body));
    footer.classList.add('has-physics');
    if (mqFine.matches) {
      const mouse = Mouse.create(footer);
      mouse.element.removeEventListener('wheel', mouse.mousewheel);
      mouse.element.removeEventListener('DOMMouseScroll', mouse.mousewheel);
      const mc = MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.18, render: { visible: false } } });
      Composite.add(engine.world, mc);
    }
    let running = true;
    ScrollTrigger.create({ trigger: footer, start: 'top bottom', end: 'bottom top', onToggle: (s) => (running = s.isActive) });
    gsap.ticker.add((t, dt) => {
      if (!running || !state.motion) return;
      Engine.update(engine, Math.min(dt, 32));
      for (const p of pairs) {
        const { x, y } = p.body.position;
        p.el.style.transform = `translate3d(${x - p.r}px, ${y - p.r}px, 0) rotate(${p.body.angle}rad)`;
      }
    });
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(buildWalls, 200); });
  }
  ScrollTrigger.create({ trigger: footer, start: 'top 55%', once: true, onEnter: () => (REDUCED ? staticBalls() : startPhysics()) });
  if (!REDUCED) gsap.from('.footer__giant', { yPercent: 60, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.footer', start: 'top 50%', once: true } });

  // Refrescar mediciones cuando terminan de cargar las fuentes
  document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
