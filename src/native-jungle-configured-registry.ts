/** Additive exact identities. Primary evidence stays independently reproducible;
 * the alternate design does not imply a native difficulty or spawn selection. */
import {NATIVE_JUNGLE_CONFIGURED_ACTORS as PRIMARY} from './native-jungle-configured-profile';
import {NATIVE_JUNGLE_ALTERNATE_ACTORS as ALTERNATE,NATIVE_JUNGLE_ALTERNATE_TARGET_INPUTS,NATIVE_JUNGLE_ALTERNATE_RENDER_INPUTS} from './native-jungle-alternate-configured-profile';
import {NATIVE_JUNGLE_TARGET_INPUTS as PRIMARY_TARGETS} from './native-jungle-target-inputs-profile';
import {NATIVE_JUNGLE_RENDER_INPUTS as PRIMARY_RENDERING} from './native-jungle-render-inputs-profile';
// Common keys were checked for byte-identical source row and ActorInfo identity.
export const NATIVE_JUNGLE_CONFIGURED_ACTORS={...ALTERNATE,...PRIMARY} as const;
export const NATIVE_JUNGLE_TARGET_INPUTS={...NATIVE_JUNGLE_ALTERNATE_TARGET_INPUTS,...PRIMARY_TARGETS} as const;
export const NATIVE_JUNGLE_RENDER_INPUTS={...NATIVE_JUNGLE_ALTERNATE_RENDER_INPUTS,...PRIMARY_RENDERING} as const;
