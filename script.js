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
      toggleAiPanel(false);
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

  // =========================================================================
  // 9. Context-Aware AI Portfolio Assistant (Streaming + General + Profile)
  // =========================================================================
  const aiBotToggle = document.getElementById('aiBotToggle');
  const aiBotPanel = document.getElementById('aiBotPanel');
  const aiCloseBtn = document.getElementById('aiCloseBtn');
  const aiClearBtn = document.getElementById('aiClearBtn');
  const aiMessages = document.getElementById('aiMessages');
  const aiForm = document.getElementById('aiForm');
  const aiInput = document.getElementById('aiInput');
  const aiStatusText = document.getElementById('aiStatusText');
  const aiVoiceToggle = document.getElementById('aiVoiceToggle');
  const aiMicBtn = document.getElementById('aiMicBtn');
  const aiQuickChips = document.querySelectorAll('.ai-chip');

  let aiInitialized = false;
  let isStreaming = false;
  let lastTopic = null;
  let autoSpeak = false;
  let activeListenBtn = null;
  const speechSupported = 'speechSynthesis' in window;

  if (!speechSupported && aiVoiceToggle) {
    aiVoiceToggle.style.display = 'none';
  }

  function stripMarkdownForSpeech(markdownText) {
    return markdownText
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/^\s*[-•*]\s+/gm, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stopSpeaking() {
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    if (activeListenBtn) {
      activeListenBtn.classList.remove('is-speaking');
      activeListenBtn.textContent = 'Listen';
      activeListenBtn = null;
    }
    if (aiStatusText && !isStreaming) {
      aiStatusText.textContent = 'Online · Ask anything';
    }
  }

  function speakText(markdownText, triggerBtn = null) {
    if (!speechSupported) return;
    if (triggerBtn && triggerBtn === activeListenBtn) {
      stopSpeaking();
      return;
    }

    stopSpeaking();
    const spoken = stripMarkdownForSpeech(markdownText);
    if (!spoken) return;

    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.rate = 1.02;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => /natural|online|google/i.test(v.name) && /^en/i.test(v.lang)) ||
      voices.find((v) => /en-IN/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang));
    if (preferred) utterance.voice = preferred;

    if (triggerBtn) {
      activeListenBtn = triggerBtn;
      triggerBtn.classList.add('is-speaking');
      triggerBtn.textContent = 'Stop';
    }

    utterance.onstart = () => {
      if (aiStatusText && !isStreaming) aiStatusText.textContent = 'Speaking...';
    };
    utterance.onend = () => {
      if (activeListenBtn) {
        activeListenBtn.classList.remove('is-speaking');
        activeListenBtn.textContent = 'Listen';
        activeListenBtn = null;
      }
      if (aiStatusText && !isStreaming) aiStatusText.textContent = 'Online · Ask anything';
    };
    utterance.onerror = () => {
      stopSpeaking();
    };

    window.speechSynthesis.speak(utterance);
  }

  aiVoiceToggle?.addEventListener('click', () => {
    if (!speechSupported) {
      showToast('Voice playback is not supported in this browser.');
      return;
    }
    autoSpeak = !autoSpeak;
    aiVoiceToggle.classList.toggle('is-on', autoSpeak);
    aiVoiceToggle.setAttribute('aria-pressed', String(autoSpeak));
    if (!autoSpeak) {
      stopSpeaking();
      showToast('Auto-speak off');
    } else {
      showToast('Auto-speak on');
    }
  });

  // Safe inline markdown renderer (**bold** and `code`)
  function renderFormattedLine(container, text) {
    const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
    let lastIndex = 0;
    let match;
    while ((match = tokenRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        container.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }
      const token = match[0];
      if (token.startsWith('**')) {
        const strong = document.createElement('strong');
        strong.textContent = token.slice(2, -2);
        container.appendChild(strong);
      } else {
        const code = document.createElement('code');
        code.textContent = token.slice(1, -1);
        container.appendChild(code);
      }
      lastIndex = tokenRegex.lastIndex;
    }
    if (lastIndex < text.length) {
      container.appendChild(document.createTextNode(text.slice(lastIndex)));
    }
  }

  function renderRichContent(bodyEl, markdownText) {
    bodyEl.innerHTML = '';
    const blocks = markdownText.split(/\n\n+/);
    blocks.forEach((block) => {
      const lines = block.split('\n').filter((l) => l.trim().length > 0);
      const isList = lines.length > 0 && lines.every((l) => /^[-•*]\s+/.test(l.trim()));
      if (isList) {
        const ul = document.createElement('ul');
        lines.forEach((line) => {
          const li = document.createElement('li');
          renderFormattedLine(li, line.trim().replace(/^[-•*]\s+/, ''));
          ul.appendChild(li);
        });
        bodyEl.appendChild(ul);
      } else {
        const p = document.createElement('p');
        renderFormattedLine(p, lines.join(' '));
        bodyEl.appendChild(p);
      }
    });
  }

  function appendUserBubble(text) {
    if (!aiMessages) return;
    const bubble = document.createElement('div');
    bubble.className = 'ai-msg ai-msg-user';
    bubble.textContent = text;
    aiMessages.appendChild(bubble);
    aiMessages.scrollTop = aiMessages.scrollHeight;
  }

  function appendActionButtons(bubble, actions, rawText = '') {
    const hasActions = actions && actions.length > 0;
    if (!hasActions && (!speechSupported || !rawText)) return;

    const row = document.createElement('div');
    row.className = 'ai-msg-actions';

    if (speechSupported && rawText) {
      const listenBtn = document.createElement('button');
      listenBtn.type = 'button';
      listenBtn.className = 'ai-listen-btn';
      listenBtn.textContent = 'Listen';
      listenBtn.addEventListener('click', () => speakText(rawText, listenBtn));
      row.appendChild(listenBtn);
    }

    if (hasActions) {
      actions.forEach((act) => {
        if (act.href) {
          const a = document.createElement('a');
          a.className = 'ai-msg-link';
          a.href = act.href;
          a.textContent = act.label;
          if (act.external) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
          }
          row.appendChild(a);
        } else if (act.sectionId) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'ai-msg-link';
          b.textContent = act.label;
          b.addEventListener('click', () => {
            stopStoryPlayback();
            document.getElementById(act.sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
          row.appendChild(b);
        }
      });
    }
    bubble.appendChild(row);
  }

  function streamBotReply(fullText, actions = [], instant = false) {
    if (!aiMessages) return;
    const bubble = document.createElement('div');
    bubble.className = 'ai-msg ai-msg-bot';
    const bodyEl = document.createElement('div');
    bodyEl.className = 'ai-msg-body';
    bubble.appendChild(bodyEl);
    aiMessages.appendChild(bubble);

    if (instant) {
      renderRichContent(bodyEl, fullText);
      appendActionButtons(bubble, actions, fullText);
      aiMessages.scrollTop = aiMessages.scrollHeight;
      return;
    }

    isStreaming = true;
    if (aiStatusText) aiStatusText.textContent = 'Thinking...';

    const dots = document.createElement('div');
    dots.className = 'ai-typing-dots';
    dots.innerHTML = '<span></span><span></span><span></span>';
    bodyEl.appendChild(dots);
    aiMessages.scrollTop = aiMessages.scrollHeight;

    setTimeout(() => {
      if (aiStatusText) aiStatusText.textContent = 'Replying...';
      const tokens = fullText.split(/(\s+)/);
      let cursor = 0;
      let built = '';

      const step = () => {
        const chunk = Math.min(3, tokens.length - cursor);
        for (let i = 0; i < chunk; i++) {
          built += tokens[cursor++];
        }
        renderRichContent(bodyEl, built);
        aiMessages.scrollTop = aiMessages.scrollHeight;

        if (cursor < tokens.length) {
          setTimeout(step, 24);
        } else {
          appendActionButtons(bubble, actions, fullText);
          aiMessages.scrollTop = aiMessages.scrollHeight;
          isStreaming = false;
          if (aiStatusText) aiStatusText.textContent = 'Online · Ask anything';
          if (autoSpeak) {
            const listenBtn = bubble.querySelector('.ai-listen-btn');
            speakText(fullText, listenBtn);
          }
        }
      };

      step();
    }, 340);
  }

  // Safe arithmetic helper for general utility math questions (no eval)
  function trySolveMath(query) {
    const clean = query.toLowerCase().replace(/what is|calculate|solve|=|\?/g, '').trim();
    const match = clean.match(/^(-?\d+(?:\.\d+)?)\s*([+\-*/%x])\s*(-?\d+(?:\.\d+)?)$/);
    if (!match) return null;
    const a = parseFloat(match[1]);
    const op = match[2];
    const b = parseFloat(match[3]);
    let res;
    if (op === '+') res = a + b;
    else if (op === '-') res = a - b;
    else if (op === '*' || op === 'x') res = a * b;
    else if (op === '/') res = b !== 0 ? a / b : 'undefined (division by zero)';
    else if (op === '%') res = b !== 0 ? a % b : 'undefined';
    return `Here is the calculation:\n\n- \`${a} ${op} ${b} = ${typeof res === 'number' ? Number(res.toFixed(6)) : res}\``;
  }

  function buildAiReply(rawQuery) {
    const q = rawQuery.trim();
    const ql = q.toLowerCase();

    // 1. Safe Math Calculation
    const mathAnswer = trySolveMath(q);
    if (mathAnswer) {
      return { text: mathAnswer, actions: [] };
    }

    // 2. Time / Date Questions
    if (/\b(time|date|today|day is it)\b/.test(ql) && !/full.?time|part.?time|time management/.test(ql)) {
      const now = new Date();
      const istTime = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        dateStyle: 'full',
        timeStyle: 'short',
      }).format(now);
      return {
        text: `The current time in Hyderabad, India (IST) is **${istTime}**.`,
        actions: [],
      };
    }

    // 3. Follow-up Context Resolution ("tell me more", "what tech", "first one", "stack")
    if (lastTopic && /^(more|tell me more|details|what tech|tech stack|how|explain|elaborate|why|and\?)/.test(ql)) {
      if (lastTopic === 'experience') {
        return {
          text: 'At **Brilliant Technologies (Mar 2026 – Present)**, Bhanu works full-time in an Agile environment:\n\n- **CRM Customization:** Lead pipelines, customer lifecycle stages, and validation rules.\n- **HRMS Modules:** Employee onboarding, Leave workflows, Attendance, and Payroll.\n- **Core Tech:** Python server scripts, Frappe automated workflows, JavaScript client hooks, and MySQL.',
          actions: [{ label: 'Jump to Experience', sectionId: 'experience' }],
        };
      }
      if (lastTopic === 'projects') {
        return {
          text: 'Here is a deeper look at two standout projects:\n\n- **Enterprise CRM & HRMS (ERPNext / Frappe):** Automated approval flows and custom DocType logic using `Python`, `JavaScript`, and `MySQL`.\n- **Customer Loan Prediction (ML):** Led a 3-member team for 4 months using `Logistic Regression`, `Pandas`, and `NumPy` to score loan risk.',
          actions: [{ label: 'View Projects', sectionId: 'projects' }],
        };
      }
    }

    // 4. Recruiter / Summary / Hiring / Why Hire Bhanu
    if (/recruiter|summar|why hire|strength|about bhanu|who is bhanu|profile|overview|introduce/.test(ql)) {
      lastTopic = 'experience';
      return {
        text: 'I am **Bhanu Shigulla’s Personal AI Assistant**. Here is a quick executive summary:\n\n- **Current Role:** Full-Time **Junior Python Developer** at **Brilliant Technologies, Hyderabad** (`Mar 2026 – Present`).\n- **Core Focus:** Production **ERPNext (Frappe) CRM & HRMS** workflows, Python/Django backends, and MySQL.\n- **Education:** **B.Tech CSE (Data Science)**, 2025 (CGPA `7.2`), backed by ML & Data Analytics projects.',
        actions: [
          { label: 'View Experience', sectionId: 'experience' },
          { label: 'Contact Bhanu', sectionId: 'contact' },
        ],
      };
    }

    // 5. Experience / Full-Time / Brilliant Technologies
    if (/experience|full.?time|brilliant|current role|job|career|company|working/.test(ql)) {
      lastTopic = 'experience';
      return {
        text: 'Bhanu works **full-time** as a **Junior Python Developer** at **Brilliant Technologies, Hyderabad** (`Mar 2026 – Present`).\n\n- Customizes production **ERPNext (Frappe) CRM & HRMS** modules (Lead pipelines, Employee, Leave, Attendance, Payroll).\n- Writes Python server logic, JavaScript client scripts, and optimized MySQL queries in Agile sprints.',
        actions: [{ label: 'Go to Experience', sectionId: 'experience' }],
      };
    }

    // 6. General Tech Concept + Bhanu Connection (Frappe, ERPNext, Python, Django, SQL, ML, EDA, Agile, OOPS, MVC)
    if (/what is (erpnext|frappe)|explain (erpnext|frappe)|about (erpnext|frappe)/.test(ql)) {
      lastTopic = 'experience';
      return {
        text: '**Frappe** is a full-stack Python & JavaScript metadata-driven web framework, and **ERPNext** is the open-source enterprise ERP built on top of it.\n\nBhanu uses both daily at **Brilliant Technologies** to customize **CRM** pipelines, **HRMS** modules (Employee, Leave, Attendance, Payroll), and automated server/client workflows backed by MySQL.',
        actions: [{ label: 'See ERPNext Work', sectionId: 'projects' }],
      };
    }

    if (/what is (python|django|sql|mysql|pandas|numpy|matplotlib|logistic regression|machine learning|\bml\b|\beda\b|\boops\b|\bmvc\b|\bsdlc\b|agile|\bapi\b|rest)/.test(ql)) {
      if (/django/.test(ql)) {
        return {
          text: '**Django** is a high-level Python web framework following the MVT/MVC architecture for rapid, secure backend development with an ORM, routing, and admin interface. Bhanu uses Python & Django alongside MySQL for structured backend systems.',
          actions: [{ label: 'View Skills', sectionId: 'skills' }],
        };
      }
      if (/logistic regression|machine learning|\bml\b/.test(ql)) {
        lastTopic = 'projects';
        return {
          text: '**Logistic Regression** is a supervised machine learning classification algorithm used to predict binary or categorical probabilities (like loan approval vs. risk).\n\nBhanu led a 3-member team for 4 months building a **Customer Loan Prediction** model with Logistic Regression, Pandas, and NumPy.',
          actions: [{ label: 'View ML Project', sectionId: 'projects' }],
        };
      }
      if (/\beda\b|pandas|numpy|matplotlib/.test(ql)) {
        lastTopic = 'projects';
        return {
          text: '**Exploratory Data Analysis (EDA)** is the process of cleaning, profiling, and visualizing datasets to uncover patterns and anomalies before modeling.\n\nBhanu applies `Pandas`, `NumPy`, and `Matplotlib` in Jupyter notebooks for EDA and data reporting.',
          actions: [{ label: 'View EDA Project', sectionId: 'projects' }],
        };
      }
      if (/sql|mysql|dbms/.test(ql)) {
        return {
          text: '**SQL** is the standard language for relational databases, and **MySQL** is a widely used RDBMS for structured storage, joins, and transactions. Bhanu uses MySQL across ERPNext backends and his **Student Management System** CRUD app.',
          actions: [{ label: 'View Skills', sectionId: 'skills' }],
        };
      }
      return {
        text: 'Those core engineering concepts (**OOPS**, **MVC**, **DBMS**, **SDLC**, and **Agile**) guide how Bhanu structures maintainable Python code, normalized MySQL schemas, and sprint-based ERPNext deliveries.',
        actions: [{ label: 'View Skills', sectionId: 'skills' }],
      };
    }

    // 7. Specific Projects
    if (/loan|prediction/.test(ql)) {
      lastTopic = 'projects';
      return {
        text: '**Customer Loan Prediction Analysis (ML):**\n\n- Led a **3-member team for 4 months**, owning task delegation and technical troubleshooting.\n- Built a **Logistic Regression** model using `Python`, `Pandas`, and `NumPy` to support risk-aware loan approval decisions.',
        actions: [{ label: 'Open Projects', sectionId: 'projects' }],
      };
    }

    if (/student|crud/.test(ql)) {
      lastTopic = 'projects';
      return {
        text: '**Student Management System:**\n\n- Built a full relational **CRUD** application using `Python` and `MySQL`.\n- Features normalized tables, primary/foreign key integrity, and validated SQL operations.',
        actions: [{ label: 'Open Projects', sectionId: 'projects' }],
      };
    }

    if (/crm|hrms/.test(ql)) {
      lastTopic = 'projects';
      return {
        text: '**Enterprise CRM & HRMS Suite (ERPNext / Frappe):**\n\n- Customized **CRM** lead & opportunity pipelines.\n- Implemented **HRMS** modules (Employee, Leave, Attendance, Payroll) with automated Frappe approval workflows, JavaScript hooks, and MySQL reporting.',
        actions: [{ label: 'View Projects', sectionId: 'projects' }],
      };
    }

    if (/project|portfolio|built|case study/.test(ql)) {
      lastTopic = 'projects';
      return {
        text: 'Bhanu has delivered 4 key projects:\n\n- **Enterprise CRM & HRMS System** (`ERPNext`, `Frappe`, `Python`, `MySQL`)\n- **Customer Loan Prediction Analysis** (`Logistic Regression`, 3-member Team Lead)\n- **Student Management System** (`Python`, `MySQL` CRUD)\n- **Exploratory Data Analysis (EDA) Suite** (`Pandas`, `NumPy`, `Matplotlib`)',
        actions: [{ label: 'Jump to Projects', sectionId: 'projects' }],
      };
    }

    // 8. Skills
    if (/skill|stack|tech|language|framework|tool/.test(ql)) {
      lastTopic = 'skills';
      return {
        text: 'Bhanu’s technical stack spans four core areas:\n\n- **Languages & Web:** `Python`, `JavaScript`, `Django`, `HTML5`, `CSS3`\n- **ERP Platform:** `ERPNext (CRM & HRMS)`, `Frappe Framework`\n- **Data & SQL:** `MySQL`, `SQL`, `Pandas`, `NumPy`, `Matplotlib`, `MS Excel`\n- **Practices:** `Git`, `GitHub`, `Jupyter`, `OOPS`, `MVC`, `DBMS`, `SDLC`, `Agile`',
        actions: [{ label: 'View Skills Matrix', sectionId: 'skills' }],
      };
    }

    // 9. Education & Certifications
    if (/edu|college|btech|degree|cgpa|gpa|cert|bootcamp|school|ssc|inter/.test(ql)) {
      lastTopic = 'education';
      return {
        text: '**Education & Certifications:**\n\n- **B.Tech CSE (Data Science):** St. Mary’s Engineering College, Hyderabad (`2021–2025`, CGPA `7.2`)\n- **Intermediate (MPC):** Geethanjali Junior College (`8.56 GPA`) & **SSC:** ZPHS Ahmadipur (`9.5 GPA`)\n- **Certifications:** LetsUpgrade Python Bootcamp, LetsUpgrade MySQL Bootcamp, HP Life Data Analytics',
        actions: [{ label: 'View Credentials', sectionId: 'education' }],
      };
    }

    // 10. Contact / Hire / Links
    if (/contact|call|phone|number|whatsapp|email|hire|reach|linkedin|github|relocate|location|hyderabad|telugu|english/.test(ql)) {
      lastTopic = 'contact';
      return {
        text: 'Bhanu is based in **Hyderabad, India** (fluent in **English & Telugu**) and you can reach him directly:\n\n- **Phone / WhatsApp:** `+91 9347651374`\n- **Email:** `shigullabhanu18@gmail.com`\n- **GitHub:** `github.com/bhanushigulla`',
        actions: [
          { label: 'Call Now', href: 'tel:+919347651374' },
          { label: 'WhatsApp', href: 'https://wa.me/919347651374', external: true },
          { label: 'Email', href: 'mailto:shigullabhanu18@gmail.com' },
        ],
      };
    }

    // 11. Conversational Greetings, Identity & Small Talk
    if (/^(hi|hello|hey|hlo|namaste|good morning|good evening|good afternoon)\b/.test(ql)) {
      return {
        text: 'Hello! I am **Bhanu Shigulla’s AI Assistant**. You can ask me about his **full-time Junior Python Developer** work, **ERPNext CRM/HRMS** experience, projects, general Python/SQL/ML concepts, or how to contact him.',
        actions: [
          { label: 'Experience', sectionId: 'experience' },
          { label: 'Projects', sectionId: 'projects' },
        ],
      };
    }

    if (/who (made|built|created) you|what are you|are you (real|ai|bot|human)|how are you/.test(ql)) {
      return {
        text: 'I am **Bhanu Shigulla’s personal portfolio AI Assistant**, built to help visitors, recruiters, and engineers explore Bhanu’s work, verify his technical background, and answer general software/data questions.',
        actions: [{ label: 'About Bhanu', sectionId: 'about' }],
      };
    }

    if (/thank|thanks|bye|goodbye|cool|nice|awesome|great/.test(ql)) {
      return {
        text: 'Glad I could help! If you would like to speak with Bhanu directly about a role or project, feel free to message him on **WhatsApp** or **Email** anytime.',
        actions: [{ label: 'Contact Bhanu', sectionId: 'contact' }],
      };
    }

    // 12. Intelligent Assistant Response for Unrelated / External Questions
    return {
      text: `I am **Bhanu Shigulla’s AI Assistant**. While I don’t have live external web access to look up "${q}", I can help you with:\n\n- **Bhanu’s Engineering Work:** Full-time Junior Python Developer role, ERPNext CRM & HRMS systems, and ML/SQL projects.\n- **Technical Concepts:** Python, Django, Frappe, MySQL, EDA, or quick calculations.\n- **Direct Outreach:** Connecting you directly with Bhanu via WhatsApp or Email.`,
      actions: [
        { label: 'Ask about Bhanu', sectionId: 'about' },
        { label: 'Message on WhatsApp', href: 'https://wa.me/919347651374', external: true },
      ],
    };
  }

  function handleUserQuestion(query) {
    const clean = query.trim();
    if (!clean || isStreaming) return;
    appendUserBubble(clean);
    const reply = buildAiReply(clean);
    streamBotReply(reply.text, reply.actions, false);
  }

  function resetConversation() {
    if (!aiMessages) return;
    stopSpeaking();
    aiMessages.innerHTML = '';
    lastTopic = null;
    const welcome =
      'Hello! I am **Bhanu Shigulla’s AI Assistant**.\n\nAsk me anything about his **full-time Junior Python Developer** role at Brilliant Technologies, **ERPNext (CRM & HRMS)** work, projects, general Python/Data topics, or contact details.';
    streamBotReply(
      welcome,
      [
        { label: 'Experience', sectionId: 'experience' },
        { label: 'Projects', sectionId: 'projects' },
        { label: 'Contact', sectionId: 'contact' },
      ],
      true
    );
  }

  function toggleAiPanel(forceState) {
    if (!aiBotPanel || !aiBotToggle) return;
    const isHidden = aiBotPanel.hidden;
    const open = typeof forceState === 'boolean' ? forceState : isHidden;
    aiBotPanel.hidden = !open;
    aiBotToggle.setAttribute('aria-expanded', String(open));

    if (open) {
      if (!aiInitialized) {
        aiInitialized = true;
        resetConversation();
      }
      setTimeout(() => aiInput?.focus(), 80);
    } else {
      stopSpeaking();
    }
  }

  aiBotToggle?.addEventListener('click', () => toggleAiPanel());
  aiCloseBtn?.addEventListener('click', () => toggleAiPanel(false));
  aiClearBtn?.addEventListener('click', () => {
    if (!isStreaming) resetConversation();
  });

  aiForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!aiInput || isStreaming) return;
    const q = aiInput.value;
    if (!q.trim()) return;
    aiInput.value = '';
    handleUserQuestion(q);
  });

  aiQuickChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      if (!isStreaming) {
        handleUserQuestion(chip.dataset.q || chip.textContent || '');
      }
    });
  });

  // Voice Input via Web SpeechRecognition
  const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRecognitionCtor && aiMicBtn) {
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    let listening = false;

    aiMicBtn.addEventListener('click', () => {
      if (isStreaming) return;
      if (listening) {
        recognition.stop();
        return;
      }
      stopSpeaking();
      try {
        recognition.start();
        listening = true;
        aiMicBtn.classList.add('is-listening');
        if (aiStatusText) aiStatusText.textContent = 'Listening...';
      } catch {
        listening = false;
      }
    });

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        handleUserQuestion(transcript);
      }
    };

    recognition.onend = () => {
      listening = false;
      aiMicBtn.classList.remove('is-listening');
      if (aiStatusText && !isStreaming) {
        aiStatusText.textContent = 'Online · Ask anything';
      }
    };

    recognition.onerror = () => {
      listening = false;
      aiMicBtn.classList.remove('is-listening');
      if (aiStatusText && !isStreaming) {
        aiStatusText.textContent = 'Online · Ask anything';
      }
      showToast('Could not capture voice. Please allow microphone access.');
    };
  } else if (aiMicBtn) {
    aiMicBtn.style.display = 'none';
  }
})();
