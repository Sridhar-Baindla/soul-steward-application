// ---------------------- Small Utilities ----------------------
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

// ---------------------- Init Functions ----------------------
function initYear() {
  const el = $('#year');
  if (el) el.textContent = new Date().getFullYear();
}

function initMobileNav() {
  const navToggle = $('.nav-toggle');
  const navlinks = $('#navlinks');
  if (!navToggle || !navlinks) return;

  navToggle.addEventListener('click', () => {
    const open = navlinks.classList.toggle('show');
    navToggle.setAttribute('aria-expanded', String(open));
  });

  $$('#navlinks a').forEach(a =>
    a.addEventListener('click', () => navlinks.classList.remove('show'))
  );

  // Scroll spy
  const sections = ['why', 'what', 'rituals', 'covenant', 'apply'];
  const spy = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        const id = entry.target.id;
        const link = $(`#navlinks a[href="#${id}"]`);
        if (entry.isIntersecting) {
          $$('#navlinks a').forEach(a => a.removeAttribute('aria-current'));
          link?.setAttribute('aria-current', 'page');
        }
      });
    },
    { rootMargin: '-40% 0px -55% 0px', threshold: 0 }
  );
  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el) spy.observe(el);
  });
}

function initRevealOnScroll() {
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('reveal', 'show');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });

  $$('.reveal').forEach(el => io.observe(el));
}

function initAmbientCanvas() {
  const canvas = document.getElementById('ambient');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let particles = [];
  let rafId = null;
  let paused = false;
  const DPR = Math.min(2, window.devicePixelRatio || 1);

  function sizeCanvas() {
    const w = innerWidth, h = innerHeight;
    canvas.width = w * DPR;
    canvas.height = h * DPR;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
  }

  function makeParticles() {
    const count = Math.round((innerWidth * innerHeight) / 45000);
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: (Math.random() * 1.6 + 0.5) * DPR,
      vx: (Math.random() - 0.5) * 0.07 * DPR,
      vy: (Math.random() - 0.5) * 0.07 * DPR,
      a: Math.random() * 0.35 + 0.22
    }));
  }

  function draw() {
    if (paused) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const cx = canvas.width * 0.5, cy = canvas.height * 0.62;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(canvas.width, canvas.height) * 0.65);
    grad.addColorStop(0, 'rgba(231,212,138,0.12)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(231,212,138,${p.a * 0.18})`;
      ctx.fill();
    });

    rafId = requestAnimationFrame(draw);
  }

  function startAmbient() {
    sizeCanvas();
    makeParticles();
    cancelAnimationFrame(rafId);
    paused = false;
    draw();
  }

  function stopAmbient() {
    cancelAnimationFrame(rafId);
    paused = true;
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function handleVisibility() {
    (document.hidden || prefersReduced.matches) ? stopAmbient() : startAmbient();
  }

  addEventListener('visibilitychange', handleVisibility, { passive: true });
  prefersReduced.addEventListener('change', handleVisibility);
  addEventListener('resize', () => { sizeCanvas(); makeParticles(); }, { passive: true });

  startAmbient();
}

