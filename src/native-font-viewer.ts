export async function mountNativeFontViewer(app: HTMLElement) {
  app.innerHTML = '<main class="native-audio-inspector"><header><div><small>NATIVE FONT VALIDATION</small><h1>Recovered native UI fonts</h1></div><a href="/">Return to game</a></header><p id="native-font-status" role="status">Loading native WOFF2 faces…</p><section style="font-size:32px"><p style="font-family:\'Native HOK Text\';font-size:32px">EN · HOK-text · 8:88 · Arthur · Angela · Hou Yi</p><p style="font-family:\'Native HOK Text\';font-weight:700;font-size:32px">EN_Bold · HOK-title · Enemy · Our side</p></section></main>';
  const status = document.querySelector<HTMLElement>('#native-font-status')!;
  try {
    const regular = await document.fonts.load('16px "Native HOK Text"');
    const bold = await document.fonts.load('700 18px "Native HOK Text"');
    if (!regular.length || !bold.length || regular.some((face) => face.status !== 'loaded') || bold.some((face) => face.status !== 'loaded')) throw new Error('A native font face did not load');
    status.textContent = `Native fonts loaded: EN ${regular.length} face, EN_Bold ${bold.length} face. Browser decoding succeeded.`;
    status.dataset.loaded = 'true';
  } catch (error) { status.textContent = String(error); status.dataset.loaded = 'false'; }
}
