import { NATIVE_OVERHEAD_RENDER_PROFILE as source } from './native-overhead-profile';
import { NATIVE_NONHERO_OVERHEAD } from './native-nonhero-overhead';
import { NATIVE_OVERHEAD_FONT } from './native-overhead-font';
import { nativeHealthTickMesh, type NativeHealthTickRole } from './native-health-ticks';
import type { Point } from './types';

export type NativeOverheadProfile = keyof typeof source.profiles;
export type NativeOverheadCamp = keyof typeof source.heroCampSprites;
interface Sprite { png: { url: string; width: number; height: number } }
interface Node {
  role: string; serializedActive: boolean; componentEnabled: boolean; sortingOrder: number;
  rootRelativeWorldRect?: { x: number; y: number; width: number; height: number };
  nativeColor: { r: number; g: number; b: number; a: number };
  sprite?: Sprite;
  alignment?: { horizontal: number; vertical: number };
}
type NativePixelSizes = Partial<Record<'background' | 'hp', { width: number; height: number }>>;
export interface NativeNonheroOverhead {
  resolved: boolean; hudHeightWorld?: number; renderProfile?: NativeOverheadProfile; nativeSizedPixels?: NativePixelSizes;
}
export function resolveNativeNonheroOverhead(unit: { nativeUnitKey?: string; nativeStructureId?: string }): NativeNonheroOverhead | undefined {
  const row = unit.nativeUnitKey ? (NATIVE_NONHERO_OVERHEAD.units as Record<string, { overhead: NativeNonheroOverhead }>)[unit.nativeUnitKey] :
    unit.nativeStructureId ? (NATIVE_NONHERO_OVERHEAD.structures as Record<string, { overhead: NativeNonheroOverhead }>)[unit.nativeStructureId] : undefined;
  return row?.overhead.resolved ? row.overhead : undefined;
}
export interface NativeOverheadDraw {
  role: string; url: string; alpha: number;
  source: { x: number; y: number; width: number; height: number };
  destination: { x: number; y: number; width: number; height: number };
}
export interface NativeEnergyOverhead {
  visible: boolean; fill: number; spriteName?: string;
}
/** Explicit ordinary denominator/fill; caller excludes shield/extra-pool and
 * multibar variants instead of treating all maxHP values as maxBarValue. */
export interface NativeHealthTickOverhead {maxBarValue:number;fill:number}

/** Constructor-default ortho50 projection. Source rects already account for
 * sizeType (world size versus native1080 pixel size) and child alignment.
 * Runtime custom scales/variant selection remain outside this default path. */
export function planNativeOverhead(profile: NativeOverheadProfile, anchor: Point, viewportHeight: number, hpRatio: number, camp: NativeOverheadCamp, sizedPixels?: NativePixelSizes, energy?: NativeEnergyOverhead, healthTicks?:NativeHealthTickOverhead): NativeOverheadDraw[] {
  const scale = Math.max(0, viewportHeight) / (2 * source.projection.orthographicSize);
  const fraction = Number.isFinite(hpRatio) ? Math.max(0, Math.min(1, hpRatio)) : 0;
  const nodes: readonly Node[] = source.profiles[profile].nodes;
  return nodes.filter(node => node.componentEnabled && ((node.serializedActive && (node.role === 'background' || node.role === 'hp')) ||
    (profile === 'heroDefault' && node.role === 'energy' && energy?.visible) ||
    (profile === 'heroDefault' && healthTicks && (node.role==='smallTicks'||node.role==='largeTicks'))))
    .slice().sort((a, b) => a.sortingOrder - b.sortingOrder).flatMap(node => {
      if((node.role==='smallTicks'||node.role==='largeTicks')&&healthTicks){
        if(!node.sprite||scale===0)return[];
        const sprite=node.sprite;
        return nativeHealthTickMesh(node.role as NativeHealthTickRole,healthTicks.maxBarValue,healthTicks.fill).quads.map(q=>({
          role:node.role,url:sprite.png.url,alpha:node.nativeColor.a,
          source:{x:0,y:0,width:sprite.png.width*q.uvLerpT,height:sprite.png.height},
          destination:{x:anchor.x+q.left*scale,y:anchor.y-q.top*scale,width:(q.right-q.left)*scale,height:(q.top-q.bottom)*scale}
        }));
      }
      let rect = node.rootRelativeWorldRect;
      const nonheroSprites = profile !== 'heroDefault' ? source.nonHeroCampSprites[profile] : undefined;
      const energySprite = node.role === 'energy' ? energy?.spriteName === 'Battle_blueHp' ? source.heroCampSprites.friend.sprite :
        energy?.spriteName === 'Battle_BuleMp' ? node.sprite : undefined : undefined;
      const sprite = node.role === 'energy' ? energySprite : profile === 'heroDefault' && node.role === 'hp' ? source.heroCampSprites[camp].sprite :
        nonheroSprites ? nonheroSprites[node.role as 'background' | 'hp'][camp === 'enemy' ? 'enemyView' : 'hostView'] : node.sprite;
      if (!rect || !sprite) return [];
      const pixels = sizedPixels?.[node.role as 'background' | 'hp'];
      if (pixels && node.alignment) {
        const pixelToWorld = Math.fround(100 / 1080);
        const width = Math.fround(pixels.width * pixelToWorld), height = Math.fround(pixels.height * pixelToWorld);
        const horizontal = [0, .5, 1][node.alignment.horizontal], vertical = [1, .5, 0][node.alignment.vertical];
        rect = { x: rect.x - (width - rect.width) * horizontal, y: rect.y - (height - rect.height) * vertical, width, height };
      }
      // Normal native MP setters clamp current to[0,max]. Rendering also bounds
      // malformed external ratios; the HUD refresh itself does not clamp them.
      const energyFill = energy && Number.isFinite(energy.fill) ? Math.max(0, Math.min(1, energy.fill)) : 0;
      const fill = node.role === 'hp' ? fraction : node.role === 'energy' ? energyFill : 1;
      if (fill === 0 || scale === 0) return [];
      return [{ role: node.role, url: sprite.png.url, alpha: node.nativeColor.a,
        source: { x: 0, y: 0, width: sprite.png.width * fill, height: sprite.png.height },
        destination: { x: anchor.x + rect.x * scale, y: anchor.y - (rect.y + rect.height) * scale, width: rect.width * scale * fill, height: rect.height * scale } }];
    });
}

