import {createNativeHouYiS1ExtraClock,advanceNativeHouYiS1ExtraClock,nativeHouYiS1ExtraHistoryReject} from './native-hou-yi-s1-extra-clock';
import {nativeHouYiS1ExtraAcceptedName,nativeHouYiS1ExtraSelectedIndices} from './native-hou-yi-s1-extra-query';
import {nativeHouYiS1ExtraBirthPrepared,nativeHouYiS1SectorSphere3D} from './native-hou-yi-s1-sector';
import type {NativeRawPoint} from './native-movement';

/** Browser chooses a frozen primary pose captured at root SpawnObject entry.
 * Native later parent-follow, upstream candidate order, visibility and RNG state
 * are not inferred by this composition. One state per accepted A4 root. */
export class BrowserHouYiS1ExtraQuery {
  readonly positionRaw:NativeRawPoint;
  readonly forwardRaw:NativeRawPoint;
  clock=createNativeHouYiS1ExtraClock();
  acceptedCount=0;
  readonly history=new Map<number,{time:number;count:number}>();
  constructor(parentPositionRaw:NativeRawPoint,parentForwardRaw:NativeRawPoint){
    const birth=nativeHouYiS1ExtraBirthPrepared(parentPositionRaw,parentForwardRaw,{actualActor0PrimaryPhysicalPoseAtEnter:true,
      ordinaryContextOverride1eaFalseAndCellZero:true,unchangedSourceParentAndObjectSpace0:true});
    this.positionRaw=birth.positionRaw;this.forwardRaw=birth.forwardRaw;
  }
  advance(rootActionMs:number){
    const next=advanceNativeHouYiS1ExtraClock(this.clock,rootActionMs,true,{unchangedA4ExtraClockAndNoRuntimeOverrides:true});
    this.clock=next.state;return next.workerInvocations===1;
  }
  containsPreparedSphere(centerRaw:NativeRawPoint,radiusRaw:number){
    return nativeHouYiS1SectorSphere3D({sectorCenterRaw:this.positionRaw,targetSphereCenterRaw:centerRaw,forwardRaw:this.forwardRaw,
      effectiveSectorRadiusRaw:8000,effectiveSphereRadiusRaw:radiusRaw,installedTriggerKind:3,installedTargetKind:2,
      triggerShapeFlags:0,targetShapeFlags:0,alreadyUpdatedGeometry:true,initializedCommonFrame:true,
      sourceDegreeRaw:200,sourceInnerRadiusRaw:0,sourceHeightRaw:10000,sourceRotationRaw:0});
  }
  /** Caller has applied organ/current-victim/visibility/shape filters. The
   * prepared starting index is an explicit browser RNG policy at integration. */
  select<T>(filteredCandidates:readonly T[],preparedRandomStart:number|null):T[]{
    return nativeHouYiS1ExtraSelectedIndices(filteredCandidates.length,preparedRandomStart,{actualFilteredSourceCandidateVector:true,
      unchangedSelectMode0Budget2:true,nativeRandomRangeResultAdmitted:true}).map(i=>filteredCandidates[i]!);
  }
  accept(targetId:number,rootActionMs:number,currentFunction113Masks:readonly number[]){
    if(!Number.isSafeInteger(targetId)||!Number.isInteger(rootActionMs)||rootActionMs<200||rootActionMs>400)throw new RangeError('Stable browser target and live source query time required');
    const relative=rootActionMs-200,old=this.history.get(targetId),rejected=nativeHouYiS1ExtraHistoryReject(relative,old?.time??null,old?.count??0,
      {unchangedPerTarget500AndCap1:true,actualComponentHistoryResolved:true});
    if(rejected.intervalReject||rejected.countReject)return null;
    const next=nativeHouYiS1ExtraAcceptedName(this.acceptedCount,currentFunction113Masks,{actualA4ExtraComponentAndAcceptedDispatch:true,
      ordinarySourceArraysAndNoFieldOverrides:true,actualFunction113MapAndSlot0Resolved:true,ordinaryExecution1e8FalseNoRandomOverride:true});
    this.acceptedCount=next.acceptedCount;this.history.set(targetId,{time:relative,count:(old?.count??0)+1});
    return next.programName;
  }
}
