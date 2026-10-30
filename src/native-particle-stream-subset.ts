/** Exact bounded native operations. These do not supply a particle simulator,
 * final stretched world geometry, or a serialized-color-to-GPU packing join. */
export function nativeParticlePackedColorProduct(base:number,multiplier:number):number{
  let out=0;
  for(let k=0;k<4;k++)out|=((((base>>>(k*8))&255)*(((multiplier>>>(k*8))&255)+1))>>>8)<<(k*8);
  return out>>>0;
}
/** Native MinMaxGradient constant-mode packing; separate from GPU stream format.
 * Inputs become float32, then clamp, fused255*c+.5, truncation and RGBA bytes. */
export function nativeParticleConstantColorBytes(rgba:readonly number[]):number[]{
  if(rgba.length!==4||rgba.some(x=>!Number.isFinite(x)))throw new Error('Four finite color channels required');
  return rgba.map(x=>{
    const c=Math.min(1,Math.max(0,Math.fround(x)));
    // Float32 input * integer255 + exact.5 is exact in binary64 before fround,
    // reproducing the single float32 FMLA rounding for this finite clamp range.
    return Math.trunc(Math.fround(c*255+.5));
  });
}
/** Native mode1 writer's eight-point cutout staging: three four-vertex groups.
 * `centered` are unscaled staging coordinates, not final billboard vertices. */
export function nativeParticleCutoutStaging(uv:readonly number[]){
  if(uv.length!==16||uv.some(x=>!Number.isFinite(x)))throw new Error('Eight finite source cutout UV points required');
  return [0,1,2,3,0,3,4,5,0,5,6,7].map((sourceIndex,laneIndex)=>{
    const u=Math.fround(uv[sourceIndex*2]),v=Math.fround(uv[sourceIndex*2+1]);
    return {centered:[Math.fround(u-.5),Math.fround(v-.5)],uv:[u,v],laneIndex};
  });
}
