(() => {
  'use strict';

  // =========================================================================
  // 1. Theme Persistence & Toggle
  // =========================================================================
  const root = document.documentElement;
  const themeToggle = document.getElementById('themeToggle');
  const savedTheme = localStorage.getItem('portfolio-theme');

  if (savedTheme === 'light' || savedTheme === 'dark') {
    root.setAttribute('data-theme', savedTheme);
  }

  themeToggle?.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    localStorage.setItem('portfolio-theme', next);
  });

  // =========================================================================
  // 2. Smooth Custom Interactive Cursor (Desktop Fine Pointers Only)
  // =========================================================================
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (isFinePointer && !prefersReducedMotion) {
    const cursorDot = document.getElementById('cursorDot');
    const cursorRing = document.getElementById('cursorRing');

    if (cursorDot && cursorRing) {
      document.body.classList.add('has-custom-cursor');

      let mouseX = -100;
      let mouseY = -100;
      let ringX = -100;
      let ringY = -100;

      const interactiveSelector = 'a, button, input, textarea, .channel-card, .chip, .project-card';

      document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        document.body.classList.add('cursor-active');
        cursorDot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;

        const hoveringInteractive = e.target instanceof Element && Boolean(e.target.closest(interactiveSelector));
        document.body.classList.toggle('cursor-hover', hoveringInteractive);
      });

      document.addEventListener('mousedown', () => document.body.classList.add('cursor-down'));
      document.addEventListener('mouseup', () => document.body.classList.remove('cursor-down'));
      document.addEventListener('mouseleave', () => document.body.classList.remove('cursor-active'));

      const animateRing = () => {
        ringX += (mouseX - ringX) * 0.18;
        ringY += (mouseY - ringY) * 0.18;
        cursorRing.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
        requestAnimationFrame(animateRing);
      };

      requestAnimationFrame(animateRing);
    }
  }

  // =========================================================================
  // 3. Live IST Clock & Dynamic Footer Year
  // =========================================================================
  const liveClock = document.getElementById('liveClock');
  const currentYear = document.getElementById('currentYear');

  if (currentYear) {
    currentYear.textContent = String(new Date().getFullYear());
  }

  function updateClock() {
    if (!liveClock) return;
    const formatted = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date());
    liveClock.textContent = `${formatted} IST`;
  }

  updateClock();
  setInterval(updateClock, 30000);

  // =========================================================================
  // 4. Mobile Navigation Drawer & Active Scroll-Spy
  // =========================================================================
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');

  function closeMobileDrawer() {
    mobileDrawer?.classList.remove('open');
    mobileMenuBtn?.setAttribute('aria-expanded', 'false');
    mobileDrawer?.setAttribute('aria-hidden', 'true');
  }

  mobileMenuBtn?.addEventListener('click', () => {
    const isOpen = mobileDrawer?.classList.toggle('open');
    mobileMenuBtn.setAttribute('aria-expanded', String(Boolean(isOpen)));
    mobileDrawer?.setAttribute('aria-hidden', String(!isOpen));
  });

  document.querySelectorAll('.mobile-link').forEach((link) => {
    link.addEventListener('click', closeMobileDrawer);
  });

  document.addEventListener('click', (e) => {
    if (!mobileDrawer?.classList.contains('open')) return;
    const target = e.target;
    if (target instanceof Node && !mobileDrawer.contains(target) && !mobileMenuBtn?.contains(target)) {
      closeMobileDrawer();
    }
  });

  const sections = document.querySelectorAll('main section[id]');
  const navLinks = document.querySelectorAll('.nav-link');

  const spyObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.getAttribute('id');
        navLinks.forEach((link) => {
          link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
        });
      });
    },
    { rootMargin: '-40% 0px -50% 0px' }
  );

  sections.forEach((sec) => spyObserver.observe(sec));

  // =========================================================================
  // 5. Scroll-Reveal Animations & Card Spotlight Glow
  // =========================================================================
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );

  document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

  if (!prefersReducedMotion) {
    document.querySelectorAll('.spotlight-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
        card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
      });
    });
  }

  // =========================================================================
  // 6. Project Filtering
  // =========================================================================
  const filterBtns = document.querySelectorAll('.filter-btn');
  const projectCards = document.querySelectorAll('.project-card');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });

      projectCards.forEach((card) => {
        const match = filter === 'all' || card.dataset.category === filter;
        card.classList.toggle('is-hidden', !match);
      });
    });
  });

  // =========================================================================
  // 7. Project Details Modal (Real Projects — No Unverified Repo Links)
  // =========================================================================
  const PROJECT_DETAILS = {
    hrms: {
      category: 'ERPNext / FRAPPE • ENTERPRISE',
      title: 'Enterprise CRM & HRMS Suite',
      summary:
        'Implemented and customized production ERPNext CRM and HRMS modules at Brilliant Technologies to unify customer lead tracking and internal workforce operations.',
      highlights: [
        'Configured and customized CRM pipelines alongside Employee, Leave, Attendance, and Payroll HRMS modules.',
        'Automated multi-step approvals and notifications using Frappe server scripts and workflows.',
        'Built reliable backend extensions using Python, JavaScript, and MySQL.',
      ],
      tags: ['Python', 'Frappe', 'ERPNext', 'JavaScript', 'MySQL'],
    },
    loan: {
      category: 'MACHINE LEARNING • TEAM LEAD',
      title: 'Customer Loan Prediction Analysis',
      summary:
        'Predictive risk assessment model built with Logistic Regression to evaluate applicant credit risk and support loan approval decisions.',
      highlights: [
        'Led a 3-member team for 4 months—coordinating task ownership and resolving technical blockers.',
        'Evaluated model accuracy and tuned preprocessing pipelines for reliable predictions.',
        'Compiled findings into a clear analytical report for data-backed loan decisions.',
      ],
      tags: ['Python', 'Logistic Regression', 'Pandas', 'NumPy', 'Team Lead'],
    },
    student: {
      category: 'BACKEND & DATABASE',
      title: 'Student Management System',
      summary:
        'Database-backed CRUD application engineered with Python and MySQL for structured management of student records and academic data.',
      highlights: [
        'Designed normalized MySQL tables and clean SQL queries for fast lookups.',
        'Implemented Create, Read, Update, and Delete flows in Python with validation.',
        'Structured around clean modular functions and DBMS best practices.',
      ],
      tags: ['Python', 'MySQL', 'SQL', 'DBMS'],
    },
    eda: {
      category: 'DATA ANALYTICS',
      title: 'Exploratory Data Analysis (EDA)',
      summary:
        'Data analysis projects turning raw multi-column datasets into clean statistical summaries and visual insights.',
      highlights: [
        'Performed data cleaning, outlier checks, and feature inspection using Pandas & NumPy.',
        'Plotted clear distribution and correlation charts using Matplotlib.',
        'Documented repeatable analysis steps inside Jupyter notebooks.',
      ],
      tags: ['Python', 'Pandas', 'NumPy', 'Matplotlib', 'Jupyter'],
    },
  };

  const modal = document.getElementById('projectModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  let lastFocusedEl = null;

  function openProjectModal(key) {
    const data = PROJECT_DETAILS[key];
    if (!data || !modal) return;

    lastFocusedEl = document.activeElement;
    document.getElementById('modalCategory').textContent = data.category;
    document.getElementById('modalTitle').textContent = data.title;
    document.getElementById('modalSummary').textContent = data.summary;

    const impactList = document.getElementById('modalImpactList');
    impactList.innerHTML = '';
    data.highlights.forEach((point) => {
      const li = document.createElement('li');
      li.textContent = point;
      impactList.appendChild(li);
    });

    const tagsEl = document.getElementById('modalTags');
    tagsEl.innerHTML = '';
    data.tags.forEach((tag) => {
      const span = document.createElement('span');
      span.textContent = tag;
      tagsEl.appendChild(span);
    });

    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modalCloseBtn?.focus();
  }

  function closeProjectModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocusedEl instanceof HTMLElement) {
      lastFocusedEl.focus();
    }
  }

  document.querySelectorAll('.view-case-btn').forEach((btn) => {
    btn.addEventListener('click', () => openProjectModal(btn.dataset.project));
  });

  modalCloseBtn?.addEventListener('click', closeProjectModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeProjectModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeProjectModal();
      closeMobileDrawer();
    }
  });

  // =========================================================================
  // 8. Toast, Copy Contact & Working WhatsApp / Email Form + Send Animation
  // =========================================================================
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3200);
  }

  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy;
      const label = btn.dataset.label || 'Contact';
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        showToast(`${label} copied: ${value}`);
      } catch {
        showToast(`${label}: ${value}`);
      }
    });
  });

  let selectedChannel = 'whatsapp';
  const viaPills = document.querySelectorAll('.via-pill');
  const submitBtn = document.getElementById('submitBtn');
  const submitText = submitBtn?.querySelector('.submit-text');

  viaPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      selectedChannel = pill.dataset.via === 'email' ? 'email' : 'whatsapp';
      viaPills.forEach((p) => {
        const active = p === pill;
        p.classList.toggle('active', active);
        p.setAttribute('aria-pressed', String(active));
      });
      if (submitText) {
        submitText.textContent = selectedChannel === 'whatsapp' ? 'Send via WhatsApp' : 'Send via Email App';
      }
    });
  });

  const contactForm = document.getElementById('contactForm');
  const sendSuccess = document.getElementById('sendSuccess');
  const successTitle = document.getElementById('successTitle');
  const successDesc = document.getElementById('successDesc');
  const successLaunchLink = document.getElementById('successLaunchLink');
  const resetFormBtn = document.getElementById('resetFormBtn');

  function replaySuccessAnimation() {
    if (!sendSuccess) return;
    sendSuccess.hidden = true;
    void sendSuccess.offsetWidth;
    sendSuccess.hidden = false;
  }

  contactForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('nameInput').value.trim();
    const contact = document.getElementById('emailInput').value.trim();
    const message = document.getElementById('messageInput').value.trim();

    if (!name || !contact || !message) {
      showToast('Please enter your name, contact info, and message.');
      return;
    }

    submitBtn?.classList.add('is-sending');

    const fullText = `Hi Bhanu,\n\nName: ${name}\nContact: ${contact}\n\nMessage:\n${message}`;
    const targetUrl =
      selectedChannel === 'whatsapp'
        ? `https://wa.me/919347651374?text=${encodeURIComponent(fullText)}`
        : `mailto:shigullabhanu18@gmail.com?subject=${encodeURIComponent(`Portfolio Inquiry from ${name}`)}&body=${encodeURIComponent(fullText)}`;

    setTimeout(() => {
      submitBtn?.classList.remove('is-sending');
      if (successTitle && successDesc && successLaunchLink) {
        successTitle.textContent = 'Message Dispatched!';
        successDesc.textContent =
          selectedChannel === 'whatsapp'
            ? 'Opening WhatsApp (+91 9347651374) with your message ready.'
            : 'Opening your email app addressed to shigullabhanu18@gmail.com.';
        successLaunchLink.setAttribute('href', targetUrl);
        successLaunchLink.textContent = selectedChannel === 'whatsapp' ? 'Open WhatsApp' : 'Open Email App';
        if (selectedChannel === 'whatsapp') {
          successLaunchLink.setAttribute('target', '_blank');
          successLaunchLink.setAttribute('rel', 'noopener noreferrer');
        } else {
          successLaunchLink.removeAttribute('target');
          successLaunchLink.removeAttribute('rel');
        }
        replaySuccessAnimation();
      }

      if (selectedChannel === 'whatsapp') {
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
      } else {
        window.location.href = targetUrl;
      }

      contactForm.reset();
      showToast(`Launching ${selectedChannel === 'whatsapp' ? 'WhatsApp' : 'Email'}...`);
    }, 480);
  });

  resetFormBtn?.addEventListener('click', () => {
    if (sendSuccess) sendSuccess.hidden = true;
  });
})();
