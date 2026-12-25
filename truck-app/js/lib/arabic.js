/**
 * Comparing Arabic words that people write in different ways.
 */
import { latinDigits } from './format.js';

/** Same letters whatever way a word was typed: أ/ا, ة/ه, ى/ي, and Arabic digits. */
export const searchKey = (text) =>
  latinDigits(text)
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064b-\u0652]/g, '');

/** A name as a key: the same workshop or job, whatever the spaces and spelling. */
export const nameKey = (text) =>
  searchKey(String(text || ''))
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
