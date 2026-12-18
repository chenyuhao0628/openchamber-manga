import type { GlobalPreferences, PrivacyStyle } from '../shared/types.ts';

export function maskDisplayTitle(title: string, maskEnabled: boolean): string {
  if (!maskEnabled) return title;
  const chars = [...title.trim()];
  if (chars.length === 0) return '***';
  if (chars.length === 1) return '*';
  return `${chars[0]}***`;
}

export function computeMosaicGrid(
  naturalWidth: number,
  naturalHeight: number,
  targetCols: number = 12,
): { cols: number; rows: number } {
  const cols = Math.max(6, Math.min(24, Math.round(targetCols)));
  if (!naturalWidth || !naturalHeight || naturalWidth <= 0 || naturalHeight <= 0) {
    return { cols, rows: Math.round(cols * 1.4) };
  }
  const aspect = naturalHeight / naturalWidth;
  const rows = Math.max(6, Math.min(36, Math.round(cols * aspect)));
  return { cols, rows };
}

export function shouldSkipCoverFetch(prefs: Pick<GlobalPreferences, 'privacyMode' | 'privacyStyle'>): boolean {
  return prefs.privacyMode && prefs.privacyStyle === 'solid';
}

export function coverPrivacyClass(
  prefs: Pick<GlobalPreferences, 'privacyMode' | 'privacyStyle'>,
): string {
  if (!prefs.privacyMode) return '';
  return ` is-privacy-${prefs.privacyStyle}`;
}

/**
 * Renders a genuine chunky pixel-mosaic image into an offscreen canvas so the
 * original cover is never flashed unmasked while privacy mosaic mode is active.
 */
export function renderMosaicDataUrl(
  img: HTMLImageElement,
  cols: number = 12,
): string | null {
  try {
    const { cols: gridW, rows: gridH } = computeMosaicGrid(
      img.naturalWidth,
      img.naturalHeight,
      cols,
    );
    const tiny = document.createElement('canvas');
    tiny.width = gridW;
    tiny.height = gridH;
    const tctx = tiny.getContext('2d');
    if (!tctx) return null;
    tctx.imageSmoothingEnabled = true;
    tctx.drawImage(img, 0, 0, gridW, gridH);

    // Upscale with nearest-neighbor smoothing disabled for crisp mosaic squares
    const out = document.createElement('canvas');
    const scale = 16;
    out.width = gridW * scale;
    out.height = gridH * scale;
    const octx = out.getContext('2d');
    if (!octx) return null;
    octx.imageSmoothingEnabled = false;
    octx.drawImage(tiny, 0, 0, gridW, gridH, 0, 0, out.width, out.height);
    return out.toDataURL('image/png');
  } catch {
    return null;
  }
}

export function applyLoadedCoverWithPrivacy(
  targetImg: HTMLImageElement,
  sourceUrl: string,
  privacyMode: boolean,
  privacyStyle: PrivacyStyle,
  isAlive: () => boolean,
): void {
  if (!privacyMode || privacyStyle === 'blur') {
    targetImg.src = sourceUrl;
    targetImg.classList.add('is-loaded');
    return;
  }
  if (privacyStyle === 'solid') {
    targetImg.removeAttribute('src');
    targetImg.classList.remove('is-loaded');
    return;
  }
  // True pixel-mosaic: decode off-DOM first, draw pixelated mosaic, then reveal
  const probe = new Image();
  probe.decoding = 'async';
  probe.onload = () => {
    if (!isAlive() || !targetImg.isConnected) return;
    const mosaicUrl = renderMosaicDataUrl(probe, 12);
    if (mosaicUrl) {
      targetImg.src = mosaicUrl;
      targetImg.classList.add('is-loaded', 'is-mosaic-bitmap');
    } else {
      // Fallback to CSS blur if canvas is unavailable
      targetImg.src = sourceUrl;
      targetImg.classList.add('is-loaded', 'is-mosaic-fallback');
    }
  };
  probe.onerror = () => {
    // Keep placeholder if decoding fails
  };
  probe.src = sourceUrl;
}