/** Recovered background, ordinary HP, admitted health ticks and single-resource energy.
 * Delayed deduction, shield layers, radial XP and exact glyph rasterization remain separate. */
export class NativeOverheadRenderer {
  private images = new Map<string, HTMLImageElement>();
  async load() {
    const urls = new Set(Object.values(source.profiles).flatMap(profile => (profile.nodes as readonly Node[])
      .filter(node => ['background','hp','energy','smallTicks','largeTicks'].includes(node.role)).flatMap(node => node.sprite ? [node.sprite.png.url] : [])));
    Object.values(source.heroCampSprites).forEach(camp => urls.add(camp.sprite.png.url));
    Object.values(source.nonHeroCampSprites).forEach(profile => {
      for (const role of ['background', 'hp'] as const) for (const view of ['hostView', 'enemyView'] as const) urls.add(profile[role][view].png.url);
    });
    await Promise.all([...urls].map(async url => {
      const image = new Image(); image.src = url; await image.decode(); this.images.set(url, image);
    }));
    await document.fonts.load(`700 30px "Native HOK Text"`, '0123456789)A');
  }
  draw(ctx: CanvasRenderingContext2D, profile: NativeOverheadProfile, anchor: Point, viewportHeight: number, hpRatio: number, camp: NativeOverheadCamp, sizedPixels?: NativePixelSizes, level?: number, energy?: NativeEnergyOverhead, healthTicks?:NativeHealthTickOverhead) {
    for (const command of planNativeOverhead(profile, anchor, viewportHeight, hpRatio, camp, sizedPixels, energy,healthTicks)) {
      const image = this.images.get(command.url); if (!image) continue;
      const s = command.source, d = command.destination;
      ctx.save(); ctx.globalAlpha *= command.alpha;
      ctx.drawImage(image, s.x, s.y, s.width, s.height, d.x, d.y, d.width, d.height); ctx.restore();
    }
    if (profile === 'heroDefault' && level !== undefined) {
      const node = source.profiles.heroDefault.nodes.find(node => node.role === 'levelText')!;
      // Native Text3D centers a line horizontally and derives vertical baseline
      // from the ')' reference glyph (fallback A). Canvas uses the exact font
      // outlines, but browser versus Unity glyph hinting still needs comparison.
      const scale = viewportHeight / 1080;
      ctx.save(); ctx.font = `700 ${NATIVE_OVERHEAD_FONT.sourceFontSize}px "Native HOK Text"`;
      let metric = ctx.measureText(')');
      if (metric.width === 0) metric = ctx.measureText('A');
      const center = (metric.actualBoundingBoxAscent - metric.actualBoundingBoxDescent) / 2;
      const floor = Math.floor(center), fraction = center - floor;
      const baseline = fraction === .5 ? (floor % 2 === 0 ? floor : floor + 1) : Math.round(center);
      ctx.translate(anchor.x + node.rootRelativePosition.x * viewportHeight / 100, anchor.y - node.rootRelativePosition.y * viewportHeight / 100);
      ctx.scale(scale, scale); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = `rgb(${NATIVE_OVERHEAD_FONT.sourceColorRgba.slice(0,3).join(',')})`;
      ctx.fillText(String(level), 0, baseline); ctx.restore();
    }
  }
  dispose() { this.images.clear(); }
}
