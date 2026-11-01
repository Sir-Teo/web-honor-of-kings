import {NATIVE_TOWER_PROFILES} from './native-structure-profile';
import {nativeStructureSourceCatalog,nativeStructurePayloadReductionStage,nativeStructureCombatSource} from './native-structure-combat';
import {nativeOrganProtectionScanDue,advanceOrganProtectionTracking,nativeOrganProtectionPayload,nativeOrganProtectionAttackerEligible,
  type NativeOrganProtectionState} from './native-organ-protection';
import {NATIVE_WAVE_UNITS} from './native-wave-profile';

/** All18 selected difficulty1 towers share these source protection fields.
 * Crystals have additional flat-block terms and stay outside this adapter. */
export const BROWSER_TOWER_PROTECTION_PROFILE={source:nativeStructureCombatSource,periodFrames:5 as const,
  noEnemyPhysicalDefense:0,noEnemyMagicDefense:0,outOfRangeBlock:0,
  row:{blockAc:0,timeB0:240000,blockB4:0,timeB8:0,reduceBc:0,reduceC0:0,noEnemyReduceD8:5555,reduceMaxDc:9000}} as const;
export interface BrowserTowerProtectionActor{
  id:number;kind:'hero'|'minion'|'monster'|'tower'|'base';team:'blue'|'red'|'neutral';dead:boolean;nativeUnitKey?:string;
  position:{x:number;y:number;z:number};
}
type Tower={id:number;cfgId:number;camp:1|2;organType:number;rangeSquared:number;state:NativeOrganProtectionState};

/** Browser supplies living, visible actors with unobstructed candidate access
 * and non-reused IDs. Source modulo, tracking, counter and payload/fold workers
 * stay separate from that prepared world policy and the existing armor stage. */
export class BrowserTowerProtection{
  private towers=new Map<number,Tower>();
  private scans=0;private enters=0;private leaves=0;private damageRequests=0;
  private latestDamage:{towerId:number;attackerType:number;counter:number;reduction:number;before:number;after:number}|null=null;
  register(actorId:number,profileId:string){
    const profile=NATIVE_TOWER_PROFILES.find(p=>p.id===profileId);
    if(!profile||!Number.isInteger(actorId)||actorId<0||actorId>0xffffffff||this.towers.has(actorId))throw new RangeError('Unique selected tower actor/profile required');
    const range=nativeStructureSourceCatalog[String(profile.cfgId) as keyof typeof nativeStructureSourceCatalog].rawMaxAttackDistance;
    this.towers.set(actorId,{id:actorId,cfgId:profile.cfgId,camp:profile.camp,organType:profile.nativeOrganType,rangeSquared:range*range,state:{counter6d0:0,tracked:[]}});
  }
  remove(actorId:number){this.towers.delete(actorId);}
  advance(frameIndex:number,actors:readonly BrowserTowerProtectionActor[]){
    for(const tower of this.towers.values()){
      if(!nativeOrganProtectionScanDue(frameIndex,tower.id,5))continue;
      const owner=actors.find(a=>a.id===tower.id);if(!owner||owner.dead)continue;
      const opponent=tower.camp===1?'red':'blue';
      const accepted=actors.filter(a=>!a.dead&&a.team===opponent&&
        (a.position.x-owner.position.x)**2+(a.position.y-owner.position.y)**2+(a.position.z-owner.position.z)**2<=tower.rangeSquared)
        .map(a=>({actorId:a.id,camp:(tower.camp===1?2:1) as 1|2,actorType:a.kind==='hero'?0:a.kind==='minion'||a.kind==='monster'?1:2,
          monsterSubtype:a.kind==='minion'&&a.nativeUnitKey&&Object.hasOwn(NATIVE_WAVE_UNITS,a.nativeUnitKey)?1:0}));
      const result=advanceOrganProtectionTracking(tower.state,{ownerCamp:tower.camp,ownerActorId:tower.id,frameIndex,periodFrames:5,accepted});
      tower.state=result.state;this.scans++;
      for(const event of result.events){if(event.state===0)this.enters++;else if(event.state===2)this.leaves++;}
    }
  }
  damage(actorId:number,attackerType:0|1|2,amount:number,logicalTimeMs:number){
    const tower=this.towers.get(actorId);if(!tower)return null;
    // Normal lane/ordinary jungle sources do not supply the special virtual100=25 case.
    const eligible=nativeOrganProtectionAttackerEligible(2,tower.organType,attackerType,0,true);
    const payload=nativeOrganProtectionPayload({counter6d0:tower.state.counter6d0,payloadF8:0,logicalTimeMs,block15c:0,reduction18c:0,
      row:BROWSER_TOWER_PROTECTION_PROFILE.row,attackerEligibilityResolved:eligible},
      {unchangedPreparedRow:true,outOfRangeBlockC4Zero:true,actualCounterAndClockResolved:true});
    const after=payload.reduction18c===0?amount:nativeStructurePayloadReductionStage(Math.trunc(amount),payload.reduction18c);
    this.damageRequests++;this.latestDamage={towerId:actorId,attackerType,counter:tower.state.counter6d0,reduction:payload.reduction18c,before:amount,after};
    return after;
  }
  inspect(){return{scans:this.scans,enters:this.enters,leaves:this.leaves,damageRequests:this.damageRequests,latestDamage:this.latestDamage?{...this.latestDamage}:null,
    towers:[...this.towers.values()].map(t=>({id:t.id,cfgId:t.cfgId,counter:t.state.counter6d0,tracked:t.state.tracked.map(a=>({...a})),protected:t.state.counter6d0===0})),
    policy:'selected18-towers;period5-Game-ID-phase;living-visible-unobstructed-3D-centers;nonreused-handles;one-stale-per-scan;post-existing-armor-fold;crystals-unported' as const};}
}
