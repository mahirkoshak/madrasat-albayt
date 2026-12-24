/**
 * A PDF made of pictures, one for each page. The browser draws the Arabic text, so no font file is needed.
 */
const A4 = [595.28, 841.89];

const jpegBytes = async (canvas) =>
  new Uint8Array(await (await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.9))).arrayBuffer());

/** Canvases with the shape of A4 → PDF blob. */
export async function pdfFromCanvases(canvases) {
  const parts = [],
    offsets = [],
    encoder = new TextEncoder();
  let length = 0;
  const write = (x) => {
      const bytes = typeof x === 'string' ? encoder.encode(x) : x;
      parts.push(bytes);
      length += bytes.length;
    },
    object = (id, ...content) => {
      offsets[id] = length;
      write(`${id} 0 obj\n`);
      content.forEach(write);
      write('\nendobj\n');
    },
    pageId = (i) => 3 + i * 3;

  write('%PDF-1.4\n');
  object(1, '<</Type/Catalog/Pages 2 0 R>>');
  object(
    2,
    `<</Type/Pages/Count ${canvases.length}/Kids[${canvases.map((_, i) => `${pageId(i)} 0 R`).join(' ')}]>>`,
  );
  for (const [i, canvas] of canvases.entries()) {
    const id = pageId(i),
      picture = await jpegBytes(canvas),
      drawing = `q ${A4[0]} 0 0 ${A4[1]} 0 0 cm /P Do Q`;
    object(
      id,
      `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${A4.join(' ')}]/Resources<</XObject<</P ${id + 2} 0 R>>>>/Contents ${id + 1} 0 R>>`,
    );
    object(id + 1, `<</Length ${drawing.length}>>stream\n${drawing}\nendstream`);
    object(
      id + 2,
      `<</Type/XObject/Subtype/Image/Width ${canvas.width}/Height ${canvas.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${picture.length}>>stream\n`,
      picture,
      '\nendstream',
    );
  }
  const start = length,
    count = offsets.length;
  write(
    `xref\n0 ${count}\n0000000000 65535 f \n${offsets
      .slice(1)
      .map((x) => String(x).padStart(10, '0') + ' 00000 n \n')
      .join('')}trailer<</Size ${count}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`,
  );
  return new Blob(parts, { type: 'application/pdf' });
}
