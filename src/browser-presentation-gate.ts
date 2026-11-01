/** Frozen matches retain their last canvas image. Redraw once on a run-state
 * transition or when loading, resize or context restoration invalidates it. */
export class BrowserPresentationGate {
  private dirty = true;
  private wasRunning = false;

  invalidate() { this.dirty = true; }

  consume(running: boolean) {
    const render = running || this.wasRunning || this.dirty;
    this.wasRunning = running;
    this.dirty = false;
    return render;
  }
}
