export const NATIVE_ARTHUR_PROPERTY_DELTA_SOURCE={url:'/reference/native-combat/arthur-property-delta.json',sha256:'94f9635b86c8e0c22451042a63a0f45b47aef39d2e2423c7167a6bd44c973e5f'}as const;
export interface NativeArthurPropertyTerms {
  propertyId:5|15;level:number;negativeAllowed96:boolean;
  base48:number;growth4c:number;reduction50:number;extra54:number;flat58:number;postFlat5c:number;
  extraRatio60:number;percent64:number;finalPercent68:number;upper6c:number;lower70:number;upperExtra74:number;
}
export interface NativeArthurPropertyDeltaAdmission {
  actualBaseValuePropertyClassAndOwnersResolved:true;
  activeFunction1DynamicCfg0Resolved:true;
  validCurrentRoleLevelResolved:true;
  noParentOrContextOverride:true;
  noExplicitTotalOverrideOrPostTransform:true;
  soleConversionKey18Miss:true;
  healingOverrideF0Absent:true;
  noInterveningGetterInputMutation:true;
}
const i=(n:number)=>n|0;
function clamp(n:number,t:NativeArthurPropertyTerms){if(t.upper6c>=1)n=Math.min(n,i(t.upper6c+t.upperExtra74));if(t.lower70!==0)n=Math.max(n,t.lower70);return n;}
function wideRatio(a:number,b:number){return Number(BigInt.asIntN(32,BigInt(a)*BigInt(b)/10000n));}
/** Original activefunction1 Property5/15 current/base/delta branch. BASE includes
 * role-level growth, so healing extraHP is not totalHP minus level-one base48. */
export function nativeArthurActivePropertyDelta(terms:NativeArthurPropertyTerms,admission:NativeArthurPropertyDeltaAdmission){
  for(const k of ['actualBaseValuePropertyClassAndOwnersResolved','activeFunction1DynamicCfg0Resolved','validCurrentRoleLevelResolved','noParentOrContextOverride','noExplicitTotalOverrideOrPostTransform','soleConversionKey18Miss','healingOverrideF0Absent','noInterveningGetterInputMutation']as const)
    if(admission[k]!==true)throw new RangeError(`Unproved ${k}`);
  for(const [k,n]of Object.entries(terms)){if(k==='negativeAllowed96')continue;if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 property term required');}
  if((terms.propertyId!==5&&terms.propertyId!==15)||terms.level<1||typeof terms.negativeAllowed96!=='boolean')throw new RangeError('Resolved property5/15 and positive role level required');
  const growth=Math.trunc(Math.imul(terms.growth4c,i(terms.level-1))/10000);
  const levelBase=i(terms.base48+growth),baseValue=clamp(levelBase,terms);
  const extra=Math.trunc(Math.imul(terms.extra54,terms.extraRatio60)/10000);
  const subtotal=i(i(i(levelBase+terms.flat58)+extra)-terms.reduction50);
  let currentValue=clamp(i(terms.postFlat5c+wideRatio(i(10000+terms.percent64),subtotal)),terms);
  currentValue=wideRatio(i(10000+terms.finalPercent68),currentValue);
  if(terms.lower70===0&&!terms.negativeAllowed96)currentValue=Math.max(currentValue,0);
  currentValue=clamp(currentValue,terms);
  const delta=i(currentValue-baseValue);
  return{baseValue,currentValue,delta,healingProperty5Delta:terms.propertyId===5?delta:null,propertyMutated:false as const};
}
