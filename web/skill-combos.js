import {timingStep,updateTiming} from './combo-timing.js'

// The APK's Panel_Combo groups buttons into three lists. These practice
// sequences are authored for the browser kits. A is a targeted basic attack.
export const comboTiers=['Basic','Advanced','Final']
export const skillCombos={
  166:[
    ['1A','Tap Charge, then attack within three seconds to dash and silence.'],
    ['1A2','Mark the enemy first. Keep your spinning shields close to them.'],
    ['21A3','Start the shields on approach. Silence, then leap as they retreat.']
  ],
  142:[
    ['21','Stun with Cinders and aim the fireballs at the same spot.'],
    ['23','Hit the stunned enemy with your beam. Steer to follow them.'],
    ['213','Fire the barrage during the stun. Keep the beam on the burning target.']
  ],
  169:[
    ['2A','Center the slow on the enemy, then attack as they move away.'],
    ['AAA1A','Land three shots to prime triple arrows before activating Volley.'],
    ['321AA','Land Afterglow during the arrow stun. Use Volley for both attacks.']
  ],
  105:[
    ['12','Ram into the enemy and start the slam while they are nearby.'],
    ['121','Catch an enemy with Magma Slam to reset Ram. Dash back through them.'],
    ['1213','Use both dashes, then steer all three blows toward the enemy.']
  ],
  538:[
    ['21','Release Cloudchaser toward the enemy, then launch them with Moonslash.'],
    ['21A','Build two spear stacks before attacking to trigger the flurry.'],
    ['2133A','Dash in, launch, then recast Starburn on the return. Attack with three stacks.']
  ],
  174:[
    ['2A','Trigger Winds before attacking to fire an extra bolt.'],
    ['3A1','Attack on landing, then line up Oak Bolt as the enemy backs away.'],
    ['2A3A1','Spend the extra bolt before leaping. Use the landing speed buff for Oak Bolt.']
  ],
  167:[
    ['2A','Attack during the vault to land on your target with the staff.'],
    ['2A1A','Strike after each skill to spend both empowered attacks.'],
    ['2A3A1A','Land next to the enemy. Mark them with Golden Cudgel and keep weaving in strikes.']
  ],
  106:[
    ['21','Throw the fan through the knockup. Move to line up its return.'],
    ['31A','Use the storm’s speed to stay near the target as your fan returns.'],
    ['231','Launch the enemy, start the storm and hit them with your fan before they land.']
  ],
  109:[
    ['21','Let the heart stun the enemy before aiming the wave.'],
    ['23A','Hit a charmed hero with your ultimate. Keep them alone to focus all five hearts.'],
    ['231','Hit with the hearts during charm to weaken magic defense before the wave lands.']
  ],
  152:[
    ['12','Hit with Frigid Prison while the same hero is still chilled.'],
    ['12A','Let the ice close. Land your basic attack during the freeze for bonus damage.'],
    ['123A','Drop the storm on the prison and keep attacking during the freeze.']
  ],
  123:[
    ['1A','Move in as you sweep. Hit a hero, then attack with the enchanted halberd.'],
    ['21A','Steal a shield and slow the enemy so the sweep connects.'],
    ['231A','Slow first. Land the leap on the target, then sweep and attack in the ring.']
  ],
  112:[
    ['1A','Stop moving after the grenade and let the barrage finish.'],
    ['1A2A','Fire a full barrage after each skill. Use the rocket to push enemies away.'],
    ['3A1A2A','Call Air Support first. Fire between skills and save the rocket for low HP.']
  ],
  114:[
    ['1A','Use the speed boost to close in and attack to launch the enemy.'],
    ['1A2','Time the claw for the end of the launch to extend the stun.'],
    ['1A23','Leap and stun first. Follow the enemy as you spin.']
  ],
  117:[
    ['1A','Dash in and strike before the empowered attack expires.'],
    ['1A2','Slow with the attack, then center the hammer on the target.'],
    ['1A23','Slam the slowed target and keep them at the edge of your spin.']
  ],
  153:[
    ['21','Stand close. Hit with Sling, then slash to trigger the mark.'],
    ['231','Mark from a distance and dash through the target before slashing.'],
    ['4231','Wait for Shadow to conceal you. Mark, dash through and finish with Split.']
  ],
  129:[
    ['1A','Run toward the enemy, then attack to charge into a cleave.'],
    ['12A','Run into stomp range. Hit Outburst before the empowered strike.'],
    ['32A1A','Leap to activate true damage. Stomp, strike and chase with the cleave.']
  ],
  184:[
    ['2A','Walk toward the hero as the note travels. Land an attack during the stun.'],
    ['21A','Start the hymn as you move closer. Land an attack during the note’s stun.'],
    ['213','Send the note first, then overlap both heals near an injured ally.']
  ],
  118:[
    ['1A','Stick the bomb to a target and attack before it explodes.'],
    ['21A','Speed into range, attach the bomb and attack during Time Flux.'],
    ['231','Speed in, silence the target, then attach a bomb inside the field.']
  ],
  193:[
    ['2A','Follow the second slash with a dashing attack on a single enemy.'],
    ['12A','Catch the returning blade before closing in for both slashes.'],
    ['312A','Activate armor early. Slow the target as it forms, then dash and strike.']
  ],
  110:[
    ['12','Place the arrow field, then use the shield to move through it.'],
    ['13','Slow the enemy in the field and aim the volley along their escape path.'],
    ['2133','Move close under the shield. Slow and fire, then recast to scatter the arrows.']
  ],
  537:[
    ['1A','Dash through the target and spend the empowered strike.'],
    ['2A1A','Fire lightning, attack, then dash back in for another empowered strike.'],
    ['32A1A','Land near your opponent. Alternate skills and attacks during Millennium Echo.']
  ]
}

export function refreshHeroSkills(u){
  u.cd.fill(0)
  u.mana=u.maxMana
  if(u.hero.id===153)u.shadowReady=0
}

export function startCombo(g,tier,repeat=false){
  const state=g.practice,id=g.player.hero.id
  if(!state||!skillCombos[id]?.[tier]||!Number.isInteger(tier)||g.winner!==null)return false
  const [steps]=skillCombos[id][tier]
  state.drill={tier,steps,index:0,repeat,until:Infinity}
  if(repeat&&g.player.hp)refreshHeroSkills(g.player)
  return true
}

export const stepWindow=5

export function tickCombo(g){
  const d=g.practice.drill
  if(!d)return
  if(d.index===d.steps.length&&!d.repeat)return
  if(!g.player.hp||g.time>=d.until){
    // Leave active casts, HP, common skills and the opponent untouched.
    if(d.repeat&&g.player.hp)refreshHeroSkills(g.player)
    d.timing=null
    d.index=0
    d.until=Infinity
  }
}

export function comboAction(g,u,step){
  const mode=g.practice,d=mode?.drill
  if(!d||u!==g.player||d.index===d.steps.length)return
  // Allow incidental auto attacks between casts. A different skill
  // breaks the chain, but can itself be the first step of a new attempt.
  if(step!==d.steps[d.index]){
    if(step==='A')return
    d.timing=null
    d.index=0
    if(step!==d.steps[0]){
      d.until=d.repeat?g.time+stepWindow:Infinity
      return
    }
  }
  const tag=timingStep(g,d,d.index)
  d.index++
  d.until=g.time+stepWindow
  if(d.index===d.steps.length){
    const completed=mode.completedCombos??=new Set()
    completed.add(u.hero.id+'-'+d.tier)
    if(d.timing)updateTiming(g,d)
  }
  return tag
}
