/**
 * CSS deep-space nebula backdrop & vignette layer (z-0).
 * Acts as instant first-paint canvas before WebGL mounts and full graceful
 * fallback when WebGL is unavailable or lost.
 */
export function CosmicBackground() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
      <div className="aurora-fallback-bg fixed inset-0" />
      <div className="cosmic-vignette fixed inset-0" />
    </div>
  );
}
