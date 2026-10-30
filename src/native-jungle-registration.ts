/** Conditional CommonSpawnGroup registration; this does not choose scene visitation or startup order. */
export interface NativeJungleRegistrationInput {
 operation:'register'|'initialize'; uid:number; counter:number; uids:readonly number[];
 enabled:boolean; ownerActive:boolean; candidateNull:boolean; generation:number;
 existingVectorGeneration:number|null; ownerHandleGeneration:number;
}
export interface NativeJungleRegistrationGuards {
 actualBaseInitializerOrMapRegisterEntry:true;
 readableRawCandidateAndOwnerLifetime:true;
 commonClassTrueAfterReviveAndSoldierFalse:true;
 dictionaryProvidersHaveOnlyDeclaredEffects:true;
 preallocatedNonGrowthVectorCapacity:true;
 mapObserver2cZero:true;
 assertionProviderReturnsWithoutMutation:true;
 providersNonreentrantAndPreserveInputs:true;
}
type Event={kind:'uid-lookup';uid:number;present:boolean}|{kind:'uid-insert';uid:number}|{kind:'vector-assert';passed:boolean};
const required:readonly (keyof NativeJungleRegistrationGuards)[]=[
 'actualBaseInitializerOrMapRegisterEntry','readableRawCandidateAndOwnerLifetime',
 'commonClassTrueAfterReviveAndSoldierFalse','dictionaryProvidersHaveOnlyDeclaredEffects',
 'preallocatedNonGrowthVectorCapacity','mapObserver2cZero','assertionProviderReturnsWithoutMutation',
 'providersNonreentrantAndPreserveInputs'];
function u32(v:number){if(!Number.isInteger(v)||v<0||v>0xffffffff)throw new RangeError('Source uint32 required');return v;}
export function nativeJungleRegistrationPrepared(input:NativeJungleRegistrationInput,guards:NativeJungleRegistrationGuards){
 for(const key of required)if(guards?.[key]!==true)throw new RangeError('All original-entry registration guards required');
 if(input.operation!=='initialize'&&input.operation!=='register')throw new RangeError('Unadmitted entry');
 for(const k of ['enabled','ownerActive','candidateNull'] as const)if(typeof input[k]!=='boolean')throw new RangeError('Explicit source byte predicate required');
 if(input.candidateNull&&input.operation==='initialize')throw new RangeError('Base initialization requires a readable component');
 let uid=u32(input.uid),counter=u32(input.counter);
 const generation=u32(input.generation);u32(input.ownerHandleGeneration);
 const dictionary=new Set(input.uids.map(u32));
 if(dictionary.size!==input.uids.length)throw new RangeError('Dictionary input keys must be unique');
 const vectorAfter:{sameCandidate:true;generation:number}[]=input.existingVectorGeneration===null?[]:[{sameCandidate:true,generation:u32(input.existingVectorGeneration)}];
 const events:Event[]=[];
 const contains=(key:number)=>{const present=dictionary.has(key);events.push({kind:'uid-lookup',uid:key,present});return present;};
 if(input.operation==='initialize'&&(uid===0||contains(uid))){counter=(counter+1)>>>0;uid=counter;}
 if(!input.candidateNull&&input.enabled&&input.ownerActive&&!contains(uid)){
  dictionary.add(uid);events.push({kind:'uid-insert',uid});
  events.push({kind:'vector-assert',passed:!vectorAfter.some(v=>v.generation===generation)});
  // The native assertion is followed by an unconditional append if its provider returns.
  vectorAfter.push({sameCandidate:true,generation});
 }
 return{uidAfter:uid,counterAfter:counter,uidsAfter:[...dictionary].sort((a,b)=>a-b),vectorAfter,events};
}
