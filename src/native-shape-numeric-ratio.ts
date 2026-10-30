/** Exact isolated virtual1e0 integer-ratio arithmetic; it does not construct/install a shape.
 * Source: /reference/native-combat/shape-installation-policy.json, Sphere388ab20 / Box3894638.
 * The meaning/caller of numericRatio34 is unbound; do not pass render/battleScale by inference.
 */
export function applyNativeShapeNumericRatio(
  installedKind: 1 | 2,
  rawDimensions: readonly number[],
  oldRatio: number,
  newRatio: number,
  flags: number,
): {rawDimensions: number[]; numericRatio: number; flags: number; changed: boolean} {
  const i32=(value:number)=>Number.isInteger(value)&&value>=-2147483648&&value<=2147483647;
  if((installedKind!==1&&installedKind!==2)||rawDimensions.length!==(installedKind===1?3:1)||!rawDimensions.every(i32)||!i32(oldRatio)||!i32(newRatio)||!Number.isInteger(flags)||flags<0||flags>255)throw new RangeError('Actual Box1 XYZ or Sphere2 radius, signed32 ratio/dimensions and byte flags required');
  if(newRatio<1||oldRatio<1)return {rawDimensions:[...rawDimensions],numericRatio:oldRatio,flags,changed:false};
  return {
    rawDimensions:rawDimensions.map(value=>Number(BigInt.asIntN(32,BigInt(value)*BigInt(newRatio))/BigInt(oldRatio))),
    numericRatio:newRatio,flags:flags|1,changed:true,
  };
}
