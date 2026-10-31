import {BROWSER_FLASH_PROFILE as P} from './browser-flash-profile';
import {nativeArthurU1DefaultCdStartRequestPrepared} from './native-arthur-u1-cd-trigger';
import {nativeArthurCdStartArithmeticPrepared} from './native-arthur-cd-start-arithmetic';
import type {NativeRawInt3} from './native-navigation-wall-kernels';
const ms=(n:number)=>{if(!Number.isInteger(n)||n<0||n>2147483647)throw new RangeError('Nonnegative signed32 Flash clock required');return n;};
export function nativeFlashCooldownStepPrepared(state:{remainingMs:number;ready:boolean},deltaMs:number,nonbasicSlot:6|9){
 if(nonbasicSlot!==6&&nonbasicSlot!==9)throw new RangeError('Admitted nonbasic Flash countdown slot required');
 ms(state.remainingMs);ms(deltaMs);if(typeof state.ready!=='boolean')throw new RangeError('Actual native ready flag required');
 if(state.ready)return{...state};const remaining=(state.remainingMs-deltaMs)|0;return{remainingMs:Math.max(0,remaining),ready:remaining<=0};
}
export interface BrowserFlashHost<Move>{
 isLiveOwner(lifeId:string):boolean;
 enterMove(lifeId:string,direction:NativeRawInt3):Move|null;
 updateMove(lifeId:string,move:Move,actionMs:number):void;
 leaveMove(lifeId:string,move:Move,actionMs:number):void;
}
type Root<Move>={ownerLifeId:string;localMs:number;entered:boolean;moveEnded:boolean;direction:NativeRawInt3;move:Move|null};
/** Literal Flash clocks only. Geometry/commit callbacks own the native move
 * context. A late first pass still enters and leaves; it cannot be replaced
 * with either a synthetic normal Update or an assumed zero-motion result. */
export class BrowserFlash<Move>{
 private root:Root<Move>|null=null;
 private cooldown={remainingMs:0,ready:true};
 private diagnostics={accepted:0,cooldownStarts:0,moveEnters:0,moveUpdates:0,moveLeaves:0,completedRoots:0,cancelled:0};
 constructor(readonly selection:{skillId:80115;logicSlot:6;configuredCooldownMs:120000}){
  if(selection.skillId!==P.skillId||selection.logicSlot!==P.logicSlot||selection.configuredCooldownMs!==P.configuredCooldownMs)throw new RangeError('Explicit browser Flash80115 slot6 profile required');
 }
 get canCast(){return this.root===null&&this.cooldown.ready;}
 accept(ownerLifeId:string,direction:NativeRawInt3){
  if(!ownerLifeId)throw new RangeError('Stable Flash owner generation required');
  for(const n of direction)if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Typed native Flash direction required');
  if(!this.canCast)return false;
  this.root={ownerLifeId,localMs:0,entered:false,moveEnded:false,direction:[...direction],move:null};this.diagnostics.accepted++;return true;
 }
 advanceActions(deltaMs:number,host:BrowserFlashHost<Move>){
  ms(deltaMs);if(!this.root)return;
  const root=this.root;if(!host.isLiveOwner(root.ownerLifeId)){this.cancelForLife(root.ownerLifeId);return;}
  const requested=ms(root.localMs+deltaMs);root.localMs=Math.min(P.rootDurationMs,requested);
  if(!root.entered&&root.localMs>0){
   root.entered=true;
   const request=nativeArthurU1DefaultCdStartRequestPrepared({contextSlotC8:this.selection.logicSlot,contextGenerationValid:true,slotGenerationValid:true,slotReady:this.cooldown.ready},true)!;
   const started=nativeArthurCdStartArithmeticPrepared({cache:this.selection.configuredCooldownMs,ratio:request.ratioW2,elapsed:request.elapsedW3,override:request.overrideW4});
   this.cooldown={remainingMs:started.remaining,ready:started.ready};this.diagnostics.cooldownStarts++;
   root.move=host.enterMove(root.ownerLifeId,[...root.direction]);this.diagnostics.moveEnters++;
  }
  if(root.entered&&!root.moveEnded){
   if(root.localMs>P.moveDurationMs){
    root.moveEnded=true;if(root.move!==null)host.leaveMove(root.ownerLifeId,root.move,root.localMs);this.diagnostics.moveLeaves++;
   }else if(root.move!==null){host.updateMove(root.ownerLifeId,root.move,root.localMs);this.diagnostics.moveUpdates++;}
  }
  if(requested>P.rootDurationMs){this.root=null;this.diagnostics.completedRoots++;}
 }
 advanceActors(deltaMs:number){this.cooldown=nativeFlashCooldownStepPrepared(this.cooldown,ms(deltaMs),this.selection.logicSlot);}
 cancelForLife(lifeId:string){if(this.root?.ownerLifeId!==lifeId)return false;this.root=null;this.diagnostics.cancelled++;return true;}
 inspect(){return{rootMs:this.root?.localMs??null,ownerLifeId:this.root?.ownerLifeId??null,moveEnded:this.root?.moveEnded??true,
  cooldownMs:this.cooldown.remainingMs,ready:this.cooldown.ready,...this.diagnostics};}
}
