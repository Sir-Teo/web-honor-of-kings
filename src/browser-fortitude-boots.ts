import {BROWSER_FORTITUDE_BOOTS_PROFILE as P} from './browser-fortitude-boots-profile';
interface Item {key:string;sequence:number;active:boolean}
interface Action {sourceKey:string;currentMs:number;entered:boolean}
interface Main extends Action {parameter1:number}
interface Graph extends Action {stopRequested:boolean}
/** Self-owner, cleared static flags and nonmutating observers. Browser manager
 * advances the main Action before the graph. This is an explicit phase policy,
 * not a recovered universal ordering of native equipment/Action managers. */
export class BrowserFortitudeBoots {
  private items:Item[]=[];
  private main:Main|undefined;
  private graphs:Graph[]=[];
  private level=1;
  private validateDelta(ms:number){if(!Number.isInteger(ms)||ms<0||ms>2147483647)throw new RangeError('Nonnegative signed32 Action delta required');}
  constructor(ordinarySelfOwnerClearedFlags:true){if(ordinarySelfOwnerClearedFlags!==true)throw Error('Ordinary self-owner equipment admission required');}
  private setLevel(level:number){if(!Number.isInteger(level)||level<1||level>P.rates.length)throw new RangeError('Admitted owner soul level required');this.level=level;}
  private graphRegistered(){return this.graphs.some(g=>g.entered&&!g.stopRequested);}
  private advanceMain(ms:number){
    if(!this.main)return;
    const requested=this.main.currentMs+ms;this.main.currentMs=Math.min(requested,P.actionDurationMs);
    if(this.main.currentMs>0)this.main.entered=true;
    if(requested>P.actionDurationMs)this.main=undefined;
  }
  private refreshMain(ms:number){
    if(!this.main)return;
    // Selected context41=false invokes dynamic-rule3 Stop/reapply. Unregistering
    // the ADG observer later does not erase this already-copied parameter map.
    this.main={sourceKey:this.main.sourceKey,currentMs:0,entered:false,parameter1:P.rates[this.level-1]};this.advanceMain(ms);
  }
  private advanceGraph(graph:Graph,ms:number){
    if(graph.stopRequested)return;
    const requested=graph.currentMs+ms;graph.currentMs=Math.min(requested,P.actionDurationMs);
    if(!graph.entered&&graph.currentMs>0){graph.entered=true;this.refreshMain(ms);}
    if(requested>P.actionDurationMs)graph.stopRequested=true;
  }
  private reconcile(ms:number){
    let selected:Item|undefined;
    for(const item of this.items)if(!selected||item.active&&!selected.active||item.active===selected.active&&item.sequence>=selected.sequence)selected=item;
    if(!selected||selected.active)return;
    selected.active=true;
    // Source effect list is graph914212, then main914211. The new graph first
    // samples the owner; main creation subsequently reads its current map.
    const graph:Graph={sourceKey:selected.key,currentMs:0,entered:false,stopRequested:false};this.graphs.push(graph);
    this.advanceGraph(graph,ms);
    this.main={sourceKey:selected.key,currentMs:0,entered:false,parameter1:this.graphRegistered()?P.rates[this.level-1]:P.rawRate};this.advanceMain(ms);
  }
  add(key:string,sequence:number,level:number,initialDeltaMs=0){
    this.validateDelta(initialDeltaMs);this.setLevel(level);
    if(this.items.some(item=>item.key===key)||!Number.isInteger(sequence)||sequence<0||sequence>4294967295)throw new RangeError('Unique item and uint32 sequence required');
    this.items.push({key,sequence,active:false});this.reconcile(initialDeltaMs);
  }
  remove(key:string,initialDeltaMs=0){
    this.validateDelta(initialDeltaMs);const index=this.items.findIndex(item=>item.key===key);if(index<0)return;
    if(this.items[index].active){this.main=undefined;for(const graph of this.graphs)graph.stopRequested=true;}
    this.items.splice(index,1);this.reconcile(initialDeltaMs);
  }
  levelChanged(level:number,initialDeltaMs=0){
    this.validateDelta(initialDeltaMs);if(level===this.level)return;this.setLevel(level);
    if(this.graphRegistered())this.refreshMain(initialDeltaMs);
  }
  advanceActions(ms:number){this.validateDelta(ms);this.advanceMain(ms);for(const graph of this.graphs)this.advanceGraph(graph,ms);}
  flushStops(){let retained=0;for(const graph of this.graphs)if(!graph.stopRequested)this.graphs[retained++]=graph;this.graphs.length=retained;}
  rate(){return this.main?.entered?this.main.parameter1:0;}
  empty(){return !this.items.length&&!this.main&&!this.graphs.length;}
  inspect(){return{rate:this.rate(),level:this.level,items:this.items.map(item=>({...item})),main:this.main?{...this.main}:null,graphs:this.graphs.map(graph=>({...graph}))};}
}
