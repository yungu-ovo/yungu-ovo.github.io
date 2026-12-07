import { useState } from 'react';
import { Camera, Maximize2, ShieldAlert, X } from 'lucide-react';
import type { ScreenshotSlotSpec } from '../../types/portfolio';

interface ScreenshotSlotProps {
  slot: ScreenshotSlotSpec;
  maintainerMode: boolean;
}

export function ScreenshotSlot({ slot, maintainerMode }: ScreenshotSlotProps) {
  const [imgError, setImgError] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  const hasValidImage = Boolean(slot.src) && !imgError;

  // Production visitor mode: completely invisible if real screenshot is not yet added
  if (!hasValidImage && !maintainerMode) {
    return null;
  }

  if (hasValidImage && slot.src) {
    return (
      <>
        <figure className="group overflow-hidden rounded-2xl border border-sky-200/15 bg-slate-950/75">
          <div className="relative overflow-hidden bg-slate-950">
            <img
              src={slot.src}
              alt={slot.title}
              loading="lazy"
              onError={() => setImgError(true)}
              className="h-auto w-full object-cover transition duration-300 group-hover:scale-[1.015]"
            />
            <button
              type="button"
              onClick={() => setZoomed(true)}
              aria-label={`放大查看 ${slot.title}`}
              className="absolute right-3 top-3 inline-flex cursor-pointer items-center gap-1 rounded-full border border-sky-200/20 bg-slate-950/80 px-2.5 py-1 text-[11px] text-slate-200 opacity-0 backdrop-blur-md transition group-hover:opacity-100"
            >
              <Maximize2 className="h-3 w-3" />
              放大
            </button>
          </div>
          <figcaption className="border-t border-sky-200/10 px-4 py-3">
            <div className="text-xs font-semibold text-white">{slot.title}</div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{slot.caption}</p>
          </figcaption>
        </figure>

        {zoomed && (
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/92 p-4 backdrop-blur-md"
            onClick={() => setZoomed(false)}
          >
            <button
              type="button"
              onClick={() => setZoomed(false)}
              aria-label="关闭大图预览"
              className="absolute right-5 top-5 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-sky-200/20 bg-slate-900/90 text-slate-200 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={slot.src}
              alt={slot.title}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[88vh] max-w-[92vw] rounded-xl border border-sky-200/20 object-contain shadow-2xl"
            />
          </div>
        )}
      </>
    );
  }

  // Maintainer blueprint placeholder (visible ONLY in DEV or ?slots=1)
  return (
    <div className="rounded-2xl border border-dashed border-amber-300/35 bg-amber-950/15 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-200">
          <Camera className="h-4 w-4" />
          <span>{slot.title}</span>
        </div>
        <span className="rounded-md border border-amber-300/25 bg-slate-950/80 px-2 py-0.5 font-mono text-[11px] text-amber-200/90">
          public/screenshots/{slot.targetFilename}
        </span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-300">{slot.captureHint}</p>
      <div className="mt-3 rounded-xl border border-rose-400/20 bg-rose-950/20 p-3">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-200">
          <ShieldAlert className="h-3.5 w-3.5" />
          截屏隐私打码检查项
        </div>
        <ul className="mt-1.5 space-y-1">
          {slot.maskingChecklist.map((item) => (
            <li key={item} className="text-[11px] text-rose-100/85">
              • {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
