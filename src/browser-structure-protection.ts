import {NATIVE_TOWER_PROFILES,NATIVE_BASE_PROFILES} from './native-structure-profile';
import {nativeStructureSourceCatalog,nativeStructurePayloadReductionStage,nativeStructureCombatSource} from './native-structure-combat';
import {nativeOrganProtectionScanDue,advanceOrganProtectionTracking,nativeOrganProtectionPayload,nativeOrganProtectionAttackerEligible,
  nativeOrganProtectionFlatBlockNoScaling,type NativeOrganProtectionState} from './native-organ-protection';
import {NATIVE_WAVE_UNITS} from './native-wave-profile';

/** Source rows for the selected difficulty1 towers and crystals. */
export const BROWSER_TOWER_PROTECTION_PROFILE={source:nativeStructureCombatSource,periodFrames:5 as const,
  noEnemyPhysicalDefense:0,noEnemyMagicDefense:0,outOfRangeBlock:0,
  row:{blockAc:0,timeB0:240000,blockB4:0,timeB8:0,reduceBc:0,reduceC0:0,noEnemyReduceD8:5555,reduceMaxDc:9000}} as const;
export const BROWSER_CRYSTAL_PROTECTION_PROFILE={...BROWSER_TOWER_PROTECTION_PROFILE,
  row:{blockAc:0,timeB0:240000,blockB4:30,timeB8:0,reduceBc:5000,reduceC0:0,noEnemyReduceD8:9000,reduceMaxDc:9000}} as const;
export interface BrowserStructureProtectionActor{
  id:number;kind:'hero'|'minion'|'monster'|'tower'|'base';team:'blue'|'red'|'neutral';dead:boolean;nativeUnitKey?:string;
  position:{x:number;y:number;z:number};
}
type Structure={id:number;cfgId:number;camp:1|2;organType:number;rangeSquared:number;row:typeof BROWSER_TOWER_PROTECTION_PROFILE.row|typeof BROWSER_CRYSTAL_PROTECTION_PROFILE.row;state:NativeOrganProtectionState};

/** Browser supplies living, visible actors with unobstructed candidate access
 * and non-reused IDs. Source modulo, tracking, counter and payload/fold workers
 * stay separate from that prepared world policy and the existing armor stage. */
export class BrowserStructureProtection{
  private structures=new Map<number,Structure>();
  private scans=0;private enters=0;private leaves=0;private damageRequests=0;
  private latestDamage:{structureId:number;attackerType:number;counter:number;originatingSlot:number;block:number;reduction:number;before:number;after:number}|null=null;
  register(actorId:number,profileId:string){
    const profile=NATIVE_TOWER_PROFILES.find(p=>p.id===profileId)??NATIVE_BASE_PROFILES.find(p=>p.id===profileId);
    if(!profile||!Number.isInteger(actorId)||actorId<0||actorId>0xffffffff||this.structures.has(actorId))throw new RangeError('Unique selected structure actor/profile required');
    const range=nativeStructureSourceCatalog[String(profile.cfgId) as keyof typeof nativeStructureSourceCatalog].rawMaxAttackDistance;
    this.structures.set(actorId,{id:actorId,cfgId:profile.cfgId,camp:profile.camp,organType:profile.nativeOrganType,rangeSquared:range*range,row:profile.kind==='base'?BROWSER_CRYSTAL_PROTECTION_PROFILE.row:BROWSER_TOWER_PROTECTION_PROFILE.row,state:{counter6d0:0,tracked:[]}});
  }
  minionCount(actorId:number){return this.structures.get(actorId)?.state.counter6d0 ?? 0;}
  remove(actorId:number){this.structures.delete(actorId);}
  advance(frameIndex:number,actors:readonly BrowserStructureProtectionActor[]){
    for(const structure of this.structures.values()){
      if(!nativeOrganProtectionScanDue(frameIndex,structure.id,5))continue;
      const owner=actors.find(a=>a.id===structure.id);if(!owner||owner.dead)continue;
      const opponent=structure.camp===1?'red':'blue';
      const accepted=actors.filter(a=>!a.dead&&a.team===opponent&&
        (a.position.x-owner.position.x)**2+(a.position.y-owner.position.y)**2+(a.position.z-owner.position.z)**2<=structure.rangeSquared)
        .map(a=>({actorId:a.id,camp:(structure.camp===1?2:1) as 1|2,actorType:a.kind==='hero'?0:a.kind==='minion'||a.kind==='monster'?1:2,
          monsterSubtype:a.kind==='minion'&&a.nativeUnitKey&&Object.hasOwn(NATIVE_WAVE_UNITS,a.nativeUnitKey)?1:0}));
      const result=advanceOrganProtectionTracking(structure.state,{ownerCamp:structure.camp,ownerActorId:structure.id,frameIndex,periodFrames:5,accepted});
      structure.state=result.state;this.scans++;
      for(const event of result.events){if(event.state===0)this.enters++;else if(event.state===2)this.leaves++;}
    }
  }
  damage(actorId:number,attackerType:0|1|2,amount:number,logicalTimeMs:number,originatingSlot:0|1|2|3=0){
    const structure=this.structures.get(actorId);if(!structure)return null;
    // Normal lane/ordinary jungle sources do not supply the special virtual100=25 case.
    const eligible=nativeOrganProtectionAttackerEligible(2,structure.organType,attackerType,0,true);
    const payload=nativeOrganProtectionPayload({counter6d0:structure.state.counter6d0,payloadF8:originatingSlot,logicalTimeMs,block15c:0,reduction18c:0,
      row:structure.row,attackerEligibilityResolved:eligible},
      {unchangedPreparedRow:true,outOfRangeBlockC4Zero:true,actualCounterAndClockResolved:true});
    // Explicit neutral action-data-bag scaling and intermediate limit policy.
    const blocked=payload.block15c>0?nativeOrganProtectionFlatBlockNoScaling(Math.trunc(amount),payload.block15c):amount;
    const after=payload.reduction18c===0?blocked:nativeStructurePayloadReductionStage(Math.trunc(blocked),payload.reduction18c);
    this.damageRequests++;this.latestDamage={structureId:actorId,attackerType,counter:structure.state.counter6d0,originatingSlot,block:payload.block15c,reduction:payload.reduction18c,before:amount,after};
    return after;
  }
  inspect(){return{scans:this.scans,enters:this.enters,leaves:this.leaves,damageRequests:this.damageRequests,latestDamage:this.latestDamage?{...this.latestDamage}:null,
    structures:[...this.structures.values()].map(t=>({id:t.id,cfgId:t.cfgId,counter:t.state.counter6d0,tracked:t.state.tracked.map(a=>({...a})),protected:t.state.counter6d0===0})),
    policy:'selected18-towers-2-crystals;period5-Game-ID-phase;living-visible-unobstructed-3D-centers;nonreused-handles;one-stale-per-scan;post-existing-armor-fold;originating-slot;neutral-scaling-and-limits' as const};}
}
