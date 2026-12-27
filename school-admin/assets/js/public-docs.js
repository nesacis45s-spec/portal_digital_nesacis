// Daftar dokumen publik di Beranda (tanpa login)
(function () {
  const KATEGORI = [
    { key: 'MATERI PEMBELAJARAN', label: 'Materi Pembelajaran', icon: 'bi-book' },
    { key: 'MODUL BAHAN AJAR', label: 'Modul / Bahan Ajar', icon: 'bi-journal-text' },
    { key: 'MEDIA PEMBELAJARAN', label: 'Media Pembelajaran', icon: 'bi-collection-play' },
    { key: 'SOAL DAN HASIL ASESMEN', label: 'Soal & Hasil Asesmen', icon: 'bi-ui-checks' },
    { key: 'KISI-KISI DAN SOAL SUMATIF', label: 'Kisi-kisi & Soal Sumatif', icon: 'bi-file-earmark-check' },
    { key: 'SOAL REMEDIAL', label: 'Soal Remedial', icon: 'bi-arrow-repeat' }
  ];
  const PREVIEW_MIME = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', html: 'text/html;charset=utf-8' };
  const PER_HALAMAN = 9;

  const el = id => document.getElementById(id);
  let docs = [];
  let kategoriAktif = '';
  let batas = PER_HALAMAN;
  let previewUrl = null;

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderKategori() {
    const tombol = (key, label, icon, jumlah) => `
      <div class="col-6 col-md-3">
        <button type="button" class="btn w-100 h-100 text-start small d-flex align-items-center gap-2 ${kategoriAktif === key ? 'btn-primary' : 'btn-light bg-white border'}"
          data-kategori="${escapeHtml(key)}" aria-pressed="${kategoriAktif === key}">
          <i class="bi ${icon}"></i>
          <span class="flex-grow-1">${escapeHtml(label)}</span>
          <span class="badge bg-primary-subtle text-primary">${jumlah}</span>
        </button>
      </div>`;
    el('kategoriFilter').innerHTML = tombol('', 'Semua Kategori', 'bi-grid', docs.length) +
      KATEGORI.map(k => tombol(k.key, k.label, k.icon, docs.filter(d => d.kategori === k.key).length)).join('');
  }

  function renderDokumen() {
    const q = el('cariDokumen').value.trim().toLowerCase();
    const mapel = el('filterMapel').value;
    const list = docs.filter(d =>
      (!kategoriAktif || d.kategori === kategoriAktif) &&
      (!mapel || String(d.mapel) === mapel) &&
      (!q || [d.nama_dokumen, d.nama_guru, d.kelas].some(v => String(v).toLowerCase().includes(q))));

    el('btnLebihBanyak').classList.toggle('d-none', list.length <= batas);
    if (!list.length) {
      el('dokumenList').innerHTML = `<div class="col-12 text-center text-muted small py-4">${docs.length ? 'Tidak ada dokumen yang cocok.' : 'Belum ada dokumen yang diunggah.'}</div>`;
      return;
    }
    el('dokumenList').innerHTML = list.slice(0, batas).map(d => {
      const kategori = KATEGORI.find(k => k.key === d.kategori) || { label: d.kategori, icon: 'bi-file-earmark' };
      const id = escapeHtml(d.id_dokumen);
      return `
        <div class="col-md-6 col-lg-4">
          <div class="card feature-card bg-white p-3 h-100">
            <div class="small text-primary mb-2"><i class="bi ${kategori.icon} me-1"></i>${escapeHtml(kategori.label)}</div>
            <h3 class="h6 fw-bold text-break">${escapeHtml(d.nama_dokumen)}</h3>
            <div class="small text-muted">${escapeHtml(d.mapel)}, kelas ${escapeHtml(d.kelas)}</div>
            <div class="small text-muted">${escapeHtml(d.nama_guru)}</div>
            <div class="small text-muted mb-3">${escapeHtml(formatTanggalId(d.tanggal_upload))}, ${escapeHtml(String(d.ekstensi).toUpperCase())}, ${escapeHtml(formatBytes(d.ukuran_bytes))}</div>
            <div class="d-flex gap-2 mt-auto">
              ${PREVIEW_MIME[d.ekstensi] ? `<button type="button" class="btn btn-sm btn-outline-primary" data-aksi="lihat" data-id="${id}"><i class="bi bi-eye me-1"></i>Lihat</button>` : ''}
              <button type="button" class="btn btn-sm btn-primary" data-aksi="unduh" data-id="${id}"><i class="bi bi-download me-1"></i>Unduh</button>
            </div>
          </div>
        </div>`;
    }).join('');
  }

  function toBlob(base64, mime) {
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime || 'application/octet-stream' });
  }

  async function bukaDokumen(button) {
    const doc = docs.find(d => d.id_dokumen === button.dataset.id);
    if (!doc) return;
    button.disabled = true;
    el('dokumenAlert').classList.add('d-none');
    const res = await apiCall('public_download_dokumen', { id_dokumen: doc.id_dokumen });
    button.disabled = false;
    if (!res.success) {
      el('dokumenAlert').textContent = res.message || 'Dokumen gagal dibuka.';
      el('dokumenAlert').classList.remove('d-none');
      return;
    }

    if (button.dataset.aksi === 'unduh') {
      const url = URL.createObjectURL(toBlob(res.base64_data, res.mime_type));
      const a = document.createElement('a');
      a.href = url;
      a.download = res.file_name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(toBlob(res.base64_data, PREVIEW_MIME[doc.ekstensi]));
    el('previewTitle').textContent = doc.nama_dokumen;
    el('previewBody').innerHTML = ['jpg', 'jpeg', 'png'].includes(doc.ekstensi)
      ? `<div class="p-3 text-center bg-light"><img src="${previewUrl}" class="img-fluid rounded" alt="Pratinjau"></div>`
      // HTML dijalankan tanpa script agar tidak bisa mengakses sesi login
      : `<iframe src="${previewUrl}" ${doc.ekstensi === 'html' ? 'sandbox=""' : ''} class="w-100 border-0" style="height:75vh;" title="Pratinjau"></iframe>`;
    bootstrap.Modal.getOrCreateInstance(el('previewModal')).show();
  }

  el('previewModal').addEventListener('hidden.bs.modal', () => {
    el('previewBody').innerHTML = '';
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
  });

  el('kategoriFilter').addEventListener('click', e => {
    const button = e.target.closest('button[data-kategori]');
    if (!button) return;
    kategoriAktif = button.dataset.kategori;
    batas = PER_HALAMAN;
    renderKategori();
    renderDokumen();
  });
  el('dokumenList').addEventListener('click', e => {
    const button = e.target.closest('button[data-aksi]');
    if (button) bukaDokumen(button);
  });
  ['input', 'change'].forEach(ev => {
    el(ev === 'input' ? 'cariDokumen' : 'filterMapel').addEventListener(ev, () => { batas = PER_HALAMAN; renderDokumen(); });
  });
  el('btnLebihBanyak').addEventListener('click', () => { batas += PER_HALAMAN; renderDokumen(); });

  async function muat() {
    const res = await apiCall('public_get_dokumen');
    if (!res.success) {
      el('dokumenList').innerHTML = '<div class="col-12 text-center text-muted small py-4">Dokumen belum bisa dimuat. Muat ulang halaman untuk mencoba lagi.</div>';
      return;
    }
    docs = res.data || [];
    el('filterMapel').innerHTML = '<option value="">Semua mata pelajaran</option>' +
      [...new Set(docs.map(d => String(d.mapel)))].sort().map(m => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');
    renderKategori();
    renderDokumen();
  }
  muat();
})();
