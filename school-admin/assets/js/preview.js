// Pratinjau berkas dalam modal. Menerima hasil unduhan dari server (file_name, base64_data)
const PREVIEW_TYPES = {
  pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
  mp4: 'video/mp4', html: 'text/html;charset=utf-8'
};

function showFilePreview(res) {
  const ext = String(res.file_name).split('.').pop().toLowerCase();
  let modalEl = document.getElementById('filePreviewModal');
  if (!modalEl) {
    modalEl = document.createElement('div');
    modalEl.className = 'modal fade';
    modalEl.id = 'filePreviewModal';
    modalEl.tabIndex = -1;
    modalEl.innerHTML = `
      <div class="modal-dialog modal-xl modal-dialog-scrollable">
        <div class="modal-content">
          <div class="modal-header">
            <h6 class="modal-title fw-bold text-primary text-break"></h6>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button>
          </div>
          <div class="modal-body p-0"></div>
        </div>
      </div>`;
    document.body.appendChild(modalEl);
    modalEl.addEventListener('hidden.bs.modal', () => {
      if (modalEl.previewUrl) URL.revokeObjectURL(modalEl.previewUrl);
      modalEl.previewUrl = null;
      modalEl.querySelector('.modal-body').innerHTML = '';
    });
  }

  const body = modalEl.querySelector('.modal-body');
  modalEl.querySelector('.modal-title').textContent = `Pratinjau • ${res.file_name}`;

  if (!PREVIEW_TYPES[ext]) {
    body.innerHTML = '<div class="p-5 text-center text-muted">Format ini belum bisa dipratinjau. Gunakan tombol Unduh untuk membukanya.</div>';
  } else {
    const bytes = Uint8Array.from(atob(res.base64_data), c => c.charCodeAt(0));
    if (modalEl.previewUrl) URL.revokeObjectURL(modalEl.previewUrl);
    const url = modalEl.previewUrl = URL.createObjectURL(new Blob([bytes], { type: PREVIEW_TYPES[ext] }));
    if (['jpg', 'jpeg', 'png'].includes(ext)) {
      body.innerHTML = `<div class="p-3 text-center bg-light"><img src="${url}" class="img-fluid rounded" alt="Pratinjau"></div>`;
    } else if (ext === 'mp4') {
      body.innerHTML = `<video src="${url}" class="w-100" style="max-height:75vh;" controls></video>`;
    } else {
      // HTML dijalankan tanpa script agar tidak bisa mengakses sesi login
      body.innerHTML = `<iframe src="${url}" ${ext === 'html' ? 'sandbox=""' : ''} class="w-100 border-0" style="height:75vh;" title="Pratinjau"></iframe>`;
    }
  }
  bootstrap.Modal.getOrCreateInstance(modalEl).show();
}
