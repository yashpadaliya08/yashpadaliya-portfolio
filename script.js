document.addEventListener('DOMContentLoaded', () => {
  const clamp = (val, min, max) => Math.min(Math.max(val, min), max);
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* ==========================================
     1. PROLOGUE: WELCOME -> YASH MORPH
     ========================================== */
  const introTrack = document.getElementById('intro-track');
  const introBlackout = document.getElementById('intro-blackout');
  const kineticWordmark = document.getElementById('kinetic-wordmark');
  const wordmarkText = document.getElementById('wordmark-text');
  const wordmarkTag = document.getElementById('wordmark-tag');
  const introCaption = document.getElementById('intro-caption');
  const scrollCue = document.getElementById('scroll-cue');
  const header = document.getElementById('v3-header');
  const chapterRail = document.getElementById('chapter-rail');
  const scrollProgress = document.getElementById('scroll-progress');

  const SOURCE_CHARS = ['W', 'E', 'L', 'C', 'O', 'M', 'E'];
  const TARGET_CHARS = ['Y', 'A', 'S', 'H'];

  function stepChar(fromChar, toChar, t) {
    const startCode = fromChar.charCodeAt(0);
    const endCode = toChar.charCodeAt(0);
    return String.fromCharCode(Math.round(lerp(startCode, endCode, clamp(t, 0, 1))));
  }

  function morphWord(progress) {
    const m = clamp((progress - 0.08) / 0.8, 0, 1);
    if (m <= 0) return 'WELCOME';
    if (m >= 1) return 'YASH';

    let result = '';
    for (let i = 0; i < 4; i++) {
      const localT = clamp((m - i * 0.06) / 0.76, 0, 1);
      result += stepChar(SOURCE_CHARS[i], TARGET_CHARS[i], localT);
    }

    const dropThresholds = [0.75, 0.55, 0.35];
    for (let j = 4; j < SOURCE_CHARS.length; j++) {
      const thresh = dropThresholds[j - 4];
      if (m < thresh) {
        result += stepChar(SOURCE_CHARS[j], 'Z', clamp(m / thresh, 0, 1) * 0.45);
      }
    }
    return result;
  }

  /* ==========================================
     2. SCROLL-SCRUBBED HEADLINE PREPARATION
     ========================================== */
  const scrubHeadline = document.getElementById('scrub-headline');
  let scrubWords = [];
  if (scrubHeadline) {
    const words = scrubHeadline.textContent.trim().split(/\s+/);
    scrubHeadline.innerHTML = words
      .map((w) => `<span class="scrub-word">${w}</span>`)
      .join(' ');
    scrubWords = Array.from(scrubHeadline.querySelectorAll('.scrub-word'));
  }

  function updateScroll() {
    if (introTrack && kineticWordmark) {
      const maxScroll = Math.max(introTrack.offsetHeight - window.innerHeight, 1);
      const progress = clamp(window.scrollY / maxScroll, 0, 1);
      const eased = easeInOutCubic(progress);

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const padX = clamp(vw * 0.04, 20, 56);

      kineticWordmark.style.left = `${lerp(vw * 0.5, padX, eased)}px`;
      kineticWordmark.style.top = `${lerp(vh * 0.5, 38, eased)}px`;
      kineticWordmark.style.transform = `translate(${lerp(-50, 0, eased)}%, -50%)`;

      wordmarkText.style.fontSize = `${lerp(clamp(vw * 0.09, 44, 115), 24, eased)}px`;
      wordmarkText.style.letterSpacing = `${lerp(0.14, 0.04, eased)}em`;
      wordmarkText.textContent = morphWord(progress);

      introBlackout.style.opacity = clamp(1 - progress * 1.45, 0, 1);
      const cueOpacity = clamp(1 - progress * 4.5, 0, 1);
      introCaption.style.opacity = cueOpacity;
      scrollCue.style.opacity = cueOpacity;
      scrollCue.style.transform = `translate(-50%, ${progress * 28}px)`;

      const docked = progress >= 0.85;
      header.classList.toggle('visible', docked);
      if (chapterRail) chapterRail.classList.toggle('visible', docked);
      wordmarkTag.classList.toggle('visible', progress >= 0.9);
    }

    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollProgress && docHeight > 0) {
      scrollProgress.style.width = `${clamp((window.scrollY / docHeight) * 100, 0, 100)}%`;
    }

    // Scrub-illuminate headline words based on viewport position
    if (scrubHeadline && scrubWords.length) {
      const rect = scrubHeadline.getBoundingClientRect();
      const vh = window.innerHeight;
      const scrubProgress = clamp((vh * 0.85 - rect.top) / (vh * 0.55), 0, 1);
      const litCount = Math.round(scrubProgress * scrubWords.length);
      scrubWords.forEach((word, i) => {
        word.classList.toggle('lit', i < litCount);
      });
    }
  }

  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('resize', updateScroll);
  updateScroll();

  if (scrollCue) {
    scrollCue.style.pointerEvents = 'auto';
    scrollCue.style.cursor = 'pointer';
    scrollCue.addEventListener('click', () => {
      const targetY = introTrack.offsetHeight - window.innerHeight + 20;
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    });
  }

  /* ==========================================
     3. MONOCHROME AMBIENT PARTICLES
     ========================================== */
  const canvas = document.getElementById('story-canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let dots = [];
    let w = 0;
    let h = 0;

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      const count = Math.min(Math.floor((w * h) / 18000), 90);
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.3 + 0.3,
        vy: -(Math.random() * 0.18 + 0.05),
        alpha: Math.random() * 0.45 + 0.1
      }));
    }

    window.addEventListener('resize', resize);
    resize();

    function tick() {
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        d.y += d.vy;
        if (d.y < 0) d.y = h;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${d.alpha})`;
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    tick();
  }

  /* ==========================================
     4. INTERACTIVE CORE VALUES STAGE
     ========================================== */
  const valueItems = document.querySelectorAll('.value-item');
  const stageCode = document.getElementById('stage-code');
  const stageBadge = document.getElementById('stage-badge');
  const geoCore = document.getElementById('geo-core');
  const stageQuote = document.getElementById('stage-quote');
  const stageTags = document.getElementById('stage-tags');

  const VALUES_DATA = [
    {
      code: 'PRINCIPLE // 01',
      badge: 'READABILITY',
      num: '01',
      quote: 'Write code that any teammate can read, test, and extend six months later.',
      tags: ['Clean Code', 'Predictable APIs', 'Zero Bloat']
    },
    {
      code: 'PRINCIPLE // 02',
      badge: 'DATA INTEGRITY',
      num: '02',
      quote: 'Good APIs start with well-normalized tables and clear foreign-key constraints.',
      tags: ['MySQL', 'SQLite', 'Schema Design']
    },
    {
      code: 'PRINCIPLE // 03',
      badge: 'MODULARITY',
      num: '03',
      quote: 'Separating models, controllers, and services keeps growing codebases manageable.',
      tags: ['OOP', 'MVC Pattern', 'FastAPI / Laravel']
    },
    {
      code: 'PRINCIPLE // 04',
      badge: 'WORKFLOW',
      num: '04',
      quote: 'Strong fundamentals come first; modern AI tools help me ship and debug faster.',
      tags: ['Cursor', 'Claude AI', 'Gemini']
    }
  ];

  valueItems.forEach((btn) => {
    btn.addEventListener('click', () => {
      valueItems.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const data = VALUES_DATA[Number(btn.getAttribute('data-value'))];
      if (!data) return;

      stageCode.textContent = data.code;
      stageBadge.textContent = data.badge;
      geoCore.textContent = data.num;
      stageQuote.textContent = data.quote;
      stageTags.innerHTML = data.tags.map((t) => `<span>${t}</span>`).join('');
    });
  });

  /* ==========================================
     5. PROJECT FILTERS & SCROLL REVEALS
     ========================================== */
  const filterBtns = document.querySelectorAll('.v3-filter');
  const storyCards = document.querySelectorAll('.story-card');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const f = btn.getAttribute('data-filter');
      storyCards.forEach((card) => {
        card.style.display = f === 'all' || card.getAttribute('data-category') === f ? 'flex' : 'none';
      });
    });
  });

  const revealItems = document.querySelectorAll('.reveal-item');
  revealItems.forEach((el) => {
    const idx = Array.from(el.parentElement ? el.parentElement.children : []).indexOf(el);
    el.style.transitionDelay = `${Math.min(idx * 65, 300)}ms`;
  });

  const revealObserver = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -35px 0px' }
  );
  revealItems.forEach((el) => revealObserver.observe(el));

  // Sync top nav & side chapter rail
  const navLinks = document.querySelectorAll('.v3-nav-link');
  const railDots = document.querySelectorAll('.rail-dot');
  const chapters = document.querySelectorAll('main section[id]');

  const chapterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute('id');
          navLinks.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === `#${id}`));
          railDots.forEach((d) => d.classList.toggle('active', d.getAttribute('href') === `#${id}`));
        }
      });
    },
    { rootMargin: '-35% 0px -55% 0px' }
  );
  chapters.forEach((ch) => chapterObserver.observe(ch));

  /* ==========================================
     6. MOBILE DRAWER & CONTACT FORM
     ========================================== */
  const menuBtn = document.getElementById('v3-menu-btn');
  const drawer = document.getElementById('v3-drawer');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', () => drawer.classList.toggle('open'));
    drawer.querySelectorAll('a').forEach((a) =>
      a.addEventListener('click', () => drawer.classList.remove('open'))
    );
  }

  const form = document.getElementById('v3-form');
  const feedback = document.getElementById('v3-feedback');
  if (form && feedback) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('v3-name').value.trim();
      const email = document.getElementById('v3-email').value.trim();
      const msg = document.getElementById('v3-msg').value.trim();
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      if (!name || !ok || !msg) {
        feedback.textContent = 'Please enter your name, a valid email, and your message.';
        feedback.className = 'v3-feedback show';
        return;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      feedback.textContent = 'Sending message...';
      feedback.className = 'v3-feedback show';

      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify({
            access_key: '85298830-88c9-455f-aabf-748d6f85855a',
            subject: `Portfolio Contact from ${name}`,
            from_name: name,
            replyto: email,
            name,
            email,
            message: msg
          })
        });
        const data = await res.json();

        if (!res.ok || !data.success) {
          throw new Error(data.message || 'Unable to send message right now.');
        }

        feedback.textContent = `Thanks ${name}! Your message has been sent.`;
        feedback.className = 'v3-feedback show';
        form.reset();
      } catch (err) {
        feedback.textContent = err.message || 'Could not send message. Please email yashpadaliya2@gmail.com directly.';
        feedback.className = 'v3-feedback show';
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }
});
