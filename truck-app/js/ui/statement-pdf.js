/**
 * The statement of account as a PDF file, drawn page by page.
 */
import { formatDecimal } from '../lib/format.js';
import { pdfFromCanvases } from '../lib/pdf.js';

const PAGE = [1240, 1754],
  EDGE = 84,
  ROW = 54,
  FAMILY = '"IBM Plex Sans Arabic", Tahoma, sans-serif',
  INK = '#1d1914',
  SOFT = '#6d6457',
  LINE = '#ddd5c8',
  RED = '#b71f2b';

/** Columns from the right: [title, right edge, width]. */
const RIGHT = PAGE[0] - EDGE,
  COLUMNS = [
    ['التاريخ', RIGHT, 150],
    ['البيان', RIGHT - 160, 470],
    ['المطلوب', RIGHT - 650, 130],
    ['المدفوع', RIGHT - 800, 130],
    ['الرصيد', RIGHT - 950, 122],
  ];

const fullDate = (t) =>
  new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(t);
const shortDate = (t) =>
  new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(t);

/** An amount with its minus sign at the left, whatever the direction of the text. */
const amount = (v) => `\u2066${v < 0 ? '−' : ''}${formatDecimal(Math.abs(v))}\u2069`;

const loadPicture = (src) =>
  new Promise((done) => {
    const picture = new Image();
    picture.onload = () => done(picture);
    picture.onerror = () => done(null);
    picture.src = src;
  });

/** Write a text that ends at x, shortened to fit. */
function write(ctx, text, x, y, { size = 26, bold = false, color = INK, width = Infinity } = {}) {
  ctx.font = `${bold ? 600 : 400} ${size}px ${FAMILY}`;
  ctx.fillStyle = color;
  let shown = text;
  while (ctx.measureText(shown).width > width && shown.length > 2) shown = shown.slice(0, -2).trim() + '…';
  ctx.fillText(shown, x, y);
}

function rule(ctx, y, color = LINE, weight = 2) {
  ctx.fillStyle = color;
  ctx.fillRect(EDGE, y, PAGE[0] - 2 * EDGE, weight);
}

function newPage() {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = PAGE;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, ...PAGE);
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  return [canvas, ctx];
}

function tableHead(ctx, y) {
  ctx.fillStyle = '#f4efe7';
  ctx.fillRect(EDGE, y, PAGE[0] - 2 * EDGE, ROW);
  for (const [title, x] of COLUMNS)
    write(ctx, title, x - 12, y + ROW / 2, { size: 23, bold: true, color: SOFT });
  return y + ROW;
}

function tableRow(ctx, y, cells, bold) {
  cells.forEach((text, i) =>
    write(ctx, text, COLUMNS[i][1] - 12, y + ROW / 2, { size: 23, bold, width: COLUMNS[i][2] }),
  );
  rule(ctx, y + ROW - 1, LINE, 1);
  return y + ROW;
}

/**
 * statement: from clientStatement(). customer: { name, tax }. company: { name, phone }.
 */
export async function statementPdf({ statement, customer, company, late }) {
  await Promise.all(
    [400, 600].map((w) => document.fonts?.load(`${w} 24px "IBM Plex Sans Arabic"`, 'كشف 12')),
  );
  const logo = await loadPicture('img/logo.svg'),
    pages = [];
  let [canvas, ctx] = newPage();
  pages.push([canvas, ctx]);
  if (logo) ctx.drawImage(logo, RIGHT - 104, EDGE, 104, 104);
  write(ctx, company.name, RIGHT - 128, EDGE + 34, { size: 34, bold: true });
  if (company.phone)
    write(ctx, `\u2066${company.phone}\u2069`, RIGHT - 128, EDGE + 80, { size: 24, color: SOFT });
  ctx.textAlign = 'left';
  write(ctx, 'كشف حساب', EDGE, EDGE + 34, { size: 34, bold: true });
  write(ctx, fullDate(Date.now()), EDGE, EDGE + 80, { size: 24, color: SOFT });
  ctx.textAlign = 'right';
  rule(ctx, EDGE + 128, RED, 4);
  write(ctx, customer.name, RIGHT, EDGE + 182, { size: 32, bold: true, width: PAGE[0] - 2 * EDGE });
  write(
    ctx,
    [customer.tax && `الرقم الضريبي ${customer.tax}`, 'المبالغ بالريال شاملة الضريبة']
      .filter(Boolean)
      .join('، '),
    RIGHT,
    EDGE + 228,
    { size: 23, color: SOFT },
  );
  let y = tableHead(ctx, EDGE + 270);
  const { opening, rows, balance, charged, paid } = statement;
  if (opening) y = tableRow(ctx, y, ['', 'رصيد سابق', '', '', amount(opening)]);
  for (const x of rows) {
    if (y + ROW > PAGE[1] - EDGE - 60) {
      [canvas, ctx] = newPage();
      pages.push([canvas, ctx]);
      y = tableHead(ctx, EDGE);
    }
    y = tableRow(ctx, y, [
      shortDate(x.at),
      [x.text, x.note].filter(Boolean).join('، '),
      x.charge ? amount(x.charge) : '',
      x.paid ? amount(x.paid) : '',
      amount(x.balance),
    ]);
  }
  if (y + 220 > PAGE[1] - EDGE - 60) {
    [canvas, ctx] = newPage();
    pages.push([canvas, ctx]);
    y = EDGE;
  }
  y = tableRow(ctx, y, ['', 'المجموع', amount(charged), amount(paid), amount(balance)], true);
  write(
    ctx,
    balance < 0 ? `لكم رصيد ${amount(-balance)} ريال` : `الرصيد المستحق ${amount(balance)} ريال`,
    RIGHT,
    y + 62,
    { size: 34, bold: true },
  );
  if (late) write(ctx, `منه ${amount(late)} ريال حان موعد سداده`, RIGHT, y + 112, { size: 25, color: RED });
  pages.forEach(([, c], i) => {
    c.textAlign = 'center';
    write(c, `${i + 1} / ${pages.length}`, PAGE[0] / 2, PAGE[1] - EDGE + 10, { size: 20, color: SOFT });
  });
  return pdfFromCanvases(pages.map(([c]) => c));
}
