import {NATIVE_MINION_ATTACK_ROOTS,NATIVE_MINION_ATTACK_SLOTS} from './native-minion-attack-profile';
import {nativeProjectileNoCapStep} from './native-projectile-kinematics';
import type {NativeRawPoint} from './native-movement';
export interface MinionProjectileProfile{programKey:string;durationMs:number;moveEndMs:number;velocityRaw:number;translationRaw:readonly number[];combineId:number}
interface Change{startMs:number;conditions:readonly {id:number;value:boolean}[];nextSkillId:number;recoverSkillId:number;effectTimeMs:number}
interface RootProfile{skillId:number;skillFields:{iMaxAttackDistance:number};durationMs:number;releaseMs:number;combineId:number|null;projectile:MinionProjectileProfile|null;
 animations:readonly {clipName:string;conditions:readonly {id:number;value:boolean}[]}[];changes:readonly Change[]}
const roots=NATIVE_MINION_ATTACK_ROOTS as Readonly<Record<number,RootProfile>>;
export function configuredMinionAttack(key:string|undefined){return key&&Object.hasOwn(NATIVE_MINION_ATTACK_SLOTS,key)?(NATIVE_MINION_ATTACK_SLOTS as Readonly<Record<string,number>>)[key]:undefined;}
export function minionAttackProfile(skillId:number){const p=roots[skillId];if(!p)throw new RangeError('Selected lane attack skill required');return p;}
export interface BrowserMinionAttack{skillId:number;targetId:number;rootMs:number;released:boolean;changed:boolean;ended:boolean;clipName:string;selectedChange:Change|null}
/** Browser supplies a unit-rate root and, for10010, an explicit uniform0..9
 * sample. Native RNG, actual AI acceptance and abort ownership are separate. */
export function createBrowserMinionAttack(skillId:number,targetId:number,sample=0):BrowserMinionAttack{
 const p=minionAttackProfile(skillId);if(!Number.isSafeInteger(targetId)||targetId<=0||!Number.isInteger(sample)||sample<0||sample>9)throw new RangeError('Stable target and prepared0..9 sample required');
 const accepted=(conditions:readonly {id:number;value:boolean}[])=>conditions.every(c=>c.value===(c.id===3?sample<=7:c.id===6?sample>7:false));
 const animation=p.animations.find(a=>accepted(a.conditions));if(!animation)throw new Error('Unresolved source minion animation branch');
 return{skillId,targetId,rootMs:0,released:false,changed:false,ended:false,clipName:animation.clipName,selectedChange:p.changes.find(c=>accepted(c.conditions))??null};
}
/** Same strict-positive Tick entry / strict-past Action end used by the other
 * prepared Game Actions. This driver does not infer a native root rate. */
export function advanceBrowserMinionAttack(a:BrowserMinionAttack,deltaMs:number){
 if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>10000)throw new RangeError('Bounded integer Action delta required');
 if(a.ended)return{release:false,change:null};const p=minionAttackProfile(a.skillId),requested=a.rootMs+deltaMs;a.rootMs=Math.min(requested,p.durationMs);
 const release=!a.released&&a.rootMs>p.releaseMs;if(release)a.released=true;
 const change=!a.changed&&a.selectedChange&&a.rootMs>a.selectedChange.startMs?a.selectedChange:null;if(change)a.changed=true;
 a.ended=requested>p.durationMs;return{release,change};
}
export interface BrowserMinionFlight{profile:MinionProjectileProfile;targetId:number;positionRaw:NativeRawPoint;childMs:number;ended:boolean}
export function createBrowserMinionFlight(profile:MinionProjectileProfile,targetId:number,positionRaw:NativeRawPoint):BrowserMinionFlight{
 return{profile,targetId,positionRaw:{...positionRaw},childMs:0,ended:false};
}
/** Prepared unmodified Move0/gravity0, current source-adjusted destination,
 * same-cell integer frame and stable victim. Game owns receiver/HP admission. */
export function advanceBrowserMinionFlight(f:BrowserMinionFlight,deltaMs:number,destination:NativeRawPoint|null){
 if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>10000)throw new RangeError('Bounded integer child delta required');
 if(f.ended)return false;f.childMs+=deltaMs;
 if(!destination||f.childMs>f.profile.durationMs||f.childMs>f.profile.moveEndMs){f.ended=true;return false;}
 if(deltaMs===0)return false;
 const d={x:(destination.x-f.positionRaw.x)|0,y:(destination.y-f.positionRaw.y)|0,z:(destination.z-f.positionRaw.z)|0};
 if((BigInt(d.x)**2n+BigInt(d.y)**2n+BigInt(d.z)**2n)<<14n>0x7fffffffffffffffn)throw new RangeError('Outside signed64 source movement subset');
 const step=nativeProjectileNoCapStep(f.positionRaw,d,f.profile.velocityRaw,0,deltaMs);
 if(step.distance<0)throw new RangeError('Wrapped negative travel outside admitted movement subset');
 const arrived=BigInt(step.distance)**2n>=BigInt(d.x)**2n+BigInt(d.z)**2n;
 f.positionRaw=arrived?{...destination}:step.position;f.ended=arrived;return arrived;
}
export interface BrowserMinionReplacement{skillId:number;recoverSkillId:number;remainingMs:number|null}
/** Source ChangeSkill unit's strict-negative expiry; the installed recovery
 * config persists after its timer becomes inactive. Browser owns Actor phase. */
export function advanceBrowserMinionReplacement(state:BrowserMinionReplacement,deltaMs:number){
 if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>10000)throw new RangeError('Bounded integer Actor delta required');
 if(state.remainingMs!==null){state.remainingMs-=deltaMs;if(state.remainingMs<0){state.skillId=state.recoverSkillId;state.remainingMs=null;}}
}
