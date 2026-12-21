import {action,attackClips,previewClips,thunderClips} from './heroes.js'
import {cloudClips} from './nimbus.js'
import {yingClips} from './ying-motion.js'
import {thunderRecovery} from './devara-motion.js'
import {movingCasts} from './assets/hero-transitions.js'

// Skills share their attack and follow-up clips with Hero Selection. Only
// include extra combat branches here. Keep optional gestures off the load path.
const branches={
  105:['Run_Suit','Idle_Suit'],
  110:['Idle_Run','Run_Stop'],
  117:['Spell3_1','Spell3_2'],
  129:['Run2'],
  153:['Run2','Atk5'],
  166:['Spell1_Run'],
  167:[...cloudClips,'Float','DoubleStrike','DoubleExecute','Atk4_2','Atk4_3','Atk4_4'],
  193:['Dead_Suit','Stun_Suit','Idle_Suit','Run_Suit',...attackClips(193).map(a=>a+'_Suit'),
    'Spell2_1','Spell2_1_Suit','Spell1_Suit','Spell2_Suit'],
  537:thunderRecovery,
  538:yingClips
}

export function battleClips(hero){
  const {id}=hero
  const names=new Set(['Idle','Run',...attackClips(id),...branches[id]||[],'Dead','Stun'])
  for(const pair of Object.values(movingCasts[id]||{}))for(const clip of pair)names.add(clip)
  for(let slot=0;slot<3;slot++){
    names.add(action(hero,slot))
    for(const name of previewClips(hero,slot))names.add(name)
  }
  return [...names]
}

export const legacyClips=['Dead','Stun','Idle','Run',...thunderClips,'Spell1','Spell2','Spell2_1','Spell3']
