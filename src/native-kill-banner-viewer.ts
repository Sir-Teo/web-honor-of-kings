import { mountNativeKillBanner } from './native-kill-banner';
import type { PracticeHeroKill } from './native-kill-queue';

/** Presentation-only inspection; selecting ID1 does not infer native firstblood
 * eligibility or inject a kill into the practice simulation. */
export function mountNativeKillBannerViewer(app: HTMLElement) {
  app.innerHTML = `<main class="native-inspector"><header><div><small>PACKAGED KILL NOTIFICATION · ORDINARY EFFECT0</small><h1>Native kill banner</h1></div><a href="/">Return to game</a></header><nav class="kill-preview-controls"><label>Notification <select aria-label="Notification kind"><option value="2">Defeated · ID2</option><option value="1">First blood · ID1 presentation</option></select></label><label><input type="checkbox" checked aria-label="Allied killer"> Allied killer</label><label>Clip time <input type="range" min="0" max="90" step="0.5" value="15" aria-label="Source clip frame"></label><output id="kill-frame-time">0.500s</output></nav><section class="kill-preview-stage" aria-label="Native kill banner preview"></section><footer><b>Source system preset · 1136×640 fit scaling</b><small>Exact base-skin BustCircle heads and camp art. First blood is a presentation choice; native award eligibility remains unverified.</small><small>Source queue duration2250ms and clip3s are separate. This inspector freezes on a selected source frame; browser text rasterization and runtime overrides remain unverified.</small></footer></main>`;
  app.querySelector('footer')!.id = 'native-evidence';
  const denseNote = document.createElement('small');
  denseNote.textContent = 'The trail uses the recovered native dense-vector/scalar interpolation in live practice and this inspector; native GPU/FMA bit identity remains unverified.';
  app.querySelector('footer')!.append(denseNote);
  const stage = app.querySelector<HTMLElement>('.kill-preview-stage')!;
  const banner = mountNativeKillBanner(stage);
  const kind = app.querySelector<HTMLSelectElement>('select')!;
  const allied = app.querySelector<HTMLInputElement>('[type=checkbox]')!;
  const frame = app.querySelector<HTMLInputElement>('[type=range]')!;
  const draw = () => {
    const event: PracticeHeroKill = { sequence: 1, killer: 'arthur', victim: 'angela', killerAllied: allied.checked, victimAllied: !allied.checked };
    banner.show(event, Number(kind.value) as 1 | 2);
    banner.sampleTime(Number(frame.value)/30);
    app.querySelector('output')!.textContent = `${(Number(frame.value)/30).toFixed(3)}s`;
  };
  for (const input of [kind, allied, frame]) input.addEventListener('input', draw);
  new ResizeObserver(() => banner.resize(stage.clientWidth, stage.clientHeight)).observe(stage);
  draw(); banner.resize(stage.clientWidth, stage.clientHeight);
}
