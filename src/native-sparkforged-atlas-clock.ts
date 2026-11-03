import {NATIVE_SPARKFORGED_BEAM_PROFILE as P} from './native-sparkforged-beam-profile';
const f=Math.fround;
/** Source nonloop NcSpriteAnimation subset with an explicit caller engine-time
 * provider. Fresh instances, timeScale1 and no reset/pooling; browser render
 * scheduling is an admission, not a captured native component timeline. */
export class SparkforgedAtlasClock {
  private deadline:number;
  private previous:number|null=null;
  private elapsed=0;
  private frame=0;
  private visible=false;
  private ended=false;
  constructor(engineTime:number){this.deadline=f(f(engineTime)+P.sprite.m_fDelayTime);}
  update(engineTime:number){
    const now=f(engineTime);if(!Number.isFinite(now))throw new Error('Finite sprite engine time required');
    if(this.ended)return this.inspect();
    if(this.previous===null){
      if(now<this.deadline)return this.inspect();
      this.previous=f(now-1e-6);this.visible=true;
    }
    if(now<this.previous)throw new Error('Monotonic sprite engine time required');
    this.elapsed=f(f(now-this.previous)+this.elapsed);this.previous=now;
    const index=Math.trunc(f(this.elapsed*P.sprite.m_fFps));
    if(index>=P.sprite.m_nFrameCount){this.visible=false;this.ended=true;}
    else this.frame=index;
    return this.inspect();
  }
  inspect(){return{frame:this.frame,visible:this.visible,ended:this.ended,elapsed:this.elapsed};}
}
