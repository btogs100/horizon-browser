// Hands a file to the player. On a normal website this is a download; inside a page hosted on claude.ai, where plain downloads are
// blocked, the file goes through the host's own save dialog.
const host = window.claude?.use
  ? Promise.race([
      Promise.resolve(window.claude.use('downloads')).catch(() => null),
      new Promise((r) => setTimeout(() => r(null), 60000)),
    ])
  : null;

/** @returns {Promise<'saved'|'declined'|'failed'>} */
export async function saveFile(filename, data, type) {
  try {
    if (host) {
      const d = await host;
      if (!d) return 'failed';
      await d.save({ filename, data });
      return 'saved';
    }
    const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
    const a = Object.assign(document.createElement('a'), { href: url, download: filename });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return 'saved';
  } catch (e) {
    return e?.code === 'declined' ? 'declined' : 'failed';
  }
}
