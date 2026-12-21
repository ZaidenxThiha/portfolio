/** Scroll values written by HeroStage and read by the 3D character each frame. */
export const sceneState = {
  /** 0 while the hero is in place, 1 once it has left. */
  lift: 0,
  /** 0–1 progress of the scan. */
  scan: 0,
  /** Time (performance.now) of the last hop. */
  hop: -Infinity,
};
