/** SSR-safe platform & input-modality helpers. */

export function isApplePlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform || nav.platform || nav.userAgent || '';
  return /mac|iphone|ipad|ipod/i.test(platform);
}

/** Modifier key glyph for shortcut hints: ⌘ on Apple, Ctrl elsewhere. */
export function modKeyLabel(): string {
  return isApplePlatform() ? '⌘' : 'Ctrl';
}

/** Formats a combo such as `mod+k` → `⌘K` / `Ctrl K`. */
export function formatShortcut(combo: string): string {
  const apple = isApplePlatform();
  const parts = combo.split('+').map((p) => {
    const k = p.trim().toLowerCase();
    if (k === 'mod') return apple ? '⌘' : 'Ctrl';
    if (k === 'esc') return 'Esc';
    return k.length === 1 ? k.toUpperCase() : k.charAt(0).toUpperCase() + k.slice(1);
  });
  return parts.join(apple ? '' : ' ');
}

export function isCoarsePointer(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(pointer: coarse)').matches;
}

export function viewportClass(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  return w < 640 ? 'mobile' : w < 1024 ? 'tablet' : 'desktop';
}
