// The supported casts each have their own contact or launch clock.
// Bolts with a homing target keep their lock. All five fireballs turn together.
const drawing=(s,u)=>s.u===u&&s.drawing&&s.sourceLife===u.life&&!s.i
const drawnShot=(slot,key)=>({slot,key,active:(g,u)=>g[key].some(s=>drawing(s,u))})
const flame=slot=>({slot,active:(g,u)=>g.fireballs.some(p=>
  p.u===u&&p.slot===slot&&!p.launched&&p.life===u.life)})
const combos={
  106:[{slot:0,active:(g,u)=>u.fan&&u.fan.x==null}],
  109:[drawnShot(0,'dajiShots')],
  112:[drawnShot(1,'rockets')],
  114:[{slot:1,active:(g,u)=>u.claw}],
  // Cinders can begin before a Barrage starts moving. In that case
  // turn only the active cast, leaving the older five lanes in place.
  142:[flame(1),flame(0)],
  169:[drawnShot(2,'sunArrows')],
  174:[{slot:0,active:(g,u)=>u.oak}]
}
export function flashHelp(hero){
  if(!hero)return 'Smart targeting aims at a visible enemy hero during supported skill windups.'
  if(hero.id===114)return 'Hold Flash during Robo Smash to preview the box at the landing. With Lead moving targets on, Smart targeting can turn to catch a runner.'
  if(hero.id===142)return 'Hold Flash as Scorching Barrage or Chaos Cinders starts to preview the turn. Smart targeting can aim ahead with Lead moving targets on.'
  if(hero.id===106||hero.id===109||hero.id===174)return 'Hold Flash during '+hero.skills[0][0]+' to preview the turn. Smart targeting can aim ahead with Lead moving targets on.'
  if(hero.id===112||hero.id===169)return 'Hold Flash before launch to preview the new shot. Smart targeting can aim ahead with Lead moving targets on.'
  const names=combos[hero.id]?.map(({slot})=>hero.skills[slot][0])
  return names?'Tap Flash during '+names.join(' or ')+' to aim at a visible enemy hero with Smart targeting.':
    'Smart targeting uses Hero facing for '+hero.name+'.'
}
export function pendingFlashSkill(g,u){
  return combos[u.hero.id]?.find(c=>c.active(g,u))?.slot
}

export {combos,drawing}
