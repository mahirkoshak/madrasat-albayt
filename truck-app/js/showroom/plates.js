/**
 * The vehicle's own number plate on the 3D truck and trailer: real size and proportions.
 */
import { arabicDigits, isPlate, latinLetters, letterFit } from '../domain/plates.js';

/** The standard plate is 335 x 155 mm. The drawing has 3 dots for each of them. */
export const PLATE_SIZE = { width: 0.335, height: 0.155 };
const WIDTH = 1005,
  HEIGHT = 465,
  EDGE = 14,
  DIGITS = 480,
  LETTERS = 343,
  LINE = 8,
  FONT = 'Plate, Arial, sans-serif';

function drawPlate(c, { l, n }) {
  const cell = (HEIGHT - 2 * EDGE - LINE) / 2,
    lettersAt = EDGE + DIGITS + LINE,
    stripAt = lettersAt + LETTERS + LINE,
    strip = WIDTH - EDGE - stripAt,
    rows = [EDGE, EDGE + cell + LINE];
  c.fillStyle = '#14110e';
  c.fillRect(0, 0, WIDTH, HEIGHT);
  c.fillStyle = '#f7f6f2';
  for (const y of rows) {
    c.fillRect(EDGE, y, DIGITS, cell);
    c.fillRect(lettersAt, y, LETTERS, cell);
  }
  c.fillStyle = '#fdc614';
  c.fillRect(stripAt, EDGE, strip, HEIGHT - 2 * EDGE);
  c.fillStyle = '#14110e';
  c.textAlign = 'center';
  // One place for every sign, so that each Latin letter stands under its Arabic letter.
  // `rise` is the middle of the signs above the baseline, from tools/plate-fonts.py
  const write = (signs, size, rise, left, width, y) => {
    c.font = `400 ${size}px ${FONT}`;
    [...signs].forEach((sign, i) =>
      c.fillText(sign, left + 16 + ((i + 0.5) * (width - 32)) / signs.length, y + cell / 2 + rise * size),
    );
  };
  write(arabicDigits(n), 232, 0.299, EDGE, DIGITS, rows[0]);
  write([...l].reverse().join(''), 150 * letterFit(l), 0.237, lettersAt, LETTERS, rows[0]);
  write(n, 208, 0.345, EDGE, DIGITS, rows[1]);
  write(latinLetters(l), 150, 0.345, lettersAt, LETTERS, rows[1]);
  const middle = stripAt + strip / 2;
  c.font = '700 32px Arial, sans-serif';
  c.fillText('السعودية', middle, 70);
  c.font = '700 84px Arial, sans-serif';
  [...'KSA'].forEach((sign, i) => c.fillText(sign, middle, 162 + i * 88));
  c.beginPath();
  c.moveTo(middle, 366);
  c.lineTo(middle + 38, 434);
  c.lineTo(middle - 38, 434);
  c.fill();
}

/**
 * A plate that faces along x (`facing` 1 forward, -1 back), or nothing when the vehicle has none on record.
 * `texture(w, h, draw)` comes from the showroom.
 */
export function plateMesh({ T, texture, redraw }, plate, { x, y, z = 0, facing }) {
  if (!isPlate(plate)) return null;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(PLATE_SIZE.width, PLATE_SIZE.height),
    new T.MeshStandardMaterial({ map: texture(WIDTH, HEIGHT, (c) => drawPlate(c, plate)), roughness: 0.45 }),
  );
  document.fonts?.load(`90px ${FONT}`, 'A1ا١').then(() => {
    const { map } = mesh.material;
    drawPlate(map.image.getContext('2d'), plate);
    map.needsUpdate = true;
    redraw();
  });
  mesh.position.set(x, y, z);
  mesh.rotation.y = (facing * Math.PI) / 2;
  return mesh;
}
