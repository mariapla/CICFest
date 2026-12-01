/* ==========================================================================
   CIC FEST 2027 · Web provisional
   JavaScript vanilla, sense dependències. Tot és millora progressiva:
   el contingut és al HTML i la web funciona igual sense JS.

   Mòduls:
   - setupMenu       menú mòbil + secció activa
   - setupReveal     aparicions en fer scroll
   - setupCounters   xifres de participació
   - setupFilm       aftermovie (s'activa si hi ha data-video-src)
   - setupDucks      parallax del hero + "quack" en clicar
   ========================================================================== */

(() => {
    'use strict';

    const root = document.documentElement;
    root.classList.add('js');

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');

    /* ---------- Menú ---------- */
    function setupMenu() {
        const toggle = document.querySelector('[data-menu-toggle]');
        const menu = document.getElementById('menu');
        if (!toggle || !menu) return;

        const label = toggle.querySelector('.topbar__toggle-label');

        const setOpen = (open) => {
            toggle.setAttribute('aria-expanded', String(open));
            menu.classList.toggle('is-open', open);
            document.body.classList.toggle('menu-open', open);
            if (label) label.textContent = open ? 'Tanca' : 'Menú';
        };

        toggle.addEventListener('click', () => {
            setOpen(toggle.getAttribute('aria-expanded') !== 'true');
        });

        menu.addEventListener('click', (event) => {
            if (event.target.closest('a')) setOpen(false);
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && menu.classList.contains('is-open')) {
                setOpen(false);
                toggle.focus();
            }
        });

        window.matchMedia('(min-width: 901px)').addEventListener('change', (mq) => {
            if (mq.matches) setOpen(false);
        });

        // Secció activa al menú
        const links = [...menu.querySelectorAll('.menu__list a')];
        const targets = links
            .map((link) => document.querySelector(link.getAttribute('href')))
            .filter(Boolean);

        const spy = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                links.forEach((link) => {
                    const active = link.getAttribute('href') === `#${entry.target.id}`;
                    if (active) link.setAttribute('aria-current', 'true');
                    else link.removeAttribute('aria-current');
                });
            });
        }, { rootMargin: '-45% 0px -50% 0px' });

        targets.forEach((target) => spy.observe(target));
    }

    /* ---------- Reveal ---------- */
    function setupReveal() {
        const items = document.querySelectorAll('.rv');
        if (!('IntersectionObserver' in window) || reducedMotion.matches) {
            items.forEach((el) => el.classList.add('is-in'));
            return;
        }

        // Petit esglaonament entre germans
        items.forEach((el) => {
            const siblings = [...el.parentElement.children].filter((c) => c.classList.contains('rv'));
            const index = siblings.indexOf(el);
            if (index > 0) el.style.setProperty('--d', `${Math.min(index, 6) * 0.09}s`);
        });

        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-in');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });

        items.forEach((el) => io.observe(el));
    }

    /* ---------- Comptadors ---------- */
    function setupCounters() {
        const counters = document.querySelectorAll('[data-count]');
        if (!counters.length || reducedMotion.matches || !('IntersectionObserver' in window)) return;

        const run = (el) => {
            const target = Number(el.dataset.count);
            const duration = 1400;
            const start = performance.now();
            const tick = (now) => {
                const t = Math.min((now - start) / duration, 1);
                const eased = 1 - Math.pow(1 - t, 4);
                el.textContent = String(Math.round(target * eased));
                if (t < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        };

        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    run(entry.target);
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.6 });

        counters.forEach((el) => io.observe(el));
    }

    /* ---------- Aftermovie ---------- */
    function setupFilm() {
        document.querySelectorAll('[data-film]').forEach((film) => {
            const src = (film.dataset.videoSrc || '').trim();
            const play = film.querySelector('[data-film-play]');
            const soon = film.querySelector('[data-film-soon]');
            const frame = film.querySelector('.film__frame');
            if (!src || !play || !frame) return; // sense vídeo: portada fixa, sense controls

            play.hidden = false;
            if (soon) soon.hidden = true;

            play.addEventListener('click', () => {
                const video = document.createElement('video');
                video.src = src;
                video.controls = true;
                video.playsInline = true;
                video.preload = 'auto';
                video.setAttribute('title', film.dataset.videoTitle || 'Aftermovie');
                const poster = frame.querySelector('img');
                if (poster) video.poster = poster.currentSrc || poster.src;

                frame.replaceChildren(video);
                video.focus();
                // Només després d'un clic de l'usuari: l'àudio no arrenca mai sol
                video.play().catch(() => { /* l'usuari pot fer play als controls */ });
            }, { once: true });
        });
    }

    /* ---------- Patitos ---------- */
    function setupDucks() {
        // "Quack": petita deformació en clicar qualsevol patito
        document.addEventListener('click', (event) => {
            const duck = event.target.closest('.duck');
            if (!duck || reducedMotion.matches) return;
            duck.classList.remove('is-quack');
            void duck.offsetWidth; // reinicia l'animació
            duck.classList.add('is-quack');
        });

        // Parallax lleuger dels patitos del hero amb el punter
        const hero = document.querySelector('.hero');
        const layers = hero ? [...hero.querySelectorAll('[data-depth]')] : [];
        if (!layers.length || reducedMotion.matches || !canHover.matches) return;

        let frame = 0;
        hero.addEventListener('pointermove', (event) => {
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                const rect = hero.getBoundingClientRect();
                const x = (event.clientX - rect.left) / rect.width - 0.5;
                const y = (event.clientY - rect.top) / rect.height - 0.5;
                layers.forEach((el) => {
                    const depth = Number(el.dataset.depth) || 0;
                    el.style.transform = `translate3d(${x * depth}px, ${y * depth}px, 0)`;
                });
            });
        });

        hero.addEventListener('pointerleave', () => {
            layers.forEach((el) => { el.style.transform = ''; });
        });
    }

    setupMenu();
    setupReveal();
    setupCounters();
    setupFilm();
    setupDucks();
})();
