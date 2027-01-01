import {battlefieldActions} from './assets/battlefield-actions.js'
import {advanceTime} from './match-clock.js'

const {speed,flight,heights}=battlefieldActions.defenseBolt
export const stationSpeed=speed/1000

// The four immediate defense actions share their motion. The taller
// pair is assigned to the crystal based on its elevated core.
export function stationBolt(shot,t){
  const height=shot.u.kind==='base'?heights.large:heights.small
  return Object.assign(shot,{stationBolt:true,flyAt:t,expires:advanceTime(t,flight/1000),
    speed:stationSpeed,height:height/1000,towerPath:[]})
}
