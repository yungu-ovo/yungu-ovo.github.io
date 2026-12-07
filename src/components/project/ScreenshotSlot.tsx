import { useEffect, useState } from 'react';
import { Camera, Maximize2, ShieldAlert } from 'lucide-react';
import type { ScreenshotSlotSpec } from '../../types/portfolio';
import { ModalCloseBtn, ModalShell } from '../ui';

export function ScreenshotSlot({ slot, maintainerMode }: { slot: ScreenshotSlotSpec; maintainerMode: boolean }) {
  const [imgError, setImgError] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  // Capture-phase Escape closes lightbox without closing ProjectModal underneath
  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setZoomed(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [zoomed]);

  const hasValidImage = Boolean(slot.src) && !imgError;
  if (!hasValidImage && !maintainerMode) return null;

  if (hasValidImage && slot.src) {
    return (
      <>
        <figure className="group overflow-hidden rounded-2xl border border-sky-200/15 bg-slate-950/75">
          <button
            type="button"
            onClick={() => setZoomed(true)}
            aria-label={`放大查看 ${slot.title}`}
            className="relative block w-full cursor-zoom-in overflow-hidden bg-slate-950 text-left"
          >
            <img src={slot.src} alt={slot.title} loading="lazy" onError={() => setImgError(true)} className="h-auto w-full object-cover transition duration-300 group-hover:scale-[1.015]" />
            <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-sky-200/20 bg-slate-950/85 px-2.5 py-1 text-[11px] text-slate-200 opacity-90 backdrop-blur-md transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100">
              <Maximize2 className="h-3 w-3" aria-hidden="true" />放大
            </span>
          </button>
          <figcaption className="border-t border-sky-200/10 px-4 py-3">
            <div className="text-xs font-semibold text-white">{slot.title}</div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{slot.caption}</p>
          </figcaption>
        </figure>
        {zoomed && (
          <ModalShell
            open={true} onClose={() => setZoomed(false)} ariaLabel={`放大预览：${slot.title}`} animated={true}
            backdropClass="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/92 p-4 backdrop-blur-md"
            panelClass="relative flex max-h-[92vh] max-w-[94vw] flex-col items-center gap-3"
          >
            <div className="flex w-full items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-white">{slot.title}</div>
                <div className="truncate text-xs text-slate-300">{slot.caption}</div>
              </div>
              <ModalCloseBtn onClick={() => setZoomed(false)} label="关闭大图预览" />
            </div>
            <img src={slot.src} alt={slot.title} className="max-h-[82vh] max-w-[92vw] rounded-2xl border border-sky-200/20 object-contain shadow-2xl" />
          </ModalShell>
        )}
      </>
    );
  }

  return (
    <div className="rounded-2xl border border-dashed border-amber-300/35 bg-amber-950/15 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-200"><Camera className="h-4 w-4" aria-hidden="true" /><span>{slot.title}</span></div>
        <span className="rounded-md border border-amber-300/25 bg-slate-950/80 px-2 py-0.5 font-mono text-[11px] text-amber-200/90">public/screenshots/{slot.targetFilename}</span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-300">{slot.captureHint}</p>
      <div className="mt-3 rounded-xl border border-rose-400/20 bg-rose-950/20 p-3">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-200"><ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />截屏隐私打码检查项</div>
        <ul className="mt-1.5 space-y-1">{slot.maskingChecklist.map((item) => <li key={item} className="text-[11px] text-rose-100/85">• {item}</li>)}</ul>
      </div>
    </div>
  );
}
