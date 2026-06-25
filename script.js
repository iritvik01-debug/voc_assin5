(function () {
  'use strict';

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

  function initLoader() {
    const loader = $('#loader');
    const fill = $('.loader-fill');
    if (!loader) return;

    document.body.classList.add('loading');
    requestAnimationFrame(() => {
      setTimeout(() => { if (fill) fill.style.width = '100%'; }, 80);
    });

    const finish = () => {
      loader.classList.add('hidden');
      document.body.classList.remove('loading');
      revealOnScroll();
      animateHeroLines();
    };

    const minWait = new Promise((res) => setTimeout(res, 850));
    const pageLoad = new Promise((res) => {
      if (document.readyState === 'complete') res();
      else window.addEventListener('load', res, { once: true });
    });

    Promise.all([minWait, pageLoad]).then(finish);
    setTimeout(finish, 4000);
  }

  function initCursor() {
    if (isTouch) return;
    const dot = $('#cursor-dot');
    const ring = $('#cursor-ring');
    if (!dot || !ring) return;

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let visible = true;

    function setVisible(v) {
      visible = v;
      dot.style.opacity = v ? '1' : '0';
      ring.style.opacity = v ? '1' : '0';
    }

    document.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) setVisible(true);
      dot.style.transform = `translate(${mouseX}px, ${mouseY}px) translate(-50%, -50%)`;
    });

    document.addEventListener('mouseenter', () => setVisible(true));

    document.addEventListener('mouseout', (e) => {
      if (!e.relatedTarget && e.clientY <= 0) setVisible(false);
    });

    window.addEventListener('blur', () => setVisible(false));
    window.addEventListener('focus', () => setVisible(true));

    function tick() {
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;
      ring.style.transform = `translate(${ringX}px, ${ringY}px) translate(-50%, -50%)`;
      requestAnimationFrame(tick);
    }
    tick();

    const darkSections = () => $$('.stats--dark, .why--dark, .reel-section, .footer, .navbar.on-dark');

    function updateContrast() {
      const sample = document.elementFromPoint(mouseX, mouseY);
      if (!sample) return;
      const onDark = !!sample.closest('.stats--dark, .why--dark, .reel-section, .footer, .loader');
      dot.classList.toggle('on-dark', onDark);
      ring.classList.toggle('on-dark', onDark);
    }
    document.addEventListener('mousemove', updateContrast, { passive: true });

    const hoverTargets = 'a, button, .portfolio-item, .service-card, .filter-btn, .reel-card, input, select, textarea, .testi-btn, .testi-dot';
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(hoverTargets)) {
        dot.classList.add('hover');
        ring.classList.add('hover');
      }
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(hoverTargets)) {
        dot.classList.remove('hover');
        ring.classList.remove('hover');
      }
    });

    setVisible(true);
  }

  function initNavbar() {
    const navbar = $('#navbar');
    const toggle = $('#navToggle');
    const links = $('#navLinks');
    if (!navbar) return;

    const darkSectionIds = ['reel', 'stats', 'why', 'footer'];

    function setScrolled() {
      navbar.classList.toggle('scrolled', window.scrollY > 40);
      const navMid = window.scrollY + navbar.offsetHeight / 2;
      let onDark = false;
      darkSectionIds.forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        const top = el.offsetTop;
        const bottom = top + el.offsetHeight;
        if (navMid >= top && navMid <= bottom) onDark = true;
      });
      navbar.classList.toggle('on-dark', onDark);
    }
    setScrolled();
    window.addEventListener('scroll', setScrolled, { passive: true });

    if (toggle && links) {
      toggle.addEventListener('click', () => {
        const isOpen = links.classList.toggle('open');
        toggle.classList.toggle('open', isOpen);
        toggle.setAttribute('aria-expanded', String(isOpen));
        document.body.style.overflow = isOpen ? 'hidden' : '';
      });
      $$('.nav-links a').forEach((a) => {
        a.addEventListener('click', () => {
          links.classList.remove('open');
          toggle.classList.remove('open');
          document.body.style.overflow = '';
        });
      });
    }

    // Active nav link is set per-page via class="active" in each HTML file.
    // This is a safety net in case a page is missing it: match by filename.
    const navAnchors = $$('.nav-links a');
    const hasActive = navAnchors.some((a) => a.classList.contains('active'));
    if (!hasActive) {
      const current = (location.pathname.split('/').pop() || 'index.html');
      navAnchors.forEach((a) => {
        const href = a.getAttribute('href');
        if (href === current || (current === '' && href === 'index.html')) {
          a.classList.add('active');
        }
      });
    }
  }

  function initSmoothScroll() {
    const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 76;
    $$('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const id = link.getAttribute('href');
        if (!id || id === '#') return;
        const target = $(id);
        if (!target) return;
        e.preventDefault();
        const top = target.getBoundingClientRect().top + window.scrollY - navH + 1;
        window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      });
    });
  }

  let revealObserver;
  function revealOnScroll() {
    const items = $$('.reveal-up');
    if (!items.length) return;
    if (prefersReducedMotion) {
      items.forEach((el) => el.classList.add('visible'));
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    }
    items.forEach((el) => {
      if (!el.classList.contains('visible')) revealObserver.observe(el);
    });
  }

  function animateHeroLines() {
    const lines = $$('.hero-headline .line');
    lines.forEach((line, i) => {
      line.style.transform = 'translateY(110%)';
      line.style.opacity = '0';
      line.style.transition = `transform 0.9s cubic-bezier(0.16,1,0.3,1) ${0.15 + i * 0.12}s, opacity 0.9s ease ${0.15 + i * 0.12}s`;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          line.style.transform = 'translateY(0)';
          line.style.opacity = '1';
        });
      });
    });
  }

  function initCounters() {
    const counters = $$('.stat-num');
    if (!counters.length) return;

    function animateCounter(el) {
      const target = parseInt(el.getAttribute('data-target'), 10) || 0;
      if (prefersReducedMotion) { el.textContent = target; return; }
      const duration = 1600;
      const start = performance.now();
      function tick(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(eased * target);
        if (progress < 1) requestAnimationFrame(tick);
        else el.textContent = target;
      }
      requestAnimationFrame(tick);
    }

    const counterObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });

    counters.forEach((c) => counterObserver.observe(c));
  }

  function initPortfolioFilter() {
    const buttons = $$('.filter-btn');
    const items = $$('.portfolio-item');
    if (!buttons.length || !items.length) return;

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const filter = btn.getAttribute('data-filter');
        items.forEach((item) => {
          const match = filter === 'all' || item.getAttribute('data-category') === filter;
          if (match) {
            item.classList.remove('hidden');
            item.style.opacity = '0';
            item.style.transform = 'translateY(16px)';
            requestAnimationFrame(() => {
              item.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
              item.style.opacity = '1';
              item.style.transform = 'translateY(0)';
            });
          } else {
            item.classList.add('hidden');
          }
        });
      });
    });
  }

  function initPortfolioModal() {
    const modal = $('#videoModal');
    const closeBtn = $('#modalClose');
    const modalTitle = $('#modalTitle');
    const modalDesc = $('#modalDesc');
    const modalTag = $('#modalTag');
    if (!modal) return;

    let lastFocused = null;

    function openModal(item) {
      const title = item.getAttribute('data-title') || '';
      const desc = item.getAttribute('data-desc') || '';
      const tag = item.getAttribute('data-tag') || '';
      if (modalTitle) modalTitle.textContent = title;
      if (modalDesc) modalDesc.textContent = desc;
      if (modalTag) modalTag.textContent = tag;
      lastFocused = document.activeElement;
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function closeModal() {
      modal.classList.remove('open');
      document.body.style.overflow = '';
      if (lastFocused) lastFocused.focus();
    }

    $$('.portfolio-item').forEach((item) => {
      item.addEventListener('click', () => openModal(item));
      item.setAttribute('tabindex', '0');
      item.setAttribute('role', 'button');
      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openModal(item);
        }
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
    });
  }

  function initReelScroll() {
    const section = $('.reel-section');
    const track = $('#reelTrack');
    if (!section || !track) return;

    function update() {
      const rect = section.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      if (total <= 0) return;
      const progress = clamp(-rect.top / total, 0, 1);
      const maxScroll = track.scrollWidth - track.parentElement.offsetWidth;
      const x = -progress * maxScroll;
      track.style.transform = `translate3d(${x}px, 0, 0)`;
    }

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
  }

  function initTestimonials() {
    const track = $('#testimonialTrack');
    const cards = $$('.testimonial-card', track);
    const dotsWrap = $('#testiDots');
    const prevBtn = $('#testiPrev');
    const nextBtn = $('#testiNext');
    if (!track || !cards.length) return;

    let index = 0;
    let autoplayTimer;

    cards.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.className = 'testi-dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('aria-label', 'Go to testimonial ' + (i + 1));
      dot.addEventListener('click', () => goTo(i));
      dotsWrap.appendChild(dot);
    });
    const dots = $$('.testi-dot', dotsWrap);

    function render() {
      track.style.transform = `translateX(-${index * 100}%)`;
      dots.forEach((d, i) => d.classList.toggle('active', i === index));
    }

    function goTo(i) {
      index = (i + cards.length) % cards.length;
      render();
      restartAutoplay();
    }

    function next() { goTo(index + 1); }
    function prev() { goTo(index - 1); }

    if (nextBtn) nextBtn.addEventListener('click', next);
    if (prevBtn) prevBtn.addEventListener('click', prev);

    function restartAutoplay() {
      clearInterval(autoplayTimer);
      if (!prefersReducedMotion) autoplayTimer = setInterval(next, 6000);
    }

    const wrapper = $('.testimonial-wrapper');
    if (wrapper) {
      wrapper.addEventListener('mouseenter', () => clearInterval(autoplayTimer));
      wrapper.addEventListener('mouseleave', restartAutoplay);
    }

    let touchStartX = 0;
    track.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
    track.addEventListener('touchend', (e) => {
      const diff = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(diff) > 50) diff < 0 ? next() : prev();
    }, { passive: true });

    render();
    restartAutoplay();
  }

  /**
   * GOOGLE SHEETS INTEGRATION
   * ---------------------------------------------------------------
   * Replace these with the Web App URLs you get after deploying the
   * Google Apps Script (see SETUP-GOOGLE-SHEETS.md for step-by-step
   * instructions). Until you do, forms still validate and show a
   * friendly success message, but submissions are only logged to
   * the browser console rather than saved anywhere.
   */
  const CONTACT_FORM_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzn8mkwY17WKS06VEa2lzw4OJwbMRU30OHbD2UuBBOORUjM3ZU50XlLFaiiw1UubEfT/exec';
  const NEWSLETTER_ENDPOINT = 'https://script.google.com/macros/s/AKfycbyhmbndOQTk2Eu34bEHbOokO3UVv3GIiWbQ8oEmoXPbu4Fj-LT0KGL6x9_d9OH9sydV/exec';

  function isEndpointConfigured(url) {
    return typeof url === 'string' && url.startsWith('https://script.google.com/');
  }

  async function submitToSheet(endpoint, payload) {
    if (!isEndpointConfigured(endpoint)) {
      console.warn('Google Sheets endpoint not configured yet. Payload was:', payload);
      return { ok: true, simulated: true };
    }
    try {
      await fetch(endpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(payload).toString()
      });
      // 'no-cors' mode means we can't read the response body or status,
      // so a resolved fetch is treated as success. Apps Script Web Apps
      // support CORS poorly, so this is the standard workaround.
      return { ok: true };
    } catch (err) {
      console.error('Sheet submission failed:', err);
      return { ok: false, error: err };
    }
  }

  function initContactForm() {
    const form = $('#contactForm');
    if (!form) return;

    const nameInput = $('#name');
    const emailInput = $('#email');
    const phoneInput = $('#phone');
    const messageInput = $('#message');
    const nameError = $('#nameError');
    const emailError = $('#emailError');
    const phoneError = $('#phoneError');
    const messageError = $('#messageError');
    const formError = $('#formError');
    const successMsg = $('#formSuccess');
    const submitBtn = $('#submitBtn');
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phonePattern = /^[+]?[\d\s()-]{7,16}$/;

    function setError(input, errorEl, message) {
      errorEl.textContent = message;
      input.style.borderColor = message ? '#D6432F' : '';
    }

    function validateName() {
      const val = nameInput.value.trim();
      if (!val) return (setError(nameInput, nameError, 'Please enter your name.'), false);
      if (val.length < 2) return (setError(nameInput, nameError, 'Name looks too short.'), false);
      setError(nameInput, nameError, '');
      return true;
    }

    function validateEmail() {
      const val = emailInput.value.trim();
      if (!val) return (setError(emailInput, emailError, 'Please enter your email.'), false);
      if (!emailPattern.test(val)) return (setError(emailInput, emailError, 'Enter a valid email address.'), false);
      setError(emailInput, emailError, '');
      return true;
    }

    function validatePhone() {
      if (!phoneInput) return true;
      const val = phoneInput.value.trim();
      if (!val) return (setError(phoneInput, phoneError, 'Please enter a phone number.'), false);
      if (!phonePattern.test(val)) return (setError(phoneInput, phoneError, 'Enter a valid phone number.'), false);
      setError(phoneInput, phoneError, '');
      return true;
    }

    function validateMessage() {
      const val = messageInput.value.trim();
      if (!val) return (setError(messageInput, messageError, 'Please tell us about your project.'), false);
      if (val.length < 10) return (setError(messageInput, messageError, 'A few more details would help.'), false);
      setError(messageInput, messageError, '');
      return true;
    }

    nameInput.addEventListener('blur', validateName);
    emailInput.addEventListener('blur', validateEmail);
    if (phoneInput) phoneInput.addEventListener('blur', validatePhone);
    messageInput.addEventListener('blur', validateMessage);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const validName = validateName();
      const validEmail = validateEmail();
      const validPhone = validatePhone();
      const validMessage = validateMessage();
      if (formError) formError.textContent = '';
      if (!validName || !validEmail || !validPhone || !validMessage) return;

      submitBtn.disabled = true;
      const btnText = $('.btn-text', submitBtn);
      const originalText = btnText ? btnText.textContent : '';
      if (btnText) btnText.textContent = 'Sending...';

      const result = await submitToSheet(CONTACT_FORM_ENDPOINT, {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        phone: phoneInput ? phoneInput.value.trim() : '',
        message: messageInput.value.trim(),
        page: location.pathname,
        timestamp: new Date().toISOString()
      });

      if (btnText) btnText.textContent = originalText;
      submitBtn.disabled = false;

      if (result.ok) {
        successMsg.classList.add('visible');
        form.reset();
        [nameInput, emailInput, phoneInput, messageInput].forEach((input) => {
          if (input) input.style.borderColor = '';
        });
        setTimeout(() => successMsg.classList.remove('visible'), 6000);
      } else if (formError) {
        formError.textContent = "Something went wrong sending that — please email us directly instead.";
      }
    });
  }

  function initNewsletterForm() {
    const form = $('#newsletterForm');
    if (!form) return;

    const emailInput = $('#newsletterEmail');
    const errorEl = $('#newsletterError');
    const successMsg = $('#newsletterSuccess');
    const submitBtn = $('#newsletterBtn');
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = emailInput.value.trim();

      if (!val || !emailPattern.test(val)) {
        errorEl.textContent = 'Enter a valid email address.';
        emailInput.style.borderColor = '#FF8A75';
        return;
      }
      errorEl.textContent = '';
      emailInput.style.borderColor = '';

      submitBtn.disabled = true;
      const btnText = $('.btn-text', submitBtn);
      const originalText = btnText ? btnText.textContent : '';
      if (btnText) btnText.textContent = 'Subscribing...';

      const result = await submitToSheet(NEWSLETTER_ENDPOINT, {
        email: val,
        page: location.pathname,
        timestamp: new Date().toISOString()
      });

      if (btnText) btnText.textContent = originalText;
      submitBtn.disabled = false;

      if (result.ok) {
        successMsg.classList.add('visible');
        form.reset();
        setTimeout(() => successMsg.classList.remove('visible'), 6000);
      } else {
        errorEl.textContent = 'Something went wrong — please try again in a moment.';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initLoader();
    initCursor();
    initNavbar();
    initSmoothScroll();
    initCounters();
    initPortfolioFilter();
    initPortfolioModal();
    initReelScroll();
    initTestimonials();
    initContactForm();
    initNewsletterForm();

    revealOnScroll();
    window.addEventListener('scroll', revealOnScroll, { passive: true });
  });
})();