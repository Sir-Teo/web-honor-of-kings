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
