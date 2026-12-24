/**
 * Prints complete HTML directly from a hidden iframe so the POS screen itself
 * is never printed and no preview modal blocks the counter workflow.
 *
 * Note: In standard browsers `window.print()` still shows the browser print
 * dialog unless the browser is launched with `--kiosk-printing` (and a default
 * OS printer is configured). This matches the Pharmacy POS printing flow.
 */
export const printHtmlInHiddenIframe = (html: string) => {
  const iframe = document.createElement('iframe');
  Object.assign(iframe.style, {
    position: 'fixed',
    right: '0',
    bottom: '0',
    width: '0',
    height: '0',
    border: '0',
    visibility: 'hidden',
  });
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    if (document.body.contains(iframe)) document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  let printed = false;
  const doPrint = () => {
    if (printed) return;
    printed = true;
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) document.body.removeChild(iframe);
    }, 1500);
  };

  // Wait for any images (e.g. hospital logo) before printing, with a safety cap
  const imgs = Array.from(doc.querySelectorAll('img'));
  const pending = imgs.filter((img) => !img.complete);
  if (pending.length === 0) {
    setTimeout(doPrint, 150);
    return;
  }

  let remaining = pending.length;
  const onDone = () => {
    remaining -= 1;
    if (remaining <= 0) setTimeout(doPrint, 80);
  };
  pending.forEach((img) => {
    img.addEventListener('load', onDone, { once: true });
    img.addEventListener('error', onDone, { once: true });
  });
  setTimeout(doPrint, 2500);
};
