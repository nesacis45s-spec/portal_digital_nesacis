// Halaman berkas khusus Admin. Isi form mengikuti parameter ?modul=
(function () {
  // Batas teknis Google Apps Script (bukan pembatasan aplikasi)
  const BATAS_TEKNIS_MB = 35;

  const SLOT_KEGIATAN = [
    ['hadir_panitia', 'Daftar Hadir Panitia'],
    ['hadir_pengawas', 'Daftar Hadir Pengawas'],
    ['hadir_peserta', 'Daftar Hadir Peserta'],
    ['berita_acara', 'Berita Acara']
  ];
  const MODUL = {
    kalender: {
      judul: 'Kalender Pendidikan', namaLabel: 'Nama Dokumen', tampil: true, ext: ['pdf', 'jpg', 'png'], maksFile: 1,
      fields: ['nama', 'tahun_pelajaran', 'semester'], slots: [['dokumen', 'Berkas Kalender (PDF, JPG, PNG)']]
    },
    penilaian: {
      judul: 'Berkas Penilaian', namaLabel: 'Nama Dokumen',
      fields: ['nama', 'tahun_pelajaran', 'kategori'], slots: [['dokumen', 'Berkas Dokumen']]
    },
    sas: { judul: 'ASAS', fields: ['nama', 'tahun_pelajaran', 'semester', 'kelas'], slots: SLOT_KEGIATAN, catatan: 'Catatan Kegiatan' },
    sat: { judul: 'ASAT', fields: ['nama', 'tahun_pelajaran', 'semester', 'kelas'], slots: SLOT_KEGIATAN, catatan: 'Catatan Kegiatan' },
    saj: { judul: 'ASAJ', fields: ['nama', 'tahun_pelajaran', 'semester', 'kelas'], slots: SLOT_KEGIATAN, catatan: 'Catatan Kegiatan' },
    tka: { judul: 'Administrasi TKA', fields: ['nama', 'tanggal'], slots: SLOT_KEGIATAN, catatan: 'Catatan Kegiatan' },
    pelaporan: {
      judul: 'Pelaporan Hasil Belajar', fields: ['nama', 'tanggal', 'tahun_pelajaran', 'semester'], catatan: 'Catatan Kejadian',
      slots: [
        ['serah_terima_rapor', 'Berkas Serah Terima Rapor'],
        ['kumpulan_rapor', 'Kumpulan Rapor'],
        ['kumpulan_leger', 'Kumpulan Leger/Paralel'],
        ['dokumentasi', 'Dokumentasi Kegiatan']
      ]
    }
  };
  const KATEGORI = ['Program Penilaian', 'Panduan Penilaian', 'Program SAS', 'Program SAJ', 'Program TKA', 'Laporan-laporan'];
  const LABEL = { tahun_pelajaran: 'Tahun Ajaran', semester: 'Semester', kelas: 'Kelas', kategori: 'Kategori', tanggal: 'Tanggal' };

  const el = id => document.getElementById(id);
  const modul = new URLSearchParams(window.location.search).get('modul');
  const def = MODUL[modul] || MODUL.penilaian;
  const modulKey = MODUL[modul] ? modul : 'penilaian';
  let records = [];
  let target = null; // tujuan tombol "Tambah" pada daftar
  const pager = createPager(el('berkasList'), 10, () => renderList());

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showAlert(type, msg) {
    el('alertBox').className = `alert alert-${type} small py-2`;
    el('alertBox').textContent = msg;
  }

  function renderForm(master) {
    const options = list => list.map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('');
    const sources = {
      tahun_pelajaran: master.TAHUN_PELAJARAN || [],
      semester: master.SEMESTER || [],
      kelas: [...(master.KELAS || []), 'Semua Kelas'],
      kategori: KATEGORI
    };
    const field = key => {
      const label = key === 'nama' ? (def.namaLabel || 'Nama Kegiatan') : LABEL[key];
      const input = sources[key]
        ? `<select id="f-${key}" class="form-select" required>${options(sources[key])}</select>`
        : `<input type="${key === 'tanggal' ? 'date' : 'text'}" id="f-${key}" class="form-control" required>`;
      return `<div class="mb-3"><label class="form-label small fw-semibold" for="f-${key}">${label} *</label>${input}</div>`;
    };
    const slot = ([key, label]) => `
      <div class="mb-3">
        <label class="form-label small fw-semibold" for="s-${key}">Upload ${label}${def.slots.length === 1 ? ' *' : ''}</label>
        <input type="file" id="s-${key}" data-slot="${key}" class="form-control form-control-sm" ${def.maksFile === 1 ? '' : 'multiple'} ${def.ext ? `accept="${def.ext.map(x => '.' + x).join(',')}"` : ''} ${def.slots.length === 1 ? 'required' : ''}>
      </div>`;
    el('formFields').innerHTML = def.fields.map(field).join('') + def.slots.map(slot).join('') +
      (def.catatan ? `<div class="mb-3"><label class="form-label small fw-semibold" for="f-catatan">${def.catatan}</label>
        <textarea id="f-catatan" class="form-control" rows="3"></textarea></div>` : '') +
      (def.tampil ? `<div class="form-check form-switch mb-3">
        <input class="form-check-input" type="checkbox" role="switch" id="f-tampil" checked>
        <label class="form-check-label small" for="f-tampil">Tampilkan di dashboard guru</label></div>` : '');
    el('btnSave').disabled = false;
  }

  function renderList() {
    const q = el('searchInput').value.trim().toLowerCase();
    const list = records.filter(r => !q || [r.nama, r.kategori, r.tahun_pelajaran, r.kelas, r.tanggal, r.catatan]
      .some(v => String(v).toLowerCase().includes(q)));
    const tampil = pager.slice(list);
    if (!list.length) {
      el('berkasList').innerHTML = `<div class="text-center text-muted small py-4">${records.length ? 'Tidak ada yang cocok.' : 'Belum ada dokumen.'}</div>`;
      return;
    }
    const tombol = (aksi, rid, fid, icon, warna, judul) =>
      `<button type="button" class="btn btn-sm btn-outline-${warna} ms-1" title="${judul}" aria-label="${judul}" data-aksi="${aksi}" data-id="${escapeHtml(rid)}" data-fid="${escapeHtml(fid)}"><i class="bi ${icon}"></i></button>`;

    el('berkasList').innerHTML = tampil.map(r => {
      const info = [def.tampil ? '' : r.kategori, r.tanggal && new Date(r.tanggal + 'T00:00:00').toLocaleDateString('id-ID'),
        r.tahun_pelajaran, r.semester, r.kelas && (r.kelas === 'Semua Kelas' ? r.kelas : `Kelas ${r.kelas}`)].filter(Boolean).map(escapeHtml).join(' • ');
      const slots = def.slots.map(([key, label]) => {
        const files = r.files.filter(f => f.slot === key);
        return `
          <div class="border-top py-2">
            <div class="d-flex justify-content-between align-items-center">
              <span class="fw-semibold">${label}</span>
              ${def.maksFile && files.length >= def.maksFile ? '' : `<button type="button" class="btn btn-sm btn-link p-0" data-aksi="tambah" data-id="${escapeHtml(r.id)}" data-fid="${key}"><i class="bi bi-plus-lg"></i> Tambah</button>`}
            </div>
            ${files.length ? files.map(f => `
              <div class="d-flex justify-content-between align-items-center mt-1">
                <span class="text-muted text-break">${escapeHtml(f.name)}</span>
                <span class="text-nowrap">
                  ${tombol('lihat', r.id, f.fid, 'bi-eye', 'info', 'Lihat')}
                  ${tombol('unduh', r.id, f.fid, 'bi-download', 'primary', 'Unduh')}
                  ${tombol('hapus-file', r.id, f.fid, 'bi-trash', 'danger', 'Hapus berkas')}
                </span>
              </div>`).join('') : '<div class="text-muted">Belum ada berkas.</div>'}
          </div>`;
      }).join('');
      return `
        <div class="border rounded-3 p-3 mb-3 small">
          <div class="d-flex justify-content-between gap-2 mb-2">
            <div>
              <div class="fw-bold text-break">${escapeHtml(r.nama)}</div>
              <div class="text-muted">${info}</div>
            </div>
            <div>${tombol('hapus', r.id, '', 'bi-trash', 'danger', 'Hapus seluruh data ini')}</div>
          </div>
          ${def.tampil ? `<div class="form-check form-switch mb-2">
            <input class="form-check-input" type="checkbox" role="switch" id="t-${escapeHtml(r.id)}" data-tampil="${escapeHtml(r.id)}" ${r.kategori === 'tampil' ? 'checked' : ''}>
            <label class="form-check-label" for="t-${escapeHtml(r.id)}">Tampil di dashboard guru</label></div>` : ''}
          ${slots}
          ${r.catatan ? `<div class="border-top pt-2"><span class="fw-semibold">${def.catatan || 'Catatan'}:</span> <span style="white-space: pre-wrap;">${escapeHtml(r.catatan)}</span></div>` : ''}
        </div>`;
    }).join('');
  }

  async function loadList() {
    const res = await apiCall('admin_berkas_list', { payload: { modul: modulKey } });
    if (!res.success) {
      el('berkasList').innerHTML = '<div class="text-center text-muted small py-4">Data belum bisa dimuat.</div>';
      return showAlert('danger', res.message || 'Gagal memuat data.');
    }
    records = res.data;
    renderList();
  }

  const readBase64 = file => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  function cekBerkas(files) {
    for (const file of files) {
      const ext = file.name.split('.').pop().toLowerCase();
      if (!(def.ext || APP_CONFIG.ALLOWED_EXT).includes(ext)) return `Format .${ext} tidak diizinkan (${file.name}).`;
      if (file.size > BATAS_TEKNIS_MB * 1048576) return `${file.name} melebihi ${BATAS_TEKNIS_MB} MB, batas teknis Google Apps Script.`;
    }
    return '';
  }

  // Satu berkas per permintaan agar ukuran kiriman tidak menumpuk
  async function uploadFiles(id, queue) {
    const gagal = [];
    for (let i = 0; i < queue.length; i++) {
      const { slot, file } = queue[i];
      showAlert('info', `Mengunggah berkas ${i + 1} dari ${queue.length}: ${file.name}`);
      try {
        const res = await apiCall('admin_berkas_add_file', {
          payload: { id, slot, file_name: file.name, mime_type: file.type || 'application/octet-stream', base64_data: await readBase64(file) }
        });
        if (!res.success) gagal.push(`${file.name}: ${res.message}`);
      } catch (e) {
        gagal.push(`${file.name}: gagal dikirim`);
      }
    }
    return gagal;
  }

  function selesai(gagal, pesan) {
    if (gagal.length) return showAlert('danger', `Sebagian berkas gagal diunggah. ${gagal.join('; ')}. Gunakan tombol Tambah untuk mengulang.`);
    el('alertBox').className = 'alert d-none';
    showSuccessPopup(pesan);
  }

  el('berkasForm').addEventListener('submit', async e => {
    e.preventDefault();
    const queue = [...document.querySelectorAll('input[data-slot]')]
      .flatMap(input => [...input.files].map(file => ({ slot: input.dataset.slot, file })));
    if (!queue.length) return showAlert('warning', 'Pilih minimal satu berkas.');
    const salah = cekBerkas(queue.map(q => q.file));
    if (salah) return showAlert('danger', salah);

    el('btnSave').disabled = true;
    const payload = { modul: modulKey };
    [...def.fields, 'catatan'].forEach(k => payload[k] = el(`f-${k}`) ? el(`f-${k}`).value.trim() : '');
    if (def.tampil) payload.kategori = el('f-tampil').checked ? 'tampil' : 'sembunyi';
    const res = await apiCall('admin_berkas_save', { payload });
    if (res.success) {
      const gagal = await uploadFiles(res.id, queue);
      el('berkasForm').reset();
      await loadList();
      selesai(gagal, `${queue.length} berkas tersimpan.`);
    } else {
      showAlert('danger', res.message || 'Gagal menyimpan.');
    }
    el('btnSave').disabled = false;
  });

  el('berkasList').addEventListener('click', async e => {
    const button = e.target.closest('button[data-aksi]');
    if (!button) return;
    const { aksi, id, fid } = button.dataset;
    if (aksi === 'tambah') {
      target = { id, slot: fid };
      el('addFileInput').multiple = def.maksFile !== 1;
      el('addFileInput').accept = def.ext ? def.ext.map(x => '.' + x).join(',') : '';
      el('addFileInput').value = '';
      return el('addFileInput').click();
    }
    if (aksi === 'hapus' && !confirm('Hapus data ini beserta seluruh berkasnya?')) return;
    if (aksi === 'hapus-file' && !confirm('Hapus berkas ini?')) return;

    button.disabled = true;
    const action = { lihat: 'admin_berkas_download', unduh: 'admin_berkas_download', hapus: 'admin_berkas_delete', 'hapus-file': 'admin_berkas_delete_file' }[aksi];
    const res = await apiCall(action, { payload: { id, file_id: fid } });
    button.disabled = false;
    if (!res.success) return showAlert('danger', res.message || 'Proses gagal.');
    if (aksi === 'lihat') return showFilePreview(res);
    if (aksi === 'unduh') {
      const a = document.createElement('a');
      a.href = `data:${res.mime_type};base64,${res.base64_data}`;
      a.download = res.file_name;
      return a.click();
    }
    showAlert('success', res.message);
    await loadList();
  });

  el('berkasList').addEventListener('change', async e => {
    const toggle = e.target.closest('input[data-tampil]');
    if (!toggle) return;
    toggle.disabled = true;
    const res = await apiCall('admin_berkas_set_tampil', { payload: { id: toggle.dataset.tampil, tampil: toggle.checked } });
    showAlert(res.success ? 'success' : 'danger', res.message || 'Gagal mengubah tampilan.');
    await loadList();
  });

  el('addFileInput').addEventListener('change', async () => {
    const files = [...el('addFileInput').files];
    if (!files.length || !target) return;
    const salah = cekBerkas(files);
    if (salah) return showAlert('danger', salah);
    const gagal = await uploadFiles(target.id, files.map(file => ({ slot: target.slot, file })));
    await loadList();
    selesai(gagal, `${files.length} berkas ditambahkan.`);
  });

  el('searchInput').addEventListener('input', () => { pager.reset(); renderList(); });
  el('btnLogout').addEventListener('click', () => logoutSystem('../login.html'));

  if (requireAuth('admin')) {
    el('pageTitle').textContent = def.judul;
    document.title = `${def.judul} - Sistem Administrasi Sekolah`;
    apiCall('get_master_data').then(res => {
      if (!res.success) return showAlert('danger', res.message || 'Gagal memuat data master.');
      renderForm(res.data);
      loadList();
    });
  }
})();
