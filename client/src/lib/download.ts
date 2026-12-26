/** Quotes a CSV cell. A leading quote mark stops spreadsheets from running it as a formula. */
function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function saveFile(file: Blob, filename: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  // Phones can need a while before they read the file.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function downloadCsv(filename: string, rows: string[][]) {
  const text = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
  saveFile(new Blob([`\uFEFF${text}`], { type: 'text/csv;charset=utf-8' }), filename);
}
