/** Values written by the page and read by the 3D character each frame. */
export const sceneState = {
  /** Current step of the data story, 0 to 3. */
  step: 0,
  /** Time (performance.now) of the last hop. */
  hop: -Infinity,
};
