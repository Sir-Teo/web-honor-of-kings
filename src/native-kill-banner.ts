import {pickHero,oriel} from './river-roster';
import { getHero } from './heroes';
import { nativeHeroKillPresentation, nativeKillBannerPolicy } from './native-kill-banner-policy';
import { nativeNotificationBannerRect } from './native-notification-policy';
import type { PracticeHeroKill } from './native-kill-queue';
import { sampleNativeKillBannerAnimation } from './native-kill-banner-animation';

/** Selected ordinary effect0 art. Runtime controller/priority variants and native
 * text rasterization are separate; PNGs already include Image color/effects. */
export function mountNativeKillBanner(parent: HTMLElement) {
  const shell = document.createElement('div'); shell.className = 'native-kill-banner';
  shell.setAttribute('role', 'status'); shell.hidden = true;
  const group = document.createElement('div'); group.className = 'native-kill-group'; shell.append(group); parent.append(shell);
  const nodes = new Map<string, HTMLElement>();
  let currentKey = '';
  function image(path: string, png: string, width: number, height: number, x = 0, y = 0) {
    const img = document.createElement('img'); img.src = png; img.alt = ''; img.draggable = false;
    Object.assign(img.style, { position: 'absolute', left: `${205 + x}px`, top: `${46 - y}px`, width: `${width}px`, height: `${height}px`, transform: 'translate(-50%,-50%)' });
    group.append(img); nodes.set(path, img); return img;
  }
  function show(event: PracticeHeroKill, nativeId: 1 | 2 = 2) {
    const key = `${event.sequence}:${event.killer}:${event.victim}:${event.killerAllied}:${event.victimAllied}:${nativeId}`;
    shell.hidden = false;
    if (currentKey === key) return;
    currentKey = key; group.replaceChildren(); nodes.clear(); nodes.set('', group);
    const p = nativeHeroKillPresentation(nativeId, event.killerAllied, event.victimAllied)!;
    // Source sibling order: primary background, camp companion, mask, trail,
    // heads/frames, main text. Native optional names/assists remain outside scope.
    image('background', p.background.png, p.background.dimensions[0], p.background.dimensions[1], 0, p.logicalPlacement.backgroundCenterY);
    if (p.campCompanion) image('camp', p.campCompanion.png, ...p.campCompanion.dimensions, 0, p.logicalPlacement.campCompanionCenterY);
    if (p.mask) image('mask', p.mask.png, ...p.mask.dimensions);
    const trail = image('Red_Trail', p.trail.png, ...p.trail.dimensions, p.heads.trailX, p.trail.rect.m_AnchoredPosition.y);
    const rotation = p.trail.rect.m_LocalRotation;
    trail.dataset.nativeRotation = String(-2 * Math.atan2(rotation.z, rotation.w));
    for (const [side, heroId, x, frame] of [
      ['KillerHead', event.killer, p.heads.killerX, p.killerFrame],
      ['VictimHead', event.victim, p.heads.victimX, p.victimFrame],
    ] as const) {
      const portrait = heroId==='oriel'?{png:oriel.portrait}:nativeKillBannerPolicy.portraits.find(item => item.heroId === getHero(heroId).officialId)!;
      image(side, portrait.png, p.heads.imageSize, p.heads.imageSize, x);
      image(`${side}_Frame`, frame.png, p.heads.frameSize, p.heads.frameSize, x);
    }
    const text = document.createElement('div'); text.className = 'native-kill-label'; text.textContent = p.text;
    const c = p.mainText.color;
    Object.assign(text.style, { color: `rgba(${c.r*255},${c.g*255},${c.b*255},${c.a})`, fontSize: `${p.mainText.fontSize}px` });
    group.append(text);
    shell.setAttribute('aria-label', `${pickHero(event.killer).name} ${p.text} ${pickHero(event.victim).name}`);
  }
  function resize(width: number, height: number) {
    const rect = nativeNotificationBannerRect({ width, height });
    Object.assign(shell.style, { left: `${rect.x}px`, top: `${rect.y}px`, transform: `scale(${rect.scale})` });
  }
  function sampleTime(seconds: number) {
    const sample = sampleNativeKillBannerAnimation(seconds);
    group.style.visibility = sample.withinClip ? 'visible' : 'hidden';
    for (const property of sample.properties) {
      const element = nodes.get(property.path); if (!element) continue;
      if (property.attribute === 'm_Alpha') element.style.opacity = String(property.value);
      else element.hidden = property.value === 0;
    }
    for (const transform of sample.transforms) {
      const element = nodes.get(transform.path); if (!element) continue;
      const [x, y] = transform.values;
      element.style.transform = transform.path === '' ? `scale(${x},${y})`
        : `translate(-50%,-50%) rotate(${element.dataset.nativeRotation ?? 0}rad) scale(${x},${y})`;
    }
    // Native dense scalar/vector decoding and linear interpolation are now
    // source-bound. Keep any explicitly unsupported sample fail-closed.
    const trail = nodes.get('Red_Trail');
    if (trail) trail.hidden = sample.unsupported.some(item => item.path === 'Red_Trail')
      || sample.properties.some(item => item.path === 'Red_Trail' && item.attribute === 'm_IsActive' && item.value === 0);
    return sample;
  }
  return { show, resize, sampleTime, hide() { shell.hidden = true; }, dispose() { shell.remove(); } };
}