function initCarousel() {
  const track = document.getElementById('track');
  if (!track) return;

  const dots = $$('.dots button', track.closest('.carousel') || document);
  const panels = $$('.panel', track);
  let index = 0, startX = 0, currentX = 0, dragging = false, auto;

  function go(i) {
    index = (i + panels.length) % panels.length;
    track.style.transform = `translateX(${-index * 100}%)`;
    dots.forEach((d, di) => d.setAttribute('aria-current', di === index ? 'true' : 'false'));
  }

  function next() { go(index + 1); }
  function prev() { go(index - 1); }

  function autoOn() { auto = setInterval(next, 6000); }
  function autoOff() { clearInterval(auto); }

  dots.forEach((d, di) => d.addEventListener('click', () => go(di)));

  const onDown = x => { dragging = true; startX = x; currentX = x; track.style.transition = 'none'; autoOff(); };
  const onMove = x => { if (!dragging) return; currentX = x; const dx = (currentX - startX) / track.clientWidth * 100; track.style.transform = `translateX(${-(index * 100 - dx)}%)`; };
  const onUp = () => {
    if (!dragging) return;
    dragging = false;
    track.style.transition = '';
    const dx = currentX - startX;
    if (Math.abs(dx) > track.clientWidth * 0.18) { dx > 0 ? prev() : next(); } else { go(index); }
    autoOn();
  };

  track.addEventListener('pointerdown', e => { track.setPointerCapture(e.pointerId); onDown(e.clientX); });
  track.addEventListener('pointermove', e => onMove(e.clientX));
  track.addEventListener('pointerup', onUp);
  track.addEventListener('pointercancel', onUp);

  track.parentElement.addEventListener('mouseenter', autoOff);
  track.parentElement.addEventListener('mouseleave', autoOn);
  track.parentElement.addEventListener('keydown', e => { if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') prev(); });
  track.parentElement.tabIndex = 0;

  autoOn();
  go(0);
}

function initParallax() {
  $$('.parallax .layer').forEach(layer => {
    const speed = parseFloat(layer.dataset.speed || '0.4');
    addEventListener('scroll', () => {
      const rect = layer.parentElement.getBoundingClientRect();
      if (rect.top < innerHeight && rect.bottom > 0) {
        layer.style.transform = `translateY(${rect.top * speed * -0.12}px)`;
      }
    }, { passive: true });
  });
}

function initModalForm() {
  const dialog = document.getElementById('applyDialog');
  const openButtons = ['openModalBtn', 'openModalBtn2']
    .map(id => document.getElementById(id))
    .filter(Boolean);
  const closeDialogBtn = document.getElementById('closeDialog');
  const sendBtn = document.getElementById('sendNote');
  const form = document.getElementById('applyForm');
  const statusMessage = document.getElementById('statusMessage');

  if (!dialog || !form || !sendBtn) return;

  // Open dialog
  openButtons.forEach(btn =>
    btn.addEventListener('click', () => {
      form.reset();
      statusMessage.style.display = "none";
      statusMessage.style.color = "green";
      dialog.showModal();
    })
  );

  // Close dialog via button or backdrop
  closeDialogBtn?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    const r = dialog.getBoundingClientRect();
    if (!(e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom)) {
      dialog.close();
    }
  });
  dialog.addEventListener('cancel', e => { e.preventDefault(); dialog.close(); });

  // Send via Web3Forms
  sendBtn.addEventListener('click', async () => {
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const formData = new FormData(form);
    formData.append("access_key", "1a55ce3e-1e75-4a8a-bf1c-e9963be86bf4");
    formData.append("to", "soulstewardofficial@gmail.com");

    sendBtn.disabled = true;
    sendBtn.textContent = "Sending...";

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: formData
      });

      if (response.ok) {
        statusMessage.textContent = "Mail sent successfully!";
        statusMessage.style.color = "green";
        statusMessage.style.display = "block";

        setTimeout(() => {
          statusMessage.style.display = "none";
          form.reset();
          dialog.close();
          document.getElementById("apply")?.scrollIntoView({ behavior: "smooth" });
          sendBtn.disabled = false;
          sendBtn.textContent = "Send Mail";
        }, 4000);
      } else {
        throw new Error("Server error");
      }
    } catch (error) {
      statusMessage.textContent = "Something went wrong. Please try again.";
      statusMessage.style.color = "red";
      statusMessage.style.display = "block";
      sendBtn.disabled = false;
      sendBtn.textContent = "Send Mail";
    }
  });
}

function initBackToTop() {
  const btn = document.getElementById('toTop');
  if (!btn) return;

  const topIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) {
        btn.style.opacity = '1';
        btn.style.transform = 'translateY(0)';
      } else {
        btn.style.opacity = '0';
        btn.style.transform = 'translateY(8px)';
      }
    });
  }, { threshold: 0.05 });

  const header = document.querySelector('header');
  if (header) topIO.observe(header);

  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

function initCustomCursor() {
  const cursor = document.querySelector('.cursor');
  if (!cursor) return;
  addEventListener('pointermove', e => {
    cursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  });
}

// ---------------------- Init All ----------------------
initYear();
initMobileNav();
initRevealOnScroll();
initAmbientCanvas();
initCarousel();
initParallax();
initModalForm();
initBackToTop();
initCustomCursor();
