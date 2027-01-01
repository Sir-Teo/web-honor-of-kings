import {groundReach} from './ground-range.js'
import {skillCost} from './skill-mana.js'
import {ramDistance,ramWidth,ramDepth,magmaRadius,magmaMiddle,magmaCenter,tremorRadius,tremorCenter} from './lian-po-timing.js'
import {clawShape,slamRadius,spinRadius} from './mech-timing.js'
import {wukongActions} from './assets/wukong-actions.js'
import {splitRadius,slingBox,slingDistance,strikeWidth,strikeReach,strikeFront} from './gao-motion.js'
import {stompRadius,leapWidth,leapReach} from './dian-motion.js'
import {iceRadius} from './zhaojun-timing.js'
import {brandDistance,brandBoxes,tempestZones,blastRadius} from './kaizer-motion.js'
import {whirl,seal,chargeDistance,excaliburReach} from './arthur-timing.js'
import {soulDistance,soulWidth,soulFront,charmReach,heartReach} from './daji-timing.js'
import {fanDistance,fanWidth,fanFront,windHit,windRadius,stormRadius} from './qiao-timing.js'
import {firePath,fireFocus,fireLanes,cinderPath} from './angela-path.js'
import {beamReach,beamWidth} from './beam.js'
import {castPoint,fieldDiagonal} from './nav.js'
import {destination,slashReach,souleaterBox,arenaRadius} from './lu-bu.js'
import {shockAndAwe,hurricaneHammer,hammerReach} from './wuyan.js'
import {commonSkills,flashLanding} from './common.js'
import {airSupport,timeBomb,timeLapse,timeFluxRadius,sunBox,rocketBox,blowfish} from './projectiles.js'
import {sunBinActions} from './assets/sun-bin-actions.js'
import {consortYuActions} from './assets/consort-yu-actions.js'
import {houYiActions} from './assets/hou-yi-actions.js'
import {judgmentReach,judgmentRadius} from './devara-motion.js'
import {devaraActions} from './assets/devara-actions.js'
import {oakPath,vaultReach} from './yu-timing.js'
import {aimStyle} from './assets/aim-style.js'
import {formationRadius,formationStart,blessingRadius,volleyWidth,volleyReach,scatterDread,scatterReach,scatterRays,burstAngle} from './garuda-motion.js'
import {moonslash,chase,starShape,cloudShape} from './ying-timing.js'
import {hymnRadius,tuneRadius,noteDistance,noteBox} from './song-timing.js'
import {paintIndicator} from './indicator-blend.js'
import {directionTarget,skillIndicator} from './targeting.js'
// Distances are measured on the ground plane. A short drag moves an area
// spell partway towards its maximum range, while skillshots retain full reach.
const line=(reach,width)=>({kind:'line',reach,width})
const area=(width,reach)=>({kind:'area',reach,width})
const self=reach=>({kind:'self',reach})
const sector=reach=>({kind:'sector',reach})
const dash=reach=>({kind:'dash',reach})
const sunField=houYiActions.afterglow
export const goldenBlessing=self(blessingRadius)
export const arrowsOfGold={...area(formationRadius,groundReach(110,0)),delay:formationStart}
export const breeze={...area(windRadius,groundReach(106,1)),delay:windHit}
export const afterglow={...area(sunField.outer/1000,groundReach(169,1)),inner:sunField.inner/1000,
  release:sunField.release/1000,warning:sunField.warning/1000,delay:(sunField.release+sunField.warning)/1000}
