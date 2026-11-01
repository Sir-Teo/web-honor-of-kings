import type {Point} from './types';

interface SkillControlsHost{
  canUse():boolean;
  preview(index:number|null,direction?:Point):boolean;
  cast(index:number):void;
  dragDirection(index:number,pixels:Point):Point;
}
/** One browser aim pointer, independent of joystick/attack pointers. Losing
 * ownership cancels the gesture; resuming requires a fresh pointerdown. */
export function mountSkillControls(buttons:Iterable<HTMLButtonElement>,host:SkillControlsHost,signal:AbortSignal){
  let active:{button:HTMLButtonElement;index:number;id:number;x:number;y:number;cancel:boolean}|null=null;
  const release=()=>{
    const previous=active;active=null;
    if(previous){
      previous.button.classList.remove('aim-cancel');
      if(previous.button.hasPointerCapture(previous.id))previous.button.releasePointerCapture(previous.id);
    }
    return previous;
  };
  const cancel=()=>{if(release())host.preview(null);};
  for(const button of buttons){
    const index=Number(button.dataset.skill);
    button.addEventListener('pointerdown',event=>{
      event.preventDefault();
      if(active||!host.canUse())return;
      if(event.pointerType==='mouse'){host.cast(index);return;}
      if(!host.preview(index))return;
      active={button,index,id:event.pointerId,x:event.clientX,y:event.clientY,cancel:false};
      button.setPointerCapture(event.pointerId);
    },{signal});
    button.addEventListener('pointermove',event=>{
      if(!active||active.button!==button||active.id!==event.pointerId)return;
      if(!host.canUse()){cancel();return;}
      const pixels={x:event.clientX-active.x,y:event.clientY-active.y};
      active.cancel=Math.hypot(pixels.x/85,pixels.y/85)>2.1;
      if(!active.cancel)host.preview(index,host.dragDirection(index,pixels));
      button.classList.toggle('aim-cancel',active.cancel);
    },{signal});
    button.addEventListener('pointerup',event=>{
      if(!active||active.button!==button||active.id!==event.pointerId)return;
      const previous=release()!;
      // Release capture before callbacks, while retaining the owned aim until
      // cast consumes it. Synchronous lostpointercapture sees no active owner.
      try{if(!previous.cancel&&host.canUse())host.cast(previous.index);}
      finally{host.preview(null);}
    },{signal});
    for(const name of ['pointercancel','lostpointercapture'])button.addEventListener(name,event=>{
      if(active?.button===button&&active.id===(event as PointerEvent).pointerId)cancel();
    },{signal});
  }
  window.addEventListener('blur',cancel,{signal});window.addEventListener('resize',cancel,{signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();},{signal});
  signal.addEventListener('abort',cancel,{once:true});
  return{cancel,get active(){return active!==null;}};
}
