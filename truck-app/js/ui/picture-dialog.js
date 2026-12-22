/**
 * A picture in full, over the page.
 */
export function openPicture(src, alt) {
  const d = document.createElement('dialog');
  d.className = 'full';
  d.innerHTML = '<img /><button type="button">إغلاق</button>';
  d.firstChild.src = src;
  d.firstChild.alt = alt;
  d.onclick = () => d.close();
  d.onclose = () => d.remove();
  document.body.append(d);
  d.showModal();
}
