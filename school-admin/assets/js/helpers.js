// Daftar bertahap: tampilkan sebagian, sisanya lewat tombol "Tampilkan lebih banyak"
function createPager(anchorEl, size, render) {
  let limit = size;
  const wrap = document.createElement('div');
  wrap.className = 'text-center mt-3 d-none';
  wrap.innerHTML = '<button type="button" class="btn btn-sm btn-outline-primary"></button>';
  anchorEl.after(wrap);
  const button = wrap.firstChild;
  button.addEventListener('click', () => {
    limit += size;
    render();
  });
  return {
    slice(list) {
      wrap.classList.toggle('d-none', list.length <= limit);
      button.textContent = `Tampilkan lebih banyak (${Math.min(limit, list.length)} dari ${list.length})`;
      return list.slice(0, limit);
    },
    reset() {
      limit = size;
    }
  };
}

// Pustaka Excel cukup besar, jadi baru dimuat saat tombol Impor/Template dipakai
let xlsxPromise = null;
function loadXLSX() {
  if (window.XLSX) return Promise.resolve();
  if (!xlsxPromise) {
    xlsxPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
      script.onload = () => resolve();
      script.onerror = () => {
        xlsxPromise = null; // boleh dicoba lagi
        script.remove();
        reject(new Error('Pustaka Excel gagal dimuat. Periksa koneksi lalu coba lagi.'));
      };
      document.head.appendChild(script);
    });
  }
  return xlsxPromise;
}
