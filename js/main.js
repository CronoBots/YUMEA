/* ============================================================
   YUMÉA Wellness — interactions
   ============================================================ */
(function () {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- État de scroll (nav + bouton retour) — throttlé via rAF, écriture DOM seulement au changement d'état ---- */
  const nav = document.getElementById('nav');
  const toTopBtn = document.getElementById('toTop');
  let lastScrolled = false, lastShow = false, ticking = false;
  const updateScrollState = () => {
    const y = window.scrollY;
    const scrolled = y > 40;
    if (scrolled !== lastScrolled) { lastScrolled = scrolled; if (nav) nav.classList.toggle('scrolled', scrolled); }
    if (toTopBtn) {
      const show = y > 600;
      if (show !== lastShow) { lastShow = show; toTopBtn.classList.toggle('show', show); }
    }
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; window.requestAnimationFrame(updateScrollState); }
  }, { passive: true });
  updateScrollState();

  /* ---- Mobile drawer ---- */
  const burger = document.getElementById('burger');
  const drawer = document.getElementById('drawer');
  if (burger && drawer) {
    const toggleDrawer = (open) => {
      const isOpen = open ?? !drawer.classList.contains('open');
      drawer.classList.toggle('open', isOpen);
      burger.classList.toggle('open', isOpen);
      burger.setAttribute('aria-expanded', String(isOpen));
      drawer.setAttribute('aria-hidden', String(!isOpen));
      document.body.style.overflow = isOpen ? 'hidden' : '';
    };
    burger.addEventListener('click', () => toggleDrawer());
    drawer.querySelectorAll('a').forEach((a) =>
      a.addEventListener('click', () => toggleDrawer(false))
    );
  }

  /* ---- Sous-menus : « Mes rituels » s'ouvre aussi au clic (téléphone, tablette, clavier) ---- */
  const closeGroups = () =>
    document.querySelectorAll('.nav__group.is-open').forEach((g) => {
      g.classList.remove('is-open');
      const t = g.querySelector('.nav__toggle');
      if (t) t.setAttribute('aria-expanded', 'false');
    });
  document.querySelectorAll('.nav__toggle').forEach((btn) => {
    const group = btn.closest('.nav__group');
    btn.addEventListener('click', () => {
      const open = !group.classList.contains('is-open');
      closeGroups();
      group.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.nav__group')) closeGroups(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeGroups(); });
  // Après un choix, le sous-menu se referme (sinon il resterait ouvert pendant le défilement)
  document.querySelectorAll('.nav__sub a').forEach((a) => a.addEventListener('click', () => { closeGroups(); a.blur(); }));
  // Menu mobile : « Mes rituels » et « Frédéric Séré » se déplient au toucher (un seul ouvert à la fois)
  const drawerToggles = document.querySelectorAll('.drawer__toggle');
  const setDrawerGroup = (btn, open) => {
    btn.setAttribute('aria-expanded', String(open));
    document.getElementById(btn.getAttribute('aria-controls')).hidden = !open;
  };
  drawerToggles.forEach((btn) => {
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      drawerToggles.forEach((other) => { if (other !== btn) setDrawerGroup(other, false); });
      setDrawerGroup(btn, open);
    });
  });

  /* ---- Smooth scroll on anchor links (JS only, so touch scrolling stays native) ---- */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (!id || id.length < 2) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      if (target.tagName === 'DETAILS') target.open = true; // ex. lien vers la carte des tarifs
      // Une cible encore « en attente d'apparition » est décalée de 26px : on l'affiche d'abord,
      // sinon le défilement s'arrête trop bas et le haut passe sous le menu.
      const rv = target.closest('.reveal:not(.in)');
      if (rv) { rv.style.transition = 'none'; rv.classList.add('in'); void rv.offsetWidth; rv.style.transition = ''; }
      target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
    });
  });

  /* ---- Reveal on scroll ---- */
  const reveals = document.querySelectorAll('.reveal');
  if (prefersReduced || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry, i) => {
          if (entry.isIntersecting) {
            const el = entry.target;
            // gentle stagger for siblings entering together
            const delay = Math.min(i * 90, 360);
            setTimeout(() => el.classList.add('in'), delay);
            io.unobserve(el);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -8% 0px' }
    );
    reveals.forEach((el) => io.observe(el));
  }

  /* ---- Falling sakura petals (light, decorative) ---- */
  const layer = document.querySelector('.petals');
  if (!prefersReduced && layer) {
    const spawn = () => {
      const petal = document.createElement('span');
      petal.className = 'petal';
      const size = 8 + Math.random() * 12;
      petal.style.left = Math.random() * 100 + 'vw';
      petal.style.width = size + 'px';
      petal.style.height = size + 'px';
      petal.style.animationDuration = 9 + Math.random() * 9 + 's';
      petal.style.opacity = String(0.06 + Math.random() * 0.1);
      layer.appendChild(petal);
      setTimeout(() => petal.remove(), 20000);
    };
    // keep it subtle: one petal every ~2.6s, capped
    const tick = () => {
      if (layer.childElementCount < 14) spawn();
    };
    setInterval(tick, 2600);
    setTimeout(spawn, 800);
    setTimeout(spawn, 2000);
  }

  /* ---- Univers carousel ---- */
  const track = document.getElementById('carTrack');
  if (track) {
    const slides = Array.from(track.children);
    const prev = document.getElementById('carPrev');
    const next = document.getElementById('carNext');
    const dotsWrap = document.getElementById('carDots');

    const step = () => {
      const first = slides[0];
      const gap = parseFloat(getComputedStyle(track).columnGap || '0') || 0;
      return first.getBoundingClientRect().width + gap;
    };

    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));

    // dots
    slides.forEach((_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Aller au visuel ' + (i + 1));
      b.addEventListener('click', () => track.scrollTo({ left: step() * i, behavior: 'smooth' }));
      dotsWrap.appendChild(b);
    });
    const dots = Array.from(dotsWrap.children);

    const update = () => {
      const idx = Math.round(track.scrollLeft / step());
      dots.forEach((d, i) => d.classList.toggle('active', i === idx));
      prev.disabled = track.scrollLeft < 8;
      next.disabled = track.scrollLeft > track.scrollWidth - track.clientWidth - 8;
    };
    track.addEventListener('scroll', () => window.requestAnimationFrame(update), { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ---- Bouton retour en haut ---- */
  const toTop = document.getElementById('toTop');
  if (toTop) {
    // l'affichage est géré par updateScrollState (rAF) ; ici uniquement le clic
    toTop.addEventListener('click', () =>
      window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' })
    );
  }

  /* ---- Reservation module ---- */
  const resaForm = document.getElementById('resaForm');
  if (resaForm) {
    const openDays = [1, 2, 3, 4, 5]; // lundi → vendredi
    const now = new Date();

    // Highlight today + open/closed status
    const dow = now.getDay();
    document.querySelectorAll('#hoursList li').forEach((li) => {
      if (Number(li.dataset.day) === dow) li.classList.add('is-today');
    });
    const statusEl = document.getElementById('openStatus');
    if (statusEl) {
      const openNow = openDays.includes(dow) && now.getHours() >= 9 && now.getHours() < 18;
      statusEl.textContent = openNow ? 'Ouvert maintenant · uniquement sur rendez-vous' : 'Fermé actuellement · uniquement sur rendez-vous';
      statusEl.classList.toggle('is-open', openNow);
    }

    // Créneaux adaptés à la durée du soin (institut ouvert 09:00 → 18:00)
    const timeSel = document.getElementById('f-time');
    const rituelSel = document.getElementById('f-rituel');
    const OPEN = 9 * 60, CLOSE = 18 * 60;
    const buildSlots = (durationMin) => {
      const dur = durationMin > 0 ? durationMin : 60;
      const lastStart = CLOSE - dur; // le soin doit se terminer avant la fermeture
      const prev = timeSel.value;
      timeSel.innerHTML = '<option value="" disabled selected>Heure…</option>';
      for (let m = OPEN; m <= lastStart; m += 30) {
        const hh = String(Math.floor(m / 60)).padStart(2, '0');
        const mm = String(m % 60).padStart(2, '0');
        const o = document.createElement('option');
        o.value = o.textContent = `${hh}:${mm}`;
        if (o.value === prev) o.selected = true;
        timeSel.appendChild(o);
      }
    };
    const selectedDuration = () => {
      const opt = rituelSel.selectedOptions[0];
      return opt ? parseInt(opt.dataset.dur || '0', 10) : 0;
    };
    rituelSel.addEventListener('change', () => buildSlots(selectedDuration()));
    buildSlots(60);

    // Date: min today, block weekends
    const dateEl = document.getElementById('f-date');
    const note = document.getElementById('resaNote');
    const pad = (n) => String(n).padStart(2, '0');
    dateEl.min = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const isWeekend = (val) => {
      if (!val) return false;
      const wd = new Date(val + 'T12:00:00').getDay();
      return wd === 0 || wd === 6;
    };
    const showNote = (msg) => { note.hidden = false; note.textContent = msg; };
    dateEl.addEventListener('change', () => {
      if (isWeekend(dateEl.value)) showNote("L'institut est fermé le week-end. Merci de choisir un jour du lundi au vendredi.");
      else note.hidden = true;
    });

    const val = (id) => document.getElementById(id).value.trim();
    // « 2026-12-10 » → « jeudi 10/12/2026 » dans le message envoyé
    const dateFr = (v) => {
      if (!v) return '';
      const d = new Date(v + 'T12:00:00');
      return isNaN(d) ? v : d.toLocaleDateString('fr-BE', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
    };
    const buildText = () =>
      `Bonjour, je souhaite réserver un rendez-vous chez YUMÉA Wellness.\n\n` +
      `• Rituel : ${val('f-rituel')}\n` +
      `• Date souhaitée : ${dateFr(val('f-date'))}\n` +
      `• Créneau : ${val('f-time')}\n` +
      `• Nom : ${val('f-name')}\n` +
      `• Téléphone : ${val('f-phone')}` +
      (val('f-email') ? `\n• E-mail : ${val('f-email')}` : '') +
      (val('f-msg') ? `\n• Message : ${val('f-msg')}` : '') +
      (document.getElementById('f-news').checked ? `\n• Newsletter : OUI, j’accepte de recevoir les nouveautés et offres par e-mail` : '');

    const isValid = () => {
      if (!val('f-rituel') || !val('f-date') || !val('f-time') || !val('f-name') || !val('f-phone')) {
        showNote('Merci de renseigner le rituel, la date, le créneau, votre nom et votre téléphone.');
        return false;
      }
      if (document.getElementById('f-news').checked && !val('f-email')) {
        showNote('Pour recevoir la newsletter, merci d’indiquer votre adresse e-mail.');
        document.getElementById('f-email').focus();
        return false;
      }
      if (isWeekend(val('f-date'))) {
        showNote("L'institut est fermé le week-end. Merci de choisir un jour du lundi au vendredi.");
        return false;
      }
      note.hidden = true;
      return true;
    };

    document.getElementById('sendWa').addEventListener('click', () => {
      if (!isValid()) return;
      window.open('https://wa.me/32498691136?text=' + encodeURIComponent(buildText()), '_blank', 'noopener');
    });
    document.getElementById('sendMail').addEventListener('click', () => {
      if (!isValid()) return;
      const subject = 'Demande de rendez-vous — ' + val('f-rituel');
      window.location.href =
        'mailto:contact@yumea-wellness.be?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(buildText());
    });

    // Pre-select ritual when arriving from a ritual card + adapte les créneaux
    document.querySelectorAll('[data-rituel]').forEach((a) => {
      a.addEventListener('click', () => {
        // Première option correspondante (« ATSU » ne doit pas tomber sur « ShiATSU »)
        const key = a.dataset.rituel.toLowerCase();
        const match = Array.from(rituelSel.options).find((o) => o.textContent.toLowerCase().includes(key));
        if (match) rituelSel.value = match.value;
        buildSlots(selectedDuration());
      });
    });
  }

  /* ---- Bon cadeau : choix du bon, puis d'un soin ou d'un montant ---- */
  const giftForm = document.getElementById('giftForm');
  if (giftForm) {
    const soinSel = document.getElementById('g-soin');
    const soinWrap = document.getElementById('g-soin-wrap');
    const amountWrap = document.getElementById('g-amount-wrap');
    const otherWrap = document.getElementById('g-other-wrap');
    const otherInp = document.getElementById('g-other');
    const valueEl = document.getElementById('g-value');
    const note = document.getElementById('giftNote');
    // Toutes les options sont dans le HTML ; on ne garde que celles du bon choisi
    // (masquer une <option> ne marche pas sur iPhone, d'où la reconstruction)
    const allSoins = Array.from(soinSel.querySelectorAll('option[data-bon]')).map((o) => o.cloneNode(true));
    const placeholder = soinSel.querySelector('option[value=""]').cloneNode(true);

    const v = (id) => document.getElementById(id).value.trim();
    const checked = (name) => giftForm.querySelector(`input[name="${name}"]:checked`);
    const radio = (name) => (checked(name) ? checked(name).value : '');

    const fillSoins = () => {
      const bon = radio('g-bon');
      soinSel.innerHTML = '';
      soinSel.appendChild(placeholder.cloneNode(true));
      allSoins.filter((o) => o.dataset.bon === bon).forEach((o) => soinSel.appendChild(o.cloneNode(true)));
      soinSel.selectedIndex = 0;
    };
    const amount = () => {
      if (radio('g-mode') === 'soin') {
        const o = soinSel.selectedOptions[0];
        return o && o.dataset.price ? Number(o.dataset.price) : 0;
      }
      if (radio('g-amount') === 'autre') {
        const n = Math.round(Number(otherInp.value));
        return n > 0 ? n : 0;
      }
      return Number(radio('g-amount')) || 0;
    };
    const sync = () => {
      const mode = radio('g-mode');
      soinWrap.hidden = mode !== 'soin';
      amountWrap.hidden = mode !== 'montant';
      otherWrap.hidden = !(mode === 'montant' && radio('g-amount') === 'autre');
      const a = amount();
      valueEl.textContent = a ? `${a} €` : '—';
    };
    giftForm.querySelectorAll('input[name="g-bon"]').forEach((r) => r.addEventListener('change', fillSoins));
    giftForm.querySelectorAll('input[name="g-amount"]').forEach((r) =>
      r.addEventListener('change', () => { if (r.value === 'autre') setTimeout(() => otherInp.focus(), 0); })
    );
    giftForm.addEventListener('change', sync);
    giftForm.addEventListener('input', sync);
    fillSoins();
    sync();

    const showNote = (msg, field) => {
      note.hidden = false;
      note.textContent = msg;
      if (field) field.focus();
      return false;
    };
    const isValid = () => {
      const mode = radio('g-mode');
      if (mode === 'soin' && !soinSel.value) return showNote('Merci de choisir le soin à offrir.', soinSel);
      if (mode === 'montant' && !amount()) {
        return showNote('Merci de choisir le montant du bon.', radio('g-amount') === 'autre' ? otherInp : null);
      }
      if (!v('g-for')) return showNote('Le bon est nominatif : merci d’indiquer le nom de la personne à qui vous l’offrez.', document.getElementById('g-for'));
      if (!v('g-from')) return showNote('Merci d’indiquer de la part de qui est offert le bon : ce nom est écrit sur le bon.', document.getElementById('g-from'));
      if (!v('g-name')) return showNote('Merci d’indiquer votre prénom et votre nom.', document.getElementById('g-name'));
      if (!v('g-phone')) return showNote('Merci d’indiquer votre numéro de téléphone.', document.getElementById('g-phone'));
      if (document.getElementById('g-news').checked && !v('g-email')) return showNote('Pour recevoir la newsletter, merci d’indiquer votre adresse e-mail.', document.getElementById('g-email'));
      note.hidden = true;
      return true;
    };

    const bonLabel = () => (checked('g-bon') ? checked('g-bon').dataset.label : '');
    const soinName = () => v('g-soin').split(' — ')[0];
    const buildText = () => {
      const a = amount();
      const what = radio('g-mode') === 'soin'
        ? `• Soin offert : ${v('g-soin')}\n• Valeur : ${a} €\n`
        : `• Montant : ${a} € (soin au choix de la personne)\n`;
      return `Bonjour, je souhaite offrir un bon cadeau.\n\n` +
        `• Bon : ${bonLabel()}\n` + what +
        `• Pour : ${v('g-for')}\n` +
        `• De la part de : ${v('g-from')}\n` +
        `• Retrait : à l’institut, sur rendez-vous\n` +
        `• Nom : ${v('g-name')}\n` +
        `• Téléphone : ${v('g-phone')}` +
        (v('g-email') ? `\n• E-mail : ${v('g-email')}` : '') +
        (document.getElementById('g-news').checked ? `\n• Newsletter : OUI, j’accepte de recevoir les nouveautés et offres par e-mail` : '') +
        (v('g-msg') ? `\n• Question / précision (pas pour le bon) : ${v('g-msg')}` : '');
    };

    document.getElementById('giftWa').addEventListener('click', () => {
      if (!isValid()) return;
      window.open('https://wa.me/32498691136?text=' + encodeURIComponent(buildText()), '_blank', 'noopener');
    });
    document.getElementById('giftMail').addEventListener('click', () => {
      if (!isValid()) return;
      const subject = `Bon cadeau — ${radio('g-mode') === 'soin' ? soinName() : amount() + ' €'}`;
      window.location.href =
        'mailto:contact@yumea-wellness.be?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(buildText());
    });
  }

  /* ---- Carte des tarifs : s'ouvre quand on y arrive par un lien (#tarifs) ---- */
  const tarifs = document.getElementById('tarifs');
  if (tarifs) {
    const openTarifs = () => { if (location.hash === '#tarifs') tarifs.open = true; };
    window.addEventListener('hashchange', openTarifs);
    openTarifs();
  }

  /* ---- Current year ---- */
  document.querySelectorAll('#year, .js-year').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---- Consentement cookies + carte Google Maps différée (RGPD) ---- */
  (function cookies() {
    const KEY = 'yumea-cookie-consent'; // 'accepted' | 'refused'
    const banner = document.getElementById('cookieBanner');
    const mapFrame = document.querySelector('.map iframe[data-src]');
    const mapConsent = document.getElementById('mapConsent');

    const getChoice = () => {
      try { return localStorage.getItem(KEY); } catch (e) { return null; }
    };
    const setChoice = (v) => {
      try { localStorage.setItem(KEY, v); } catch (e) {}
    };

    const loadMap = () => {
      if (mapFrame && !mapFrame.src && mapFrame.dataset.src) {
        mapFrame.src = mapFrame.dataset.src;
      }
      if (mapConsent) mapConsent.hidden = true;
    };
    const showMapConsent = () => {
      if (mapConsent) mapConsent.hidden = false;
    };

    const apply = (choice) => {
      if (choice === 'accepted') loadMap();
      else showMapConsent();
    };

    const hideBanner = () => banner && banner.classList.remove('show');
    const showBanner = () => banner && banner.classList.add('show');

    // État initial
    const initial = getChoice();
    apply(initial);
    if (!initial) showBanner();

    // Boutons du bandeau
    const btnAccept = document.getElementById('cookieAccept');
    const btnRefuse = document.getElementById('cookieRefuse');
    if (btnAccept) btnAccept.addEventListener('click', () => { setChoice('accepted'); apply('accepted'); hideBanner(); });
    if (btnRefuse) btnRefuse.addEventListener('click', () => { setChoice('refused'); apply('refused'); hideBanner(); });

    // Bouton « Afficher la carte » dans la zone carte
    const mapBtn = document.getElementById('mapConsentBtn');
    if (mapBtn) mapBtn.addEventListener('click', () => { setChoice('accepted'); loadMap(); hideBanner(); });

    // Lien « Gérer les cookies » (pied de page)
    document.querySelectorAll('[data-cookie-prefs]').forEach((el) =>
      el.addEventListener('click', (e) => { e.preventDefault(); showBanner(); })
    );
  })();
})();