const barrage=line(volleyReach,volleyWidth(volleyReach))
export const burst={...self(scatterReach),dread:scatterDread}
export {burstAngle}
const kits={
  110:[arrowsOfGold,goldenBlessing,barrage],
  537:[dash(devaraActions.dash.distance/1000),{...line(judgmentReach,judgmentRadius),front:judgmentRadius},self(devaraActions.echo.search/1000)],
  129:[self(5.3),self(stompRadius),area(leapWidth,leapReach)],
  184:[self(hymnRadius),{...line(noteDistance+noteBox.front,noteBox.radius),front:noteBox.front},self(tuneRadius)],
  118:[line(timeBomb.reach,timeBomb.radius),self(timeFluxRadius),line(timeLapse.reach,timeLapse.radius)],
  193:[line(brandDistance+brandBoxes[0].front,brandBoxes[0].radius),line(tempestZones[0].reach,tempestZones[0].width),self(blastRadius)],
  105:[{...line(ramDistance,ramWidth),offset:-ramDepth,overhang:ramDepth},{...self(magmaRadius),inner:magmaCenter,middle:magmaMiddle},
    {...area(tremorRadius,groundReach(105,2)),inner:tremorCenter,snap:destination}],
  106:[{...line(fanDistance,fanWidth),front:fanFront},breeze,self(stormRadius)],
  109:[{...line(soulDistance,soulWidth),front:soulFront,offset:-soulFront,overhang:soulFront},self(charmReach),self(heartReach)],
  112:[blowfish,line(fieldDiagonal,rocketBox.radius),airSupport],
  114:[self(slamRadius),clawShape,self(spinRadius)],
  117:[dash(hammerReach),shockAndAwe,hurricaneHammer],
  123:[sector(slashReach),souleaterBox,{...area(arenaRadius,groundReach(123,2)),snap:destination}],
  142:[line(firePath.distance+firePath.forward+firePath.front,firePath.width),
    line(cinderPath.distance+cinderPath.front,cinderPath.width),line(beamReach,beamWidth)],
  152:iceRadius.map((radius,i)=>area(radius,groundReach(152,i))),
  153:[self(splitRadius),{...line(slingDistance,slingBox.radius),front:slingBox.front},
    {...line(strikeReach,strikeWidth),front:strikeFront}],
  166:[dash(chargeDistance),self(whirl.radius),area(seal.radius,excaliburReach)],
  167:[self(3.2),dash(wukongActions.advance.distance/1000),self(wukongActions.slam.radius/1000)],
  169:[self(10),afterglow,line(fieldDiagonal,sunBox.radius)],
  174:[{...line(oakPath.reach,oakPath.radius),offset:oakPath.spawn-oakPath.front},self(2),self(vaultReach)],
  538:[line(moonslash.hi,moonslash.width),cloudShape(chase.distance),starShape]
}
// These self buffs have no action lock. Use the same slot for input,
// combat and previews, including heroes with another self-shaped skill.
for(const [id,{buff}] of [[118,sunBinActions],[169,houYiActions],[174,consortYuActions]])
  kits[id][buff.slot].instant=true
export const instantBuff=(hero,i)=>!!kits[hero.id]?.[i]?.instant
const common={flash:dash(commonSkills.flash.reach),heal:self(commonSkills.heal.radius),smite:self(commonSkills.smite.radius),cleanse:self(2)}
// Keep one shape per common skill so equal radii never share targeting rules.
for(const [key,skill] of Object.entries(commonSkills))common[key]??=self(skill.radius)
export const shape=(hero,i,key)=>i===3?common[key]:kits[hero.id][i]
// These two targeted skills share the switchable indicator in the
// current roster. A tap still uses the normal smart-target preference.
export const indicatorSlot=id=>id===109?1:id===174?2:undefined
// Arthur and Dian Wei mark a victim with a ring instead of a strip or fan.
export const targetedLeap=(id,i)=>i===2&&(id===166||id===129)

// The player can mark a spell target independently of the saved attack
// lock. Only passive loss of an unrelated lock leaves that cast intact.
export function skillLockChange(g,q,hidden){
  // Self buffs do not own the attack lock. A new portrait selection
  // during the cast can choose who receives the enhanced attack.
  if(q.instant)return
  const {lock}=q,current=g.input.lock
  if(current&&current!==lock)return 'changed'
  if(lock&&(lock.target.life!==lock.life||!g.canLock(lock.target,lock.source,hidden))){
    const marked=q.selection?.target??q.portrait
    return marked&&marked!==lock.target?'unrelated':'lost'
  }
  if(current!==lock)return 'changed'
}

