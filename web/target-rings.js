import {bufferedCast} from './attack-landing.js'
import {pendingSpear} from './spear-preview.js'
import {piercingActive} from './pierce-preview.js'
import {piercingLane,canSweep,swingPreview} from './swing-preview.js'
import {pendingSkillTarget} from './aim.js'
import {sunpoolActive} from './daybreak.js'
import {sunpoolGuide} from './sunpool-preview.js'
import {effectPool} from './effect-pool.js'
import {bowPreview} from './bow-preview.js'
import {matchesAttackMode,auxiliaryMode,allowsSwing,queuedAttack} from './targeting.js'
import {striking} from './attack-motion.js'
import * as T from './lib/three.module.min.js'

function targetStyle(u){
  if(u.hero)return 'Character'
  if(u.kind==='tower')return 'Tower'
  if(u.kind==='base')return 'ShuiJing'
  if(u.kind==='minion')return 'Minion'
  return u.boss?'Boss':u.wild?'Orchin':'Buff'
}

// A tap can start and release between two rendered frames. Keep the attack
// target marked through windup unless a new order or lock replaces it.
function primaryMarker(game,lock,impact,recent,committed,hidden,queued){
  const {player,input}=game
  if(!player.hp||game.winner!=null)return
  if(input.movePreview){
    const {target}=input.movePreview
    if(target)return {target,mode:'precise',style:targetStyle(target)}
    return
  }
  const aiming=input.precision&&!input.precision.pending
  const strike=player.lastStrike
  // A reservation owns the preview. Its last focus can already be out
  // of reach or on a new life by the time the field is drawn.
  const pending=input.bufferedAttack
  const focus=committed||(pending?queued?.target:
    matchesAttackMode(input.focus,input.attackMode)?input.focus:null)
  // A cursor over a bystander is not a second target. Keep explicit
  // attack orders, but do not paint a hover ring under a skill preview.
  const casting=input.preview&&!input.cancel&&(input.castError||input.castTarget||input.skillIndicator)
  const hover=!casting&&matchesAttackMode(input.hover,input.attackMode)?input.hover:null
  // A new filter can reach the HUD before playerActions clears the follow-up.
  const pin=!input.attackMode||input.attackMode==='basic'?input.autoTarget:null
  const target=aiming?input.precision.target:
    impact||lock||input.order?.target||focus||!pending&&(recent||pin?.target||hover)
  if(!target?.hp||target.returning||target.team===player.team)return
  const marker={target,mode:aiming||impact||lock?'precise':'normal',style:targetStyle(target)}
  // Auxiliary attacks and attack-move can engage a different unit while
  // retaining the player's lock. A new lock supersedes a previous tap.
  // During a drag the crosshair stays primary. Only an explicit Last Hit
  // or Tower command can paint a second ring beside it.
  if(!impact&&(aiming||lock)){
    const engaged=focus||(!pending&&recent&&strike.lock===input.lock?recent:null)
    const mode=recent&&engaged===recent?strike.mode:input.bufferedAttack?.mode??input.attackMode
    if(engaged&&engaged!==target&&(!aiming||auxiliaryMode(mode))&&game.canFocus(engaged,hidden))
      marker.engagement={target:engaged,mode:'normal',style:targetStyle(engaged)}
  }
  return marker
}

