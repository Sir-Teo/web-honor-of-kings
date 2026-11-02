import type {InputState,Point} from './types';

export interface PlayerAttackInput {readonly kind:'attack';readonly targetMode:NonNullable<InputState['targetMode']>}
export interface PlayerSkillInput {readonly kind:'skill';readonly index:0|1|2;readonly target:Readonly<Point>}
export interface PlayerUpgradeInput {readonly kind:'upgrade';readonly index:0|1|2}
export type PlayerUtilityInput={readonly kind:'recall'|'recovery'}|{readonly kind:'flash';readonly direction:readonly[number,number,number]};
export type PlayerUtilityKind=PlayerUtilityInput['kind'];
export type PlayerInputCommand=PlayerAttackInput|PlayerSkillInput|PlayerUpgradeInput|PlayerUtilityInput;
