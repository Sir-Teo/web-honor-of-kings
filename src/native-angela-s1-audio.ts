/** Generated source producer map. Cues describe requests, not permission to flatten native audio processing. */
export const NATIVE_ANGELA_S1_AUDIO_PROOF = {url:'/reference/native-combat/angela-s1-audio.json',sha256:'f729c92e92af43dd6f4aa86ba016b07478f3336d385a29ef05f9fd603051b713'} as const;
export interface NativeAngelaS1AudioCue { readonly eventName:'Play_MeiLin_Skill_A'|'Play_MeiLin_Skill_A_Hit'; readonly targetId:0|1; readonly actionTimeMs:0; readonly trackIndex:number; readonly programKey:string }
/** Caller must observe this exact AGE action starting in ordinary142/default0.
 * Never call this once per projectile, every142100 damage, or at guessed fly time.
 * Returned cues must still pass NativeSoundPlayer's processing checks. */
export function nativeAngelaS1AudioCue(programKey:string,effectiveSkinKey:number):NativeAngelaS1AudioCue|undefined {
 if(effectiveSkinKey!==14200)return undefined;
 if(programKey==='b6dce0f3c45d047d')return{eventName:'Play_MeiLin_Skill_A',targetId:0,actionTimeMs:0,trackIndex:14,programKey};
 if(programKey==='13bbc3c921c9bfd3')return{eventName:'Play_MeiLin_Skill_A_Hit',targetId:1,actionTimeMs:0,trackIndex:1,programKey};
 return undefined;
}
