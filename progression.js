// Per-level gains in HP, attack, armor and magic defense, followed by
// initial attack speed (%) and attack speed per level (%).
const growth={
  166:[316.9,13.2,19.5,8,0,1],
  142:[195.9,9.4,15,11,5,1.5],
  169:[226.7,13.7,13.3,8,10,2],
  105:[308.4,8.3,20.5,8,0,1],
  538:[253.8,12.6,17.5,6.5,5,2],
  174:[195.9,16.6,13,8.6,10,2],
  167:[235.2,12,15.5,6,5,1.5],
  106:[205,8.6,14.5,10.4,5,1.5],
  109:[200.8,9.4,15,11,5,1.5],
  152:[172.9,10,15.5,10.4,5,1.5],
  123:[270.6,12.6,18.8,8,0,1],
  112:[205.7,15.6,12.8,8,10,2],
  114:[362.7,9.2,20,7.4,0,1.5],
  117:[277.3,13,19,7.4,0,1],
  153:[230.6,15.1,15,6,5,1.5],
  129:[289,12.8,18.5,7.5,5,2],
  184:[200.9,10.1,17,9.8,5,1],
  118:[257.9,11.3,17,9.8,5,1],
  193:[283.6,11.3,18.5,7.4,0,1],
  110:[183.3,11.2,14.5,10.1,5,1.5],
  537:[253.6,12.4,18,9.2,5,1.5]
}

export function attributes(hero,level){
  const [health,attack,armor,resist,speed,step]=growth[hero.id]
  const n=level-1
  return {
    hp:hero.hp+Math.round(health*n),
    atk:hero.atk+Math.round(attack*n),
    mana:Math.round(hero.mana*(1+n/14)),
    move:hero.move,
    speed:speed+step*n,
    armor:150+Math.round(armor*n),
    resist:75+Math.round(resist*n)
  }
}

// HP restored per five seconds. Keep passive skills and temporary effects separate.
export const healthRegen=u=>u.hero.regen+(u.bonus?.regen||0)
