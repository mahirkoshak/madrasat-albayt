/**
 * A paper that is a picture or a PDF. The ledger keeps {pic: key, pdf: 1}, the file itself is in the picture store.
 */
import { shrinkImage } from './dom.js';
import { escapeHtml } from './format.js';
import { keepPicture, pictureStore } from './pictures.js';
import { toast } from '../ui/toast.js';

const MAX_PDF_MB = 8;

const readFile = (file) =>
  new Promise((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result);
    reader.onerror = fail;
    reader.readAsDataURL(file);
  });

/** Keep a chosen file; then(paper) gets what the ledger stores. */
export async function keepPaper(file, then) {
  if (file.type !== 'application/pdf')
    return shrinkImage(file, (url) => keepPicture(url).then((pic) => then({ pic })), 1500, 0.75);
  if (file.size > MAX_PDF_MB * 1e6) return toast(`الملف أكبر من ${MAX_PDF_MB} ميجابايت`);
  const key = await keepPicture(await readFile(file));
  if (!key.startsWith('pic')) return toast('منع المتصفح حفظ الملف');
  then({ pic: key, pdf: 1 });
}

/** Button that opens a kept paper. */
export const paperHtml = (paper, label) =>
  !paper?.pic
    ? ''
    : paper.pdf
      ? /* HTML */ `<button type="button" data-act="openpdf" data-v="${escapeHtml(paper.pic)}">
          فتح ${label}
        </button>`
      : /* HTML */ `<span class="ph"><img alt="${label}" data-pic="${escapeHtml(paper.pic)}" /></span>`;

/** Show a kept PDF in a new tab. */
export async function openPdf(key) {
  const tab = window.open('', '_blank'),
    data = await pictureStore.get(key).catch(() => '');
  if (!/^data:application\/pdf/.test(data || '')) {
    tab?.close();
    return toast('الملف غير موجود على هذا الجهاز');
  }
  const url = URL.createObjectURL(await (await fetch(data)).blob());
  if (tab) tab.location = url;
  else location.assign(url);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
