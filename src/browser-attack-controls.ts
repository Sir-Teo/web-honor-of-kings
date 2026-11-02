import type {InputState} from './types';

type TargetMode=NonNullable<InputState['targetMode']>;
interface AttackControlsHost{
  canUse():boolean;
  aim(clientX:number,clientY:number):void;
  advanceActors(deltaMs:number):boolean;
}
const keyMode=(key:string):TargetMode|undefined=>key===' '?'all':key==='z'?'minion':key==='c'?'structure':undefined;

/** Browser input bridge, not a native command scheduler. Keep the latest press
 * until one actual Actor phase samples it, including a completed short tap.
 * A rejected attack is still sampled; it never waits here for a ready cooldown. */
export function mountAttackControls(canvas:HTMLCanvasElement,buttons:Iterable<HTMLButtonElement>,input:InputState,host:AttackControlsHost,signal:AbortSignal){
  const pointers=new Map<number,{element:HTMLElement;mode:TargetMode}>(),keys=new Set<string>();
  let pendingOwner:number|string|undefined,pendingMode:TargetMode='all';
  const release=(id:number,cancelled:boolean)=>{
    const owner=pointers.get(id);if(!owner)return;
    pointers.delete(id);
    if(cancelled&&pendingOwner===id)pendingOwner=undefined;
    // Forget ownership before releasing capture: synchronous capture-loss must
    // not cancel a normally completed tap or another pointer's pending press.
    if(owner.element.hasPointerCapture(id))owner.element.releasePointerCapture(id);
  };
  const cancel=()=>{
    pendingOwner=undefined;keys.clear();
    for(const id of pointers.keys())release(id,true);
    input.attack=false;input.targetMode='all';
  };
  const sample=()=>{
    if(!host.canUse()){cancel();return;}
    input.attack=pointers.size>0||keys.size>0;
    let mode:TargetMode='all';for(const owner of pointers.values())mode=owner.mode;
    input.targetMode=keys.has('z')?'minion':keys.has('c')?'structure':mode;
  };
  const press=(element:HTMLElement,mode:TargetMode,event:PointerEvent)=>{
    if(!host.canUse()||pointers.has(event.pointerId)||event.pointerType==='mouse'&&event.button!==0)return;
    event.preventDefault();
    if(element===canvas)host.aim(event.clientX,event.clientY);
    pointers.set(event.pointerId,{element,mode});pendingOwner=event.pointerId;pendingMode=mode;
    element.setPointerCapture(event.pointerId);sample();
  };
  canvas.addEventListener('pointerdown',event=>{if(event.pointerType==='mouse')press(canvas,'all',event);},{signal});
  for(const button of buttons){
    const mode:TargetMode=button.dataset.target==='minion'?'minion':button.dataset.target==='structure'?'structure':'all';
    button.addEventListener('pointerdown',event=>press(button,mode,event),{signal});
  }
  window.addEventListener('pointerup',event=>{release(event.pointerId,false);sample();},{signal});
  for(const name of ['pointercancel','lostpointercapture'])window.addEventListener(name,event=>{release((event as PointerEvent).pointerId,true);sample();},{signal});
  window.addEventListener('blur',cancel,{signal});window.addEventListener('resize',cancel,{signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();},{signal});
  signal.addEventListener('abort',cancel,{once:true});
  return{
    cancel,sample,
    keyChange(key:string,down:boolean,repeat:boolean){
      const mode=keyMode(key);if(mode===undefined)return;
      if(!down){keys.delete(key);sample();return;}
      if(repeat||keys.has(key)||!host.canUse())return;
      keys.add(key);pendingOwner=key;pendingMode=mode;sample();
    },
    advanceActors(deltaMs:number){
      sample();
      if(pendingOwner!==undefined){input.attack=true;input.targetMode=pendingMode;}
      try{
        const advanced=host.advanceActors(deltaMs);
        if(advanced)pendingOwner=undefined;
        return advanced;
      }finally{sample();}
    },
  };
}
