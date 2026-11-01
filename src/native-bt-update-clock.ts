function uint32(value:number){
  if(!Number.isInteger(value)||value<0||value>0xffffffff)throw new RangeError('Expected native uint32 clock input');
  return value;
}

/** ObjAgent CanUpdateCurFrame plus BaseAgent step/post ordering. Callers own
 * native agent admission, tree visitation/resumptions and any lifecycle reset.
 * D8 advances after a completed BaseAgent step, even when its root is Running. */
export class NativeBtUpdateClock{
  private currentD8:number;
  private lastE4:number;
  private admitted105:boolean;
  constructor(currentD8=0,lastE4=0,admitted105=false){
    this.currentD8=uint32(currentD8);this.lastE4=uint32(lastE4);this.admitted105=admitted105;
  }
  canUpdate(period:number):boolean{
    const admitted=((this.currentD8-this.lastE4)>>>0)>=uint32(period);
    if(admitted)this.admitted105=true;
    return admitted;
  }
  finishTreeStep(){this.currentD8=(this.currentD8+1)>>>0;}
  finishAgentUpdate(){
    if(this.admitted105){this.admitted105=false;this.lastE4=this.currentD8;}
  }
  inspect(){return{currentD8:this.currentD8,lastE4:this.lastE4,admitted105:this.admitted105};}
}