export function targetMarker(game,lock,impact,hidden){
  const {player:u,input,time}=game
  // A released direct skill owns the same ring from queue to approach.
  // Leave the ordinary attack lock intact and skip basic splash previews.
  if((input.bufferedSkill||input.order?.skill!=null)&&!impact&&!input.movePreview&&
     !input.precision&&!input.aiming&&!input.preview&&!input.cancel&&!game.replay&&!game.botPlayer){
    const target=pendingSkillTarget(game,hidden)
    if(target)return {target,mode:'precise',style:targetStyle(target),skill:input.bufferedSkill?.i??input.order.skill}
    if(input.order?.skill!=null)return
  }
  const strike=u.lastStrike
  const active=strike&&striking(u,time)
  const recent=strike&&(active||strike.until>time||piercingActive(game,u)||pendingSpear(game,u))&&strike.life===strike.target.life&&
    matchesAttackMode(strike.target,input.attackMode)&&game.canFocus(strike.target,hidden)?strike.target:null
  const committed=active&&strike.lock===input.lock&&allowsSwing(input,strike.mode)&&recent
  const queued=input.bufferedAttack&&queuedAttack(game,hidden)
  const marker=primaryMarker(game,lock,impact,recent,committed,hidden,queued)
  if(!marker||impact||input.aiming||input.preview||input.cancel||game.replay||game.botPlayer)return marker
  // Keep an independent lock, but do not project a canceled swing from it.
  if(input.bufferedAttack&&!queued?.target&&!committed&&!input.movePreview&&!input.precision)return marker
  const target=marker.engagement?.target??marker.target
  // Keep the saved lock visible when a filtered attack has no legal target.
  // Attack-move and precision drags preview their own independent selections.
  if(!input.movePreview&&(!input.precision||input.precision.pending)&&!matchesAttackMode(target,input.attackMode)){
    marker.filtered=true
    return marker
  }
  const pierce=piercingLane(u)
  const line=canSweep(u)||pierce
  if(!line&&u.hero.id!==169&&!sunpoolActive(u,time))return marker
  if(!game.canFocus(target,hidden))return marker
  // A new drag previews the next attack. Otherwise hold the actual arrows
  // through windup even if the three-stack buff expires or enemies move.
  const fired=recent===target&&
    !input.movePreview&&(!input.precision||input.precision.pending||marker.engagement)
  // A buffered follow-up can select the same target while the previous
  // marker still lingers. Only a live windup takes priority over it.
  const showStrike=fired&&(committed||!queued)
  if(line){
    const swing=pierce||bufferedCast(u,time)?showStrike:fired
    const sweep=swingPreview(game,u,target,swing?strike:null,hidden)
    if(sweep)marker.sweep=sweep
  }
  if(sunpoolActive(u,time)){
    const follow=!queued&&!input.movePreview&&!input.precision
    const guide=sunpoolGuide(game,u,target,showStrike?strike:null,hidden,follow,marker.sweep)
    if(guide){
      if(guide.target!==target&&guide.target!==marker.target)marker.sunpool=guide.target
      marker.sunpoolGuide=guide
    }
  }
  if(u.hero.id!==169)return marker
  const bow=bowPreview(game,u,target,showStrike?strike:null,hidden)
  if(bow){
    marker.bow=bow
    if(bow.targets.length)marker.volley=bow.targets.filter(e=>e!==marker.target)
  }
  return marker
}

// The bright edge of target-normal sits 77% of the way to the edge of
// the texture. Reuse it for the browser's player and spectator indicators.
function personalStyle(radius,color){
  const width=2*radius/.77
  return {scale:[width,width,width],color:new T.Color(color),opacity:1,mode:'normal'}
}

function prepareStyles(styles){
  const result={}
  for(const [name,modes] of Object.entries(styles)){
    result[name]={}
    for(const [mode,{scale,tint,multiplier}] of Object.entries(modes)){
      const color=new T.Color().fromArray(tint).convertSRGBToLinear().multiplyScalar(multiplier)
      result[name][mode]={scale,color,mode,opacity:Math.min(1,tint[3]*multiplier)}
    }
    const style=result[name].normal
    result[name].sweep={...style,scale:style.scale.map(n=>n*.82),color:new T.Color(0x74eaff),opacity:.85}
    result[name].sunpool={...style,scale:style.scale.map(n=>n*.8),color:new T.Color(0xffbb39),opacity:.95}
    result[name].volley={...style,opacity:style.opacity*.65}
  }
  result.personal={
    player:personalStyle(1.65,0xeeffa9),
    shield:personalStyle(1.65,0x9bfaff),
    spectator:personalStyle(2,0xffe398)
  }
  return result
}

const groundHeight=.14

function worldRings(scene,mesh,maps){
  // Both triangles in the flat marker face the same way.
  const normal=effectPool(scene,mesh,maps.normal,{forceSinglePass:true})
  const precise=effectPool(scene,mesh,maps.precise,{forceSinglePass:true})
  function add({scale,mode,color,opacity},name,position){
    const ring=(mode==='normal'?normal:precise).take(opacity)
    ring.name=name
    ring.position.set(position.x,groundHeight,position.y)
    ring.rotation.x=-Math.PI/2
    // The source plane spans half a unit.
    ring.scale.fromArray(scale).multiplyScalar(2)
    ring.material.color.copy(color)
  }
  return {add,finish(){normal.finish();precise.finish()}}
}

