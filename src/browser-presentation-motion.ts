/** Browser animation policy only. A physical producer clears its own moving
 * signal on an unchanged update; an unrelated phase cannot clear that signal.
 * This is not a recovered native velocity, display clock or controller flag. */
export type BrowserMotionProducer='actions'|'actors';
export interface BrowserMotionSnapshot {position:{x:number;y:number};dead:boolean}
export interface BrowserPresentationMotionState {moving:boolean;producer:BrowserMotionProducer|null}
export function browserPresentationMotionAfterPhase(previous:BrowserPresentationMotionState|undefined,producer:BrowserMotionProducer,before:BrowserMotionSnapshot|undefined,after:BrowserMotionSnapshot):BrowserPresentationMotionState{
 if(!before||before.dead||after.dead)return{moving:false,producer:null};
 if(Math.hypot(after.position.x-before.position.x,after.position.y-before.position.y)>.05)return{moving:true,producer};
 if(previous?.producer===producer)return{moving:false,producer};
 return previous?{...previous}:{moving:false,producer:null};
}
/** Renderer uses the explicit Game signal for native phases. Historical
 * arbitrary-delta fixtures retain their own sampled-position fallback. */
export function browserPresentationAnimatorMoving(presentationMoving:boolean|undefined,legacySampleMoving:boolean){return presentationMoving??legacySampleMoving;}