// Only a marked direct cast has a committed victim. Read the original
// selection without reranking, touching the attack lock or spending mana.
export function pendingSkillTarget(g,hidden){
  const {player:u,input,time:t}=g,q=input.bufferedSkill,order=input.order
  const slot=q?.i??order?.skill
  if(slot==null||!u.hp||g.winner!=null||u.recall||u.teleport||q?.follow||
     !u.ranks[slot]||u.cd[slot]>t||u.mana<skillCost(u,slot))return
  const leap=targetedLeap(u.hero.id,slot)
  if(!leap&&indicatorSlot(u.hero.id)!==slot)return
  if(q&&(q.life!==u.life||t>q.until+1e-8))return
  const target=q?q.selection?.target||q.portrait||(q.lock?.target.hero&&q.lock.target):order.target
  const life=q?q.selection?.life??q.portraitLife??q.lock?.life:order.life
  if(!target||target.life!==life||!g.lockable(target,hidden)||target.invulnerable>t)return
  if(!q)return target
  const change=skillLockChange(g,q,hidden)
  if(change==='changed'||change==='lost')return
  if(q.portrait&&!g.portraitVisible(q.portrait,hidden))return
  const reach=shape(u.hero,slot).reach
  if(q.selection&&!leap&&q.aim){
    const indicator=skillIndicator(g.settings.skillIndicator,q.aim,reach)
    return directionTarget(g,indicator,true,target)??undefined
  }
  if(Math.hypot(target.x-u.x,target.y-u.y)<=reach)return target
}

// Some circular indicators still accept an explicit target or a drag.
// Keep those gestures available even with instant touch casting enabled.
export function unaimedSkill(hero,i,common){
  if(shape(hero,i,common).kind!=='self')return false
  if(i===3)return common!=='smite'&&common!=='teleport'
  return indicatorSlot(hero.id)!==i
}

export function reach(spec,aim){
  if(spec.kind!=='area'||spec.fixed)return spec.reach
  return Math.min(spec.reach,aim.distance??(aim.fraction??1)*spec.reach)
}

export function areaLanding(player,spec,aim,distance=reach(spec,aim)){
  const target=castPoint(player,aim,distance)
  return spec.snap?spec.snap(player,target):target
}

export function paintFootprint(ctx,sprites,name,x,y,r){
  const img=sprites[name]
  const {origin,radius}=aimStyle.shapes[name],k=r/radius
  ctx.save()
  paintIndicator(ctx,img,aimStyle.mix,x-origin[0]*k,y-origin[1]*k,
    img.naturalWidth*k,img.naturalHeight*k,ctx.globalAlpha)
  ctx.restore()
}

// The two bright rails on the APK line texture span the middle two
// thirds. Taper that texture once per match, retaining the tip and glow.
function volleyGuide(line){
  const canvas=document.createElement('canvas')
  const w=canvas.width=line.naturalWidth*2,h=canvas.height=line.naturalHeight
  const ctx=canvas.getContext('2d')
  for(let y=0;y<h;y++){
    const span=w*volleyWidth(barrage.reach*(y+.5)/h)/barrage.width
    ctx.drawImage(line,0,y,line.naturalWidth,1,(w-span)/2,y,span,1)
  }
  return canvas
}

