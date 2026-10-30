/** Shared RectTransform bridge for authored native UI forms. Source zero-sized
 * form roots are supplied with an initialized full viewport and unit root scale.
 * Runtime animation, safe areas and custom profiles remain separate. */
export type NativeUiPoint = { readonly x: number; readonly y: number; readonly z?: number };
export interface NativeUiRect {
  readonly m_LocalRotation: { readonly x: number; readonly y: number; readonly z: number; readonly w: number };
  readonly m_LocalScale: NativeUiPoint;
  readonly m_AnchorMin: NativeUiPoint; readonly m_AnchorMax: NativeUiPoint;
  readonly m_AnchoredPosition: NativeUiPoint; readonly m_SizeDelta: NativeUiPoint; readonly m_Pivot: NativeUiPoint;
}
export interface NativeUiNode { readonly id: string; readonly path: string; readonly ancestors: readonly string[]; readonly rect: NativeUiRect; readonly activeChain: readonly boolean[] }
export interface NativeUiForm { readonly reference: NativeUiPoint; readonly scalerReference: NativeUiPoint; readonly match: number; readonly fullScreenBG: number }
export interface NativeUiLayout {
  readonly forms: Readonly<Record<string, NativeUiForm>>;
  readonly nodes: Readonly<Record<string, NativeUiNode>>;
  readonly selected: Readonly<Record<string, string>>;
}
export interface NativeUiOptions { logicalExtent?: NativeUiPoint; scalerReference?: 'form' | 'serialized'; scaling?: 'runtime' | 'authored' }
export interface NativeUiRectResult { corners: { x: number; y: number }[]; bounds: { x: number; y: number; width: number; height: number }; cssBounds: { left: number; top: number; width: number; height: number }; logicalSize: NativeUiPoint; scale: number; active: boolean; form: string }

/** Shipped CUIFormScript.MatchScreen fallback: ordinary forms fit; full backgrounds fill. */
export function solveNativeUiScale(viewport: { width: number; height: number }, reference: NativeUiPoint, fill: boolean) {
  if (![viewport.width, viewport.height, reference.x, reference.y].every(value => Number.isFinite(value) && value > 0)) throw new Error('Positive finite HUD dimensions required');
  const x = viewport.width / reference.x, y = viewport.height / reference.y;
  return fill ? Math.max(x, y) : Math.min(x, y);
}
export function solveNativeUiRect(data: NativeUiLayout, path: string, viewport: { width: number; height: number }, options: NativeUiOptions = {}): NativeUiRectResult {
  const id = data.selected[path], target = data.nodes[id];
  if (!target) throw new Error(`Unknown native HUD control ${path}`);
  const formName = path.split('/')[0], form = data.forms[formName];
  if (!form) throw new Error(`Unknown native UI form ${formName}`);
  const reference = options.scalerReference === 'serialized' ? form.scalerReference : form.reference;
  const runtimeScale = solveNativeUiScale(viewport, reference, !!form.fullScreenBG);
  const scale = options.scaling === 'authored' ? Math.exp(Math.log(viewport.width / reference.x) * (1 - form.match) + Math.log(viewport.height / reference.y) * form.match) : runtimeScale;
  let size = options.logicalExtent ?? { x: viewport.width / scale, y: viewport.height / scale }, pivot: NativeUiPoint = { x: 0, y: 0 }, matrix = [1, 0, 0, 1, 0, 0];
  for (const key of [...target.ancestors, id].slice(1)) {
    const node = data.nodes[key]; if (!node) throw new Error(`Missing native UI ancestor ${key}`);
    const rect = node.rect, p = rect.m_Pivot, lo = rect.m_AnchorMin, hi = rect.m_AnchorMax;
    if (Math.abs(rect.m_LocalRotation.x) + Math.abs(rect.m_LocalRotation.y) > 1e-5) throw new Error('Non-planar native UI rotation');
    const next = { x: size.x * (hi.x - lo.x) + rect.m_SizeDelta.x, y: size.y * (hi.y - lo.y) + rect.m_SizeDelta.y };
    const x = size.x * (-pivot.x + lo.x + (hi.x - lo.x) * p.x) + rect.m_AnchoredPosition.x, y = size.y * (-pivot.y + lo.y + (hi.y - lo.y) * p.y) + rect.m_AnchoredPosition.y;
    const angle = 2 * Math.atan2(rect.m_LocalRotation.z, rect.m_LocalRotation.w), c = Math.cos(angle), s = Math.sin(angle);
    const [a, b, cc, d, e, f] = matrix, g = c * rect.m_LocalScale.x, h = s * rect.m_LocalScale.x, i = -s * rect.m_LocalScale.y, j = c * rect.m_LocalScale.y;
    matrix = [a * g + cc * h, b * g + d * h, a * i + cc * j, b * i + d * j, a * x + cc * y + e, b * x + d * y + f]; size = next; pivot = p;
  }
  const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => {
    const x = (u - pivot.x) * size.x, y = (v - pivot.y) * size.y;
    return { x: matrix[0] * x + matrix[2] * y + matrix[4], y: matrix[1] * x + matrix[3] * y + matrix[5] };
  });
  const xs = corners.map(p => p.x), ys = corners.map(p => p.y), x = Math.min(...xs), y = Math.min(...ys), width = Math.max(...xs) - x, height = Math.max(...ys) - y;
  return { corners, bounds: { x, y, width, height }, cssBounds: { left: x * scale, top: viewport.height - (y + height) * scale, width: width * scale, height: height * scale }, logicalSize: size, scale, active: target.activeChain.every(Boolean), form: formName };
}
