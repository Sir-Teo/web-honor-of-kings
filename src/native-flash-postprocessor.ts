import type {NativeRawInt3 as Point} from './native-navigation-wall-kernels';
type Outcome<T> = ({status:'resolved'}&T)|{status:'unsupported';reason:string};
type Projection = {accepted:boolean;position:Point};
export interface NativeFlashPostprocessorProviders{
 validateWorld(point:Point):Outcome<{accepted:boolean}>;
 metadata(point:Point,seed:number):Outcome<{metadata:number}>;
 primaryProjection(current:Point,destination:Point):Outcome<Projection>;
 validateNavigation(point:Point):Outcome<{accepted:boolean}>;
 secondaryProjection(destination:Point):Outcome<Projection>;
}
function point(p:Point){for(const n of p)if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 Flash point required');}
function metadata(n:number){if(!Number.isInteger(n)||n<0||n>255)throw new RangeError('Native Flash metadata byte required');return n;}
function accepted(n:boolean){if(typeof n!=='boolean')throw new RangeError('Resolved native predicate required');return n;}
const copy=(p:Point)=>[...p]as Point;
/** Original41017d0, with literal Flash ignoreAreaLimit=false. Geometry outcomes
 * remain explicit providers.23854ec queries into scratch and changes metadata;
 * it does not set candidateY. This issues no physical actor commit. */
export function nativeFlashPostprocessPrepared(input:{current:Point;destination:Point;metadata:number},providers:NativeFlashPostprocessorProviders,admission:{actualWorldAndProjectionOutcomesResolved:true;actualNavigationAndMetadataOutcomesResolved:true;unchangedEntityCategory129AndSecondaryMask0:true;sharedInitializedFrame0:true;noInterveningProviderMutation:true}){
 for(const key of ['actualWorldAndProjectionOutcomesResolved','actualNavigationAndMetadataOutcomesResolved','unchangedEntityCategory129AndSecondaryMask0','sharedInitializedFrame0','noInterveningProviderMutation']as const)if(admission[key]!==true)throw new RangeError(`Unproved Flash postprocessor ${key}`);
 point(input.current);point(input.destination);let meta=metadata(input.metadata);
 const unsupported=(reason:string)=>({status:'unsupported'as const,reason,actorPositionCommitted:false as const});
 const finish=(position:Point,path:'world-accepted'|'primary-projection'|'current-after-navigation-rejection'|'secondary-projection'|'original-after-projection-failure')=>({status:'resolved'as const,position:copy(position),metadata:meta,path,metadataChangesXYZ:false as const,actorPositionCommitted:false as const});
 const updateMetadata=(position:Point)=>{
  const result=providers.metadata(copy(position),meta);
  if(result.status==='unsupported')return result;
  meta=metadata(result.metadata);return result;
 };
 const world=providers.validateWorld(copy(input.destination));if(world.status==='unsupported')return unsupported(world.reason);
 if(accepted(world.accepted)){
  const result=updateMetadata(input.destination);if(result.status==='unsupported')return unsupported(result.reason);
  return finish(input.destination,'world-accepted');
 }
 const currentMeta=updateMetadata(input.current);if(currentMeta.status==='unsupported')return unsupported(currentMeta.reason);
 const primary=providers.primaryProjection(copy(input.current),copy(input.destination));if(primary.status==='unsupported')return unsupported(primary.reason);
 if(accepted(primary.accepted)){
  point(primary.position);const nav=providers.validateNavigation(copy(primary.position));if(nav.status==='unsupported')return unsupported(nav.reason);
  if(accepted(nav.accepted))return finish(primary.position,'primary-projection');
  const result=updateMetadata(input.current);if(result.status==='unsupported')return unsupported(result.reason);
  return finish(input.current,'current-after-navigation-rejection');
 }
 const secondary=providers.secondaryProjection(copy(input.destination));if(secondary.status==='unsupported')return unsupported(secondary.reason);
 if(accepted(secondary.accepted)){point(secondary.position);return finish(secondary.position,'secondary-projection');}
 const result=updateMetadata(input.destination);if(result.status==='unsupported')return unsupported(result.reason);
 return finish(input.destination,'original-after-projection-failure');
}