export function indicators(sprites){
  let guide
  for(const name of ['line','arrow','range']){
    if(sprites[name])continue
    const img=sprites[name]=new Image()
    img.src='assets/aim-'+name+'.png'
  }
  return (ctx,[x,y],scale,aspect,spec,aim,player,groundRing=false)=>{
    const image=(name,...args)=>{
      const img=sprites[name]
      if(img.naturalWidth)ctx.drawImage(img,...args)
    }
    ctx.save()
    ctx.translate(x,y);ctx.scale(scale,scale*aspect)
    const zone=(x,y,r)=>paintFootprint(ctx,sprites,'zone',x,y,r)
    const r=reach(spec,aim),w=spec.width
    if(spec.landing)zone(spec.landing.x-player.x,spec.landing.y-player.y,1.2)
    if(spec.sweep){
      const {origin,left,v}=spec.sweep
      ctx.translate(origin.x-player.x,origin.y-player.y)
      ctx.rotate(Math.atan2(v.y,v.x)-Math.PI/2)
      image('line',-1.5*w,0,3*w,left+spec.front)
    }else if(spec.kind==='impact')zone(0,0,r)
    else if(spec===common.flash){
      const dest=flashLanding(player,aim)
      if(dest){
        const dx=dest.x-player.x,dy=dest.y-player.y
        zone(dx,dy,1)
        ctx.rotate(Math.atan2(dy,dx))
        const distance=Math.hypot(dx,dy)
        if(distance>1)image('arrow',0,-.75,distance,1.5)
      }else{
        ctx.globalAlpha*=.45
        zone(0,0,1)
      }
    }else if(spec.kind==='self'){
      const d=spec.reach
      if(!groundRing)image('range',-d,-d,2*d,2*d)
      if(spec===burst){
        image('range',-spec.dread,-spec.dread,2*spec.dread,2*spec.dread)
        const count=Math.min(scatterRays,player.volley?.left||0)
        const width=Math.min(1.1,22/Math.max(count,1))
        for(let i=0;i<count;i++){
          ctx.save()
          ctx.rotate(burstAngle(i,count))
          image('arrow',spec.dread,-width/2,3,width)
          ctx.restore()
        }
      }
    }else if(spec===kits[142][0]||spec.fireballs){
      const focus=fireFocus(aim)
      image('range',aim.x*focus-w,aim.y*focus-w,2*w,2*w)
      for(const p of spec.fireballs||fireLanes(player,aim,focus)){
        ctx.save()
        ctx.globalAlpha*=p.lane?.65:.95
        ctx.translate(p.x-player.x,p.y-player.y)
        ctx.rotate(Math.atan2(p.v.y,p.v.x))
        image('arrow',0,-.32,p.length??p.left+p.front,.64)
        ctx.restore()
      }
    }else{
      ctx.rotate(Math.atan2(aim.y,aim.x))
      if(spec.kind==='box'){
        ctx.rotate(-Math.PI/2)
        image('line',-1.5*w,spec.offset-spec.depth,3*w,spec.depth*2)
      }else if(spec.kind==='sector'){
        paintFootprint(ctx,sprites,spec.texture||'sector200',0,0,r)
      }else if(spec===airSupport){
        const start=spec.offset
        image('range',start-w,-w,2*w,2*w)
        image('range',r-w,-w,2*w,2*w)
        image('arrow',start,-1,r-start,2)
        ctx.globalAlpha*=.45
        ctx.rotate(-Math.PI/2)
        image('line',-1.5*w,start,3*w,r-start)
      }else if(spec.kind==='line'){
        ctx.rotate(-Math.PI/2)
        if(spec.trail){
          const {trail,split}=spec
          image('line',-1.5*trail.width,trail.lo,3*trail.width,split-trail.lo)
          image('line',-1.5*w,split,3*w,r-split)
        }else if(spec===barrage&&sprites.line.naturalWidth){
          guide??=volleyGuide(sprites.line)
          ctx.drawImage(guide,-1.5*w,0,3*w,r)
        }else{
          const start=spec.offset??0
          image('line',-1.5*w,start,3*w,r+(spec===kits[153][1]?slingBox.front:spec.overhang??0)-start)
        }
      }else image('arrow',0,-.75,r,1.5)
    }
    ctx.restore()
  }
}
