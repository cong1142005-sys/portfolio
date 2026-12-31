/* ==========================================================================
   PORTFOLIO INTERACTIVE CONTROLLER — VŨ VĂN CÔNG
   - Chuyển đổi ngôn ngữ VI / EN
   - Lọc tiến trình thực tập (Tất cả / MCC Label / Công ty Y&J)
   - Chế độ Sửa nhanh trực tiếp trên trình duyệt + Tải file HTML đã cập nhật
   - Tạo mã QR động gắn lên CV & Báo cáo thực tập (Mục 6.5)
   ========================================================================== */

(function () {
  const STORAGE_KEY = 'vuvancong_portfolio_edits_v4';
  const LANG_KEY = 'vuvancong_portfolio_lang';

  // 1. Language Toggle (VI / EN)
  const langBtn = document.getElementById('btnLang');
  function applyLang(lang) {
    document.body.classList.toggle('lang-en', lang === 'en');
    if (langBtn) {
      langBtn.textContent = lang === 'en' ? '🌐 Tiếng Việt' : '🌐 English';
    }
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch (_) {}
  }

  const savedLang = (function () {
    try { return localStorage.getItem(LANG_KEY) || 'vi'; } catch (_) { return 'vi'; }
  })();
  applyLang(savedLang);

  if (langBtn) {
    langBtn.addEventListener('click', function () {
      const next = document.body.classList.contains('lang-en') ? 'vi' : 'en';
      applyLang(next);
    });
  }

  // 2. Internship Weekly Progress Filter (All / MCC Label / Y&J)
  const filterTabs = document.querySelectorAll('.filter-tab');
  const phases = document.querySelectorAll('.progress-phase');

  filterTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      filterTabs.forEach(function (t) { t.classList.remove('active'); });
      tab.classList.add('active');
      const target = tab.getAttribute('data-filter');
      phases.forEach(function (phase) {
        if (target === 'all' || phase.getAttribute('data-company') === target) {
          phase.style.display = '';
        } else {
          phase.style.display = 'none';
        }
      });
    });
  });

  // 3. Print / Export PDF
  document.querySelectorAll('[data-action="print"]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (document.body.classList.contains('editing')) {
        toggleEditMode(false);
      }
      window.print();
    });
  });

  // 4. Live Quick-Edit Mode (chỉnh số liệu trực tiếp trên trình duyệt)
  const editBtn = document.getElementById('btnEdit');
  const editBanner = document.getElementById('editBanner');
  const editableNodes = document.querySelectorAll('[data-editable="true"]');

  editableNodes.forEach(function (node, idx) {
    if (!node.dataset.editId) {
      node.dataset.editId = 'field_' + idx;
    }
  });

  function loadSavedEdits() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const map = JSON.parse(raw);
      editableNodes.forEach(function (node) {
        const id = node.dataset.editId;
        if (map[id] !== undefined) {
          node.innerHTML = map[id];
        }
      });
    } catch (_) {}
  }

  function saveCurrentEdits() {
    const map = {};
    editableNodes.forEach(function (node) {
      map[node.dataset.editId] = node.innerHTML;
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  loadSavedEdits();

  editableNodes.forEach(function (node) {
    node.addEventListener('input', saveCurrentEdits);
  });

  function toggleEditMode(force) {
    const next = typeof force === 'boolean' ? force : !document.body.classList.contains('editing');
    document.body.classList.toggle('editing', next);
    if (editBanner) editBanner.classList.toggle('visible', next);
    if (editBtn) editBtn.classList.toggle('active', next);
    editableNodes.forEach(function (node) {
      node.setAttribute('contenteditable', next ? 'true' : 'false');
    });
  }

  if (editBtn) {
    editBtn.addEventListener('click', function () {
      toggleEditMode();
    });
  }

  const btnResetEdits = document.getElementById('btnResetEdits');
  if (btnResetEdits) {
    btnResetEdits.addEventListener('click', function () {
      if (confirm('Khôi phục toàn bộ nội dung về bản mặc định ban đầu?')) {
        try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
        window.location.reload();
      }
    });
  }

  const btnExportHtml = document.getElementById('btnExportHtml');
  if (btnExportHtml) {
    btnExportHtml.addEventListener('click', function () {
      toggleEditMode(false);
      const htmlContent = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'index.html';
      a.click();
      URL.revokeObjectURL(a.href);
    });
  }

  // 5. Minimal Pure-JS QR Code Generator (Version 1-4 Byte Mode, ECC Level L)
  // Generates a genuine scannable SVG QR code offline for URLs up to 78 chars!
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    return (a === 0 || b === 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    const gen = rsGeneratorPoly(ecLen);
    const rem = new Uint8Array(ecLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      rem.copyWithin(0, 1);
      rem[ecLen - 1] = 0;
      for (let j = 0; j < ecLen; j++) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
    return rem;
  }

  // Version configs (ECC Level L, single block): [version, size, dataCodewords, ecCodewords, alignCenters]
  const QR_VERSIONS = [
    null,
    { v: 1, size: 21, dataLen: 19, ecLen: 7, align: [] },
    { v: 2, size: 25, dataLen: 34, ecLen: 10, align: [6, 18] },
    { v: 3, size: 29, dataLen: 55, ecLen: 15, align: [6, 22] },
    { v: 4, size: 33, dataLen: 80, ecLen: 20, align: [6, 26] }
  ];

  function makeQRMatrix(text) {
    const bytes = new TextEncoder().encode(text);
    let cfg = null;
    for (let v = 1; v <= 4; v++) {
      if (bytes.length + 2 <= QR_VERSIONS[v].dataLen) {
        cfg = QR_VERSIONS[v];
        break;
      }
    }
    if (!cfg) return null;

    // Build bitstream: Mode 0100 (4 bits), Count (8 bits), Data, Terminator, Pad
    const bits = [];
    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    }
    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
    const maxBits = cfg.dataLen * 8;
    const term = Math.min(4, maxBits - bits.length);
    pushBits(0, term);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataBytes = new Uint8Array(cfg.dataLen);
    for (let i = 0; i < bits.length / 8; i++) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
      dataBytes[i] = b;
    }
    let padToggle = true;
    for (let i = bits.length / 8; i < cfg.dataLen; i++) {
      dataBytes[i] = padToggle ? 0xec : 0x11;
      padToggle = !padToggle;
    }

    const ecBytes = rsEncode(dataBytes, cfg.ecLen);
    const allBytes = new Uint8Array(cfg.dataLen + cfg.ecLen);
    allBytes.set(dataBytes, 0);
    allBytes.set(ecBytes, cfg.dataLen);

    const N = cfg.size;
    const modules = Array.from({ length: N }, () => new Uint8Array(N));
    const isFunc = Array.from({ length: N }, () => new Uint8Array(N));

    function setFunc(r, c, dark) {
      modules[r][c] = dark ? 1 : 0;
      isFunc[r][c] = 1;
    }

    function drawFinder(r0, c0) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr, c = c0 + dc;
          if (r < 0 || r >= N || c < 0 || c >= N) continue;
          const onBorder = (dr >= 0 && dr <= 6 && (dc === 0 || dc === 6)) ||
                           (dc >= 0 && dc <= 6 && (dr === 0 || dr === 6));
          const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(r, c, onBorder || inCore);
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, N - 7);
    drawFinder(N - 7, 0);

    // Timing patterns
    for (let i = 8; i < N - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Alignment pattern (Version >= 2)
    if (cfg.align.length) {
      const r0 = cfg.align[1] - 2, c0 = cfg.align[1] - 2;
      for (let dr = 0; dr < 5; dr++) {
        for (let dc = 0; dc < 5; dc++) {
          const dark = dr === 0 || dr === 4 || dc === 0 || dc === 4 || (dr === 2 && dc === 2);
          setFunc(r0 + dr, c0 + dc, dark);
        }
      }
    }

    // Reserve format info & dark module
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        isFunc[8][i] = 1;
        isFunc[i][8] = 1;
      }
    }
    for (let i = 0; i < 8; i++) {
      isFunc[8][N - 1 - i] = 1;
      isFunc[N - 1 - i][8] = 1;
    }
    setFunc(N - 8, 8, true);

    // Place data bits (zigzag right-to-left)
    let bitIdx = 0;
    const totalBits = allBytes.length * 8;
    let upward = true;
    for (let right = N - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < N; vert++) {
        const r = upward ? (N - 1 - vert) : vert;
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          if (!isFunc[r][c]) {
            let dark = false;
            if (bitIdx < totalBits) {
              dark = ((allBytes[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1) === 1;
              bitIdx++;
            }
            // Mask 0: (r + c) % 2 === 0
            if ((r + c) % 2 === 0) dark = !dark;
            modules[r][c] = dark ? 1 : 0;
          }
        }
      }
      upward = !upward;
    }

    // Format info for ECC Level L (01) + Mask 0 (000) => precomputed BCH = 0x77c4
    const fmt = 0x77c4;
    const fmtCoordsA = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
    ];
    for (let i = 0; i < 15; i++) {
      const bit = ((fmt >> (14 - i)) & 1) === 1;
      const [rA, cA] = fmtCoordsA[i];
      modules[rA][cA] = bit ? 1 : 0;
      if (i < 7) modules[N - 1 - i][8] = bit ? 1 : 0;
      else modules[8][N - 15 + i] = bit ? 1 : 0;
    }

    return modules;
  }

  function renderQR(url) {
    const box = document.getElementById('qrContainer');
    if (!box) return;
    const clean = (url || 'https://vuvancong.github.io/portfolio').trim();
    const matrix = makeQRMatrix(clean);
    if (!matrix) {
      box.innerHTML = '<span style="font-size:11px;color:#64748b;">URL tối đa 78 ký tự</span>';
      return;
    }
    const N = matrix.length;
    const quiet = 2;
    const view = N + quiet * 2;
    let rects = '';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (matrix[r][c]) {
          rects += '<rect x="' + (c + quiet) + '" y="' + (r + quiet) + '" width="1" height="1"/>';
        }
      }
    }
    box.innerHTML =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + view + ' ' + view + '" width="130" height="130" shape-rendering="crispEdges">' +
      '<rect width="100%" height="100%" fill="#ffffff"/>' +
      '<g fill="#0f172a">' + rects + '</g>' +
      '</svg>';
  }

  const qrInput = document.getElementById('qrUrlInput');
  const qrBtn = document.getElementById('btnGenQr');
  if (qrInput) {
    renderQR(qrInput.value);
    if (qrBtn) {
      qrBtn.addEventListener('click', function () {
        renderQR(qrInput.value);
      });
    }
    qrInput.addEventListener('input', function () {
      renderQR(qrInput.value);
    });
  }

  // 6. Lightbox zoom for report evidence images
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCap = document.getElementById('lightboxCap');
  const lightboxClose = document.getElementById('lightboxClose');

  document.querySelectorAll('[data-lightbox-src]').forEach(function (el) {
    el.addEventListener('click', function () {
      if (!lightbox || !lightboxImg) return;
      lightboxImg.src = el.getAttribute('data-lightbox-src');
      lightboxImg.alt = el.getAttribute('data-lightbox-caption') || '';
      if (lightboxCap) lightboxCap.textContent = el.getAttribute('data-lightbox-caption') || '';
      lightbox.classList.add('open');
    });
  });

  function closeLightbox() {
    if (lightbox) lightbox.classList.remove('open');
  }

  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeLightbox();
  });
})();
