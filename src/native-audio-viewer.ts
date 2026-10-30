interface NativeAudioMedia { mediaId: number; url: string; sha256: string; decodedSamples?: number; sampleRate?: number }
interface NativeAudioManifest {
  resourceVersion?: string; apkVersion: string; logicalPackagePath: string; packageSha256: string;
  media: NativeAudioMedia[]; events: { name: string; eventId: number; mediaIds: number[] }[]; limits: string[];
}
/** Individual source-media audition. This does not flatten the Wwise graph
 * into an invented gameplay playback sequence. */
export async function mountNativeAudioViewer(app: HTMLElement, selected = 'hou-yi') {
  const id = ['hou-yi', 'arthur'].includes(selected) ? selected : 'hou-yi';
  const response = await fetch(id === 'hou-yi' ? '/assets/native/audio/manifest.json' : '/assets/native/audio/arthur/manifest.json');
  if (!response.ok) throw new Error(`Native audio manifest: ${response.status}`);
  const manifest = await response.json() as NativeAudioManifest;
  app.innerHTML = '<main class="native-audio-inspector"><header><div><small>NATIVE AUDIO VALIDATION</small><h1>Recovered native sound bank</h1></div><a href="/">Return to game</a></header><section id="native-audio-context"></section><div id="native-audio-events"></div></main>';
  app.querySelector('h1')!.textContent = `Recovered ${id === 'arthur' ? 'Arthur' : 'Hou Yi'} sound bank`;
  const context = document.querySelector<HTMLElement>('#native-audio-context')!;
  const description = document.createElement('p'); description.textContent = `Resource ${manifest.resourceVersion ?? manifest.apkVersion} · reference APK ${manifest.apkVersion} · ${manifest.logicalPackagePath}`; context.append(description);
  for (const limit of manifest.limits) { const note = document.createElement('p'); note.textContent = limit; context.append(note); }
  const events = document.querySelector<HTMLElement>('#native-audio-events')!;
  const linked = new Set<number>();
  const addMedia = (target: HTMLElement, medium: NativeAudioMedia) => {
    const row = document.createElement('div'); row.className = 'native-audio-medium';
    const label = document.createElement('label'); label.textContent = `Native media ${medium.mediaId}`;
    const audio = document.createElement('audio'); audio.controls = true; audio.preload = 'none'; audio.src = medium.url; audio.setAttribute('aria-label', label.textContent);
    const hash = document.createElement('code'); hash.textContent = `PCM SHA-256 ${medium.sha256}`;
    row.append(label, audio, hash); target.append(row);
  };
  for (const event of manifest.events) {
    const section = document.createElement('section');
    const heading = document.createElement('h2'); heading.textContent = event.name; section.append(heading);
    const note = document.createElement('p'); note.textContent = `Event ${event.eventId}. Media links are source graph membership; audition each file separately.`; section.append(note);
    for (const id of event.mediaIds) { const medium = manifest.media.find((entry) => entry.mediaId === id); if (medium) { linked.add(id); addMedia(section, medium); } }
    events.append(section);
  }
  const unlinked = manifest.media.filter((medium) => !linked.has(medium.mediaId));
  if (unlinked.length) {
    const section = document.createElement('section'), heading = document.createElement('h2'); heading.textContent = 'Additional native media · event names unresolved'; section.append(heading);
    unlinked.forEach((medium) => addMedia(section, medium)); events.append(section);
  }
  // Native media controls keep playback user-initiated. Stop other auditions
  // when a new file starts, and release all active audio on navigation.
  const audios = [...app.querySelectorAll('audio')];
  audios.forEach((audio) => audio.addEventListener('play', () => audios.forEach((other) => { if (other !== audio) other.pause(); })));
  window.addEventListener('pagehide', () => audios.forEach((audio) => { audio.pause(); audio.removeAttribute('src'); audio.load(); }), { once: true });
}
