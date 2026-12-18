// Each entry contains base HP, attack and attack range in map units.
const stats={
  warrior:[760,65,2.2],
  archer:[530,85,6],
  wizard:[530,85,6],
  ballista:[1300,110,7],
  cannon:[1800,140,7],
  super:[2400,170,2.6],
  siege:[3000,300,7]
}
export const waveTypes=Object.keys(stats)
export const firstWave=10,waveInterval=33

export function formation(g,team,lane,at=g.time){
  const high=g.defenses.filter(d=>d.team!==team&&d.kind==='tower'&&d.tier===1&&d.hp)
  if(!high.length)return ['super','siege','cannon']
  if(!high.some(d=>d.lane===lane))return ['super','warrior','wizard']
  if(at>=600)return ['warrior','wizard','cannon']
  if(at>=240)return ['warrior','wizard','ballista']
  return ['warrior','archer','wizard']
}

export function deployWave(g,team,lane,point){
  const growth=Math.floor(g.time/30)
  for(const [slot,type] of formation(g,team,lane).entries()){
    const [hp,damage,range]=stats[type]
    const m=g.add(team,'minion',point(slot),hp+growth*95,damage+growth*12,range)
    Object.assign(m,{lane,speed:g.time>=600?5.5:5,skin:type+team,
      siege:type==='ballista'||type==='cannon'||type==='siege',
      super:type==='super'||type==='siege'})
  }
}

// The archer's second take includes a traveling arrow. The match already
// renders that projectile from its own target and flight time.
const attacks={warrior:4,wizard:3,super:2,siege:2,vanguard:2,tempest:2}
export function laneClips(skin){
  const type=skin.replace(/[01]$/,'')
  const names=['Idle','Run','Stun','Dead']
  if(type==='vanguard'||type==='tempest')names.push('Born')
  else if(type!=='archer')names.push('Run2')
  for(let i=1;i<=(attacks[type]||1);i++)names.push('Atk'+i)
  return names
}

export function laneAction(u,t,clips){
  if(!u.hp)return 'Dead'
  if(u.stun>t)return 'Stun'
  if(u.attackAt!=null&&t<u.next&&(!u.moving||t<u.busy)){
    const count=clips.Atk4?4:clips.Atk3?3:clips.Atk2?2:1
    return 'Atk'+(1+u.swing%count)
  }
  if(clips.Born&&t-u.spawnedAt<1.2&&u.attackAt==null)return 'Born'
  if(!u.moving)return 'Idle'
  return clips.Run2&&u.speed>=5.5?'Run2':'Run'
}
