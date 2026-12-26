(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const smoothstep = (edge0, edge1, x) => {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const body = document.body;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  /* ------------------------------------------------------------------ *
   * Photographs that fail to load fall back to a tonal surface.
   * ------------------------------------------------------------------ */
  $$('img').forEach((img) => {
    // the viewer's image starts without a src, so it is never "broken"
    if (img.hasAttribute('data-viewer-img')) return;
    const fail = () => {
      img.classList.add('is-unavailable');
      if (img.parentElement) img.parentElement.classList.add('image-fallback');
    };
    img.addEventListener('error', fail, { once: true });
    if (img.complete && img.naturalWidth === 0) fail();
  });

  /* ------------------------------------------------------------------ *
   * Inquiry form: validate in Persian, build the request text, and send
   * it to WhatsApp when a number is configured on <html data-whatsapp>.
   * Without a number the visitor still gets a clear, honest message and
   * nothing leaves the browser.
   * ------------------------------------------------------------------ */
  const form = $('.inquiry-form');
  if (form) {
    const note = $('.form-note', form);
    const errorBox = $('.form-error', form);
    const showError = (msg) => { if (errorBox) { errorBox.textContent = msg; errorBox.hidden = false; } };
    const clearError = () => { if (errorBox) { errorBox.textContent = ''; errorBox.hidden = true; } };
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      clearError();
      const data = new FormData(form);
      const name = String(data.get('name') || '').trim();
      const phone = String(data.get('phone') || '').replace(/[\s-]/g, '');
      const type = String(data.get('project') || '').trim();
      const message = String(data.get('message') || '').trim();
      if (name.length < 2) { showError('لطفاً نام کامل خود را وارد کنید.'); $('#field-name', form)?.focus(); return; }
      if (!/^09\d{9}$/.test(phone) && !/^\+?98\d{10}$/.test(phone)) { showError('شماره تماس باید با ۰۹ شروع شود (۱۱ رقم).'); $('#field-phone', form)?.focus(); return; }
      const lines = [`درخواست پروژه ViewGlass`, `نام: ${name}`, `تماس: ${phone}`, `نوع پروژه: ${type}`];
      if (message) lines.push(`توضیحات: ${message}`);
      const text = lines.join('\n');
      const dest = (root.dataset.whatsapp || '').replace(/\D/g, '');
      if (dest) {
        const wa = window.open(`https://wa.me/${dest}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
        if (note) note.textContent = wa ? 'درخواست شما در واتساپ آماده شد.' : 'مرورگر اجازه باز کردن واتساپ را نداد. متن درخواست آماده است؛ لطفاً دوباره تلاش کنید.';
        if (wa) form.reset();
      } else if (note) {
        note.textContent = 'درخواست شما آماده است. شماره واتساپ مجموعه هنوز ثبت نشده است؛ پس از ثبت، همین فرم مستقیم ارسال می‌کند. متن شما در فرم می‌ماند تا چیزی از دست نرود.';
      }
    });
    form.addEventListener('input', clearError);
  }

  /* ------------------------------------------------------------------ *
   * Navigation chrome
   * ------------------------------------------------------------------ */
  const header = $('.site-header');
  const menuButton = $('.menu-toggle');
  const mobileMenu = $('.mobile-menu');
  const progressBar = $('.scroll-progress span');
  const floatingCta = $('.floating-cta');
  const floatingLabel = floatingCta && $('.floating-label', floatingCta);
  const footer = $('.site-footer');

  const closeMenu = () => {
    if (!mobileMenu || !menuButton) return;
    mobileMenu.classList.remove('open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    menuButton.setAttribute('aria-expanded', 'false');
    body.classList.remove('menu-open');
  };

  if (menuButton && mobileMenu) {
    menuButton.addEventListener('click', () => {
      const open = !mobileMenu.classList.contains('open');
      mobileMenu.classList.toggle('open', open);
      mobileMenu.setAttribute('aria-hidden', String(!open));
      menuButton.setAttribute('aria-expanded', String(open));
      body.classList.toggle('menu-open', open);
    });
    $$('a', mobileMenu).forEach((link) => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu();
    });
  }

  /* ------------------------------------------------------------------ *
   * Smooth scrolling. One smoothing layer only — scroll and camera must
   * never disagree, so the journey reads Lenis' own progress and nothing
   * else.
   * ------------------------------------------------------------------ */
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new window.Lenis({
      lerp: 0.1,
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.15,
      syncTouch: true,
      syncTouchLerp: 0.1,
      anchors: false
    });
    const loop = (time) => {
      if (lenis) lenis.raf(time);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /* ------------------------------------------------------------------ *
   * Gallery: full-screen overlay with an editorial mosaic and a viewer.
   * Opened from the hero, the header, the mobile menu and #gallery links.
   * The journey's click handler ignores [data-gallery-open] so it never
   * scrolls the page behind the overlay.
   * ------------------------------------------------------------------ */
  const gallery = $('#gallery');
  if (gallery) {
    const galleryScroll = $('[data-gallery-scroll]', gallery);
    const frames = $$('[data-gallery-view]', gallery);
    const viewer = $('[data-gallery-viewer]', gallery);
    const viewerImg = $('[data-viewer-img]', viewer);
    const viewerCount = $('[data-viewer-count]', viewer);
    const viewerTitle = $('[data-viewer-title]', viewer);
    const viewerCat = $('[data-viewer-cat]', viewer);
    const viewerStage = $('[data-viewer-stage]', viewer);
    const viewerClose = $('[data-viewer-close]', viewer);

    const items = frames.map((frame) => {
      const img = $('img', frame);
      const num = $('.gallery-num', frame);
      const title = $('.gallery-meta b', frame);
      const cat = $('.gallery-meta i', frame);
      return {
        src: img ? img.getAttribute('src') : '',
        alt: img ? img.getAttribute('alt') || '' : '',
        title: title ? title.textContent.trim() : '',
        cat: cat ? cat.textContent.trim() : '',
        num: num ? num.textContent.trim() : ''
      };
    });

    const gState = { open: false, view: -1, token: 0, lastFocus: null, lastTile: null, lastHash: '', touchX: 0, touchY: 0 };

    const isViewerOpen = () => !viewer.hidden;

    function focusables(scope) {
      return $$('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])', scope)
        .filter((el) => el.offsetParent !== null && !el.closest('[hidden]'));
    }

    function syncHash(open) {
      if (!history || !history.replaceState) return;
      if (open) {
        if (location.hash !== '#gallery') history.replaceState(null, '', '#gallery');
      } else if (location.hash === '#gallery') {
        history.replaceState(null, '', gState.lastHash || location.pathname + location.search);
      }
    }

    function showItem(index) {
      if (!items.length) return;
      const next = ((index % items.length) + items.length) % items.length;
      gState.view = next;
      const item = items[next];
      const token = (gState.token += 1);
      viewerImg.classList.remove('is-loaded');
      viewerImg.alt = item.alt;
      viewerCount.textContent = `${item.num} / ${String(items.length).padStart(2, '0')}`;
      viewerTitle.textContent = item.title;
      viewerCat.textContent = item.cat;
      const reveal = () => {
        if (gState.token !== token) return;
        viewerImg.classList.add('is-loaded');
      };
      viewerImg.onload = reveal;
      viewerImg.src = item.src;
      if (viewerImg.complete && viewerImg.naturalWidth > 0) requestAnimationFrame(reveal);
      // warm the neighbours so prev / next feels instant
      [-1, 1].forEach((step) => {
        const neighbour = items[(next + step + items.length) % items.length];
        if (neighbour && neighbour.src && neighbour.src !== item.src) {
          const pre = new Image();
          pre.src = neighbour.src;
        }
      });
    }

    function openViewer(index) {
      showItem(index);
      viewer.hidden = false;
      // flush the display change so the fade runs from a painted start state
      void viewer.offsetWidth;
      viewer.classList.add('is-open');
      if (viewerClose) viewerClose.focus({ preventScroll: true });
    }

    function closeViewer(restoreFocus) {
      if (viewer.hidden) return;
      viewer.classList.remove('is-open');
      viewer.hidden = true;
      gState.view = -1;
      if (restoreFocus && gState.open) {
        const tile = gState.lastTile && gState.lastTile.offsetParent ? gState.lastTile : frames[0];
        if (tile) tile.focus({ preventScroll: true });
      }
    }

    function openGallery() {
      if (gState.open) return;
      gState.open = true;
      gState.lastFocus = document.activeElement;
      gState.lastHash = location.hash && location.hash !== '#gallery' ? location.hash : '';
      closeMenu();
      gallery.hidden = false;
      body.classList.add('gallery-open');
      if (lenis) lenis.stop();
      if (galleryScroll) galleryScroll.scrollTop = 0;
      syncHash(true);
      void gallery.offsetWidth;
      gallery.classList.add('is-open');
      if (galleryScroll) galleryScroll.focus({ preventScroll: true });
    }

    function closeGallery(restoreFocus = true) {
      if (!gState.open) return;
      if (!viewer.hidden) closeViewer(false);
      gState.open = false;
      gallery.classList.remove('is-open');
      const finish = () => {
        if (gState.open) return;
        gallery.hidden = true;
        body.classList.remove('gallery-open');
        if (lenis) lenis.start();
      };
      if (reduce) finish();
      else window.setTimeout(finish, 380);
      syncHash(false);
      const target = gState.lastFocus;
      gState.lastFocus = null;
      if (restoreFocus && target && typeof target.focus === 'function') {
        if (reduce) target.focus({ preventScroll: true });
        else window.setTimeout(() => { if (!gState.open) target.focus({ preventScroll: true }); }, 80);
      }
    }

    document.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const opener = target.closest('[data-gallery-open]');
      if (opener) {
        event.preventDefault();
        openGallery();
        return;
      }
      if (!gState.open) return;
      if (isViewerOpen() && target === viewerStage) {
        closeViewer(true);
        return;
      }
      const viewBtn = target.closest('[data-gallery-view]');
      if (viewBtn && gallery.contains(viewBtn)) {
        event.preventDefault();
        closeMenu();
        gState.lastTile = viewBtn;
        openViewer(Number(viewBtn.getAttribute('data-gallery-view')) || 0);
        return;
      }
      if (target.closest('[data-viewer-close]')) {
        event.preventDefault();
        closeViewer(true);
        return;
      }
      if (target.closest('[data-viewer-prev]')) {
        event.preventDefault();
        showItem(gState.view - 1);
        return;
      }
      if (target.closest('[data-viewer-next]')) {
        event.preventDefault();
        showItem(gState.view + 1);
        return;
      }
      const closer = target.closest('[data-gallery-close]');
      if (closer) {
        // buttons close outright; anchor links (e.g. #contact) also let the journey navigate
        const isAnchor = closer.tagName === 'A';
        if (!isAnchor) event.preventDefault();
        if (isViewerOpen()) closeViewer(false);
        if (isAnchor) {
          // the journey is about to smooth-scroll to the target: release the
          // page and its smoothing layer now, not after the fade finishes
          if (lenis) lenis.start();
          body.classList.remove('gallery-open');
        }
        closeGallery(!isAnchor);
      }
    });

    // Registered before the journey's own keyboard handler, so the overlay
    // can claim the arrow keys, Escape and Tab while it holds focus.
    document.addEventListener('keydown', (event) => {
      if (!gState.open) return;
      event.stopImmediatePropagation();
      if (event.key === 'Escape') {
        event.preventDefault();
        if (isViewerOpen()) closeViewer(true);
        else closeGallery();
        return;
      }
      if (isViewerOpen()) {
        if (event.key === 'ArrowLeft') { event.preventDefault(); showItem(gState.view + 1); }
        else if (event.key === 'ArrowRight') { event.preventDefault(); showItem(gState.view - 1); }
      }
      if (event.key === 'Tab') {
        const scope = isViewerOpen() ? viewer : gallery;
        const list = focusables(scope);
        if (!list.length) { event.preventDefault(); return; }
        const first = list[0];
        const last = list[list.length - 1];
        const active = document.activeElement;
        const inside = scope.contains(active);
        if (event.shiftKey && (active === first || !inside)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (active === last || !inside)) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    // swipe between photographs on touch screens (RTL: left swipe = next)
    viewerStage.addEventListener('touchstart', (event) => {
      const touch = event.changedTouches[0];
      gState.touchX = touch.clientX;
      gState.touchY = touch.clientY;
    }, { passive: true });
    viewerStage.addEventListener('touchend', (event) => {
      const touch = event.changedTouches[0];
      const dx = touch.clientX - gState.touchX;
      const dy = touch.clientY - gState.touchY;
      if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      showItem(dx < 0 ? gState.view + 1 : gState.view - 1);
    }, { passive: true });

    // deep link: /#gallery opens the overlay on first paint
    if (location.hash === '#gallery') openGallery();

    window.memariGallery = { open: openGallery, close: () => closeGallery(false) };
  }

  /* ------------------------------------------------------------------ *
   * Loader
   * ------------------------------------------------------------------ */
  const loader = $('.loader');
  const loaderCount = $('.loader-count');
  const loaderLine = $('.loader-line i');
  let loadingDone = false;
  let readyFired = false;

  const ready = () => {
    if (readyFired) return;
    readyFired = true;
    document.dispatchEvent(new CustomEvent('memari:ready'));
  };

  function finishLoading() {
    if (loadingDone) return;
    loadingDone = true;
    body.classList.remove('is-loading');
    if (window.gsap && !reduce && loader && !loader.destroyed) {
      const timeline = window.gsap.timeline({
        defaults: { overwrite: 'auto' },
        onComplete: () => {
          if (loader && loader.parentNode) loader.remove();
          ready();
        }
      });
      timeline
        .to('.loader-logo', { y: -14, opacity: 0, duration: 0.4, ease: 'power2.in' })
        .to('.loader-meta, .loader small', { opacity: 0, duration: 0.3 }, 0)
        .to(loader, { yPercent: -100, duration: 0.95, ease: 'power4.inOut' }, 0.1);
    } else {
      if (loader && loader.parentNode) loader.remove();
      ready();
    }
  }

  if (loaderCount) {
    if (window.gsap && !reduce) {
      const counter = { value: 0 };
      window.gsap.to(counter, {
        value: 100,
        duration: 1.35,
        ease: 'power2.inOut',
        onUpdate: () => {
          loaderCount.textContent = String(Math.round(counter.value)).padStart(2, '0');
        }
      });
      if (loaderLine) {
        window.gsap.to(loaderLine, { scaleX: 1, duration: 1.45, ease: 'power2.inOut' });
      }
    } else {
      loaderCount.textContent = '100';
      if (loaderLine) loaderLine.style.transform = 'scaleX(1)';
    }
  }

  /* The gate opens on the *critical* assets only: the two photographs that
     appear first, plus fonts. It never waits on window.load — a slow CDN
     must not hold a visitor behind a loader. A hard ceiling backs this up. */
  const CRITICAL = ['assets/hero-villa.jpg', 'assets/glass-railing.jpg', 'assets/viewglass-logo.png'];
  const criticalReady = () => {
    const images = CRITICAL.map((src) => $$('img').find((img) => img.getAttribute('src') === src)).filter(Boolean);
    const imagePromise = Promise.all(images.map((img) => (img.complete && img.naturalWidth > 0)
      ? Promise.resolve()
      : new Promise((resolve) => {
        img.addEventListener('load', resolve, { once: true });
        img.addEventListener('error', resolve, { once: true });
      })));
    const fontPromise = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    return Promise.race([
      Promise.all([imagePromise, fontPromise]),
      new Promise((resolve) => setTimeout(resolve, 1800))
    ]);
  };

  criticalReady().then(() => {
    // always give the brand mark at least one beat on screen
    setTimeout(finishLoading, 900);
  });
  setTimeout(finishLoading, 3200);

  /* ------------------------------------------------------------------ *
   * Station model. Order is the order of the content — the journey follows
   * the film, not the other way round.
   * ------------------------------------------------------------------ */
  const STATIONS = [
    { key: 'top', scene: '.hero', label: 'ورود', latin: 'ENTRY' },
    { key: 'studio', scene: '.intro', label: 'استودیو', latin: 'STUDIO' },
    { key: 'works', scene: '.works', label: 'پروژه‌ها', latin: 'WORK' },
    { key: 'approach', scene: '.vision', label: 'رویکرد', latin: 'APPROACH' },
    { key: 'services', scene: '.services', label: 'خدمات', latin: 'SERVICES' },
    { key: 'founder', scene: '.founder', label: 'مدیریت', latin: 'FOUNDER' },
    { key: 'process', scene: '.process', label: 'فرآیند', latin: 'PROCESS' },
    { key: 'contact', scene: '.contact', label: 'شروع پروژه', latin: 'START' }
  ];

  const SCENE_COUNT = STATIONS.length;
  const STEP = 1 / (SCENE_COUNT - 1);
  // depth unit: one station-to-station gap expressed in scroll progress
  const SPACING = 1150;
  const DEPTH_UNIT = SPACING / STEP;

  const stationProgress = (index) => index * STEP;

  /* ------------------------------------------------------------------ *
   * Classic reading: no motion, no WebGL. Everything is simply there.
   * ------------------------------------------------------------------ */
  function classicMode() {
    root.classList.remove('cinema');
    body.classList.remove('is-loading');
    if (loader && loader.parentNode) loader.remove();

    const revealItems = $$('.js-reveal');
    revealItems.forEach((item) => item.classList.add('is-revealed'));

    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -15% 0px', threshold: 0.15 }
    );
    $$('.display-heading, .project, .process-step, .service-list a, .mini-image, .vision-image, .founder-portrait, .contact-foot > div')
      .forEach((item, index) => {
        item.classList.add('js-reveal');
        item.style.transitionDelay = `${(index % 4) * 140}ms`;
        observer.observe(item);
      });
  }

  if (reduce) {
    classicMode();
    return;
  }

  /* ------------------------------------------------------------------ *
   * Cinematic mode
   * ------------------------------------------------------------------ */
  function initJourney() {
    root.classList.add('cinema');
    root.classList.add('cinema-pending');

    const scenes = STATIONS.map((station, index) => {
      const element = $(station.scene);
      element.classList.add('scene');
      element.dataset.scene = String(index);
      element.style.setProperty('--station', String(index));
      if (!element.dataset.theme) element.dataset.theme = index === 4 || index === 7 ? 'dark' : 'light';
      return element;
    }).filter(Boolean);

    // Glass entrance layers on the landing surface, hero excluded. The pane
    // is the approaching frosted glass; the solid page (::after) morphs from
    // it on lock; the sheen sweeps once as it locks. Everything is driven by
    // the existing --land lock amount, so scroll back reverses it for free.
    scenes.slice(1).forEach((element) => {
      if ($('.glass-pane', element)) return;
      const pane = document.createElement('span');
      pane.className = 'glass-pane';
      pane.setAttribute('aria-hidden', 'true');
      const sheen = document.createElement('span');
      sheen.className = 'glass-sheen';
      sheen.setAttribute('aria-hidden', 'true');
      element.insertBefore(sheen, element.firstChild);
      element.insertBefore(pane, element.firstChild);
    });

    // A dedicated scroll track: the page is exactly as long as the film.
    // The stage is pinned at every width, so the spacer is the whole page.
    const spacer = $('.journey-spacer');
    const trackLength = () => Math.max(1, window.innerHeight * (SCENE_COUNT * 1.02));
    const setTrack = () => {
      if (!spacer) return;
      spacer.style.height = `${trackLength()}px`;
    };

    /* ---- rail ---------------------------------------------------- */
    const rail = $('[data-rail]');
    let railButtons = [];
    if (rail) {
      rail.innerHTML = '';
      STATIONS.forEach((station, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'rail-stop';
        button.dataset.index = String(index);
        button.setAttribute('aria-label', `رفتن به ${station.label}`);
        button.innerHTML = `<span class="rail-num">${String(index + 1).padStart(2, '0')}</span><span class="rail-dot"></span><span class="rail-label">${station.label}</span>`;
        button.addEventListener('click', () => goTo(index));
        rail.appendChild(button);
        railButtons.push(button);
      });
      const counter = document.createElement('span');
      counter.className = 'rail-count';
      counter.setAttribute('aria-hidden', 'true');
      counter.innerHTML = '<b>01</b> / 08';
      rail.appendChild(counter);
      rail.querySelector('.rail-count b');
    }
    const railCount = rail && $('.rail-count b', rail);

    /* ---- scroll progress ----------------------------------------- */
    const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    let progress = 0;
    let target = 0;
    let lastScroll = 0;
    let velocity = 0;
    let activeIndex = 0;

    function readProgress() {
      const raw = window.scrollY || document.documentElement.scrollTop || 0;
      velocity = raw - lastScroll;
      lastScroll = raw;
      return clamp(raw / maxScroll(), 0, 1);
    }

    /* ---- DOM station transform ----------------------------------- */
    const sceneStates = scenes.map((element) => ({
      element,
      inner: $('.scene-inner', element) || element,
      fit: 1,
      offsetX: 0
    }));

    // Alternate stations drift slightly left/right in depth, so the corridor
    // has a hand-authored composition rather than a stack of identical cards.
    const lateral = [0, 26, -22, 20, -14, 18, -20, 0];

    function updateScenes(p) {
      for (let i = 0; i < sceneStates.length; i += 1) {
        const state = sceneStates[i];
        const delta = p - stationProgress(i);
        const rawDepth = delta * DEPTH_UNIT; // >0 means the camera has passed it

        const distance = Math.abs(rawDepth);
        // Hold the copy while the camera dwells, then clear it well before
        // the halfway point: the travel between stations is the room's
        // moment, never a double-exposure of two sections.
        const fade = 1 - smoothstep(SPACING * 0.16, SPACING * 0.56, distance);

        // Landing layer: fully opaque while the station holds, then lowering
        // as scroll moves away so the room returns. --land is the alpha value
        // itself; text then sits on a solid page, not on the moving room.
        const HOLD = SPACING * 0.22;
        const land = 1 - smoothstep(HOLD, SPACING * 0.62, distance);
        const cache = state.cache || (state.cache = {});
        const landText = land.toFixed(3);
        if (cache.land !== landText) {
          cache.land = landText;
          state.element.style.setProperty('--land', landText);
        }

        // While the landing layer is opaque the station is a full-bleed page:
        // perspective travel (and lateral drift) only begins once the lock
        // starts to release. Without this, stopping a hair off a station left
        // the white page shrunk inside the viewport with the 3D room peeking
        // out beneath and beside it.
        const travel = Math.max(0, distance - HOLD);
        const depth = Math.sign(rawDepth) * travel;
        const landStill = land > 0.995;

        const visible = fade > 0.005 && rawDepth < SPACING * 0.42;
        if (!visible) {
          if (cache.visible !== false) {
            cache.visible = false;
            cache.focus = false;
            state.element.style.visibility = 'hidden';
            state.element.style.opacity = '0';
            state.element.style.pointerEvents = 'none';
            state.element.setAttribute('aria-hidden', 'true');
            state.element.setAttribute('inert', '');
          }
          continue;
        }

        const y = landStill ? 0 : clamp(depth * 0.055, -70, 40);
        // Lateral drift peaks mid-travel and is exactly zero at a station, so
        // a section always settles dead centre — no creeping overflow.
        const drift = clamp(travel / (SPACING * 0.5 - HOLD), 0, 1);
        const x = lateral[i] * drift * -1;

        // Only touch the DOM when a value actually changed. Writing the same
        // transform, opacity and class every frame kept eight full-screen
        // layers invalidated and re-rasterised on phones even while parked.
        if (cache.visible !== true) {
          cache.visible = true;
          state.element.style.visibility = 'visible';
        }
        const opacityText = String(fade);
        if (cache.opacity !== opacityText) {
          cache.opacity = opacityText;
          state.element.style.opacity = opacityText;
        }
        const transformText = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${depth.toFixed(2)}px)`;
        if (cache.transform !== transformText) {
          cache.transform = transformText;
          state.element.style.transform = transformText;
        }
        const pointerEvents = fade > 0.6 ? 'auto' : 'none';
        if (cache.pointerEvents !== pointerEvents) {
          cache.pointerEvents = pointerEvents;
          state.element.style.pointerEvents = pointerEvents;
        }
        const zIndex = String(100 - Math.round(distance / 10));
        if (cache.zIndex !== zIndex) {
          cache.zIndex = zIndex;
          state.element.style.zIndex = zIndex;
        }

        const isFocus = distance < SPACING * 0.3;
        if (isFocus) {
          if (cache.focus !== true) {
            cache.focus = true;
            state.element.removeAttribute('aria-hidden');
            state.element.removeAttribute('inert');
            state.element.classList.add('stagger-on');
            state.element.querySelectorAll('.js-reveal:not(.is-revealed)').forEach((item) => item.classList.add('is-revealed'));
          }
        } else if (cache.focus !== false) {
          cache.focus = false;
          state.element.classList.remove('stagger-on');
          state.element.setAttribute('aria-hidden', 'true');
          state.element.setAttribute('inert', '');
        }
      }
    }
    // Hidden stations must never stay in the keyboard tab order, even
    // before the first focus gate runs. Apply inert to every non-active
    // station once, then keep it in sync in updateScenes().
    sceneStates.forEach((state, i) => {
      if (i !== activeIndex) { state.element.setAttribute('aria-hidden', 'true'); state.element.setAttribute('inert', ''); }
    });

    /* ---- fit: keep each station inside its frame ------------------ */
    function fitScenes() {
      scenes.forEach((element, index) => {
        if (index === 0) return; // hero is full-bleed by design
        const inner = $('.scene-inner', element);
        if (!inner) return;
        const available = element.clientHeight - parseFloat(getComputedStyle(element).paddingTop) - parseFloat(getComputedStyle(element).paddingBottom);
        const natural = inner.scrollHeight;
        if (!natural || available <= 0) return;
        const scaled = Math.min(1, available / natural);
        inner.style.setProperty('--fit', String(Math.max(0.62, scaled)));
      });
    }

    /* ---- chrome --------------------------------------------------- */
    let lastBar = -1;
    function updateChrome(p, index) {
      if (progressBar && Math.abs(p - lastBar) > 0.0004) {
        lastBar = p;
        progressBar.style.transform = `scaleX(${p})`;
      }

      const journeyOn = p > 0.095;
      if (header) {
        // the hero carries its own bar; the site frame arrives with Studio
        header.classList.toggle('is-visible', journeyOn);
        header.classList.toggle('scrolled', p > 0.14);
      }
      if (rail) rail.classList.toggle('is-visible', journeyOn);

      if (floatingCta) {
        const show = p > 0.55 && index < 7;
        floatingCta.classList.toggle('visible', show);
      }

      if (footer) {
        footer.classList.toggle('is-visible', p > 0.955);
      }

      if (floatingLabel) {
        const station = STATIONS[activeIndex];
        if (station && floatingLabel.textContent !== `مشاوره: ${station.label}`) {
          floatingLabel.textContent = `مشاوره: ${station.label}`;
        }
      }

      if (railCount) {
        const nextCount = String(index + 1).padStart(2, '0');
        if (railCount.textContent !== nextCount) railCount.textContent = nextCount;
      }

      if (railButtons.length) {
        const nearest = Math.round(p / STEP);
        railButtons.forEach((button, i) => {
          button.classList.toggle('is-active', i === index);
          button.classList.toggle('is-passed', i < nearest);
          if (i === index) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current');
        });
      }
    }

    /* ---- main loop ------------------------------------------------ */
    let rafId = 0;

    let lastFrame = 0;

    function tick(now) {
      rafId = requestAnimationFrame(tick);
      const stamp = now || (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const dt = lastFrame ? Math.min(Math.max((stamp - lastFrame) / 1000, 0.001), 0.05) : 0.016;
      lastFrame = stamp;

      target = readProgress();
      // ONE smoothed value, shared by the camera, the stations and the chrome.
      // Damped in time (not per frame), so a steady 60 Hz and a struggling
      // 30 Hz settle at the same rate and nothing can drift out of step.
      const ease = 1 - Math.exp(-dt / 0.075);
      progress += (target - progress) * ease;
      if (Math.abs(target - progress) < 0.00002) progress = target;

      const index = clamp(Math.round(progress / STEP), 0, SCENE_COUNT - 1);
      if (index !== activeIndex) {
        activeIndex = index;
        body.dataset.station = STATIONS[index].key;
      }

      // Chrome colour follows the station, not a frame-rate dependent fade:
      // CSS owns the transition, so slow devices switch in the same place.
      const isDark = (activeIndex === 4 || activeIndex === 7)
        && Math.abs(progress - stationProgress(activeIndex)) < STEP * 0.55;
      // the chrome rules are scoped to html.cinema, so the class lives there
      root.classList.toggle('is-dark-station', isDark);

      updateScenes(progress);
      updateChrome(progress, activeIndex);

      if (window.memariWorld) window.memariWorld.setProgress(progress);

      // marquee speed answers the scroll even though the band is a 3D sign
      if (marqueeDrift) {
        const speed = 1 + Math.min(Math.abs(velocity) / 90, 3.4);
        marqueeDrift.timeScale(speed);
      }
    }

    function startLoop() {
      if (!rafId && !document.hidden) rafId = requestAnimationFrame(tick);
    }
    function stopLoop() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    }

    /* ---- marquee (becomes the world signage; DOM copy stays for SEO) */
    const marqueeTrack = $('.marquee-track');
    let marqueeDrift = null;
    if (window.gsap && marqueeTrack) {
      marqueeDrift = window.gsap.to(marqueeTrack, {
        xPercent: -50,
        duration: 34,
        ease: 'none',
        repeat: -1
      });
    }

    /* ---- navigation ---------------------------------------------- */
    const anchorIndex = (hash) => {
      const clean = (hash || '').replace('#', '').trim();
      if (!clean || clean === 'top') return 0;
      if (clean === 'project-inquiry' || clean === 'inquiry') return 7;
      const found = STATIONS.findIndex((station) => station.key === clean);
      if (found !== -1) return found;
      return 0;
    };

    function scrollToProgress(p) {
      const y = clamp(p, 0, 1) * maxScroll();
      if (lenis) {
        lenis.scrollTo(y, {
          duration: 1.8,
          // in-out: the camera leaves and arrives at zero velocity
          easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
          lock: false
        });
      } else {
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    }

    function goTo(index) {
      const clamped = clamp(index, 0, SCENE_COUNT - 1);
      closeMenu();
      // Keyboard users must not be left focused inside a station that the
      // inert gate is about to freeze; move focus to the page itself.
      const active = document.activeElement;
      if (active && active !== document.body && scenes[clamped] && !scenes[clamped].contains(active)) {
        if (active.blur) active.blur();
      }
      scrollToProgress(stationProgress(clamped));
    }

    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      // the gallery overlay owns its own triggers; never scroll the journey behind it
      if (link.hasAttribute('data-gallery-open')) return;
      event.preventDefault();
      const index = anchorIndex(href);
      goTo(index);
      // update the address without a second jump
      if (history && history.replaceState) {
        history.replaceState(null, '', `#${href.replace('#', '')}`);
      }
    });

    /* ---- keyboard ------------------------------------------------- */
    document.addEventListener('keydown', (event) => {
      const tag = (event.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || event.target.isContentEditable) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      switch (event.key) {
        case 'ArrowDown':
        case 'ArrowRight':
        case 'PageDown':
          event.preventDefault();
          goTo(activeIndex + 1);
          break;
        case 'ArrowUp':
        case 'ArrowLeft':
        case 'PageUp':
          event.preventDefault();
          goTo(activeIndex - 1);
          break;
        case 'Home':
          event.preventDefault();
          goTo(0);
          break;
        case 'End':
          event.preventDefault();
          goTo(SCENE_COUNT - 1);
          break;
        default:
          break;
      }
    });

    /* ---- services: preview plate follows the pointer -------------- */
    const servicesSection = $('.services');
    const preview = $('.service-preview');
    const previewImage = preview && $('img', preview);
    if (servicesSection && preview && previewImage && finePointer && window.gsap) {
      const moveX = window.gsap.quickTo(preview, 'x', { duration: 0.55, ease: 'power3.out' });
      const moveY = window.gsap.quickTo(preview, 'y', { duration: 0.55, ease: 'power3.out' });
      let current = '';
      servicesSection.addEventListener('pointermove', (event) => {
        moveX(event.clientX);
        moveY(event.clientY);
      });
      $$('.service-list a', servicesSection).forEach((row) => {
        row.addEventListener('pointerenter', () => {
          const source = row.dataset.img;
          if (source && source !== current) {
            current = source;
            previewImage.src = source;
          }
          preview.classList.add('is-on');
        });
      });
      servicesSection.addEventListener('pointerleave', () => preview.classList.remove('is-on'));
    }

    /* ---- magnetic actions ----------------------------------------- */
    if (window.gsap && finePointer) {
      $$('.header-contact, .contact-cta').forEach((element) => {
        const moveX = window.gsap.quickTo(element, 'x', { duration: 0.5, ease: 'power3.out' });
        const moveY = window.gsap.quickTo(element, 'y', { duration: 0.5, ease: 'power3.out' });
        element.addEventListener('pointermove', (event) => {
          const rect = element.getBoundingClientRect();
          moveX((event.clientX - (rect.left + rect.width / 2)) * 0.18);
          moveY((event.clientY - (rect.top + rect.height / 2)) * 0.24);
        });
        element.addEventListener('pointerleave', () => {
          moveX(0);
          moveY(0);
        });
      });
    }

    /* ---- entrance & readiness ------------------------------------- */
    function enter() {
      root.classList.remove('cinema-pending');
      setTrack();
      progress = readProgress();
      lastScroll = window.scrollY || 0;
      target = progress;
      activeIndex = clamp(Math.round(progress / STEP), 0, SCENE_COUNT - 1);
      body.dataset.station = STATIONS[activeIndex].key;
      updateScenes(progress);
      updateChrome(progress, activeIndex);
      fitScenes();

      $$('.project, .process-step, .service-list a').forEach((item, index) => {
        item.classList.add('js-reveal');
        item.classList.remove('is-revealed');
      });

      /* Staggered reveal: tag inner elements with their order, then let the
         focus gate in updateScenes play them and reset them. Both this
         tagging and the CSS live behind the cinema class, so classic
         (reduced-motion) reading stays fully visible. */
      const animOrder = [
        ['.section-kicker', 'line'],
        ['.works-heading', null],
        ['.works-heading>p', null],
        ['.mini-image', 'media'],
        ['.micro-note', null],
        ['.intro-copy .eyebrow', null],
        ['.intro-copy .display-heading', null],
        ['.intro-copy .body-copy', null],
        ['.intro-meta', null],
        ['.intro-statement', null],
        ['.vision-image', 'media'],
        ['.vision-content .eyebrow', null],
        ['.vision-content .display-heading', null],
        ['.vision-content .body-copy', null],
        ['.approach-list>div', null],
        ['.services-head .display-heading', null],
        ['.services-head>p', null],
        ['.service-list a', null],
        ['.founder-portrait', 'media'],
        ['.founder-copy .eyebrow', null],
        ['.founder-copy .display-heading', null],
        ['.founder-copy .body-copy', null],
        ['.founder-signature', null],
        ['.process .display-heading', null],
        ['.process-step', null],
        ['.contact-main .eyebrow', null],
        ['.contact-title', null],
        ['.contact-main>p:not(.eyebrow)', null],
        ['.contact-cta', null],
        ['.inquiry-form label', null],
        ['.inquiry-form button', null],
        ['.contact-foot>div', null]
      ];
      scenes.slice(1).forEach((scene) => {
        let step = 0;
        animOrder.forEach(([selector, variant]) => {
          scene.querySelectorAll(selector).forEach((element) => {
            element.dataset.anim = variant || '';
            element.style.setProperty('--anim-step', step);
            step += 1;
          });
        });
        scene.querySelectorAll('.project').forEach((card, cardIndex) => {
          card.style.setProperty('--anim-step', 3 + cardIndex);
          let innerStep = 0;
          card.querySelectorAll('.project-visual,.project-info').forEach((element) => {
            element.dataset.anim = element.classList.contains('project-visual') ? 'media' : '';
            element.style.setProperty('--anim-step', innerStep);
            innerStep += 1;
          });
        });
      });

      if (window.memariWorld) {
        window.memariWorld.setVisible(true);
        window.memariWorld.intro();
        window.memariWorld.setProgress(progress);
      }

      if (window.gsap) {
        window.gsap.timeline({ defaults: { ease: 'power3.out' } })
          .from('.hero-bar > *', { y: -18, opacity: 0, duration: 0.9, stagger: 0.06 }, 0.15)
          .from('.hero-index', { opacity: 0, y: 14, duration: 0.8 }, 0.4)
          .from('.hero-title', { opacity: 0, yPercent: 12, duration: 1.3 }, 0.46)
          .from('.hero-foot-copy > *, .hero-scroll', { opacity: 0, y: 22, duration: 0.9, stagger: 0.1 }, 0.95)
          .from('.hero-spec > *', { opacity: 0, duration: 0.9, stagger: 0.08 }, 1.1);
      }

      startLoop();
    }

    /* enter() is idempotent and race-proof: whichever happens last — the
       loader finishing or this journey initialising — starts the film. */
    let entered = false;
    const enterOnce = () => {
      if (entered || !loadingDone) return;
      entered = true;
      enter();
    };
    document.addEventListener('memari:ready', enterOnce);
    if (loadingDone) enterOnce();

    /* ---- resize / orientation ------------------------------------- */
    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      setTrack();
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        fitScenes();
        progress = readProgress();
        target = progress;
        lastScroll = window.scrollY || 0;
        updateScenes(progress);
      }, 160);
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopLoop();
      else startLoop();
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        setTrack();
        fitScenes();
      });
    }

    // deep link: arrive at the right station on first paint
    const initial = (location.hash && anchorIndex(location.hash)) || 0;
    if (initial > 0) {
      requestAnimationFrame(() => {
        const y = stationProgress(initial) * maxScroll();
        window.scrollTo({ top: y, behavior: 'auto' });
        if (lenis) lenis.scrollTo(y, { immediate: true });
      });
    }

    setTrack();
    progress = readProgress();
    lastScroll = window.scrollY || 0;
    updateScenes(progress);

    /* ---- small public surface used by scene.js / diagnostics ------ */
    window.memariJourney = {
      goTo,
      stationProgress,
      get progress() { return progress; },
      get station() { return activeIndex; },
      get world() { return window.memariWorld ? window.memariWorld.stats() : null; }
    };
  }

  initJourney();
})();
