(() => {
  const ITEMS = [
    { file: 'cafe.png', src: '/asset/cafe.png', mime: 'image/png', alt: 'Cafe' },
    { file: 'proposal.jpg', src: '/asset/proposal.jpg', mime: 'image/jpeg', alt: 'Proposal' },
    { file: 'wedding.jpg', src: '/asset/wedding.jpg', mime: 'image/jpeg', alt: 'Wedding' },
    { file: 'paris.jpg', src: '/asset/paris.jpg', mime: 'image/jpeg', alt: 'Paris' },
    { file: 'tokyo.jpg', src: '/asset/tokyo.jpg', mime: 'image/jpeg', alt: 'Tokyo' },
    { file: 'rome.jpg', src: '/asset/rome.jpg', mime: 'image/jpeg', alt: 'Rome' },
    { file: 'alps.jpg', src: '/asset/alps.jpg', mime: 'image/jpeg', alt: 'Swiss Alps' },
    { file: 'mexico.jpg', src: '/asset/mexico.jpg', mime: 'image/jpeg', alt: 'Mexico' },
  ];

  const viewerShell = document.getElementById('viewer-shell');
  const gridView = document.getElementById('grid-view');
  const gridContainer = document.getElementById('grid-container');

  const fileNameEl = document.getElementById('file-name');
  const fileMetaEl = document.getElementById('file-meta');
  const fileInfoEl = document.getElementById('file-info');

  const stage = document.getElementById('stage');
  const stageImg = document.getElementById('stage-img');
  const filmstrip = document.getElementById('filmstrip');
  const slideProgress = document.getElementById('slide-progress');
  const slideProgressBar = document.getElementById('slide-progress-bar');

  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const btnPlay = document.getElementById('btn-play');
  const iconPlay = document.getElementById('icon-play');
  const iconPause = document.getElementById('icon-pause');
  const btnCopyImg = document.getElementById('btn-copy-img');
  const btnCopy = document.getElementById('btn-copy');
  const iconCopy = document.getElementById('icon-copy');
  const iconCopied = document.getElementById('icon-copied');
  const btnOpen = document.getElementById('btn-open');
  const btnDownload = document.getElementById('btn-download');
  const btnGrid = document.getElementById('btn-grid');
  const btnCloseGrid = document.getElementById('btn-close-grid');

  const lightbox = document.getElementById('lightbox');
  const lbStage = document.getElementById('lb-stage');
  const lightboxImg = document.getElementById('lightbox-img');
  const lbPrev = document.getElementById('lb-prev');
  const lbNext = document.getElementById('lb-next');
  const lbName = document.getElementById('lb-name');
  const lbZoom = document.getElementById('lb-zoom');
  const lbReset = document.getElementById('lb-reset');
  const lbClose = document.getElementById('lb-close');

  const helpModal = document.getElementById('help-modal');
  const helpClose = document.getElementById('help-close');
  const toastEl = document.getElementById('toast');

  const sizeCache = new Map();
  const glowCache = new Map();
  let current = 0;
  let toastTimer = null;

  // Slideshow state
  const SLIDE_MS = 4500;
  let playing = false;
  let slideRaf = null;
  let slideStart = 0;

  // Lightbox zoom/pan state
  let scale = 1;
  let panX = 0;
  let panY = 0;
  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragOriginX = 0;
  let dragOriginY = 0;

  // Wheel debounce
  let lastWheelTs = 0;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1700);
  }

  function formatBytes(bytes) {
    if (!bytes || Number.isNaN(bytes)) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function preloadNeighbors(idx) {
    [-1, 1].forEach((offset) => {
      const target = ITEMS[(idx + offset + ITEMS.length) % ITEMS.length];
      const img = new Image();
      img.src = target.src;
    });
  }

  function updateAmbientGlow(imgEl, src) {
    if (glowCache.has(src)) {
      document.documentElement.style.setProperty('--glow', glowCache.get(src));
      return;
    }
    try {
      const c = document.createElement('canvas');
      c.width = 16;
      c.height = 16;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(imgEl, 0, 0, 16, 16);
      const data = ctx.getImageData(0, 0, 16, 16).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < data.length; i += 4) {
        const lum = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
        if (lum > 30 && lum < 235) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          n++;
        }
      }
      if (n > 0) {
        const color = `rgba(${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(b / n)}, 0.16)`;
        glowCache.set(src, color);
        document.documentElement.style.setProperty('--glow', color);
      }
    } catch {
      document.documentElement.style.setProperty('--glow', 'rgba(255, 255, 255, 0.04)');
    }
  }

  async function loadSize(item) {
    if (sizeCache.has(item.src)) {
      fileInfoEl.textContent = sizeCache.get(item.src);
      return;
    }
    fileInfoEl.textContent = '';
    try {
      const res = await fetch(item.src, { method: 'HEAD' });
      const len = Number(res.headers.get('content-length') || 0);
      const text = len ? formatBytes(len) : '';
      sizeCache.set(item.src, text);
      if (ITEMS[current].src === item.src) {
        fileInfoEl.textContent = text;
      }
    } catch {
      fileInfoEl.textContent = '';
    }
  }

  function renderFilmstrip() {
    filmstrip.innerHTML = '';
    ITEMS.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `thumb-btn${idx === current ? ' active' : ''}`;
      btn.title = item.file;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(idx === current));
      const img = document.createElement('img');
      img.src = item.src;
      img.alt = item.alt;
      img.loading = 'lazy';
      btn.appendChild(img);
      btn.addEventListener('click', () => {
        stopSlideshow();
        selectIndex(idx);
      });
      filmstrip.appendChild(btn);
    });
  }

  function renderGrid() {
    gridContainer.innerHTML = '';
    ITEMS.forEach((item, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'grid-card';
      card.innerHTML = `
        <div class="grid-card-img-wrap">
          <img src="${item.src}" alt="${item.alt}" loading="lazy" />
        </div>
        <span class="grid-card-name">${item.file}</span>
      `;
      card.addEventListener('click', () => {
        selectIndex(idx);
        setGridMode(false);
      });
      gridContainer.appendChild(card);
    });
  }

  function selectIndex(idx, updateHash = true) {
    current = (idx + ITEMS.length) % ITEMS.length;
    const item = ITEMS[current];

    fileNameEl.textContent = item.file;
    fileMetaEl.textContent = item.mime;
    document.title = `${item.file} · nighty.sex`;

    btnOpen.href = item.src;
    btnDownload.href = item.src;
    btnDownload.setAttribute('download', item.file);

    stageImg.classList.add('is-loading');
    stageImg.alt = item.alt;
    stageImg.src = item.src;

    const thumbs = filmstrip.querySelectorAll('.thumb-btn');
    thumbs.forEach((btn, i) => {
      btn.classList.toggle('active', i === current);
      btn.setAttribute('aria-selected', String(i === current));
    });

    if (updateHash && history.replaceState) {
      history.replaceState(null, '', `#${item.file}`);
    }

    preloadNeighbors(current);
    loadSize(item);

    if (!lightbox.classList.contains('hidden')) {
      syncLightbox();
    }
  }

  // Slideshow controls
  function tickSlideshow(now) {
    if (!playing) return;
    const elapsed = now - slideStart;
    const pct = Math.min(100, (elapsed / SLIDE_MS) * 100);
    slideProgressBar.style.width = `${pct}%`;
    if (elapsed >= SLIDE_MS) {
      selectIndex(current + 1);
      slideStart = performance.now();
    }
    slideRaf = requestAnimationFrame(tickSlideshow);
  }

  function startSlideshow() {
    if (playing) return;
    playing = true;
    btnPlay.classList.add('is-active');
    iconPlay.classList.add('hidden');
    iconPause.classList.remove('hidden');
    slideProgress.classList.add('active');
    slideStart = performance.now();
    slideRaf = requestAnimationFrame(tickSlideshow);
  }

  function stopSlideshow() {
    if (!playing) return;
    playing = false;
    btnPlay.classList.remove('is-active');
    iconPlay.classList.remove('hidden');
    iconPause.classList.add('hidden');
    slideProgress.classList.remove('active');
    slideProgressBar.style.width = '0%';
    if (slideRaf) cancelAnimationFrame(slideRaf);
  }

  function setGridMode(showGrid) {
    if (showGrid) stopSlideshow();
    viewerShell.classList.toggle('hidden', showGrid);
    gridView.classList.toggle('hidden', !showGrid);
  }

  // Lightbox Zoom & Pan
  function applyTransform() {
    lightboxImg.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${scale})`;
    lbZoom.textContent = `${Math.round(scale * 100)}%`;
    lbStage.classList.toggle('is-zoomed', scale > 1.01);
  }

  function resetZoom() {
    scale = 1;
    panX = 0;
    panY = 0;
    applyTransform();
  }

  function syncLightbox() {
    const item = ITEMS[current];
    lightboxImg.src = item.src;
    lightboxImg.alt = item.alt;
    lbName.textContent = item.file;
    resetZoom();
  }

  function openLightbox() {
    stopSlideshow();
    syncLightbox();
    lightbox.classList.remove('hidden');
  }

  function closeLightbox() {
    lightbox.classList.add('hidden');
    resetZoom();
  }

  stageImg.addEventListener('load', () => {
    stageImg.classList.remove('is-loading');
    updateAmbientGlow(stageImg, ITEMS[current].src);
  });

  stageImg.addEventListener('click', openLightbox);

  lbStage.addEventListener('wheel', (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    scale = Math.max(1, Math.min(4, +(scale + delta).toFixed(2)));
    if (scale === 1) {
      panX = 0;
      panY = 0;
    }
    applyTransform();
  }, { passive: false });

  lbStage.addEventListener('dblclick', (e) => {
    if (e.target !== lightboxImg) return;
    if (scale > 1.05) {
      resetZoom();
    } else {
      scale = 2.2;
      applyTransform();
    }
  });

  lbStage.addEventListener('pointerdown', (e) => {
    if (e.target === lbStage) {
      closeLightbox();
      return;
    }
    if (scale <= 1.01) return;
    dragging = true;
    lbStage.classList.add('is-dragging');
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragOriginX = panX;
    dragOriginY = panY;
    lbStage.setPointerCapture(e.pointerId);
  });

  lbStage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    panX = dragOriginX + (e.clientX - dragStartX);
    panY = dragOriginY + (e.clientY - dragStartY);
    applyTransform();
  });

  lbStage.addEventListener('pointerup', () => {
    dragging = false;
    lbStage.classList.remove('is-dragging');
  });

  lbPrev.addEventListener('click', () => selectIndex(current - 1));
  lbNext.addEventListener('click', () => selectIndex(current + 1));
  lbReset.addEventListener('click', resetZoom);
  lbClose.addEventListener('click', closeLightbox);

  btnPrev.addEventListener('click', () => {
    stopSlideshow();
    selectIndex(current - 1);
  });
  btnNext.addEventListener('click', () => {
    stopSlideshow();
    selectIndex(current + 1);
  });
  btnPlay.addEventListener('click', () => (playing ? stopSlideshow() : startSlideshow()));

  // Copy actual image to clipboard (paste straight into Discord)
  btnCopyImg.addEventListener('click', async () => {
    try {
      if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
        throw new Error('Unsupported');
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = ITEMS[current].src;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext('2d').drawImage(img, 0, 0);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast('Image copied');
    } catch {
      showToast('Use right-click to copy image');
    }
  });

  btnCopy.addEventListener('click', async () => {
    const item = ITEMS[current];
    const absUrl = `${window.location.origin}${item.src}`;
    try {
      await navigator.clipboard.writeText(absUrl);
      iconCopy.classList.add('hidden');
      iconCopied.classList.remove('hidden');
      showToast('Link copied');
      setTimeout(() => {
        iconCopy.classList.remove('hidden');
        iconCopied.classList.add('hidden');
      }, 1300);
    } catch {
      showToast(absUrl);
    }
  });

  btnGrid.addEventListener('click', () => setGridMode(true));
  btnCloseGrid.addEventListener('click', () => setGridMode(false));

  helpClose.addEventListener('click', () => helpModal.classList.add('hidden'));
  helpModal.addEventListener('click', (e) => {
    if (e.target === helpModal) helpModal.classList.add('hidden');
  });

  // Mouse wheel / trackpad swipe on viewer
  stage.addEventListener('wheel', (e) => {
    const now = performance.now();
    if (now - lastWheelTs < 240) return;
    const primary = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(primary) < 18) return;
    e.preventDefault();
    lastWheelTs = now;
    stopSlideshow();
    selectIndex(primary > 0 ? current + 1 : current - 1);
  }, { passive: false });

  // Keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!helpModal.classList.contains('hidden')) {
      if (e.key === 'Escape' || e.key === '?') helpModal.classList.add('hidden');
      return;
    }
    if (!lightbox.classList.contains('hidden')) {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') selectIndex(current - 1);
      else if (e.key === 'ArrowRight') selectIndex(current + 1);
      else if (e.key === '0') resetZoom();
      return;
    }
    if (e.key === 'ArrowLeft') { stopSlideshow(); selectIndex(current - 1); }
    else if (e.key === 'ArrowRight') { stopSlideshow(); selectIndex(current + 1); }
    else if (e.key === ' ') { e.preventDefault(); playing ? stopSlideshow() : startSlideshow(); }
    else if (e.key === 'g' || e.key === 'G') setGridMode(gridView.classList.contains('hidden'));
    else if (e.key === 'Escape' && !gridView.classList.contains('hidden')) setGridMode(false);
    else if (e.key === 'c' || e.key === 'C') btnCopy.click();
    else if (e.key === 'd' || e.key === 'D') btnDownload.click();
    else if (e.key === 'z' || e.key === 'Z') openLightbox();
    else if (e.key === '?') helpModal.classList.remove('hidden');
    else if (e.key >= '1' && e.key <= String(ITEMS.length)) { stopSlideshow(); selectIndex(Number(e.key) - 1); }
  });

  // Mobile touch swipe
  let touchStartX = 0;
  stage.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 45) {
      stopSlideshow();
      selectIndex(dx < 0 ? current + 1 : current - 1);
    }
  }, { passive: true });

  const hashFile = decodeURIComponent(window.location.hash.replace(/^#/, ''));
  const startIdx = ITEMS.findIndex((i) => i.file.toLowerCase() === hashFile.toLowerCase());

  renderFilmstrip();
  renderGrid();
  selectIndex(startIdx >= 0 ? startIdx : ITEMS.length - 1, false);
})();
