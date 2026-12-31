(() => {
  const ITEMS = [
    { file: 'image.png', src: '/asset/image.png', mime: 'image/png', alt: 'Cafe' },
    { file: 'image2.jpg', src: '/asset/image2.jpg', mime: 'image/jpeg', alt: 'Proposal' },
    { file: 'image3.jpg', src: '/asset/image3.jpg', mime: 'image/jpeg', alt: 'Wedding' },
    { file: 'image4.jpg', src: '/asset/image4.jpg', mime: 'image/jpeg', alt: 'Paris' },
  ];

  const viewerCard = document.getElementById('viewer-card');
  const gridView = document.getElementById('grid-view');
  const gridContainer = document.getElementById('grid-container');
  const gridCount = document.getElementById('grid-count');

  const fileNameEl = document.getElementById('file-name');
  const fileIndexEl = document.getElementById('file-index');
  const fileMetaEl = document.getElementById('file-meta');
  const fileDimsEl = document.getElementById('file-dims');
  const fileSizeEl = document.getElementById('file-size');

  const stage = document.getElementById('stage');
  const stageImg = document.getElementById('stage-img');
  const filmstrip = document.getElementById('filmstrip');

  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const btnCopy = document.getElementById('btn-copy');
  const iconCopy = document.getElementById('icon-copy');
  const iconCopied = document.getElementById('icon-copied');
  const btnOpen = document.getElementById('btn-open');
  const btnDownload = document.getElementById('btn-download');
  const btnGrid = document.getElementById('btn-grid');
  const btnCloseGrid = document.getElementById('btn-close-grid');

  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxClose = document.getElementById('lightbox-close');
  const toastEl = document.getElementById('toast');

  const sizeCache = new Map();
  let current = 0;
  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
  }

  function formatBytes(bytes) {
    if (!bytes || Number.isNaN(bytes)) return '--';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  async function loadSize(item) {
    if (sizeCache.has(item.src)) {
      fileSizeEl.textContent = sizeCache.get(item.src);
      return;
    }
    fileSizeEl.textContent = '--';
    try {
      const res = await fetch(item.src, { method: 'HEAD' });
      const len = Number(res.headers.get('content-length') || 0);
      const formatted = len ? formatBytes(len) : '--';
      sizeCache.set(item.src, formatted);
      if (ITEMS[current].src === item.src) {
        fileSizeEl.textContent = formatted;
      }
    } catch {
      fileSizeEl.textContent = '--';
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
      btn.addEventListener('click', () => selectIndex(idx));
      filmstrip.appendChild(btn);
    });
  }

  function renderGrid() {
    gridCount.textContent = `${ITEMS.length} files`;
    gridContainer.innerHTML = '';
    ITEMS.forEach((item, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'grid-card';
      card.innerHTML = `
        <div class="grid-card-head">
          <span class="grid-card-name">${item.file}</span>
          <span class="grid-card-mime">${item.mime}</span>
        </div>
        <div class="grid-card-img-wrap">
          <img src="${item.src}" alt="${item.alt}" loading="lazy" />
        </div>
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
    fileIndexEl.textContent = `${current + 1} / ${ITEMS.length}`;
    fileMetaEl.textContent = item.mime;
    fileDimsEl.textContent = '--';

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

    loadSize(item);
  }

  function setGridMode(showGrid) {
    viewerCard.classList.toggle('hidden', showGrid);
    gridView.classList.toggle('hidden', !showGrid);
  }

  function openLightbox() {
    const item = ITEMS[current];
    lightboxImg.src = item.src;
    lightboxImg.alt = item.alt;
    lightbox.classList.remove('hidden');
  }

  function closeLightbox() {
    lightbox.classList.add('hidden');
  }

  stageImg.addEventListener('load', () => {
    stageImg.classList.remove('is-loading');
    if (stageImg.naturalWidth && stageImg.naturalHeight) {
      fileDimsEl.textContent = `${stageImg.naturalWidth}×${stageImg.naturalHeight}`;
    }
  });

  stageImg.addEventListener('click', openLightbox);
  lightbox.addEventListener('click', closeLightbox);
  lightboxClose.addEventListener('click', closeLightbox);

  btnPrev.addEventListener('click', () => selectIndex(current - 1));
  btnNext.addEventListener('click', () => selectIndex(current + 1));

  btnCopy.addEventListener('click', async () => {
    const item = ITEMS[current];
    const absUrl = `${window.location.origin}${item.src}`;
    try {
      await navigator.clipboard.writeText(absUrl);
      iconCopy.classList.add('hidden');
      iconCopied.classList.remove('hidden');
      showToast(`Copied ${item.file} link`);
      setTimeout(() => {
        iconCopy.classList.remove('hidden');
        iconCopied.classList.add('hidden');
      }, 1400);
    } catch {
      showToast(absUrl);
    }
  });

  btnGrid.addEventListener('click', () => setGridMode(true));
  btnCloseGrid.addEventListener('click', () => setGridMode(false));

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!lightbox.classList.contains('hidden')) {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') { selectIndex(current - 1); openLightbox(); }
      if (e.key === 'ArrowRight') { selectIndex(current + 1); openLightbox(); }
      return;
    }
    if (e.key === 'ArrowLeft') selectIndex(current - 1);
    else if (e.key === 'ArrowRight') selectIndex(current + 1);
    else if (e.key === 'g' || e.key === 'G') setGridMode(gridView.classList.contains('hidden'));
    else if (e.key === 'Escape' && !gridView.classList.contains('hidden')) setGridMode(false);
    else if (e.key === 'c' || e.key === 'C') btnCopy.click();
    else if (e.key === 'd' || e.key === 'D') btnDownload.click();
    else if (e.key === 'z' || e.key === 'Z') openLightbox();
    else if (e.key >= '1' && e.key <= String(ITEMS.length)) selectIndex(Number(e.key) - 1);
  });

  // Mobile touch swipe
  let touchStartX = 0;
  stage.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 45) {
      selectIndex(dx < 0 ? current + 1 : current - 1);
    }
  }, { passive: true });

  // Hash deep-link support (e.g. /#image4.jpg)
  const hashFile = decodeURIComponent(window.location.hash.replace(/^#/, ''));
  const startIdx = ITEMS.findIndex((i) => i.file.toLowerCase() === hashFile.toLowerCase());

  renderFilmstrip();
  renderGrid();
  selectIndex(startIdx >= 0 ? startIdx : ITEMS.length - 1, false);
})();
