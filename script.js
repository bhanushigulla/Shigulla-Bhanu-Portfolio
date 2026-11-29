(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // =========================================================================
  // 1. Automatic 3D Presentation Playback on Open + Header Play/Pause Button
  // =========================================================================
  const chapterIds = ['hero', 'about', 'experience', 'projects', 'skills', 'education', 'contact'];
  const storyPlayBtn = document.getElementById('storyPlayBtn');
  let storyTimer = null;
  let initialDelayTimer = null;
  let isStoryPlaying = false;
  let currentChapterIndex = 0;

  function stopStoryPlayback() {
    clearTimeout(initialDelayTimer);
    clearInterval(storyTimer);
    storyTimer = null;
    isStoryPlaying = false;
    storyPlayBtn?.classList.remove('is-playing');
    storyPlayBtn?.setAttribute('aria-pressed', 'false');
  }

  function animateSectionFocus(sectionEl) {
    if (!sectionEl || prefersReducedMotion) return;
    const items = sectionEl.querySelectorAll('.reveal-3d');
    items.forEach((el, idx) => {
      el.classList.remove('visible');
      void el.offsetWidth;
      setTimeout(() => el.classList.add('visible'), Math.min(idx * 90, 270));
    });
  }

  function startStoryPlayback(restartFromTop = false) {
    if (prefersReducedMotion) return;
    clearTimeout(initialDelayTimer);
    clearInterval(storyTimer);

    if (restartFromTop) {
      currentChapterIndex = 0;
      const heroEl = document.getElementById('hero');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      animateSectionFocus(heroEl);
    }

    isStoryPlaying = true;
    storyPlayBtn?.classList.add('is-playing');
    storyPlayBtn?.setAttribute('aria-pressed', 'true');

    storyTimer = setInterval(() => {
      if (!isStoryPlaying) return;
      currentChapterIndex += 1;
      if (currentChapterIndex >= chapterIds.length) {
        stopStoryPlayback();
        return;
      }
      const targetEl = document.getElementById(chapterIds[currentChapterIndex]);
      targetEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      animateSectionFocus(targetEl);
    }, 2800);
  }

  // Automatically start smooth 3D tour shortly after opening (no blocking overlay/bar)
  if (!prefersReducedMotion) {
    initialDelayTimer = setTimeout(() => {
      if (window.scrollY < 40) {
        startStoryPlayback(false);
      }
    }, 1500);
  }

  storyPlayBtn?.addEventListener('click', () => {
    if (isStoryPlaying) {
      stopStoryPlayback();
      showToast('Auto-tour paused');
    } else {
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 120;
      startStoryPlayback(atBottom);
      showToast('Playing 3D section tour');
    }
  });

  ['wheel', 'touchstart', 'keydown'].forEach((evt) => {
    window.addEventListener(
      evt,
      () => {
        if (isStoryPlaying) stopStoryPlayback();
      },
      { passive: true }
    );
  });

  // =========================================================================
  // 2. Expandable Color Studio Selector + Matching Background Hue Control
  // =========================================================================
  const root = document.documentElement;
  const colorMenuBtn = document.getElementById('colorMenuBtn');
  const colorPopover = document.getElementById('colorPopover');
  const colorStudioWrap = document.getElementById('colorStudioWrap');
  const activePaletteName = document.getElementById('activePaletteName');
  const paletteOptions = document.querySelectorAll('.palette-option');
  const customHighlightPicker = document.getElementById('customHighlightPicker');
  const customHexLabel = document.getElementById('customHexLabel');

  const PALETTE_META = {
    'cobalt-lime': { name: 'Cobalt & Lime', highlight: '#D4FF24' },
    'electric-cobalt': { name: 'Electric Cobalt', highlight: '#60A5FA' },
    'acid-lime': { name: 'Acid Lime', highlight: '#D4FF24' },
    'crimson-obsidian': { name: 'Crimson Noir', highlight: '#FCA5A5' },
    'emerald-carbon': { name: 'Emerald Matrix', highlight: '#34D399' },
    'royal-lime': { name: 'Royal Indigo', highlight: '#D4FF24' },
    'cyber-cyan': { name: 'Cyber Cyan', highlight: '#22D3EE' },
    'amber-titanium': { name: 'Amber Gold', highlight: '#FDE047' },
  };

  function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function clearCustomHighlightOverrides() {
    root.style.removeProperty('--highlight');
    root.style.removeProperty('--highlight-hover');
    root.style.removeProperty('--highlight-tint');
  }

  function applyPalette(palette, announce = false) {
    const safePalette = PALETTE_META[palette] ? palette : 'cobalt-lime';
    clearCustomHighlightOverrides();
    root.setAttribute('data-palette', safePalette);
    localStorage.setItem('portfolio-palette', safePalette);
    localStorage.removeItem('portfolio-custom-highlight');

    paletteOptions.forEach((btn) => {
      const match = btn.dataset.palette === safePalette;
      btn.classList.toggle('active', match);
      btn.setAttribute('aria-pressed', String(match));
    });

    const meta = PALETTE_META[safePalette];
    if (activePaletteName) activePaletteName.textContent = meta.name;
    if (customHighlightPicker) customHighlightPicker.value = meta.highlight;
    if (customHexLabel) customHexLabel.textContent = meta.highlight;
    requestAnimationFrame(sync3DBackgroundColors);

    if (announce) {
      showToast(`Color palette: ${meta.name}`);
    }
  }

  function applyCustomHighlight(hex) {
    const upper = hex.toUpperCase();
    root.style.setProperty('--highlight', hex);
    root.style.setProperty('--highlight-hover', hex);
    root.style.setProperty('--highlight-tint', hexToRgba(hex, 0.16));
    localStorage.setItem('portfolio-custom-highlight', hex);
    if (activePaletteName) activePaletteName.textContent = 'Custom Accent';
    if (customHexLabel) customHexLabel.textContent = upper;
    requestAnimationFrame(sync3DBackgroundColors);
  }

  function toggleColorPopover(forceState) {
    if (!colorPopover || !colorMenuBtn) return;
    const isHidden = colorPopover.hidden;
    const open = typeof forceState === 'boolean' ? forceState : isHidden;
    colorPopover.hidden = !open;
    colorMenuBtn.setAttribute('aria-expanded', String(open));
  }

  const savedPalette = localStorage.getItem('portfolio-palette');
  if (savedPalette && PALETTE_META[savedPalette]) {
    applyPalette(savedPalette, false);
  }
  const savedCustomHex = localStorage.getItem('portfolio-custom-highlight');
  if (savedCustomHex && /^#[0-9a-fA-F]{6}$/.test(savedCustomHex)) {
    applyCustomHighlight(savedCustomHex);
    if (customHighlightPicker) customHighlightPicker.value = savedCustomHex;
  }

  colorMenuBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleColorPopover();
  });

  paletteOptions.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyPalette(btn.dataset.palette, true);
    });
  });

  customHighlightPicker?.addEventListener('input', (e) => {
    applyCustomHighlight(e.target.value);
  });

  document.addEventListener('click', (e) => {
    if (!colorPopover || colorPopover.hidden) return;
    if (e.target instanceof Node && !colorStudioWrap?.contains(e.target)) {
      toggleColorPopover(false);
    }
  });

  // =========================================================================
  // 2B. Real-Time 3D Animated Background Engine (Wave Mesh + Polyhedra + Particles)
  // =========================================================================
  const bgCanvas = document.getElementById('bg3dCanvas');
  let accentRgb = '21, 88, 201';
  let highlightRgb = '212, 255, 36';

  function parseCssColorToRgbTuple(raw) {
    const val = raw.trim();
    if (val.startsWith('#')) {
      const hex = val.slice(1);
      const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
      const r = parseInt(full.slice(0, 2), 16);
      const g = parseInt(full.slice(2, 4), 16);
      const b = parseInt(full.slice(4, 6), 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        return `${r}, ${g}, ${b}`;
      }
    }
    const rgbMatch = val.match(/\d+/g);
    if (rgbMatch && rgbMatch.length >= 3) {
      return `${rgbMatch[0]}, ${rgbMatch[1]}, ${rgbMatch[2]}`;
    }
    return null;
  }

  function sync3DBackgroundColors() {
    const styles = getComputedStyle(document.documentElement);
    const a = parseCssColorToRgbTuple(styles.getPropertyValue('--accent'));
    const h = parseCssColorToRgbTuple(styles.getPropertyValue('--highlight'));
    if (a) accentRgb = a;
    if (h) highlightRgb = h;
  }

  function init3DBackground() {
    if (!bgCanvas) return;
    const ctx = bgCanvas.getContext('2d');
    if (!ctx) return;

    sync3DBackgroundColors();

    let width = 0;
    let height = 0;
    let dpr = 1;
    let camTargetX = 0;
    let camTargetY = 0;
    let camX = 0;
    let camY = 0;
    let time = 0;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      bgCanvas.width = Math.floor(width * dpr);
      bgCanvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    window.addEventListener(
      'mousemove',
      (e) => {
        camTargetX = (e.clientX / Math.max(width, 1) - 0.5) * 90;
        camTargetY = (e.clientY / Math.max(height, 1) - 0.5) * 55;
      },
      { passive: true }
    );

    // 3D Octahedron & Gyroscope Ring Geometries
    const octaVerts = [
      [0, -1, 0],
      [1, 0, 0],
      [0, 0, 1],
      [-1, 0, 0],
      [0, 0, -1],
      [0, 1, 0],
    ];
    const octaEdges = [
      [0, 1], [0, 2], [0, 3], [0, 4],
      [5, 1], [5, 2], [5, 3], [5, 4],
      [1, 2], [2, 3], [3, 4], [4, 1],
    ];

    const ringSegments = 24;
    const ringVerts = Array.from({ length: ringSegments }, (_, i) => {
      const a = (i / ringSegments) * Math.PI * 2;
      return [Math.cos(a), Math.sin(a), 0];
    });

    // 3D Floating Constellation Depth Particles
    const particles = Array.from({ length: 115 }, (_, i) => ({
      x: (Math.random() - 0.5) * 1800,
      y: (Math.random() - 0.5) * 1100,
      z: Math.random() * 1200 + 60,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.35,
      vz: 1.5 + (i % 4) * 0.45,
      size: 1.3 + (i % 3) * 0.75,
      isHighlight: i % 3 === 0,
    }));

    function project(x, y, z) {
      const fov = 560;
      const depth = z + fov;
      if (depth <= 10) return null;
      const scale = fov / depth;
      return {
        x: width * 0.5 + (x - camX) * scale,
        y: height * 0.5 + (y - camY) * scale,
        scale,
        z,
      };
    }

    function rotatePoint(p, rx, ry, rz) {
      let [x, y, z] = p;
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const y1 = y * cosX - z * sinX;
      const z1 = y * sinX + z * cosX;
      y = y1;
      z = z1;

      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const x2 = x * cosY + z * sinY;
      const z2 = -x * sinY + z * cosY;
      x = x2;
      z = z2;

      const cosZ = Math.cos(rz);
      const sinZ = Math.sin(rz);
      return [x * cosZ - y * sinZ, x * sinZ + y * cosZ, z];
    }

    function drawPolyhedron(cx, cy, cz, radius, rx, ry, rz, rgb, alpha) {
      const projected = octaVerts.map((v) => {
        const [vx, vy, vz] = rotatePoint(v, rx, ry, rz);
        return project(cx + vx * radius, cy + vy * radius, cz + vz * radius);
      });

      ctx.strokeStyle = `rgba(${rgb}, ${alpha})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      octaEdges.forEach(([a, b]) => {
        const pa = projected[a];
        const pb = projected[b];
        if (!pa || !pb) return;
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
      });
      ctx.stroke();

      ctx.fillStyle = `rgba(${rgb}, ${Math.min(1, alpha * 1.6)})`;
      projected.forEach((pt) => {
        if (!pt) return;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.5 * pt.scale, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function drawGyroRing(cx, cy, cz, radius, rx, ry, rz, rgb, alpha) {
      const pts = ringVerts.map((v) => {
        const [vx, vy, vz] = rotatePoint(v, rx, ry, rz);
        return project(cx + vx * radius, cy + vy * radius, cz + vz * radius);
      });
      ctx.strokeStyle = `rgba(${rgb}, ${alpha})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        if (!pt) return;
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.closePath();
      ctx.stroke();
    }

    function drawWaveLattice(baseY, invertSign, cols, rows, rgbLine, rgbNode) {
      const spacingX = 115;
      const spacingZ = 95;
      const gridPts = [];

      for (let r = 0; r < rows; r++) {
        const rowArr = [];
        for (let c = 0; c < cols; c++) {
          const wx = (c - (cols - 1) / 2) * spacingX;
          const wz = r * spacingZ + 110;
          const wave =
            Math.sin(c * 0.48 + time * 1.35) * 34 +
            Math.cos(r * 0.55 + time * 1.05 + window.scrollY * 0.004) * 28;
          const wy = baseY + invertSign * (wave + r * 14);
          rowArr.push(project(wx, wy, wz));
        }
        gridPts.push(rowArr);
      }

      for (let r = 0; r < rows; r++) {
        const depthFade = 1 - r / rows;
        ctx.strokeStyle = `rgba(${rgbLine}, ${(0.3 * depthFade).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let c = 0; c < cols; c++) {
          const p = gridPts[r][c];
          if (!p) continue;
          if (c > 0 && gridPts[r][c - 1]) {
            ctx.moveTo(gridPts[r][c - 1].x, gridPts[r][c - 1].y);
            ctx.lineTo(p.x, p.y);
          }
          if (r > 0 && gridPts[r - 1][c]) {
            ctx.moveTo(gridPts[r - 1][c].x, gridPts[r - 1][c].y);
            ctx.lineTo(p.x, p.y);
          }
        }
        ctx.stroke();

        for (let c = 0; c < cols; c++) {
          const p = gridPts[r][c];
          if (!p) continue;
          const isPulseNode = (r + c + Math.floor(time * 2)) % 6 === 0;
          ctx.fillStyle = isPulseNode
            ? `rgba(${rgbNode}, ${(0.72 * depthFade).toFixed(3)})`
            : `rgba(${rgbLine}, ${(0.45 * depthFade).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, (isPulseNode ? 2.4 : 1.4) * p.scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function renderFrame() {
      ctx.clearRect(0, 0, width, height);

      camX += (camTargetX - camX) * 0.06;
      camY += (camTargetY - camY) * 0.06;
      const scrollBoost = window.scrollY * 0.3;

      // 1. Dual 3D Perspective Wave Lattices (Horizon Floor + Ceiling Echo)
      drawWaveLattice(220, 1, 18, 9, accentRgb, highlightRgb);
      drawWaveLattice(-265, -1, 16, 6, accentRgb, highlightRgb);

      // 2. Orbiting 3D Wireframe Polyhedra & Gyroscope Rings
      const leftX = -width * 0.32 + Math.sin(time * 0.5) * 42;
      const leftY = -110 + Math.cos(time * 0.7) * 38;
      drawPolyhedron(leftX, leftY, 320, 115, time * 0.5 + scrollBoost * 0.002, time * 0.72, time * 0.25, accentRgb, 0.44);
      drawGyroRing(leftX, leftY, 320, 145, time * 0.65, -time * 0.4, time * 0.3, highlightRgb, 0.28);

      const rightX = width * 0.34 + Math.cos(time * 0.45) * 40;
      const rightY = 95 + Math.sin(time * 0.65) * 35;
      drawPolyhedron(rightX, rightY, 380, 96, -time * 0.42, time * 0.6 + scrollBoost * 0.002, -time * 0.3, highlightRgb, 0.36);
      drawGyroRing(rightX, rightY, 380, 128, -time * 0.5, time * 0.55, 0.4, accentRgb, 0.36);

      // 3. Drifting 3D Constellation Particles + Dynamic Proximity Links
      const projectedParticles = [];
      particles.forEach((pt) => {
        if (!prefersReducedMotion) {
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.z -= pt.vz;
          if (pt.z < 40) {
            pt.z = 1260;
            pt.x = (Math.random() - 0.5) * 1800;
            pt.y = (Math.random() - 0.5) * 1100;
          }
        }
        const proj = project(pt.x, pt.y, pt.z);
        if (!proj) return;
        projectedParticles.push({ proj, pt });

        const alpha = Math.min(0.88, (1 - pt.z / 1300) * 0.85);
        ctx.fillStyle = pt.isHighlight
          ? `rgba(${highlightRgb}, ${alpha.toFixed(3)})`
          : `rgba(${accentRgb}, ${(alpha * 0.9).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, Math.max(1, pt.size * proj.scale), 0, Math.PI * 2);
        ctx.fill();
      });

      // Connect nearby 3D particles in screen/depth space for living neural mesh
      ctx.lineWidth = 0.8;
      for (let i = 0; i < projectedParticles.length; i++) {
        const a = projectedParticles[i];
        for (let j = i + 1; j < projectedParticles.length; j++) {
          const b = projectedParticles[j];
          const dx = a.proj.x - b.proj.x;
          const dy = a.proj.y - b.proj.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 13500 && Math.abs(a.proj.z - b.proj.z) < 280) {
            const linkAlpha = (1 - distSq / 13500) * 0.24;
            ctx.strokeStyle = (a.pt.isHighlight || b.pt.isHighlight)
              ? `rgba(${highlightRgb}, ${linkAlpha.toFixed(3)})`
              : `rgba(${accentRgb}, ${linkAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.proj.x, a.proj.y);
            ctx.lineTo(b.proj.x, b.proj.y);
            ctx.stroke();
          }
        }
      }

      if (!prefersReducedMotion) {
        time += 0.022;
        requestAnimationFrame(renderFrame);
      }
    }

    renderFrame();
  }

  init3DBackground();

  // =========================================================================
  // 3. Precision Cursor & 3D Interactive Tilt (Framed Portrait + Cards)
  // =========================================================================
  if (isFinePointer && !prefersReducedMotion) {
    const cursorDot = document.getElementById('cursorDot');
    const cursorRing = document.getElementById('cursorRing');

    if (cursorDot && cursorRing) {
      document.body.classList.add('has-custom-cursor');

      let mouseX = -100;
      let mouseY = -100;
      let ringX = -100;
      let ringY = -100;

      const interactiveSelector = 'a, button, input, textarea, .channel-card, .project-card';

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
        ringX += (mouseX - ringX) * 0.22;
        ringY += (mouseY - ringY) * 0.22;
        cursorRing.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
        requestAnimationFrame(animateRing);
      };

      requestAnimationFrame(animateRing);
    }

    document.querySelectorAll('[data-tilt]').forEach((card) => {
      const isHero = card.classList.contains('portrait-card-3d');
      const maxTilt = isHero ? 8.5 : 4.5;
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = 0.5 - (e.clientY - rect.top) / rect.height;
        card.style.transform = `perspective(1100px) rotateX(${(y * maxTilt * 2).toFixed(2)}deg) rotateY(${(x * maxTilt * 2).toFixed(2)}deg) translateZ(8px)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  // =========================================================================
  // 4. 3D Scroll Reveals, Background Image Parallax & Active Nav Highlight
  // =========================================================================
  const bgImageLayer = document.getElementById('bgImageLayer');
  const chapterSections = document.querySelectorAll('main section[id]');
  const navLinks = document.querySelectorAll('.nav-link');

  window.addEventListener(
    'scroll',
    () => {
      if (bgImageLayer && !prefersReducedMotion) {
        const shift = Math.min(48, window.scrollY * 0.03);
        bgImageLayer.style.setProperty('--bg-parallax', `-${shift.toFixed(1)}px`);
      }
    },
    { passive: true }
  );

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 }
  );

  document.querySelectorAll('.reveal-3d').forEach((el, index) => {
    el.style.transitionDelay = `${Math.min((index % 4) * 55, 165)}ms`;
    revealObserver.observe(el);
  });

  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.getAttribute('id');
        const idx = chapterIds.indexOf(id || 'hero');
        if (idx !== -1 && !isStoryPlaying) {
          currentChapterIndex = idx;
        }
        navLinks.forEach((link) => {
          link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
        });
      });
    },
    { rootMargin: '-35% 0px -45% 0px' }
  );

  chapterSections.forEach((sec) => navObserver.observe(sec));

  navLinks.forEach((link) => {
    link.addEventListener('click', () => stopStoryPlayback());
  });

  // =========================================================================
  // 5. Live IST Clock & Dynamic Footer Year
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
  // 6. Mobile Navigation Drawer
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
    link.addEventListener('click', () => {
      stopStoryPlayback();
      closeMobileDrawer();
    });
  });

  document.addEventListener('click', (e) => {
    if (!mobileDrawer?.classList.contains('open')) return;
    const target = e.target;
    if (target instanceof Node && !mobileDrawer.contains(target) && !mobileMenuBtn?.contains(target)) {
      closeMobileDrawer();
    }
  });

  // =========================================================================
  // 7. Project Filtering & Detailed Case Study Modal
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

  const PROJECT_DETAILS = {
    hrms: {
      category: 'ERPNext / Frappe • Enterprise',
      title: 'Enterprise CRM & HRMS System',
      summary:
        'Production ERPNext (Frappe) customization unifying customer relationship pipelines and internal HR operations at Brilliant Technologies.',
      challenge:
        'Organizations needed tailored CRM lead tracking and structured HRMS workflows covering Employee records, Leave approvals, Attendance, and Payroll without manual spreadsheet coordination.',
      solution:
        'Configured and extended ERPNext CRM and HRMS modules using Python server scripts, Frappe automated workflows, JavaScript client hooks, and MySQL queries.',
      highlights: [
        'Customized CRM lead and opportunity tracking stages aligned with business processes.',
        'Delivered and maintained Employee, Leave, Attendance, and Payroll HRMS modules.',
        'Built automated approval flows and validation scripts in Frappe with Agile testing.',
      ],
      tags: ['Python', 'Frappe', 'ERPNext', 'CRM', 'HRMS', 'JavaScript', 'MySQL'],
    },
    loan: {
      category: 'Machine Learning • Team Lead',
      title: 'Customer Loan Prediction Analysis',
      summary:
        'Supervised classification system built with Logistic Regression to assess applicant risk and support data-driven loan approval decisions.',
      challenge:
        'Manual loan eligibility reviews were inconsistent and slow, requiring a reliable predictive model and coordinated 3-member team execution over 4 months.',
      solution:
        'Led a 3-member team—assigning deliverables, preprocessing historical applicant datasets, training a Logistic Regression classifier, and reviewing accuracy metrics.',
      highlights: [
        'Managed task planning, technical troubleshooting, and model accuracy evaluation over 4 months.',
        'Implemented feature cleaning and Logistic Regression risk scoring in Python.',
        'Presented predictive outcomes in a structured report supporting loan approval decisions.',
      ],
      tags: ['Python', 'Logistic Regression', 'Pandas', 'NumPy', 'Team Lead'],
    },
    student: {
      category: 'Python & MySQL • Backend',
      title: 'Student Management System',
      summary:
        'Relational CRUD backend application engineered in Python and MySQL for accurate management of student records and academic data.',
      challenge:
        'Tracking student admissions, profile changes, and course details manually led to duplicate records and lookup delays.',
      solution:
        'Designed a normalized MySQL schema and connected modular Python CRUD workflows with parameterized SQL queries and input validation.',
      highlights: [
        'Built structured Create, Read, Update, and Delete flows in Python.',
        'Enforced relational integrity in MySQL using primary and foreign key constraints.',
        'Simplified record search and updates through clean SQL query design.',
      ],
      tags: ['Python', 'MySQL', 'SQL', 'DBMS'],
    },
    eda: {
      category: 'Data Analytics • Jupyter',
      title: 'Exploratory Data Analysis (EDA) Suite',
      summary:
        'Analytical notebooks transforming raw structured datasets into clean summaries and visual insights.',
      challenge:
        'Raw datasets contained missing values, inconsistent formats, and hidden outliers that needed systematic inspection before modeling.',
      solution:
        'Used Pandas and NumPy for data cleaning and statistical profiling, paired with Matplotlib charts inside reproducible Jupyter notebooks.',
      highlights: [
        'Executed missing-value treatment, type normalization, and outlier checks.',
        'Created distribution, comparison, and correlation visualizations in Matplotlib.',
        'Documented repeatable analytical steps and key dataset findings.',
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
    document.getElementById('modalChallenge').textContent = data.challenge;
    document.getElementById('modalSolution').textContent = data.solution;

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
      span.className = 'tag';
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
      toggleColorPopover(false);
    }
  });

  // =========================================================================
  // 8. Toast, Copy Contact & Working WhatsApp / Email Form + 3D Confirmation
  // =========================================================================
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3000);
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
        successTitle.textContent = 'Message prepared';
        successDesc.textContent =
          selectedChannel === 'whatsapp'
            ? 'Opening WhatsApp (+91 9347651374) with your message ready.'
            : 'Opening your email app addressed to shigullabhanu18@gmail.com.';
        successLaunchLink.setAttribute('href', targetUrl);
        successLaunchLink.textContent = selectedChannel === 'whatsapp' ? 'Open WhatsApp' : 'Open email app';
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
      showToast(`Opening ${selectedChannel === 'whatsapp' ? 'WhatsApp' : 'email app'}...`);
    }, 450);
  });

  resetFormBtn?.addEventListener('click', () => {
    if (sendSuccess) sendSuccess.hidden = true;
  });
})();
