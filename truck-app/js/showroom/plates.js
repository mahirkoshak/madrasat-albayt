/**
 * The vehicle's own number plate on the 3D truck and trailer: long shape, digits, strip, letters.
 */
import { arabicDigits, isPlate, latinLetters } from '../domain/plates.js';

const WIDTH = 1040,
  HEIGHT = 220,
  STRIP = 130,
  FONT = 'Plate, Arial, sans-serif';

function drawPlate(c, { l, n }) {
  const side = (WIDTH - STRIP) / 2,
    middle = HEIGHT / 2;
  c.fillStyle = '#14110e';
  c.fillRect(0, 0, WIDTH, HEIGHT);
  c.fillStyle = '#f7f6f2';
  c.fillRect(6, 6, WIDTH - 12, HEIGHT - 12);
  c.fillStyle = '#fdc614';
  c.fillRect(side, 6, STRIP, HEIGHT - 12);
  c.fillStyle = '#14110e';
  c.fillRect(side - 4, 6, 4, HEIGHT - 12);
  c.fillRect(side + STRIP, 6, 4, HEIGHT - 12);
  c.fillRect(6, middle - 2, side - 10, 4);
  c.fillRect(side + STRIP, middle - 2, side - 6, 4);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  // One place for every sign, so that each Latin letter stands under its Arabic letter.
  // `rise` is the middle of the signs above the baseline, from tools/plate-fonts.py
  const row = (signs, size, rise, left, y) => {
    c.font = `400 ${size}px ${FONT}`;
    [...signs].forEach((sign, i) =>
      c.fillText(sign, left + ((i + 0.5) * (side - 70)) / signs.length + 35, y + rise * size),
    );
  };
  const upper = middle / 2 + 2,
    lower = middle * 1.5 - 1;
  row(arabicDigits(n), 112, 0.299, 0, upper);
  row([...l].reverse().join(''), 90, 0.237, side + STRIP, upper);
  row(n, 100, 0.345, 0, lower);
  row(latinLetters(l), 92, 0.345, side + STRIP, lower);
  c.textBaseline = 'middle';
  c.font = '700 26px Arial, sans-serif';
  c.fillText('السعودية', side + STRIP / 2, middle - 52);
  c.font = '700 48px Arial, sans-serif';
  c.fillText('KSA', side + STRIP / 2, middle - 8);
  c.beginPath();
  c.moveTo(side + STRIP / 2, middle + 28);
  c.lineTo(side + STRIP / 2 + 26, middle + 74);
  c.lineTo(side + STRIP / 2 - 26, middle + 74);
  c.fill();
}

/**
 * A plate that faces along x (`facing` 1 forward, -1 back), or nothing when the vehicle has none on record.
 * `texture(w, h, draw)` comes from the showroom.
 */
export function plateMesh({ T, texture, redraw }, plate, { x, y, z = 0, width, height, facing }) {
  if (!isPlate(plate)) return null;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(width, height),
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
