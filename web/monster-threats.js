import {fork} from './unit.js'
import {protectedFromGust} from './falcon.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {dist} from './kits.js'
import {inSwipe,riverSwipe,monsterFacing,campShot,riverBasicPower} from './monster-motion.js'
import {phaseOf} from './river-clock.js'
import {riverPower,riverBeat,dangerGap} from './river-attacks.js'
import {homingMotion,homingArrival} from './homing-arrival.js'
import {recallTick,ridePath} from './wukong.js'
import {leashRemaining} from './jungle.js'

// Neutral attacks resolve in unit order. A hero normally walks and
// finishes Recall before a monster checks its box. Released projectiles
// instead reach the hero before that tick's walk.
export function monsterThreats(g,h,horizon,add){
  const t=g.time,until=t+horizon+1e-8
  let path,ride
  function point(at,afterTurn){
    const sample=afterTurn?advanceTime(at,1/tickRate):at
    if(h.nimbus)return (ride??=ridePath(g,h)).before(sample)
    path??=homingMotion(g,h)
    return path?path(sample):h
  }
  function scan(u){
    const s=u.monsterStrike,z=u.impact
    if(!u.hp||u.returning&&!u.boss||u.team===h.team||g.concealed(u,h.team))return
    const first=impactTime(t,0)
    const gust=u===g.falcon
    if(!u.boss&&(u.stun>first||!gust&&leashRemaining(u)<0))return
    const end=u.boss&&!u.training?phaseOf(u).until??Infinity:Infinity
    const afterTurn=g.units.indexOf(h)<g.units.indexOf(u)
    const home=recallTick(h,t)
    const available=at=>at<=until&&at<end&&(!home||at<home||at===home&&!afterTurn)
    if(gust){
      const at=impactTime(t,z.at-t)
      if(available(at)&&!protectedFromGust(h,at)&&dangerGap(point(at,afterTurn),z)<=1e-8)
        add({at,u,power:0,stun:true,source:z,afterTurn,gust:true})
      return
    }
    const mark=u.retaliation
    if(mark&&!mark.hit){
      const at=impactTime(t,mark.at-t)
      if(available(at)&&dangerGap(point(at,afterTurn),mark)<=1e-8)
        add({at,u,power:riverPower(u,mark),source:mark,afterTurn})
    }
    if(s){
      const at=impactTime(t,s.at-t)
      if(!available(at))return
      const target=point(at,afterTurn)
      if(s.locked||riverSwipe(u)){
        if(!inSwipe(u,target))return
      }else{
        if(s.v!==h||s.life!==h.life||h.untargetableUntil>first)return
        if(s.aim!=null){
          const face=monsterFacing(u,point(impactTime(t,s.aim-t),afterTurn))
          if(!inSwipe(u,target,face))return
        }else{
          if(dist(u,target)>u.range)return
          if(u.wild){
            // Sample the jaw or quill origin at release. A point-blank
            // hit resolves immediately, with no extra projectile tick.
            const caster=fork(u)
            caster.face=monsterFacing(u,target)
            const shot=campShot(caster,target,s.damage,s.at,at)
            if(shot){
              const hit=homingArrival(shot,at,target,undefined,time=>point(time,false))
              if(hit<=until&&hit<=shot.expires+1e-8&&(!home||hit<=home))
                add({at:hit,u,power:s.damage,source:s})
              return
            }
          }
        }
      }
      add({at,u,power:u.boss?riverBasicPower(u,s.damage):s.damage,source:s,pure:s.pure,afterTurn})
    }
    if(!u.boss||!z||z.hit||z.seen?.has(h))return
    for(let i=z.index;i<(z.scans??z.count);i++){
      const at=impactTime(t,(i===z.index?z.at:riverBeat(z,i))-t)
      if(!available(at))break
      if(dangerGap(point(at,afterTurn),z)>1e-8)continue
      add({at,u,power:riverPower(u),source:z,afterTurn,pit:true,pure:z.pure,
        stun:z.kind==='slam'&&(z.pure||!(h.immune>at))})
      if(z.seen)break
    }
  }
  if(g.camps)for(const u of g.camps)if(u.monsterStrike)scan(u)
  if(g.falcon?.impact&&!g.falcon.impact.hit)scan(g.falcon)
  if(g.bosses)for(const u of g.bosses)if(u.monsterStrike||u.impact&&!u.impact.hit||u.retaliation&&!u.retaliation.hit)scan(u)
}
