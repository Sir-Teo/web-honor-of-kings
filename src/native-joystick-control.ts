import { clientToNativeScreen, downNativeJoystick, moveNativeJoystick, type NativeJoystickConfig, type NativeJoystickState } from './native-joystick';
import { solveHudRect } from './native-hud-layout';
import type { InputState } from './types';

/** Browser pointer adapter for the authored Normal0 mode and shipped formulas.
 * Dynamic settings, drag-follow enablement and extra-touch handoff are unobserved.
 * This baseline keeps follow disabled and owns one browser pointer until release. */
export function mountNativeJoystick(zone: HTMLElement, input: InputState, signal: AbortSignal, canMove: () => boolean) {
  const ring = zone.querySelector<HTMLElement>('.joystick-ring')!, knob = zone.querySelector<HTMLElement>('.joystick-knob')!;
  const shell = zone.closest<HTMLElement>('.game-shell')!;
  let pointer: number | null = null, state: NativeJoystickState | null = null;
  let config: NativeJoystickConfig;
  // The game shell is fixed and non-scrolling; resize cancels ownership below.
  // Keep geometry reads off the move path and refresh on every fresh press.
  let surface: {rect:DOMRect;screen:{width:number;height:number}} | null = null;
  const touch = (event: PointerEvent) => clientToNativeScreen({ x: event.clientX, y: event.clientY }, surface!.rect, surface!.screen);
  const render = () => {
    if (!state) return;
    ring.style.transform = `translate(${state.currentScreen.x - state.originalScreen.x}px,${state.originalScreen.y - state.currentScreen.y}px)`;
    knob.style.transform = `translate(${state.cursorAnchor.x * config.formScale}px,${-state.cursorAnchor.y * config.formScale}px)`;
  };
  const release = () => {
    const captured = pointer; pointer = null;
    if (captured !== null && zone.hasPointerCapture(captured)) zone.releasePointerCapture(captured);
    state = null; surface = null; input.move = { x: 0, y: 0 }; ring.style.transform = ''; knob.style.transform = '';
  };
  zone.addEventListener('pointerdown', (event) => {
    if (pointer !== null || !canMove() || event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault(); ring.style.transform = ''; knob.style.transform = '';
    const r = ring.getBoundingClientRect();
    surface = {rect:shell.getBoundingClientRect(),screen:{width:shell.clientWidth,height:shell.clientHeight}};
    const original = clientToNativeScreen({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, surface.rect, surface.screen);
    config = { formScale: solveHudRect('Form_Battle_Part_Joystick/Joystick', surface.screen).scale, offsetMin: { x: 0, y: 0 }, offsetMax: { x: 600, y: 600 }, displayMaxRadius: 80, respondMinRadius: 0, enableRespondMinRadius: false, dragFollow: false };
    pointer = event.pointerId; zone.setPointerCapture(pointer); state = downNativeJoystick(touch(event), original, config);
    input.move = { x: 0, y: 0 }; render();
  }, { signal });
  zone.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer || !state) return;
    if (!canMove()) { release(); return; }
    state = moveNativeJoystick(touch(event), state, config); render();
    // The simulator consumes normalized direction; native raw GetAxis screen
    // deltas remain intact in the helper. Native input dispatch is separate.
    const max = config.displayMaxRadius * config.formScale, axis = state.rawAxisScreen, denominator = Math.max(max, Math.hypot(axis.x, axis.y));
    input.move = { x: axis.x / denominator, y: -axis.y / denominator };
  }, { signal });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(event, (event) => { if ((event as PointerEvent).pointerId === pointer) release(); }, { signal });
  window.addEventListener('resize', release, { signal }); window.addEventListener('blur', release, { signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) release(); }, { signal });
  signal.addEventListener('abort', release, { once: true });
  return { get active() { return pointer !== null; }, release };
}
