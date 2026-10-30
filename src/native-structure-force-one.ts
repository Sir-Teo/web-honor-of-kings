/** Prepared CBattleLogic.ForbidTowerWarmer flag only; no mode or live flag is inferred. */
export { NATIVE_STRUCTURE_FORCE_ONE_SOURCE } from './native-structure-force-one-profile';
export function nativeStructureCounterForceOnePrepared(input:{validRootBattleLogicHandle:boolean;forbidTowerWarmerByte:number},g:{originalCBattleLogicField3a0:true;originalRoot3b8HandleGuard:true}):boolean {
 if(g.originalCBattleLogicField3a0!==true||g.originalRoot3b8HandleGuard!==true||typeof input.validRootBattleLogicHandle!=='boolean'||!Number.isInteger(input.forbidTowerWarmerByte)||input.forbidTowerWarmerByte<0||input.forbidTowerWarmerByte>255)throw new RangeError('Unadmitted CBattleLogic force-one input');
 return input.validRootBattleLogicHandle&&input.forbidTowerWarmerByte!==0;
}
