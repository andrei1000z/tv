// Urmărirea cu camera: telefonul își vede singur mișcarea prin cameră (WebXR, pe Android cu Google Play Services for AR).
// Imaginea nu pleacă din telefon; jocul primește doar locul și rotația.
export async function canSee() { try { return !!navigator.xr && await navigator.xr.isSessionSupported("immersive-ar"); } catch (e) { return false; } }

// Trebuie pornită dintr-o atingere. onPose(loc, rotație, secunde, sigur), onEnd când se oprește.
export async function see(root, onPose, onEnd) {
  const session = await navigator.xr.requestSession("immersive-ar", { requiredFeatures: ["local"], optionalFeatures: ["dom-overlay"], domOverlay: { root } });
  let over = false; const stop = () => { if (!over) { over = true; onEnd(); } };
  session.addEventListener("end", stop);
  try {
    const gl = document.createElement("canvas").getContext("webgl", { xrCompatible: true, alpha: true, antialias: false }), layer = new XRWebGLLayer(session, gl, { antialias: false, framebufferScaleFactor: .25 });
    session.updateRenderState({ baseLayer: layer }); const space = await session.requestReferenceSpace("local");
    session.requestAnimationFrame(function frame(t, f) {
      if (over) return; session.requestAnimationFrame(frame);
      gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const p = f.getViewerPose(space); if (!p) return;
      const a = p.transform.position, q = p.transform.orientation, turn = (screen.orientation && screen.orientation.angle || 0) * Math.PI / 360;
      // rotirea ecranului nu schimbă axele telefonului
      const s = Math.sin(-turn), c = Math.cos(turn), o = [q.x * c + q.y * s, q.y * c - q.x * s, q.z * c + q.w * s, q.w * c - q.z * s];
      onPose([a.x, a.y, a.z], o, performance.now() / 1000, !p.emulatedPosition);
    });
  } catch (e) { session.end().catch(() => {}); throw e; }
  return { end: () => { if (!over) session.end().catch(stop); } };
}
