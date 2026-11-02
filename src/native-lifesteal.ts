import {nativeHeroRegenerationHPCommitPrepared} from './native-hero-regeneration';

export interface NativePreparedLifestealSnapshot{rateRaw:number}
function int32(value:number){
  if(!Number.isInteger(value)||value< -2147483648||value>2147483647)throw new RangeError('Native signed32 lifesteal input required');
  return value;
}

/** Ordinary physical/magical C0 consumer: two separate low32 products/quotients.
 * Property25/26=0; event101/10B/59 absent; all resolved recovery modifiers zero.
 * Selector is an explicit execution input, independent of critical packet mode.
 */
export function nativeOrdinaryLifestealPrepared(input:{stageDamage:number;rateRaw:number;allVamp47:number;coefficient118:number;coefficient11c:number;selector12c:number;targetKind:number;sourceInhibit308:number;sourceValid:boolean},neutralRemainingTerms:true){
  if(neutralRemainingTerms!==true)throw new RangeError('Neutral lifesteal/recovery terms required');
  int32(input.stageDamage);int32(input.rateRaw);int32(input.allVamp47);int32(input.coefficient118);int32(input.coefficient11c);
  int32(input.selector12c);int32(input.targetKind);int32(input.sourceInhibit308);
  if(input.targetKind===2||!input.sourceValid||input.sourceInhibit308>0)return 0;
  const rate=(input.rateRaw+input.allVamp47)|0;
  const scaled=Math.trunc(Math.imul(rate,input.stageDamage)/10000);
  const amount=Math.trunc(Math.imul(scaled,input.selector12c>1?input.coefficient11c:input.coefficient118)/10000);
  return Math.max(0,amount);
}

/** Positive lifesteal through ordinary controller recovery type5; positive permission/eventEB unchanged,
 * no linked setter, redirect component, or setter hook mutation.
 */
export function nativeLifestealHPPrepared(input:{currentHP:number;maximumHP:number;amount:number;state:number;positiveInhibit32c:number},ordinaryDirectSetter:true){
  if(ordinaryDirectSetter!==true)throw new RangeError('Ordinary direct recovery setter required');
  int32(input.currentHP);int32(input.maximumHP);int32(input.amount);int32(input.state);int32(input.positiveInhibit32c);
  if(input.amount<=0||input.state===1||input.state===24||input.state===28||input.positiveInhibit32c>0)return input.currentHP;
  return nativeHeroRegenerationHPCommitPrepared({currentHP:input.currentHP,maximumHP:input.maximumHP,desiredHP:(input.currentHP+input.amount)|0},
    {positiveDeltaPermissionResolved:true,ordinarySetterNoOverride:true,noSetterHookMutation:true});
}
