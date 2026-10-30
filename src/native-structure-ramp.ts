/** Conditional primary structure packet stage; does not commit damage or advance the organ counter. */
import { NATIVE_STRUCTURE_RAMP_BY_CFG } from './native-structure-ramp-profile';
export { NATIVE_STRUCTURE_RAMP_SOURCE } from './native-structure-ramp-profile';
export interface NativeStructureRampAdmission {
  originalPrimaryPhysicalPacket: true;
  heroRecipientAndValidType2Source: true;
  originalUseParamExecutionAndExtra53Snapshot: true;
  noConfigContextOrRecipientOverrides: true;
}
const i32 = (n: number): number => {
  if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647) throw new RangeError('Expected native signed32 value');
  return n;
};
/** extra53 is the accepted skill snapshot, never the controller counter at impact. Undefined is an absent key. */
export function nativeStructureHeroAdCoefficient(cfgId: number, preparedCoefficient108: number, extra53: number | undefined, admission: NativeStructureRampAdmission): number {
  if (admission.originalPrimaryPhysicalPacket !== true || admission.heroRecipientAndValidType2Source !== true || admission.originalUseParamExecutionAndExtra53Snapshot !== true || admission.noConfigContextOrRecipientOverrides !== true) throw new RangeError('Unadmitted native structure ramp branch');
  const row = NATIVE_STRUCTURE_RAMP_BY_CFG[String(cfgId) as keyof typeof NATIVE_STRUCTURE_RAMP_BY_CFG];
  if (!row) throw new RangeError('Unknown source structure config');
  const coefficient = i32(preparedCoefficient108), count = extra53 === undefined ? 0 : i32(extra53);
  if (count < 2) return coefficient;
  // Native MULW, signed cap, ADDW. Preserve wrapping even beyond ordinary positive counts.
  const addition = Math.min(Math.imul(row.add, (count - 1) | 0), row.maximum);
  return (coefficient + addition) | 0;
}
