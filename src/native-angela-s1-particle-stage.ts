import {nativeParticleAgeInitialStage} from './native-particle-age-initial-stage';
import {NATIVE_ANGELA_S1_PARTICLE_STAGE as P} from './native-angela-s1-particle-stage-profile';
export {NATIVE_ANGELA_S1_PARTICLE_STAGE} from './native-angela-s1-particle-stage-profile';
/** Exact authored particle identity and fresh unchanged-cache admission required.
 * All five ordinary14200 base fly events share unit scaling/rootScale and
 * ordinary zero-growth Info.scale1. Returns future initial inputs, not a born
 * particle, current size, final mode1 billboard or selected runtime LOD. */
export function nativeAngelaS1FreshParticleInitialInputs(lod:'_LOD3'|'_LOD4',particlePathId:string){
 const p=P.particles.find(p=>p.lod===lod&&p.particlePathId===particlePathId);
 if(!p)throw new RangeError('Explicit retained S1 fly particle identity required');
 const stage=nativeParticleAgeInitialStage({startSize:p.authoredStartSize,startLifetime:p.authoredStartLifetime,startSpeed:p.authoredStartSpeed,localScale:[1,1,1],scaling:P.scaling});
 return{...stage,rootScale:[...P.rootScale] as [number,number,number],infoScale:P.infoScale,dynamicScale:P.dynamicScale,
  sourceStartColorFloat:[...p.sourceStartColorFloat],conditionalPackedInitialColor:[...p.conditionalPackedInitialColor],
  currentParticleObserved:false as const,finalBillboardSizeProved:false as const};
}
