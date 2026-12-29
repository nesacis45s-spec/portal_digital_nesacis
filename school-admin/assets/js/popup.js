// Pop-up pemberitahuan berhasil (memakai modal Bootstrap)
function showSuccessPopup(message) {
  let modalEl = document.getElementById('successPopup');
  if (!modalEl) {
    modalEl = document.createElement('div');
    modalEl.className = 'modal fade';
    modalEl.id = 'successPopup';
    modalEl.tabIndex = -1;
    modalEl.innerHTML = `
      <div class="modal-dialog modal-dialog-centered modal-sm">
        <div class="modal-content text-center p-4">
          <i class="bi bi-check-circle-fill text-success" style="font-size: 3rem;"></i>
          <h6 class="fw-bold mt-2">Upload Berhasil</h6>
          <p class="small text-muted" id="successPopupText"></p>
          <button type="button" class="btn btn-sm btn-primary" data-bs-dismiss="modal">OK</button>
        </div>
      </div>`;
    document.body.appendChild(modalEl);
  }
  modalEl.querySelector('#successPopupText').textContent = message;
  bootstrap.Modal.getOrCreateInstance(modalEl).show();
}
