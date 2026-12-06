// ===== Particle Canvas =====
class ParticleSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.mouse = { x: null, y: null };
    this.width = 0;
    this.height = 0;
    this.pageLeft = 0;
    this.pageTop = 0;
    this.resize();
    this.init();
    this.animate();

    // Follow the canvas's own box, not the window: the hero can be taller than
    // the screen (short windows, phones on their side) and changes size when a
    // window is resized, a phone rotates or a foldable opens.
    new ResizeObserver(() => this.resize()).observe(this.canvas);
    // Page coordinates against the offset measured in resize(), so a mouse
    // move reads no layout.
    window.addEventListener('mousemove', (e) => {
      this.mouse.x = e.pageX - this.pageLeft;
      this.mouse.y = e.pageY - this.pageTop;
    });
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.pageLeft = rect.left + window.scrollX;
    this.pageTop = rect.top + window.scrollY;
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    // A faint background: 1.5× is sharp enough and draws about half the
    // pixels a 2× (or 3×) store would, every frame.
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (width === this.width && height === this.height && this.canvas.width === pixelWidth && this.canvas.height === pixelHeight) return;

    // Stretch the particles' positions with the box so they stay spread out.
    if (this.width && this.height) {
      const sx = width / this.width;
      const sy = height / this.height;
      for (const p of this.particles) { p.x *= sx; p.y *= sy; }
    }
    this.width = width;
    this.height = height;
    this.canvas.width = pixelWidth;
    this.canvas.height = pixelHeight;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  init() {
    const count = Math.min(80, Math.floor(this.width / 16));
    this.particles = [];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        radius: Math.random() * 2 + 0.5,
        opacity: Math.random() * 0.5 + 0.1,
      });
    }
  }

  animate() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    this.particles.forEach((p, i) => {
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0 || p.x > this.width) p.vx *= -1;
      if (p.y < 0 || p.y > this.height) p.vy *= -1;

      // Draw particle
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(249, 115, 22, ${p.opacity})`;
      this.ctx.fill();

      // Draw connections
      for (let j = i + 1; j < this.particles.length; j++) {
        const q = this.particles[j];
        const dx = p.x - q.x;
        const dy = p.y - q.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 140) {
          this.ctx.beginPath();
          this.ctx.moveTo(p.x, p.y);
          this.ctx.lineTo(q.x, q.y);
          this.ctx.strokeStyle = `rgba(249, 115, 22, ${0.06 * (1 - dist / 140)})`;
          this.ctx.lineWidth = 0.6;
          this.ctx.stroke();
        }
      }

      // Mouse interaction — slight attraction
      if (this.mouse.x !== null) {
        const dx = this.mouse.x - p.x;
        const dy = this.mouse.y - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 200) {
          p.vx += dx * 0.00005;
          p.vy += dy * 0.00005;
        }
      }
    });

    requestAnimationFrame(() => this.animate());
  }
}

// ===== Scroll Reveal =====
function initScrollReveal() {
  const revealElements = document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale');

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
        }
      });
    },
    {
      threshold: 0.1,
      rootMargin: '0px 0px -50px 0px',
    }
  );

  revealElements.forEach((el) => observer.observe(el));

  // The family kit replaces the sister-site cards after this runs; watch the new ones too.
  document.addEventListener('familyrender', (event) => {
    event.target
      .querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale')
      .forEach((el) => observer.observe(el));
  });
}

// ===== Navbar Scroll Effect =====
function initNavbar() {
  const navbar = document.getElementById('navbar');
  let lastScroll = 0;

  window.addEventListener('scroll', () => {
    const current = window.scrollY;
    if (current > 60) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
    lastScroll = current;
  });
}

// ===== Mobile Menu =====
function initMobileMenu() {
  const hamburger = document.getElementById('nav-hamburger');
  const navLinks = document.getElementById('nav-links');

  if (!hamburger || !navLinks) return;

  // The links come before the button in the page, so opening the menu moves
  // focus to the first link; Escape closes it and returns focus to the button.
  const setOpen = (open, restoreFocus = false) => {
    hamburger.classList.toggle('active', open);
    navLinks.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) navLinks.querySelector('a')?.focus();
    else if (restoreFocus) hamburger.focus();
  };

  hamburger.addEventListener('click', () => setOpen(!navLinks.classList.contains('open')));

  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navLinks.classList.contains('open')) setOpen(false, true);
  });
}

// ===== Smooth Scroll =====
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.querySelector(anchor.getAttribute('href'));
      if (target) {
        const top = target.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });
}

// ===== Parallax Scroll for Hero Stats =====
function initParallax() {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  window.addEventListener('scroll', () => {
    const scroll = window.scrollY;
    const orbs = hero.querySelectorAll('.hero-gradient-orb');
    orbs.forEach((orb, i) => {
      const speed = 0.03 + i * 0.02;
      orb.style.transform = `translateY(${scroll * speed}px)`;
    });
  });
}

// ===== Count Up Animation =====
function initCountUp() {
  const statNumbers = document.querySelectorAll('.hero-stat .number');

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const target = parseInt(el.getAttribute('data-count'), 10);
          const suffix = el.getAttribute('data-suffix') || '';
          let current = 0;
          const step = Math.max(1, Math.floor(target / 40));
          const timer = setInterval(() => {
            current += step;
            if (current >= target) {
              current = target;
              clearInterval(timer);
            }
            el.textContent = current + suffix;
          }, 30);
          observer.unobserve(el);
        }
      });
    },
    { threshold: 0.5 }
  );

  statNumbers.forEach((el) => observer.observe(el));
}

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
  // Particle canvas
  const canvas = document.getElementById('hero-canvas');
  if (canvas) {
    new ParticleSystem(canvas);
  }

  initScrollReveal();
  initNavbar();
  initMobileMenu();
  initSmoothScroll();
  initParallax();
  initCountUp();
});
