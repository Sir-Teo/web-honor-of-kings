import {nativeHouYiS1ReplacementIdentityStep,type NativeHouYiS1ReplacementIdentity} from './native-hou-yi-s1';
import {nativeHouYiS1LifetimeStep} from './native-hou-yi-s1-lifetime';
import {nativeHouYiS1PreparedActionRate,nativeHouYiS1AnimationPrepared} from './native-hou-yi-s1-action';
import {NATIVE_HOU_YI_S1_ACTION} from './native-hou-yi-s1-lifetime-profile';

const replacement={accepted169100OrdinarySkillFuncDuration:true,noAlternateManualOrNewerSlotWriter:true,nativeSlotSnapshotRebuildSucceeded:true} as const;
/** Browser owns accepted entry, unit-rate buff clocks and slot rebuild phases.
 * Source identity/count/lifetime are retained; external resource/control writers
 * and native whole-manager ordering remain outside this adapter. */
export class BrowserHouYiS1 {
  identity:NativeHouYiS1ReplacementIdentity;
  private effects:number[]=[];
  constructor(selected:16900|16901){this.identity={count:0,savedOriginalSkillId:0,lastRequestedSkillId:0,currentSkillId:selected};}
  enter(){this.identity=nativeHouYiS1ReplacementIdentityStep(this.identity,0,4000,replacement).state;this.effects.push(0);return 16903 as const;}
  advance(deltaMs:number){
    let restored:number|null=null;
    this.effects=this.effects.filter(previous=>{
      const next=nativeHouYiS1LifetimeStep(previous,deltaMs,{accepted169100NoDurationModifiers:true,ordinaryActionNoCompletionOverride:true,noExternalStopOrReentry:true});
      if(!next.stopThenFunction55Leave)return true;
      const result=nativeHouYiS1ReplacementIdentityStep(this.identity,2,4000,replacement);this.identity=result.state;restored=result.requestedRebuildSkillId;return false;
    });
    // Clocks are independent; expired entries have been removed in the same pass.
    this.effects=this.effects.map(previous=>Math.min(4000,previous+deltaMs));
    return restored;
  }
  get active(){return this.identity.count>0;}
  get remainingMs(){return this.effects.length?Math.max(...this.effects.map(t=>4000-t)):0;}
}

export function prepareBrowserHouYiS1Action(effectiveProperty18:number,condition0:boolean){
  const rate=nativeHouYiS1PreparedActionRate({skillId:16903,ordinaryConfigAndZeroContextC8:true,slotDurationOverrideMs:0,actionDurationMs:1300,
    effectiveProperty18,effectiveProperty27:0,decodedPropertyB4:0,configCoefficient14:0,configBase18:0,noInfluenceAnimationByte:0,auxiliary150Return:0,
    minimumRate:{numerator:100n,denominator:1000n}});
  const animation=nativeHouYiS1AnimationPrepared(rate,condition0,{verifiedSourceSpell1ClipAndInstalledLegacyPath:true,unchangedSourceClampedWindow:true});
  const clip=NATIVE_HOU_YI_S1_ACTION.clip;
  return{rate,rootDeclaredMs:NATIVE_HOU_YI_S1_ACTION.rootActionMs,forbidMove:{startMs:0,durationMs:350},animation:{skillId:16903,clipName:clip.name,clipSha256:NATIVE_HOU_YI_S1_ACTION.clip.curveSha256,legacy:clip.legacy,clipStartSeconds:clip.start,clipEndSeconds:clip.stop,
    clipLengthSeconds:clip.stop-clip.start,speed:animation.clipSpeed}};
}
