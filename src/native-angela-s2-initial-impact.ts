/** Generated ordinary14200 source admission; direct control and pool hurt are separate. */
export const NATIVE_ANGELA_S2_INITIAL_IMPACT = {
 proofUrl:'/reference/native-combat/angela-s2-initial-impact.json',
 proofSha256:'81e96bf493a3fb51640ad791137e892bb373092357387da69955f285260fd742', heroId:142,effectiveSkinKey:14200,
 rootSkillId:14220,rootProgramKey:'358860a2070bc182',childProgramKey:'a6a86f9654e2f1e6',
 projectileTrackIndex:8,targetCombineIds:[142291] as const,directHurtFunctionCount:0,
 controlProgramKey:'3888e7cf6a837fdd',poolHurtCombineId:142200,
} as const;
/** Returns only for the exact source dispatch; never a general HP/invulnerability rule. */
export function nativeAngelaS2HasDirectInitialHurt(skillId:number,programKey:string,effectiveSkinKey:number):false|undefined {
 return skillId===14220 && programKey===NATIVE_ANGELA_S2_INITIAL_IMPACT.childProgramKey && effectiveSkinKey===14200 ? false : undefined;
}
