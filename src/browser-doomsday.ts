import {BROWSER_DOOMSDAY_PROFILE as P} from './browser-doomsday-profile';
import {BrowserEquipmentAttackEffects} from './browser-equipment-attack-effects';
export type DoomsdayChild=911261|911262;
/** Both selected source root programs retain their registration order. */
export class BrowserDoomsday extends BrowserEquipmentAttackEffects<DoomsdayChild> {
  constructor(ordinarySelfOwnerAndUnchangedParameters:true){super(ordinarySelfOwnerAndUnchangedParameters,P.roots,P.actionDurationMs);}
}
