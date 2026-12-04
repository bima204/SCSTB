/**
 * Format ISO/MySQL timestamp string menjadi format WIB yang rapi: "02 Des 2026, 10:00 WIB".
 */
export function formatTanggalWIB(dateStr?: string | null): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;

  const tanggal = d.toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const jam = d
    .toLocaleTimeString('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    .replace('.', ':');

  return `${tanggal}, ${jam} WIB`;
}
