// Generated source curve data; runtime implementation from tools/extraction/native_kill_banner_animation_runtime.ts.txt.
type NativePropertyAttribute = 'm_IsActive' | 'm_Alpha';
export interface NativeKillBannerUnsupported {
  path: string;
  attribute: string;
  reason: string;
  bracket?: {previousTime: number; nextTime: number; previousValues: number[]; nextValues: number[]};
}
export interface NativeKillBannerAnimationSample {
  clipTimeSeconds: number;
  withinClip: boolean;
  properties: Array<{path: string; attribute: NativePropertyAttribute; value: number}>;
  transforms: Array<{path: string; attribute: 'scale'; values: number[]}>;
  unsupported: NativeKillBannerUnsupported[];
  composition: Array<{
    path: string;
    animatedAncestorsAllowVisible: boolean;
    canvasGroupAlphaProduct: number | null;
    imageColorAlpha: number | null;
    effectiveImageAlpha: number | null;
    canonicalPngOpacity: number | null;
  }>;
}
export const nativeKillBannerAnimationProof = {
  url: '/reference/native-kill-notify/animation-curves.json',
  sha256: 'b6a1ae24516bd8e347135b93bd06f1c0b431160497e0ab0d36c6921b4206ce47',
  denseInterpolation: 'native modff frame selection and linear decoded-endpoint interpolation',
  denseEvaluatorUrl: '/reference/native-kill-notify/dense-evaluator.json',
  denseEvaluatorSha256: 'd29868b57d74af073f73f94b1b6afb9732a7a0a3a1e86c12c0bb8616783255ec',
  queueLifetimeApplied: false,
} as const;
const source = {"name":"Common_2Head","start":0.0,"stop":3.0,"wrapMode":0,"bindings":[{"path":"KillNotify_wing_04","attribute":"m_IsActive","width":1,"scalarStart":0,"targetClass":1},{"path":"KillNotify_wing_03","attribute":"m_IsActive","width":1,"scalarStart":1,"targetClass":1},{"path":"KillNotify_wing_02","attribute":"m_IsActive","width":1,"scalarStart":2,"targetClass":1},{"path":"KillNotify_wing_01","attribute":"m_IsActive","width":1,"scalarStart":3,"targetClass":1},{"path":"Txt_Img/Img_Icon","attribute":"m_IsActive","width":1,"scalarStart":4,"targetClass":1},{"path":"MovieEnd","attribute":"m_IsActive","width":1,"scalarStart":5,"targetClass":1},{"path":"","attribute":"m_Alpha","width":1,"scalarStart":6,"targetClass":225},{"path":"VictimHead","attribute":"m_IsActive","width":1,"scalarStart":7,"targetClass":1},{"path":"KillerHead","attribute":"m_IsActive","width":1,"scalarStart":8,"targetClass":1},{"path":"VictimHead_Frame","attribute":"m_Alpha","width":1,"scalarStart":9,"targetClass":225},{"path":"KillerHead_Frame","attribute":"m_Alpha","width":1,"scalarStart":10,"targetClass":225},{"path":"VictimHead_Frame","attribute":"m_IsActive","width":1,"scalarStart":11,"targetClass":1},{"path":"KillerHead_Frame","attribute":"m_IsActive","width":1,"scalarStart":12,"targetClass":1},{"path":"Red_Trail","attribute":"m_IsActive","width":1,"scalarStart":13,"targetClass":1},{"path":"Red_Trail","attribute":"scale","width":3,"scalarStart":14,"targetClass":4294967295},{"path":"Red_Trail","attribute":"m_Alpha","width":1,"scalarStart":17,"targetClass":225},{"path":"","attribute":"scale","width":3,"scalarStart":18,"targetClass":4294967295},{"path":"Txt_Img","attribute":"scale","width":3,"scalarStart":21,"targetClass":4294967295},{"path":"VictimHead","attribute":"m_Alpha","width":1,"scalarStart":24,"targetClass":225},{"path":"KillerHead","attribute":"m_Alpha","width":1,"scalarStart":25,"targetClass":225}],"streamCurves":[[{"time":-3.4028234663852886e+38,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0},{"time":0.0,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0}],[{"time":-3.4028234663852886e+38,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0},{"time":0.0,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0}],[{"time":-3.4028234663852886e+38,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0},{"time":0.0,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0}],[{"time":-3.4028234663852886e+38,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0},{"time":0.0,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0}],[{"time":-3.4028234663852886e+38,"polynomial":[0.0,0.0,0.0,1.0],"value":1.0,"outSlope":0.0},{"time":0.0,"polynomial":[0.0,0.0,0.0,1.0],"value":1.0,"outSlope":0.0}],[{"time":-3.4028234663852886e+38,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0},{"time":0.0,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0},{"time":2.0,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0,"inSlopeFromPreviousPolynomial":0.0},{"time":3.0,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0,"inSlopeFromPreviousPolynomial":0.0}],[{"time":-3.4028234663852886e+38,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0},{"time":0.0,"polynomial":[-432.0,108.0,0.0,0.0],"value":0.0,"outSlope":0.0},{"time":0.1666666716337204,"polynomial":[0.0,0.0,0.0,1.0],"value":1.0,"outSlope":0.0,"inSlopeFromPreviousPolynomial":-1.0728836343787407e-06},{"time":1.6666666269302368,"polynomial":[53.9999885559082,-26.999996185302734,0.0,1.0],"value":1.0,"outSlope":0.0,"inSlopeFromPreviousPolynomial":0.0},{"time":2.0,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0,"inSlopeFromPreviousPolynomial":8.742011061713129e-07}],[{"time":-3.4028234663852886e+38,"polynomial":[0.0,0.0,0.0,1.0],"value":1.0,"outSlope":0.0},{"time":0.0,"polynomial":[0.0,0.0,0.0,1.0],"value":1.0,"outSlope":0.0},{"time":2.0,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0,"inSlopeFromPreviousPolynomial":0.0}],[{"time":-3.4028234663852886e+38,"polynomial":[0.0,0.0,0.0,1.0],"value":1.0,"outSlope":0.0},{"time":0.0,"polynomial":[0.0,0.0,0.0,1.0],"value":1.0,"outSlope":0.0},{"time":2.0,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0,"inSlopeFromPreviousPolynomial":0.0}],[{"time":-3.4028234663852886e+38,"polynomial":[0.0,0.0,0.0,1.0],"value":1.0,"outSlope":0.0},{"time":0.0,"polynomial":[0.0,0.0,0.0,1.0],"value":1.0,"outSlope":0.0},{"time":1.9666666984558105,"polynomial":[54000.15234375,-2700.005126953125,0.0,1.0],"value":1.0,"outSlope":0.0,"inSlopeFromPreviousPolynomial":0.0},{"time":2.0,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0,"inSlopeFromPreviousPolynomial":-5.64623084642335e-06}],[{"time":-3.4028234663852886e+38,"polynomial":[0.0,0.0,0.0,1.0],"value":1.0,"outSlope":0.0},{"time":0.0,"polynomial":[0.0,0.0,0.0,1.0],"value":1.0,"outSlope":0.0},{"time":1.9666666984558105,"polynomial":[54000.15234375,-2700.005126953125,0.0,1.0],"value":1.0,"outSlope":0.0,"inSlopeFromPreviousPolynomial":0.0},{"time":2.0,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0,"inSlopeFromPreviousPolynomial":-5.64623084642335e-06}],[{"time":-3.4028234663852886e+38,"polynomial":[0.0,0.0,0.0,1.0],"value":1.0,"outSlope":0.0},{"time":0.0,"polynomial":[0.0,0.0,0.0,1.0],"value":1.0,"outSlope":0.0},{"time":2.0,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0,"inSlopeFromPreviousPolynomial":0.0}],[{"time":-3.4028234663852886e+38,"polynomial":[0.0,0.0,0.0,1.0],"value":1.0,"outSlope":0.0},{"time":0.0,"polynomial":[0.0,0.0,0.0,1.0],"value":1.0,"outSlope":0.0},{"time":2.0,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0,"inSlopeFromPreviousPolynomial":0.0}],[{"time":-3.4028234663852886e+38,"polynomial":[0.0,0.0,0.0,1.0],"value":1.0,"outSlope":0.0},{"time":0.0,"polynomial":[0.0,0.0,0.0,1.0],"value":1.0,"outSlope":0.0},{"time":2.0,"polynomial":[0.0,0.0,0.0,0.0],"value":0.0,"outSlope":0.0,"inSlopeFromPreviousPolynomial":0.0}]],"dense":{"scalarStart":14,"count":4,"frameCount":92,"begin":0.0,"sampleRate":30.0,"quantization":[{"minimum":0.0,"scale":1.678492481005378e-05},{"minimum":0.0,"scale":1.678492481005378e-05},{"minimum":0.0,"scale":1.678492481005378e-05},{"minimum":0.0,"scale":1.5259021893143654e-05}],"samples":[59577,59577,59577,0,59577,59046,59577,0,59577,57534,59577,0,59577,55164,59577,0,59577,52059,59577,0,59577,48340,59577,0,59577,44131,59577,0,59577,39555,59577,0,59577,34733,59577,0,59577,29789,59577,0,59577,24844,59577,0,59577,20023,59577,0,59577,15446,59577,0,59577,11237,59577,0,59577,7519,59577,0,59577,4413,59577,0,59577,2043,59577,0,59577,531,59577,0,59577,0,59577,65535,59577,10240,59577,65535,59577,32768,59577,65535,59577,55295,59577,65535,59577,65535,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,65535,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0,59577,59577,59577,0]},"constantScalarStart":18,"constants":[1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0],"nodes":[{"path":"","canvasGroup":{"alpha":1.0,"enabled":true,"ignoreParentGroups":false},"imageColorAlpha":null,"imageType":null,"sourceNode":{"fileKey":"f81463b9aa4bc24d","pathId":"-1932371440616578087","sha256":"e425d4d38eee5d59504d5fd4846a8bd88d6b2b0d16d710614016fa9a843d81a3"},"authoredActive":true},{"path":"KillNotify_Bg2","canvasGroup":null,"imageColorAlpha":1.0,"imageType":"CUIImage","sourceNode":{"fileKey":"f81463b9aa4bc24d","pathId":"-6154873936007480549","sha256":"e425d4d38eee5d59504d5fd4846a8bd88d6b2b0d16d710614016fa9a843d81a3"},"authoredActive":false},{"path":"KillNotify_Bg2/Img_MaskBg","canvasGroup":null,"imageColorAlpha":0.501960813999176,"imageType":"CUIImage","sourceNode":{"fileKey":"f81463b9aa4bc24d","pathId":"6347424910734627103","sha256":"e425d4d38eee5d59504d5fd4846a8bd88d6b2b0d16d710614016fa9a843d81a3"},"authoredActive":true},{"path":"KillNotify_Bg2/KillNotify_ShangYeHua","canvasGroup":null,"imageColorAlpha":1.0,"imageType":"CUIImage","sourceNode":{"fileKey":"f81463b9aa4bc24d","pathId":"7943490593044991968","sha256":"e425d4d38eee5d59504d5fd4846a8bd88d6b2b0d16d710614016fa9a843d81a3"},"authoredActive":true},{"path":"KillNotify_Bg_Blue","canvasGroup":null,"imageColorAlpha":1.0,"imageType":"CUIImage","sourceNode":{"fileKey":"f81463b9aa4bc24d","pathId":"-4752694041616623442","sha256":"e425d4d38eee5d59504d5fd4846a8bd88d6b2b0d16d710614016fa9a843d81a3"},"authoredActive":false},{"path":"KillNotify_Bg_Red","canvasGroup":null,"imageColorAlpha":1.0,"imageType":"CUIImage","sourceNode":{"fileKey":"f81463b9aa4bc24d","pathId":"-1226769706710819869","sha256":"e425d4d38eee5d59504d5fd4846a8bd88d6b2b0d16d710614016fa9a843d81a3"},"authoredActive":false},{"path":"KillNotify_wing_01","canvasGroup":null,"imageColorAlpha":null,"imageType":null,"sourceNode":null,"authoredActive":null},{"path":"KillNotify_wing_02","canvasGroup":null,"imageColorAlpha":null,"imageType":null,"sourceNode":null,"authoredActive":null},{"path":"KillNotify_wing_03","canvasGroup":null,"imageColorAlpha":null,"imageType":null,"sourceNode":null,"authoredActive":null},{"path":"KillNotify_wing_04","canvasGroup":null,"imageColorAlpha":null,"imageType":null,"sourceNode":null,"authoredActive":null},{"path":"KillerHead","canvasGroup":{"alpha":1.0,"enabled":true,"ignoreParentGroups":false},"imageColorAlpha":null,"imageType":null,"sourceNode":{"fileKey":"f81463b9aa4bc24d","pathId":"3299067673230741674","sha256":"e425d4d38eee5d59504d5fd4846a8bd88d6b2b0d16d710614016fa9a843d81a3"},"authoredActive":true},{"path":"KillerHead/KillerImg","canvasGroup":null,"imageColorAlpha":1.0,"imageType":"CUIDynamicBatchRawImage","sourceNode":{"fileKey":"f81463b9aa4bc24d","pathId":"-1816908304021518359","sha256":"e425d4d38eee5d59504d5fd4846a8bd88d6b2b0d16d710614016fa9a843d81a3"},"authoredActive":true},{"path":"KillerHead_Frame","canvasGroup":{"alpha":1.0,"enabled":true,"ignoreParentGroups":false},"imageColorAlpha":1.0,"imageType":"CUIImage","sourceNode":{"fileKey":"f81463b9aa4bc24d","pathId":"-1063988078269609627","sha256":"e425d4d38eee5d59504d5fd4846a8bd88d6b2b0d16d710614016fa9a843d81a3"},"authoredActive":false},{"path":"MovieEnd","canvasGroup":null,"imageColorAlpha":null,"imageType":null,"sourceNode":null,"authoredActive":null},{"path":"Red_Trail","canvasGroup":{"alpha":1.0,"enabled":true,"ignoreParentGroups":false},"imageColorAlpha":1.0,"imageType":"CUIImage","sourceNode":{"fileKey":"f81463b9aa4bc24d","pathId":"6564071362104636968","sha256":"e425d4d38eee5d59504d5fd4846a8bd88d6b2b0d16d710614016fa9a843d81a3"},"authoredActive":false},{"path":"Txt_Common_Yellow","canvasGroup":null,"imageColorAlpha":null,"imageType":null,"sourceNode":{"fileKey":"f81463b9aa4bc24d","pathId":"-4783005779475668441","sha256":"e425d4d38eee5d59504d5fd4846a8bd88d6b2b0d16d710614016fa9a843d81a3"},"authoredActive":false},{"path":"Txt_Common_Yellow/killTxt","canvasGroup":null,"imageColorAlpha":1.0,"imageType":"Text2","sourceNode":{"fileKey":"f81463b9aa4bc24d","pathId":"8589248407667062314","sha256":"e425d4d38eee5d59504d5fd4846a8bd88d6b2b0d16d710614016fa9a843d81a3"},"authoredActive":true},{"path":"Txt_Img","canvasGroup":null,"imageColorAlpha":null,"imageType":null,"sourceNode":{"fileKey":"f81463b9aa4bc24d","pathId":"-8281787066818508282","sha256":"e425d4d38eee5d59504d5fd4846a8bd88d6b2b0d16d710614016fa9a843d81a3"},"authoredActive":true},{"path":"Txt_Img/Img_Icon","canvasGroup":null,"imageColorAlpha":null,"imageType":null,"sourceNode":{"fileKey":"f81463b9aa4bc24d","pathId":"5056081053467668049","sha256":"e425d4d38eee5d59504d5fd4846a8bd88d6b2b0d16d710614016fa9a843d81a3"},"authoredActive":true},{"path":"VictimHead","canvasGroup":{"alpha":1.0,"enabled":true,"ignoreParentGroups":false},"imageColorAlpha":null,"imageType":null,"sourceNode":{"fileKey":"f81463b9aa4bc24d","pathId":"-7481977902757327242","sha256":"e425d4d38eee5d59504d5fd4846a8bd88d6b2b0d16d710614016fa9a843d81a3"},"authoredActive":true},{"path":"VictimHead/VictimImg","canvasGroup":null,"imageColorAlpha":1.0,"imageType":"CUIDynamicBatchRawImage","sourceNode":{"fileKey":"f81463b9aa4bc24d","pathId":"-588461214733608070","sha256":"e425d4d38eee5d59504d5fd4846a8bd88d6b2b0d16d710614016fa9a843d81a3"},"authoredActive":true},{"path":"VictimHead_Frame","canvasGroup":{"alpha":1.0,"enabled":true,"ignoreParentGroups":false},"imageColorAlpha":1.0,"imageType":"CUIImage","sourceNode":{"fileKey":"f81463b9aa4bc24d","pathId":"8579916394707539658","sha256":"e425d4d38eee5d59504d5fd4846a8bd88d6b2b0d16d710614016fa9a843d81a3"},"authoredActive":false}]};
const descendants = (path: string) => path ? ['', ...path.split('/').map((_, i, parts) => parts.slice(0, i + 1).join('/'))] : [''];

