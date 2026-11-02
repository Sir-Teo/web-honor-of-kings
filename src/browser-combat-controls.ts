import type {InputState} from './types';
import type {PlayerAttackInput,PlayerInputCommand,PlayerSkillInput,PlayerUtilityInput,PlayerUtilityKind} from './browser-player-input';

type TargetMode=NonNullable<InputState['targetMode']>;
interface CombatControlsHost{
  canUse():boolean;
  aim(clientX:number,clientY:number):void;
  captureSkill(index:number):PlayerSkillInput|undefined;
  captureUtility(kind:PlayerUtilityKind):PlayerUtilityInput|undefined;
  advanceLogic(deltaMs:number,commands:readonly PlayerInputCommand[]):boolean;
  advanceActors(deltaMs:number):boolean;
}
const keyMode=(key:string):TargetMode|undefined=>key===' '?'all':key==='z'?'minion':key==='c'?'structure':undefined;
// Local browser memory limit, not an inferred native command-queue setting.
export const BROWSER_PLAYER_INPUT_CAPACITY=32;

/** Ordered browser frame ingress, not a reconstruction of native UI scheduling.
 * Consecutive attacks coalesce; skills preserve the order between them. A real
 * logical frame consumes each request once, including gameplay rejection. */
export function mountCombatControls(canvas:HTMLCanvasElement,buttons:Iterable<HTMLButtonElement>,input:InputState,host:CombatControlsHost,signal:AbortSignal){
  const pointers=new Map<number,{element:HTMLElement;mode:TargetMode;command:PlayerAttackInput}>(),keys=new Set<string>();
  const pending:PlayerInputCommand[]=[];let suppressHeldUntilActor=false;
  const attack=(mode:TargetMode)=>{
    const previous=pending.at(-1);if(previous?.kind!=='attack'&&pending.length>=BROWSER_PLAYER_INPUT_CAPACITY)return;
    const command:PlayerAttackInput={kind:'attack',targetMode:mode};
    if(previous?.kind==='attack')pending[pending.length-1]=command;else pending.push(command);
    return command;
  };
  const release=(id:number,cancelled:boolean)=>{
    const owner=pointers.get(id);if(!owner)return;
    pointers.delete(id);
    if(cancelled){const index=pending.indexOf(owner.command);if(index>=0)pending.splice(index,1);}
    // Forget ownership before releasing capture: synchronous capture-loss must
    // not cancel a normally completed tap or another pointer's pending press.
    if(owner.element.hasPointerCapture(id))owner.element.releasePointerCapture(id);
  };
  const cancel=()=>{
    pending.length=0;suppressHeldUntilActor=false;keys.clear();
    for(const id of pointers.keys())release(id,true);
    input.attack=false;input.targetMode='all';
  };
  const sample=()=>{
    if(!host.canUse()){cancel();return;}
    input.attack=!pending.length&&!suppressHeldUntilActor&&(pointers.size>0||keys.size>0);
    let mode:TargetMode='all';for(const owner of pointers.values())mode=owner.mode;
    input.targetMode=keys.has('z')?'minion':keys.has('c')?'structure':mode;
  };
  const press=(element:HTMLElement,mode:TargetMode,event:PointerEvent)=>{
    if(!host.canUse()||pointers.has(event.pointerId)||event.pointerType==='mouse'&&event.button!==0)return;
    const command=attack(mode);if(!command)return;
    event.preventDefault();
    if(element===canvas)host.aim(event.clientX,event.clientY);
    pointers.set(event.pointerId,{element,mode,command});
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
    queueSkill(index:number){
      if(!host.canUse()||pending.length>=BROWSER_PLAYER_INPUT_CAPACITY)return false;
      const command=host.captureSkill(index);if(!command)return false;
      pending.push(command);sample();return true;
    },
    queueUpgrade(index:number){
      if(!host.canUse()||pending.length>=BROWSER_PLAYER_INPUT_CAPACITY||![0,1,2].includes(index))return false;
      pending.push({kind:'upgrade',index:index as 0|1|2});sample();return true;
    },
    queueUtility(kind:PlayerUtilityKind){
      if(!host.canUse()||pending.length>=BROWSER_PLAYER_INPUT_CAPACITY)return false;
      const command=host.captureUtility(kind);if(!command)return false;
      pending.push(command);sample();return true;
    },
    keyChange(key:string,down:boolean,repeat:boolean){
      const mode=keyMode(key);if(mode===undefined)return;
      if(!down){keys.delete(key);sample();return;}
      if(repeat||keys.has(key)||!host.canUse())return;
      const command=attack(mode);if(!command)return;
      keys.add(key);sample();
    },
    advanceLogic(deltaMs:number){
      sample();const hasCommands=pending.length>0;
      const advanced=host.advanceLogic(deltaMs,pending);
      if(advanced){pending.length=0;suppressHeldUntilActor=hasCommands;}
      sample();return advanced;
    },
    advanceActors(deltaMs:number){
      sample();
      try{
        const advanced=host.advanceActors(deltaMs);
        if(advanced)suppressHeldUntilActor=false;
        return advanced;
      }finally{sample();}
    },
  };
}
