/** Nominal source input for an explicitly chosen browser availability policy.
 * This does not allocate an early actor, simulate damage immunity, or run R0. */
export const NATIVE_JUNGLE_BORN_LIVE_WINDOW_SOURCE={url:'/reference/native-entities/jungle-born-live-window.json',sha256:'49d93f453b8cc79d5fbbf4356ee01ef6457c00acf8273a3fd3408f41947abee6'} as const;
export const NATIVE_JUNGLE_BORN_WINDOW_OBSERVATION={cfgId:266008,passiveId:50028,combineId:900032,frame:428,logicalMs:28248,r0LengthMs:500,effectiveBuffLengthMs:2000,r0LocalMs:462,buffLocalMs:462,rate:[1,1],actualRuntimeBind98:'0x2a33a64',actualForbidEnter:'0x2e7f67c',actualForbidLeave:'0x2e8048c',actualFirstUpdateHistoryObserved:false,cleanupObserved:false} as const;
/** Caller must resolve50028 through the actual configured/difficulty/slot path.
 * 2000 is unmodified LOCAL Action duration. Converting it to a browser logical
 * availability delay assumes the selected unit-rate baseline as browser policy. */
export function nativeJungleBornProtectionProfilePrepared(admitted50028:boolean){
 if(typeof admitted50028!=='boolean')throw new RangeError('Explicit admitted50028 presence required');
 return{
  passiveId:admitted50028?50028:null,combineId:admitted50028?900032:null,
  nominalLocalDurationMs:admitted50028?2000:0,
  supportedCounterIds:admitted50028?{move:1,rotate:5,collision:12,select:15}:null,
  authorsForbidSkill:false as const,
  templateRequestsForceToValidPos:admitted50028,
  unportedControlHandlers:admitted50028?['delaySkillAbort','ImmuneNegative','ImmuneControl','forbidEnergyRecover'] as const:[],
  durationBasis:'unmodified-source900032-local-action-ms' as const,
  availabilityComposition:'caller-browser-policy' as const,
  allocationOrLifecycleSimulated:false as const,damageImmunitySimulated:false as const,
 };
}
