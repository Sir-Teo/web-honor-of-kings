/** Prepared ordinary native property18 stage. No selected-mode or whole cadence default. */
export const NATIVE_BASIC_ATTACK_SPEED_SOURCE={url:'/reference/native-combat/basic-attack-speed.json',sha256:'c99a5cc3ae35c1ad409199d2e0eab552343f193116e42b2a31bdf5b437fb9c6a',codeVersion:'12.1.1.6'} as const;
export const NATIVE_HERO_ATTACK_SPEED_BASE={142:{base:500,growth:1500000},166:{base:0,growth:1000000},169:{base:1000,growth:2000000}} as const;
const CAP_ROWS:Record<number,readonly[number,number]>={0:[20000,-10000],1:[20000,-10000],2:[40000,-5000],3:[20000,-10000],4:[40000,-5000],5:[50000,-9500],6:[20000,-10000],7:[30000,-5000],9:[20000,-10000]};
function int(v:number){if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('Signed32 native property input required');return v;}
/** 2fd1758, selected property18 rows. Zero overrideId means no second lookup. */
export function nativeAttackSpeedCaps(policyId:number,enableLower:boolean,overridePolicyId:number){
 if(!Number.isInteger(policyId)||policyId<0||policyId>255||typeof enableLower!=='boolean'||!Number.isInteger(overridePolicyId)||overridePolicyId<0||overridePolicyId>65535)throw new RangeError('Native policy byte, lower-enable and ushort override required');
 const primary=CAP_ROWS[policyId];let upper=primary?.[0]??0,lower=enableLower?(primary?.[1]??0):0;
 if(overridePolicyId!==0){const override=CAP_ROWS[overridePolicyId];if(override?.[0])upper=override[0];if(override?.[1])lower=override[1];}
 return{upper,lower};
}
export interface NativePreparedAttackSpeedInput {
 soulLevel:number;base:number;growth:number;reduction50:number;extra54:number;flat58:number;postFlat5c:number;
 extraRatio60:number;percent64:number;finalRatio68:number;upper6c:number;lower70:number;upperBonus74:number;
 activeFunctionOneDynamicZero:true;validLevelHandle:true;noInheritedContribution:true;
 noExplicitOrContextOverride:true;noPostTransform90:true;
 /** Caller admits either no conversion, or the exact retained property18/innerkey2 rule. */
 conversionPolicy:'none'|'retained-key18-inner2';
}
const wrap=(v:bigint)=>Number(BigInt.asIntN(32,v));
const mul32div=(a:number,b:number)=>Math.trunc(Math.imul(a,b)/10000)|0;
const mul64div=(a:number,b:number)=>wrap(BigInt(a)*BigInt(b)/10000n);
/** Active function1 callback, inner clamp, outer final ratio/clamp. Supported
 * final conversion domain is total>=base; negative bonus conversion is rejected. */
export function nativePreparedAttackSpeed(input:NativePreparedAttackSpeedInput){
 if(input.activeFunctionOneDynamicZero!==true||input.validLevelHandle!==true||input.noInheritedContribution!==true||input.noExplicitOrContextOverride!==true||input.noPostTransform90!==true)throw new RangeError('Explicit ordinary getter admissions required');
 for(const k of ['soulLevel','base','growth','reduction50','extra54','flat58','postFlat5c','extraRatio60','percent64','finalRatio68','upper6c','lower70','upperBonus74'] as const)int(input[k]);
 if(input.soulLevel<1)throw new RangeError('Positive source soul level required');
 if(input.conversionPolicy!=='none'&&input.conversionPolicy!=='retained-key18-inner2')throw new RangeError('Unproved conversion policy');
 const clamp=(value:number)=>{if(input.upper6c>=1)value=Math.min(value,(input.upper6c+input.upperBonus74)|0);if(input.lower70)value=Math.max(value,input.lower70);return value;};
 const growth=mul32div(input.growth,(input.soulLevel-1)|0),extra=mul32div(input.extra54,input.extraRatio60);
 let subtotal=(input.base+growth)|0;subtotal=(subtotal+input.flat58)|0;subtotal=(subtotal+extra)|0;subtotal=(subtotal-input.reduction50)|0;
 const callbackTotal=clamp((input.postFlat5c+mul64div((10000+input.percent64)|0,subtotal))|0);
 const total=clamp(mul64div((10000+input.finalRatio68)|0,callbackTotal));
 // Property18 permits negative values; no max(total,0) is inserted.
 if(input.conversionPolicy==='retained-key18-inner2'&&total<input.base)throw new RangeError('Negative bonus conversion remains outside this helper');
 return{totalRaw:total,callbackTotalRaw:callbackTotal,growthRaw:growth,effectiveLiveGetterObserved:false as const,wholeAttackCadenceAdmitted:false as const};
}
