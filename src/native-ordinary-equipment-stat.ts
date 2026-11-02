function int32(value:number){
  if(!Number.isInteger(value)||value< -2147483648||value>2147483647)throw new RangeError('Native signed32 property input required');
  return value;
}

/** Function0 getter with only source base48 and ordinary equipment extra54.
 * No callback, parent, override, conversion or other modifier; ratio60=10000.
 * The caller supplies the selected property policy's upper bound (0=absent).
 */
export function nativeOrdinaryEquipmentPropertyPrepared(input:{baseRaw:number;extra54:number;upper6c:number},neutralModifiers:true){
  if(neutralModifiers!==true)throw new RangeError('Ordinary equipment property admission required');
  const base=int32(input.baseRaw),extra=int32(input.extra54),upper=int32(input.upper6c);
  let value=Math.max(0,(base+Math.trunc(Math.imul(extra,10000)/10000))|0);
  if(upper>0)value=Math.min(value,upper);
  return value;
}

/** Ordinary item application: per-item low32 product, threshold and quotient,
 * then signed count. Context/caller ratios are explicitly prepared as10000.
 */
export function nativeOrdinaryEquipmentStatDelta(raw:number,count:1|-1){
  int32(raw);if(count!==1&&count!==-1)throw new RangeError('One ordinary item transition required');
  const product=Math.imul(raw,10000);
  return product<10000?0:Math.imul(Math.trunc(product/10000),count);
}
