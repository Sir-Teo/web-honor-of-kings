export interface EquipmentAttackRootDefinition<Child extends number> {readonly combineId:number;readonly childId:Child;readonly immediateExecute:boolean}
interface Item {key:string;sequence:number;active:boolean}
interface Root<Child extends number> {sourceKey:string;combineId:number;childId:Child;currentMs:number;entered:boolean;stopRequested:boolean}
/** Ordinary self-owner, cleared flags and neutral observers. Selected unique
 * groups preserve the active item. Registration order is retained; queued
 * Stop contexts remain registered until the browser's shared stop drain. */
export class BrowserEquipmentAttackEffects<Child extends number> {
  private items:Item[]=[];
  private roots:Root<Child>[]=[];
  private registered:Root<Child>[]=[];
  private nextSequence=0;
  constructor(ordinarySelfOwnerAndUnchangedParameters:true,private readonly definitions:readonly EquipmentAttackRootDefinition<Child>[],private readonly actionDurationMs:number){if(ordinarySelfOwnerAndUnchangedParameters!==true)throw Error('Ordinary equipment attack effect admission required');}
  private delta(ms:number){if(!Number.isInteger(ms)||ms<0||ms>2147483647)throw new RangeError('Nonnegative signed32 Action delta required');}
  private step(root:Root<Child>,ms:number){
    if(root.stopRequested)return;
    const requested=root.currentMs+ms;root.currentMs=Math.min(requested,this.actionDurationMs);
    if(!root.entered&&root.currentMs>0){root.entered=true;this.registered.push(root);}
    if(requested>this.actionDurationMs)root.stopRequested=true;
  }
  private reconcile(initialDeltaMs:number){
    let selected:Item|undefined;
    for(const item of this.items)if(!selected||item.active&&!selected.active||item.active===selected.active&&item.sequence>=selected.sequence)selected=item;
    if(!selected||selected.active)return;
    selected.active=true;
    for(const definition of this.definitions){
      const root:Root<Child>={sourceKey:selected.key,combineId:definition.combineId,childId:definition.childId,currentMs:0,entered:false,stopRequested:false};
      this.roots.push(root);if(definition.immediateExecute)this.step(root,initialDeltaMs);
    }
  }
  add(key:string,initialDeltaMs=0){
    this.delta(initialDeltaMs);if(this.items.some(item=>item.key===key))throw Error('Unique equipment instance required');
    // Relative browser history, not the native global equipment counter.
    this.items.push({key,sequence:this.nextSequence,active:false});this.nextSequence=(this.nextSequence+1)>>>0;this.reconcile(initialDeltaMs);
  }
  remove(key:string,initialDeltaMs=0){
    this.delta(initialDeltaMs);const index=this.items.findIndex(item=>item.key===key);if(index<0)return;
    if(this.items[index].active)for(const root of this.roots)root.stopRequested=true;
    this.items.splice(index,1);this.reconcile(initialDeltaMs);
  }
  advanceActions(ms:number){this.delta(ms);for(const root of this.roots)this.step(root,ms);}
  flushStops(){
    let retained=0;
    for(const root of this.roots){
      if(!root.stopRequested){this.roots[retained++]=root;continue;}
      if(root.entered){const index=this.registered.indexOf(root);if(index>=0)this.registered.splice(index,1);}
    }
    this.roots.length=retained;
  }
  registeredRoots():readonly Readonly<Root<Child>>[]{return this.registered;}
  empty(){return !this.items.length&&!this.roots.length;}
  inspect(){return{items:this.items.map(item=>({...item})),roots:this.roots.map(root=>({...root})),registeredChildren:this.registered.map(root=>root.childId)};}
}