/** Pure retained clip sampler. Queue stop, runtime branch visibility and outer-group transforms remain caller-owned. */
export function sampleNativeKillBannerAnimation(elapsedSeconds: number): NativeKillBannerAnimationSample {
  const time = Math.fround(elapsedSeconds);
  const result: NativeKillBannerAnimationSample = {clipTimeSeconds: time, withinClip: false, properties: [], transforms: [], unsupported: [], composition: []};
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < source.start || elapsedSeconds > source.stop) {
    result.unsupported.push({path: '', attribute: 'clipTime', reason: 'Outside retained clip interval; native Default wrap behavior is unbound.'});
    return result;
  }
  result.withinClip = true;
  const denseValue = (frame: number, scalar: number) => {
    const local = scalar - source.dense.scalarStart, q = source.dense.quantization[local];
    return Math.fround(q.minimum + q.scale * source.dense.samples[frame * source.dense.count + local]);
  };
  for (const binding of source.bindings) {
    const values: number[] = [];
    for (let component = 0; component < binding.width; component++) {
      const index = binding.scalarStart + component;
      if (index < source.streamCurves.length) {
        const keys = source.streamCurves[index];
        let at = 0;
        for (let i = 1; i < keys.length && keys[i].time <= time; i++) at = i;
        const key = keys[at], [a, b, c, d] = key.polynomial;
        const dt = key.time < -1e20 ? 0 : time - key.time;
        values.push(((a * dt + b) * dt + c) * dt + d);
      } else if (index >= source.constantScalarStart) {
        values.push(source.constants[index - source.constantScalarStart]);
      } else {
        // Native0x141db0c/0x141c8c4: FMUL -> modff -> FCVTZS; clamped neighboring frames.
        const position = Math.fround(Math.fround(time - source.dense.begin) * source.dense.sampleRate);
        const integral = Math.trunc(position), fraction = Math.fround(position - integral);
        const lower = Math.min(Math.max(integral, 0), source.dense.frameCount - 1);
        const upper = Math.min(Math.max(integral + 1, 0), source.dense.frameCount - 1);
        const previous = denseValue(lower, index), next = denseValue(upper, index);
        // Native FSUB then FMLA. Round after fused expression, not after the product.
        values.push(Math.fround(previous + fraction * Math.fround(next - previous)));
      }
    }
    if (binding.attribute === 'scale') result.transforms.push({path: binding.path, attribute: 'scale', values});
    else if (binding.attribute === 'm_IsActive' || binding.attribute === 'm_Alpha') {
      if (binding.attribute === 'm_IsActive' && values[0] !== 0 && values[0] !== 1) {
        result.unsupported.push({path: binding.path, attribute: binding.attribute, reason: 'Non-binary GameObject active value; conversion rule is unbound.'});
      } else result.properties.push({path: binding.path, attribute: binding.attribute, value: values[0]});
    } else result.unsupported.push({path: binding.path, attribute: binding.attribute, reason: 'Unsupported source attribute.'});
  }
  const property = (path: string, attribute: string) => result.properties.find(p => p.path === path && p.attribute === attribute)?.value;
  for (const node of source.nodes) {
    const ancestors = descendants(node.path);
    const active = ancestors.every(path => property(path, 'm_IsActive') !== 0);
    let groupAlpha: number | null = 1;
    for (const path of ancestors) {
      const descriptor = source.nodes.find(n => n.path === path);
      const group = descriptor?.canvasGroup;
      if (group?.ignoreParentGroups) {
        result.unsupported.push({path, attribute: 'ignoreParentGroups', reason: 'Enabled parent-group override semantics are unbound.'});
        groupAlpha = null; break;
      }
      if (!group?.enabled) continue;
      if (result.unsupported.some(u => u.path === path && u.attribute === 'm_Alpha')) {groupAlpha = null; break;}
      groupAlpha *= property(path, 'm_Alpha') ?? group.alpha;
    }
    const opacity = active ? groupAlpha : 0;
    result.composition.push({path: node.path, animatedAncestorsAllowVisible: active, canvasGroupAlphaProduct: groupAlpha,
      imageColorAlpha: node.imageColorAlpha, effectiveImageAlpha: node.imageColorAlpha === null || opacity === null ? null : opacity * node.imageColorAlpha,
      canonicalPngOpacity: opacity});
  }
  return result;
}
