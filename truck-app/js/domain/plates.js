/**
 * Saudi number plates: three Arabic letters, each with its fixed Latin letter, and one to four digits.
 * A plate is stored as { l: 'حنط', n: '7653' }: the letters in Arabic reading order.
 * The Latin letters stand under the Arabic ones, so they read the other way round: TNJ.
 */
import { latinDigits } from '../lib/format.js';
import { state } from '../state/store.js';

/** The 17 letters in use. */
export const PLATE_LETTERS = {
  ا: 'A',
  ب: 'B',
  ح: 'J',
  د: 'D',
  ر: 'R',
  س: 'S',
  ص: 'X',
  ط: 'T',
  ع: 'E',
  ق: 'G',
  ك: 'K',
  ل: 'L',
  م: 'Z',
  ن: 'N',
  ه: 'H',
  و: 'U',
  ى: 'V',
};

const ARABIC = Object.fromEntries(Object.entries(PLATE_LETTERS).map(([arabic, latin]) => [latin, arabic]));

/** Keyboards write some of these letters in more than one way. */
const SAME = { أ: 'ا', إ: 'ا', آ: 'ا', ي: 'ى', ة: 'ه' };

const reversed = (text) => [...text].reverse().join('');

export const latinLetters = (letters) => reversed([...letters].map((x) => PLATE_LETTERS[x]).join(''));

/** Widths of the Arabic letters in the plate font, in font sizes; the others are about 0.6. */
const WIDTHS = {
  س: 1.03,
  ص: 1.11,
  ب: 0.79,
  ط: 0.78,
  ح: 0.65,
  ق: 0.65,
  ا: 0.3,
  د: 0.45,
  ر: 0.45,
  و: 0.5,
  م: 0.5,
};

/** How much three letters must shrink to stay inside their part of the plate: 1 for most plates. */
export function letterFit(letters) {
  const width = [...letters].reduce((sum, x) => sum + (WIDTHS[x] ?? 0.6), 0);
  return width > 2.05 ? +(2.05 / width).toFixed(2) : 1;
}

/** ٧٦٥٣ for the upper row. */
export const arabicDigits = (digits) => digits.replace(/\d/g, (d) => String.fromCharCode(0x660 + +d));

/** Letters and digits in what was typed or pasted, in either alphabet: 'ح ن ط 7653' or 'TNJ 7653'. */
export function readPlate(text) {
  const typed = latinDigits(text).toUpperCase(),
    arabic = [...typed].map((x) => SAME[x] || x).filter((x) => Object.hasOwn(PLATE_LETTERS, x)),
    latin = [...typed].filter((x) => Object.hasOwn(ARABIC, x));
  return {
    l: arabic.length
      ? arabic.slice(0, 3).join('')
      : reversed(
          latin
            .slice(0, 3)
            .map((x) => ARABIC[x])
            .join(''),
        ),
    n: typed.replace(/\D/g, '').slice(0, 4),
  };
}

export const isPlate = (plate) => plate?.l.length === 3 && plate.n.length > 0;

/** 'ح ن ط 7653' */
export const plateText = (plate) => (isPlate(plate) ? `${[...plate.l].join(' ')} ${plate.n}` : '');

/** Everything a plate can be searched by. */
export const plateSearchText = (plate) =>
  isPlate(plate) ? `${plateText(plate)} ${plate.l} ${latinLetters(plate.l)}` : '';

/** A stored plate, or nothing when it is not a plate. */
export function cleanPlate(plate) {
  const { l, n } = readPlate(`${plate?.l ?? ''}${plate?.n ?? ''}`);
  return isPlate({ l, n }) ? { l, n } : undefined;
}

/** What stops this plate from being saved, or nothing. An empty plate is fine. */
export function plateProblem(plate, ownId) {
  if (!plate?.l && !plate?.n) return '';
  if (!isPlate(plate)) return 'اللوحة 3 حروف ومن رقم إلى 4 أرقام';
  const other = [...state.trucks, ...state.trailers].find(
    (x) => x.id !== ownId && x.plate?.l === plate.l && x.plate.n === plate.n,
  );
  return other ? `هذه اللوحة مسجّلة على ${other.name}` : '';
}
