import type { MutableRefObject } from 'react';
import { AuroraWebGL } from './AuroraWebGL';
import type { SkyCameraState } from './types';

export interface CosmicBackgroundProps {
  calmMode: boolean;
  cameraRef: MutableRefObject<SkyCameraState>;
}

export function CosmicBackground({ calmMode, cameraRef }: CosmicBackgroundProps) {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
      <div className="aurora-fallback-bg fixed inset-0 -z-30 pointer-events-none" aria-hidden="true" />
      <AuroraWebGL calmMode={calmMode} cameraRef={cameraRef} />
      <div
        className="cosmic-vignette fixed inset-0 -z-[5] pointer-events-none"
        aria-hidden="true"
      />
    </div>
  );
}
