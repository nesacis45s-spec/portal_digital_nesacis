// Jurnal Pembelajaran (akun guru)
(function () {
  const el = id => document.getElementById(id);
  const KEHADIRAN = ['Hadir', 'Sakit', 'Izin', 'Alpa'];
  const WARNA = { Hadir: 'success', Sakit: 'warning', Izin: 'info', Alpa: 'danger' };
  const PREDIKAT = ['Sangat Baik', 'Baik', 'Cukup', 'Kurang'];
  // [kunci, label, berupa pilihan predikat]
  const NILAI = [['sikap', 'Sikap', true], ['keaktifan', 'Keaktifan', true], ['tugas', 'Tugas', false], ['sumatif', 'Sumatif', false]];
  const angkaValid = v => v === '' || (Number(v) >= 0 && Number(v) <= 100);
  const menu = new URLSearchParams(window.location.search).get('menu');
  const aktif = ['jadwal', 'daftar', 'rekap', 'refleksi'].includes(menu) ? menu : 'jadwal';

  let kelasList = [];
  let mapelList = [];
  let jadwal = [];
  let jurnal = [];
  let siswa = [];       // isian absensi & nilai pada form
  let editJurnalId = '';
  let periode = '';     // semester yang sedang ditampilkan, mis. 2026-1
  let editJadwalId = '';
  let view = 'absensi';
  let berubah = false;
  let jurnalPager = null;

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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const hideAlert = () => el('alertBox').className = 'alert d-none';
  const rowMessage = (span, text) => `<tr><td colspan="${span}" class="text-center text-muted py-4">${escapeHtml(text)}</td></tr>`;
  const tanggalId = t => new Date(t + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });

  // Nilai lama (kelas/mapel yang sudah tidak ada) tetap bisa dipilih saat mengedit
  function fillSelect(id, list, selected) {
    const items = selected && !list.includes(selected) ? [selected, ...list] : list;
    el(id).innerHTML = '<option value="">Pilih...</option>' +
      items.map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('');
    el(id).value = selected || '';
  }

  const tombolAksi = id => `
    <button type="button" class="btn btn-sm btn-outline-primary" data-aksi="edit" data-id="${escapeHtml(id)}" title="Edit" aria-label="Edit"><i class="bi bi-pencil"></i></button>
    <button type="button" class="btn btn-sm btn-outline-danger" data-aksi="hapus" data-id="${escapeHtml(id)}" title="Hapus" aria-label="Hapus"><i class="bi bi-trash"></i></button>`;

  // ---------- Jadwal Mengajar ----------
  async function loadJadwal() {
    const res = await apiCall('jurnal_jadwal_list');
    if (!res.success) {
      el('jadwalBody').innerHTML = rowMessage(5, 'Jadwal belum bisa dimuat.');
      return showAlert('danger', res.message);
    }
    jadwal = res.data;
    el('jadwalBody').innerHTML = jadwal.length ? jadwal.map(j => `
      <tr>
        <td class="fw-semibold">${escapeHtml(j.hari)}</td>
        <td class="text-nowrap">${escapeHtml(j.jam_mulai)} - ${escapeHtml(j.jam_selesai)}</td>
        <td>${escapeHtml(j.kelas)}</td>
        <td>${escapeHtml(j.catatan || '-')}</td>
        <td class="text-end text-nowrap">${tombolAksi(j.id)}</td>
      </tr>`).join('') : rowMessage(5, 'Belum ada jadwal mengajar.');
  }

  const jadwalModal = () => bootstrap.Modal.getOrCreateInstance(el('jadwalModal'));

  function bukaJadwal(item) {
    editJadwalId = item ? item.id : '';
    el('jadwalForm').reset();
    el('jadwalAlert').classList.add('d-none');
    el('jadwalTitle').textContent = item ? 'Edit Jadwal Mengajar' : 'Tambah Jadwal Mengajar';
    fillSelect('jadwalKelas', kelasList, item && item.kelas);
    if (item) {
      el('hari').value = item.hari;
      el('jamMulai').value = item.jam_mulai;
      el('jamSelesai').value = item.jam_selesai;
      el('jadwalCatatan').value = item.catatan;
    }
    jadwalModal().show();
  }

  el('btnTambahJadwal').addEventListener('click', () => bukaJadwal());

  el('jadwalForm').addEventListener('submit', async e => {
    e.preventDefault();
    el('btnSimpanJadwal').disabled = true;
    const res = await apiCall('jurnal_jadwal_save', { payload: {
      id: editJadwalId, hari: el('hari').value, jam_mulai: el('jamMulai').value, jam_selesai: el('jamSelesai').value,
      kelas: el('jadwalKelas').value, catatan: el('jadwalCatatan').value.trim()
    } });
    el('btnSimpanJadwal').disabled = false;
    if (!res.success) {
      el('jadwalAlert').textContent = res.message;
      return el('jadwalAlert').classList.remove('d-none');
    }
    jadwalModal().hide();
    showAlert('success', res.message);
    loadJadwal();
  });

  el('jadwalBody').addEventListener('click', async e => {
    const button = e.target.closest('button[data-aksi]');
    if (!button) return;
    if (button.dataset.aksi === 'edit') return bukaJadwal(jadwal.find(j => j.id === button.dataset.id));
    if (!confirm('Hapus jadwal ini?')) return;
    button.disabled = true;
    const res = await apiCall('jurnal_jadwal_delete', { payload: { id: button.dataset.id } });
    showAlert(res.success ? 'success' : 'danger', res.message);
    loadJadwal();
  });

  // ---------- Daftar Jurnal ----------
  function renderJurnal() {
    jurnalPager = jurnalPager || createPager(el('jurnalBody').closest('.table-responsive'), 10, renderJurnal);
    const tampil = jurnalPager.slice(jurnal);
    el('jurnalBody').innerHTML = jurnal.length ? tampil.map(j => `
      <tr>
        <td class="text-nowrap">${escapeHtml(tanggalId(j.tanggal))}</td>
        <td>${escapeHtml(j.jam_ke)}</td>
        <td>${escapeHtml(j.mapel)}<div class="text-muted">Kelas ${escapeHtml(j.kelas)}</div></td>
        <td style="min-width: 180px;">${escapeHtml(j.materi)}</td>
        <td class="text-nowrap">${KEHADIRAN.filter(k => j.rekap[k]).map(k => `<span class="badge bg-${WARNA[k]}-subtle text-dark me-1">${k} ${j.rekap[k]}</span>`).join('') || '-'}</td>
        <td class="text-end text-nowrap">${tombolAksi(j.id)}</td>
      </tr>`).join('') : rowMessage(6, 'Belum ada jurnal.');
  }

  async function loadJurnal() {
    el('periode').disabled = true;
    const res = await apiCall('jurnal_list', { payload: { periode } });
    if (!res.success) {
      el('jurnalBody').innerHTML = rowMessage(6, 'Jurnal belum bisa dimuat.');
      return showAlert('danger', res.message);
    }
    jurnal = res.data;
    periode = res.periode;
    el('periode').innerHTML = res.daftar_periode
      .map(p => `<option value="${escapeHtml(p.kode)}">${escapeHtml(p.label)}</option>`).join('');
    el('periode').value = periode;
    el('periode').disabled = false;
    renderJurnal();
  }

  const kosong = s => ({ id_siswa: s.id_siswa, nama: s.nama, kehadiran: '', catatan: '', sikap: '', keaktifan: '', tugas: '', sumatif: '' });

  function pilihanPredikat(value) {
    const items = value && !PREDIKAT.includes(value) ? [value, ...PREDIKAT] : PREDIKAT;
    return '<option value="">Pilih...</option>' +
      items.map(p => `<option value="${escapeHtml(p)}" ${p === value ? 'selected' : ''}>${escapeHtml(p)}</option>`).join('');
  }

  // Judul kolom nilai beserta isian "Set Semua"
  function judulNilai([key, label, predikat]) {
    const isian = predikat
      ? `<select class="form-select form-select-sm" data-semua="${key}" aria-label="Nilai ${label} untuk semua siswa">${pilihanPredikat('')}</select>`
      : `<input type="text" inputmode="decimal" class="form-control form-control-sm" data-semua="${key}" placeholder="0-100" aria-label="Nilai ${label} untuk semua siswa">`;
    return `<th style="min-width: ${predikat ? 150 : 120}px;">
      <div class="mb-1">${label}${predikat ? '' : ' (0-100)'}</div>
      ${isian}
      <button type="button" class="btn btn-sm btn-outline-primary w-100 mt-1" data-set="${key}">Set Semua</button>
    </th>`;
  }
  const badge = k => k ? `<span class="badge bg-${WARNA[k]}-subtle text-dark ms-1">${k}</span>` : '<span class="badge bg-secondary-subtle text-secondary ms-1">Belum diisi</span>';

  function renderSiswa() {
    el('tabAbsensi').className = `btn ${view === 'absensi' ? 'btn-primary' : 'btn-outline-primary'}`;
    el('tabNilai').className = `btn ${view === 'nilai' ? 'btn-primary' : 'btn-outline-primary'}`;
    el('btnSemuaHadir').classList.toggle('d-none', view !== 'absensi');
    const kolom = view === 'absensi' ? ['<th>Kehadiran</th>', '<th>Catatan</th>'] : NILAI.map(judulNilai);
    el('siswaHead').innerHTML = `<tr><th>No</th><th>Nama Siswa</th>${kolom.join('')}</tr>`;
    if (!siswa.length) {
      el('siswaBody').innerHTML = rowMessage(kolom.length + 2, el('kelas').value ? 'Tidak ada siswa aktif di kelas ini.' : 'Pilih kelas untuk menampilkan siswa.');
      return;
    }
    el('siswaBody').innerHTML = siswa.map((s, i) => {
      const cells = view === 'absensi' ? `
        <td class="text-nowrap">
          <div class="btn-group btn-group-sm" role="group" aria-label="Kehadiran ${escapeHtml(s.nama)}">
            ${KEHADIRAN.map(k => `<button type="button" class="btn ${s.kehadiran === k ? `btn-${WARNA[k]}` : 'btn-outline-secondary'}" data-hadir="${k}" data-i="${i}" aria-pressed="${s.kehadiran === k}">${k}</button>`).join('')}
          </div>
        </td>
        <td style="min-width: 190px;">
          <button type="button" class="btn btn-sm ${s.catatan ? 'btn-primary' : 'btn-outline-primary'}" data-catatan="${i}"><i class="bi bi-chat-left-text me-1"></i>Catatan</button>
          <input type="text" class="form-control form-control-sm mt-1 ${s.catatan || s.buka ? '' : 'd-none'}" data-field="catatan" data-i="${i}" value="${escapeHtml(s.catatan)}" maxlength="500" placeholder="Catatan siswa" aria-label="Catatan ${escapeHtml(s.nama)}">
        </td>` : NILAI.map(([key, label, predikat]) => predikat ? `
        <td><select class="form-select form-select-sm" data-field="${key}" data-i="${i}" aria-label="${label} ${escapeHtml(s.nama)}">${pilihanPredikat(s[key])}</select></td>` : `
        <td><input type="number" min="0" max="100" step="any" class="form-control form-control-sm" data-field="${key}" data-i="${i}" value="${escapeHtml(s[key])}" aria-label="${label} ${escapeHtml(s.nama)}"></td>`).join('');
      return `<tr><td>${i + 1}</td><td><span class="fw-semibold">${escapeHtml(s.nama)}</span>${badge(s.kehadiran)}</td>${cells}</tr>`;
    }).join('');
  }

  // Data siswa mengikuti kelas yang dipilih
  async function muatSiswa(tersimpan) {
    const kelas = el('kelas').value;
    siswa = [];
    renderSiswa();
    if (!kelas) return;
    el('btnSimpanJurnal').disabled = true;
    const res = await apiCall('jurnal_siswa', { payload: { kelas } });
    if (kelas !== el('kelas').value) return; // kelas sudah diganti lagi
    if (!res.success) return showAlert('danger', res.message);
    el('btnSimpanJurnal').disabled = false;
    const lama = {};
    (tersimpan || []).forEach(s => lama[s.id_siswa] = s);
    siswa = res.data.map(s => Object.assign(kosong(s), lama[s.id_siswa]));
    // Siswa yang sudah pindah/nonaktif tetap tampil pada jurnal lamanya
    (tersimpan || []).filter(s => !res.data.some(a => a.id_siswa === s.id_siswa)).forEach(s => siswa.push(Object.assign({}, s)));
    renderSiswa();
  }

  function tampilForm(show) {
    el('jurnalForm').classList.toggle('d-none', !show);
    el('jurnalListCard').classList.toggle('d-none', show);
  }

  async function bukaJurnal(id) {
    hideAlert();
    let item = null;
    let tersimpan = [];
    if (id) {
      const res = await apiCall('jurnal_detail', { payload: { id, periode } });
      if (!res.success) return showAlert('danger', res.message);
      item = res.data;
      tersimpan = res.siswa;
    }
    editJurnalId = id || '';
    view = 'absensi';
    berubah = false;
    el('jurnalForm').reset();
    el('btnSimpanJurnal').disabled = false;
    el('jurnalFormTitle').textContent = id ? 'Edit Jurnal' : 'Tambah Jurnal';
    fillSelect('mapel', mapelList, item && item.mapel);
    fillSelect('kelas', kelasList, item && item.kelas);
    if (item) {
      el('tanggal').value = item.tanggal;
      el('jamKe').value = item.jam_ke;
      el('materi').value = item.materi;
      el('kejadian').value = item.kejadian;
      el('tindakLanjut').value = item.tindak_lanjut;
    } else {
      const now = new Date();
      el('tanggal').value = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    }
    tampilForm(true);
    await muatSiswa(tersimpan);
  }

  el('btnTambahJurnal').addEventListener('click', () => bukaJurnal());
  el('btnBatalJurnal').addEventListener('click', () => {
    if (berubah && !confirm('Perubahan belum disimpan. Tetap keluar dari form?')) return;
    berubah = false;
    tampilForm(false);
  });
  el('kelas').addEventListener('change', () => muatSiswa());
  el('tabAbsensi').addEventListener('click', () => { view = 'absensi'; renderSiswa(); });
  el('tabNilai').addEventListener('click', () => { view = 'nilai'; renderSiswa(); });
  el('btnSemuaHadir').addEventListener('click', () => {
    siswa.forEach(s => s.kehadiran = 'Hadir');
    berubah = true;
    renderSiswa();
  });

  function setSemua(key) {
    const [, label, predikat] = NILAI.find(n => n[0] === key);
    const value = el('siswaHead').querySelector(`[data-semua="${key}"]`).value.trim().replace(',', '.');
    if (!siswa.length) return showAlert('warning', 'Pilih kelas terlebih dahulu.');
    if (value === '') return showAlert('warning', `Isi dulu nilai ${label} di judul kolom.`);
    if (!predikat && !angkaValid(value)) return showAlert('danger', `Nilai ${label} harus 0 sampai 100.`);
    // Konfirmasi agar nilai yang sudah diisi berbeda tidak tertimpa tanpa sengaja
    if (siswa.some(s => s[key] !== '' && s[key] !== value) && !confirm(`Ganti semua nilai ${label} yang sudah diisi?`)) return;
    hideAlert();
    siswa.forEach(s => s[key] = value);
    berubah = true;
    renderSiswa();
  }

  el('siswaHead').addEventListener('click', e => {
    const button = e.target.closest('button[data-set]');
    if (button) setSemua(button.dataset.set);
  });
  // Enter pada isian "Set Semua" tidak boleh langsung menyimpan jurnal
  el('siswaHead').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.dataset.semua) {
      e.preventDefault();
      setSemua(e.target.dataset.semua);
    }
  });

  el('siswaBody').addEventListener('click', e => {
    const hadir = e.target.closest('button[data-hadir]');
    if (hadir) {
      siswa[hadir.dataset.i].kehadiran = hadir.dataset.hadir;
      berubah = true;
      return renderSiswa();
    }
    const catatan = e.target.closest('button[data-catatan]');
    if (catatan) {
      siswa[catatan.dataset.catatan].buka = true;
      const input = catatan.nextElementSibling;
      input.classList.remove('d-none');
      input.focus();
    }
  });
  el('jurnalForm').addEventListener('input', e => {
    berubah = true;
    const { field, i } = e.target.dataset;
    if (field) siswa[i][field] = e.target.value;
  });
  window.addEventListener('beforeunload', e => { if (berubah) e.preventDefault(); });

  el('jurnalForm').addEventListener('submit', async e => {
    e.preventDefault();
    // Nilai di tab yang tidak sedang tampil juga harus diperiksa
    const salah = siswa.find(s => NILAI.some(([k, , predikat]) => !predikat && !angkaValid(s[k])));
    if (salah) return showAlert('danger', `Nilai ${salah.nama} harus 0 sampai 100.`);

    el('btnSimpanJurnal').disabled = true;
    const res = await apiCall('jurnal_save', { payload: {
      id: editJurnalId, periode, tanggal: el('tanggal').value, jam_ke: el('jamKe').value.trim(), mapel: el('mapel').value,
      kelas: el('kelas').value, materi: el('materi').value.trim(), kejadian: el('kejadian').value.trim(),
      tindak_lanjut: el('tindakLanjut').value.trim(), siswa
    } });
    el('btnSimpanJurnal').disabled = false;
    if (!res.success) return showAlert('danger', res.message);
    berubah = false;
    tampilForm(false);
    showAlert('success', res.message);
    periode = res.periode; // tampilkan semester sesuai tanggal jurnal
    if (jurnalPager) jurnalPager.reset();
    loadJurnal();
  });

  el('jurnalBody').addEventListener('click', async e => {
    const button = e.target.closest('button[data-aksi]');
    if (!button) return;
    if (button.dataset.aksi === 'edit') {
      button.disabled = true;
      await bukaJurnal(button.dataset.id);
      button.disabled = false;
      return;
    }
    if (!confirm('Hapus jurnal ini beserta absensi dan nilainya?')) return;
    button.disabled = true;
    const res = await apiCall('jurnal_delete', { payload: { id: button.dataset.id, periode } });
    showAlert(res.success ? 'success' : 'danger', res.message);
    loadJurnal();
  });

  el('periode').addEventListener('change', () => {
    periode = el('periode').value;
    if (jurnalPager) jurnalPager.reset();
    loadJurnal();
  });

  // ---------- Awal ----------
  el('btnLogout').addEventListener('click', () => logoutSystem('../login.html'));

  if (!requireAuth('guru')) return;
  el(`sec-${aktif}`).classList.remove('d-none');
  document.querySelector(`#menuTabs [data-menu="${aktif}"]`).classList.add('active');

  if (aktif === 'jadwal' || aktif === 'daftar') {
    (async () => {
      const [ref] = await Promise.all([apiCall('jurnal_kelas'), aktif === 'jadwal' ? loadJadwal() : loadJurnal()]);
      if (!ref.success) return showAlert('danger', ref.message);
      kelasList = ref.data;
      mapelList = ref.mapel;
      el('btnTambahJadwal').disabled = false;
      el('btnTambahJurnal').disabled = false;
      if (!kelasList.length) showAlert('warning', 'Belum ada data siswa. Minta Admin mengimpor Data Siswa agar pilihan kelas muncul.');
    })();
  }
})();