// Match Three's sRGB texture sampling and linear material tint once per
// distinct mask and color. Preserve the soft alpha at the ring's edges.
function tintMask(image,color){
  const canvas=document.createElement('canvas')
  canvas.width=image.width
  canvas.height=image.height
  const ctx=canvas.getContext('2d')
  // The APK plane's positive X edge has U=0.
  ctx.translate(canvas.width,0)
  ctx.scale(-1,1)
  ctx.drawImage(image,0,0)
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height)
  const bytes=pixels.data
  const sample=new T.Color()
  const tables=[color.r,color.g,color.b].map(gain=>Uint8ClampedArray.from({length:256},
    (_,i)=>255*sample.setScalar(i/255).convertSRGBToLinear().multiplyScalar(gain).convertLinearToSRGB().r))
  for(let i=0;i<bytes.length;i+=4){
    bytes[i]=tables[0][bytes[i]]
    bytes[i+1]=tables[1][bytes[i+1]]
    bytes[i+2]=tables[2][bytes[i+2]]
  }
  ctx.putImageData(pixels,0,0)
  return canvas
}

function canvasRings(maps){
  const cache=new Map(),layers=[]
  let count=0
  function add(style,name,position){
    if(!style.mask){
      const key=style.mode+':'+style.color.toArray().join(',')
      if(!cache.has(key))cache.set(key,tintMask(maps[style.mode].image,style.color))
      style.mask=cache.get(key)
    }
    const layer=layers[count++]??={}
    layer.style=style
    layer.position=position
  }
  function paint(ctx,screen,s,aspect){
    ctx.save()
    for(let i=0;i<count;i++){
      const {style,position}=layers[i]
      const [x,y]=screen(position,groundHeight)
      const w=style.scale[0]*s,h=style.scale[1]*s*aspect
      ctx.globalAlpha=style.opacity
      ctx.drawImage(style.mask,x-w/2,y-h/2,w,h)
    }
    ctx.restore()
  }
  return {add,paint,begin(){count=0}}
}

export async function targetRings(scene,point=u=>u){
  const loader=new T.TextureLoader()
  const [{mesh,styles},normal,precise]=await Promise.all([
    fetch('assets/target-rings.json').then(r=>r.json()),
    loader.loadAsync('assets/target-normal.png'),
    loader.loadAsync('assets/target-precise.png')
  ])
  const maps={normal,precise},art=prepareStyles(styles)
  const rings=scene?worldRings(scene,mesh,maps):canvasRings(maps)
  function place(marker,hidden,visible,player,shielded,spectator){
    rings.begin?.()
    if(player&&!hidden.has(player)&&visible(player))
      rings.add(shielded?art.personal.shield:art.personal.player,'Player ring',point(player))
    if(spectator&&!hidden.has(spectator)&&visible(spectator))
      rings.add(art.personal.spectator,'Spectator ring',point(spectator))
    for(let m=marker;m;m=m.engagement){
      if(hidden.has(m.target)||!visible(m.target))continue
      rings.add(art[m.style][m.mode],'Target '+m.mode+' '+m.style,point(m.target))
    }
    for(const target of marker?.volley??[]){
      if(!hidden.has(target)&&visible(target))rings.add(art[targetStyle(target)].volley,'Volley target',point(target))
    }
    for(const target of marker?.sweep?.targets??[]){
      if(target!==marker.target&&target!==marker.sunpool&&!hidden.has(target)&&visible(target))
        rings.add(art[targetStyle(target)].sweep,'Melee target',marker.sweep.landings?.get(target)??point(target))
    }
    const second=marker?.sunpool
    if(second&&!hidden.has(second)&&visible(second))
      rings.add(art[targetStyle(second)].sunpool,'Sunpool target',point(second))
    rings.finish?.()
  }
  return {place,paint:rings.paint}
}
