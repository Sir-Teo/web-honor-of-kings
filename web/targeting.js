import {wheelControls} from './assets/wheel-controls.js'

export const lockRange=16

// The large neutral objectives can share a health-bar picker with heroes.
// Lane waves and ordinary jungle packs leave free ground for steering.
export const objectiveMonster=u=>!!(u?.boss||u?.sideObjective||u?.kind==='golem')
export const barTarget=u=>!!u?.hero||objectiveMonster(u)

export function skillIndicator(mode,aim,reach){
  const length=Math.hypot(aim.x,aim.y)||1,fan=mode==='fan'
  const range=fan?reach:lockRange
  const distance=Math.max(0,Math.min(range,aim.distance??(aim.fraction??1)*range))
  return {fan,x:aim.x/length,y:aim.y/length,range,distance,halfWidth:wheelControls.indicator.halfWidth}
}

// Compare perpendicular distances to the center ray inside the 90° fan.
// A point behind the player or beyond either edge is never a candidate.
// For precise skills the cursor can extend past cast range. Compare
// distances to that point inside the strip, without sorting the units.
export function directionTarget(game,aim,skill=false,selected=null){
  const {player}=game
  let best=null,offset=Infinity,depth=Infinity
  for(const unit of game.units){
    if(selected&&unit!==selected)continue
    if(unit.team===player.team||!unit.hp)continue
    const x=unit.x-player.x,y=unit.y-player.y
    const forward=x*aim.x+y*aim.y,side=Math.abs(x*aim.y-y*aim.x)
    if(forward<=0||side>(aim.fan?forward:aim.halfWidth))continue
    const score=aim.fan?side:side*side+(forward-aim.distance)**2
    if(score>offset||score===offset&&forward>=depth)continue
    if(skill&&(unit.kind==='tower'||unit.kind==='base'||unit.invulnerable>game.time||
       player.hero.id===174&&!unit.hero||x*x+y*y>aim.range*aim.range))continue
    if(!game.lockable(unit))continue
    best=unit;offset=score;depth=forward
  }
  return best
}

// Staying visible, blocking damage and losing a target lock are distinct.
// A tracking effect can also outlive the particular life it was aimed at.
export const targetable=(u,t,life=u.life)=>u.hp>0&&u.life===life&&!(u.untargetableUntil>t)

export const auxiliaryMode=mode=>mode==='minion'||mode==='tower'

// The field marker and the input command use the same target classes.
// A saved portrait or precision lock is separate from the current command.
export function matchesAttackMode(v,mode){
  if(!v)return false
  if(mode==='hero')return !!v.hero
  if(mode==='minion')return v.kind==='minion'||!!v.buff
  if(mode==='tower')return v.kind==='tower'||v.kind==='base'
  return true
}

// Lifting an auxiliary button can uncover a still-held Attack button.
// Basic accepts every target class, so that hold leaves this swing intact.
export function allowsSwing(input,mode){
  return !input.attack||input.attackMode==='basic'||input.attackMode===mode
}

// Reject distant candidates on either axis before checking status and
// measuring a radius. Keep the same inclusive circle and distance for
// tie-breaking, including enemies exactly on top of the attacker.
export function enemyDistance(u,v,p,r,t,position=v){
  const x=position.x-p.x
  if(x>r||x<-r)return -1
  const y=position.y-p.y
  if(y>r||y<-r||v.team===u.team||v.buff&&(!u.hero||v.returning)||!(v.hp>0&&!(v.untargetableUntil>t)))return -1
  const d2=x*x+y*y
  return d2<=r*r?Math.sqrt(d2):-1
}

// Keep spawn order on ties. The HUD can exclude troops that will
// die to committed bolts and provide projected positions for moving
// troops. Return the original unit for focus and damage checks.
export function defenseTarget(d,units,t,exclude,positions){
  let best,priority=Infinity
  for(const v of units){
    if(exclude&&(v===exclude||exclude.has?.(v)))continue
    const distance=enemyDistance(d,v,d,d.range,t,positions?.get(v))
    if(distance<0||!v.hero&&v.kind!=='minion')continue
    const score=(v.hero?100:0)+distance
    if(score<priority){best=v;priority=score}
  }
  return best
}
