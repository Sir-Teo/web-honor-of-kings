/** Source35bbe4c selector only. Handle validity must be supplied by a source-bound caller.
 * The array branch deliberately reports its byte index without claiming it is in bounds.
 * This selector is used by the proved destination request; joystick admission is separate.
 */
export function nativeNavigationInstanceRoute(input: {
  extraValid: boolean; otherValid: boolean; flagE4: boolean; flagE7: boolean;
  arrayCount: number; indexFA: number;
}): { branch: 'extra28'|'other40'|'array58'|'primary10'; arrayIndex: number|null } {
  if (!Number.isInteger(input.arrayCount) || input.arrayCount < 0 || input.arrayCount > 0xffffffff || !Number.isInteger(input.indexFA) || input.indexFA < 0 || input.indexFA > 255) throw new RangeError('Expected native count and byte index');
  if (input.extraValid && input.flagE4) return { branch: 'extra28', arrayIndex: null };
  if (input.otherValid && input.flagE7) return { branch: 'other40', arrayIndex: null };
  return input.arrayCount !== 0 ? { branch: 'array58', arrayIndex: input.indexFA } : { branch: 'primary10', arrayIndex: null };
}
