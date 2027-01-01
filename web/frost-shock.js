import {armorActions} from './assets/armor-actions.js'
import {controlDuration} from './boots.js'
import {scheduleField} from './pulse-fields.js'
import {advanceTime,tickRate} from './match-clock.js'

const shock=armorActions.shock
const speed=shock.speed/1000,acceleration=shock.acceleration/1000
const flight=shock.flight/1000,scan=shock.scan/1000
export const shockRadius=shock.radius/1000
const traveled=t=>t*(speed+.5*acceleration*t)
const maxRange=traveled(flight)

// The motion takes a position. A dash after the trigger can escape the
// blast, and a replacement life cannot redirect it to the fountain.
export function launchShock(g,u,attacker){
  const dx=attacker.x-u.x,dy=attacker.y-u.y
  const gap=Math.hypot(dx,dy),d=Math.min(gap,maxRange)
  const point={x:u.x+dx*(d/(gap||1)),y:u.y+dy*(d/(gap||1))}
  const first=2*d/(speed+Math.sqrt(speed*speed+2*acceleration*d))
  const level=1+(u.level-1)/14,power=130*level
  const shot=g.effect('frostFlight',u,point,'#8addff',first||1/tickRate,shockRadius)
  shot.team=u.team
  // Arrival starts a half-second field. Its contact cap allows a single
  // hit per target even when two 30 ms scans land on the same game tick.
  const interval=Math.ceil(shock.active/shock.scan)*scan
  scheduleField(g,u,point,{kind:'shock',item:'Frost Shock',detached:true,radius:shockRadius,power,
    position:time=>shockPoint(shot,time),
    first,scan,interval,count:1,limit:1},e=>{
    if(!(e.indomitable>g.time||g.damageBlocked(e,false))){
      e.shockUntil=advanceTime(g.time,2*controlDuration(e,g.time))
      e.shockRate=.15*level
    }
    g.hurt(u,e,power,true,false,true,'Frost Shock')
  },i=>{
    if(!i)g.effect('frost',point,point,shot.color,.8,shockRadius).frostItem='shock'
  })
}

export function shockPoint(f,time){
  const age=Math.min(f.duration,Math.max(0,time-f.start))
  const dx=f.end.x-f.p.x,dy=f.end.y-f.p.y,d=Math.hypot(dx,dy)
  const progress=d?Math.min(1,traveled(age)/d):1
  const [side,height,forward]=shock.origin
  const offset=(1-progress)/((d||1)*1000)
  return {x:f.p.x+dx*progress+(dx*forward-dy*side)*offset,
    y:f.p.y+dy*progress+(dy*forward+dx*side)*offset,
    height:height/1000,progress}
}
