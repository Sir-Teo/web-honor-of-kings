/** Only the fresh cached-initial-state loop in AGEWrapTriggerParticle.LoadUnityObjectCallback.
 * Separate Info.scale/rootScale, pooling/reset, renderer streams and final mesh matrices are caller scope.
 */
export function nativeParticleAgeInitialStage(input:{
  startSize:number;startLifetime:number;startSpeed:number;
  localScale:readonly[number,number,number];
  scaling:readonly[number,number,number];
}) {
  const values=[input.startSize,input.startLifetime,input.startSpeed,...input.localScale,...input.scaling];
  if(values.length!==9||values.some(v=>!Number.isFinite(v)))throw new Error('Finite fresh particle initial inputs required');
  const f=Math.fround;
  const mul=(a:number,b:number)=>f(f(a)*f(b));
  return {
    startSize:mul(input.startSize,input.scaling[0]),
    startLifetime:mul(input.startLifetime,input.scaling[1]),
    startSpeed:mul(input.startSpeed,input.scaling[2]),
    localScale:input.localScale.map(v=>mul(v,input.scaling[0])) as [number,number,number],
    scope:'fresh-cached-initial-stage' as const,
    finalParticleOrDrawState:false as const,
  };
}


/** PoolObjectComponentsCache.PlayAllParticles: a valid particle is stopped only when both flags are true.
 * Source branch choice only; does not invoke native Play/Stop, select Stop behavior, emit or reset a particle.
 */
export function nativePooledParticlePlayDecision(isDownGrade:boolean,canDowngrade:boolean):'play'|'stop' {
  if(typeof isDownGrade!=='boolean'||typeof canDowngrade!=='boolean')throw new Error('Explicit pooled particle flags required');
  return isDownGrade&&canDowngrade?'stop':'play';
}
