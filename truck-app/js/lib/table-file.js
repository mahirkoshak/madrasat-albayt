/**
 * A table as a file that Excel opens: CSV with a mark that keeps the Arabic letters.
 */
import { shareFile } from './share.js';

/** One cell. A text that starts like a formula must not run in Excel. */
const cell = (v) => {
  const text = String(v ?? '');
  const safe = typeof v === 'number' ? text : text.replace(/^[=+@\t\r-]/, "'$&");
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export const toCsv = (rows) => rows.map((r) => r.map(cell).join(',')).join('\r\n');

export const shareTable = (name, rows) =>
  shareFile(new File(['\ufeff' + toCsv(rows)], name + '.csv', { type: 'text/csv;charset=utf-8' }), name);
