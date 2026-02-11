type ImageCandidate = {
  url: string;
  width: number;
  height: number;
  filename: string;
  reason: string;
  title: string;
  index: number;
  page: string;
};

export {};

const MIN_EDGE = 80;

function textFrom(el: Element | null): string {
  if (!el) return '';
  const text = el.textContent || '';
  return text.replace(/\s+/g, ' ').trim();
}

function findFigcaption(img: HTMLImageElement): string {
  const figure = img.closest('figure');
  if (!figure) return '';
  const caption = figure.querySelector('figcaption');
  return textFrom(caption);
}

function findNearestHeading(start: Element): string {
  const headingSelector = 'h1, h2, h3, h4, h5, h6';
  let node: Element | null = start;

  for (let depth = 0; depth < 6 && node; depth++) {
    let sibling: Element | null = node.previousElementSibling;

    for (let step = 0; step < 6 && sibling; step++) {
      if (sibling.matches(headingSelector)) {
        return textFrom(sibling);
      }
      const nested = sibling.querySelector(headingSelector);
      if (nested) {
        return textFrom(nested);
      }
      sibling = sibling.previousElementSibling;
    }

    node = node.parentElement;
  }

  return '';
}

function findParentAnchorTitle(img: HTMLImageElement): string {
  const anchor = img.closest('a[title]');
  return anchor ? anchor.getAttribute('title') || '' : '';
}

function sanitizePart(input: string): string {
  const cleaned = input
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.replace(/[. ]+$/g, '');
}

function truncate(input: string, maxLen: number): string {
  if (input.length <= maxLen) return input;
  return input.slice(0, Math.max(0, maxLen));
}

function getExtension(url: string): string {
  try {
    if (url.startsWith('data:')) {
      const match = url.match(/^data:([^;]+)/i);
      if (match && match[1]) {
        const mime = match[1].toLowerCase();
        if (mime.includes('png')) return 'png';
        if (mime.includes('jpeg') || mime.includes('jpg')) return 'jpg';
        if (mime.includes('gif')) return 'gif';
        if (mime.includes('webp')) return 'webp';
        if (mime.includes('svg')) return 'svg';
      }
      return 'png';
    }

    const cleanUrl = url.split('#')[0].split('?')[0];
    const last = cleanUrl.split('/').pop() || '';
    const ext = last.includes('.') ? last.split('.').pop() || '' : '';
    const lowered = ext.toLowerCase();

    if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(lowered)) {
      return lowered === 'jpeg' ? 'jpg' : lowered;
    }
  } catch {
    return 'jpg';
  }

  return 'jpg';
}

function buildFilename(page: string, index: number, title: string, ext: string, used: Set<string>): string {
  const safePage = truncate(sanitizePart(page) || 'page', 30);
  let safeTitle = sanitizePart(title);
  const maxBaseLen = 60;
  const needsTitle = safeTitle.length > 0;
  const basePrefix = safePage;
  const allowedTitle = needsTitle ? Math.max(1, maxBaseLen - (basePrefix.length + 1)) : 0;
  if (needsTitle) {
    safeTitle = truncate(safeTitle, allowedTitle);
  }

  let base = needsTitle ? `${basePrefix}_${safeTitle}` : basePrefix;
  if (base.length > maxBaseLen) {
    base = truncate(base, maxBaseLen);
  }

  let filename = `${base}.${ext}`;
  if (!used.has(filename)) {
    used.add(filename);
    return filename;
  }

  const indexSuffix = `_${index}`;
  const allowedWithIndex = Math.max(1, maxBaseLen - indexSuffix.length);
  let baseWithIndex = truncate(base, allowedWithIndex) + indexSuffix;
  filename = `${baseWithIndex}.${ext}`;
  if (!used.has(filename)) {
    used.add(filename);
    return filename;
  }

  let counter = 2;
  while (true) {
    const suffix = `_dup${counter}`;
    const allowed = Math.max(1, maxBaseLen - suffix.length);
    base = truncate(base, allowed) + suffix;
    filename = `${base}.${ext}`;
    if (!used.has(filename)) {
      used.add(filename);
      return filename;
    }
    counter += 1;
  }
}

function pickTitle(img: HTMLImageElement): { title: string; reason: string } {
  const figcaption = findFigcaption(img);
  if (figcaption) return { title: figcaption, reason: 'figcaption' };

  const alt = img.getAttribute('alt') || '';
  if (alt.trim()) return { title: alt, reason: 'alt' };

  const heading = findNearestHeading(img);
  if (heading) return { title: heading, reason: 'heading' };

  const anchorTitle = findParentAnchorTitle(img);
  if (anchorTitle.trim()) return { title: anchorTitle, reason: 'parent a@title' };

  const docTitle = document.title || '';
  if (docTitle.trim()) return { title: docTitle, reason: 'document.title' };

  return { title: 'image', reason: 'fallback' };
}

function normalizeForCompare(input: string): string {
  return sanitizePart(input).replace(/[_ ]/g, '').toLowerCase();
}

function collectImages(): ImageCandidate[] {
  const images = Array.from(document.images);
  const used = new Set<string>();
  const page = document.title || location.hostname;
  const results: ImageCandidate[] = [];

  let index = 1;
  for (const img of images) {
    const width = img.naturalWidth || 0;
    const height = img.naturalHeight || 0;
    if (Math.min(width, height) < MIN_EDGE) continue;

    const url = img.currentSrc || img.src;
    if (!url) continue;

    let { title, reason } = pickTitle(img);
    const pageNorm = normalizeForCompare(page);
    const titleNorm = normalizeForCompare(title);
    if (pageNorm && titleNorm && (pageNorm.includes(titleNorm) || titleNorm.includes(pageNorm))) {
      title = '';
      reason = `${reason} (deduped)`;
    }
    const ext = getExtension(url);
    if (ext === 'svg') continue;
    const filename = buildFilename(page, index, title, ext, used);

    results.push({
      url,
      width,
      height,
      filename,
      reason,
      title,
      index,
      page
    });

    index += 1;
  }

  return results;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'collect-images') {
    const items = collectImages();
    sendResponse({ items });
    return true;
  }
  return false;
});
