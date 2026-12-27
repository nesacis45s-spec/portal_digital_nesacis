function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (n <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(n) / Math.log(1024)), units.length - 1);
  return `${(n / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
}

function formatTanggalId(isoString) {
  if (!isoString) return '-';
  const d = new Date(isoString);
  return Number.isNaN(d.getTime()) ? isoString : d.toLocaleDateString('id-ID');
}
