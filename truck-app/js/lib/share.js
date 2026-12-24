/**
 * Handing a file over: the share sheet on a phone (WhatsApp, mail, print), a download elsewhere.
 */
function download(file) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

export async function shareFile(file, title) {
  const phone = matchMedia('(pointer: coarse)').matches;
  if (!phone || !navigator.canShare?.({ files: [file] })) return download(file);
  try {
    await navigator.share({ files: [file], title });
  } catch (error) {
    if (error.name !== 'AbortError') download(file); // not allowed inside this page
  }
}
