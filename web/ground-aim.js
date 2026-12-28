import {blastPreview} from './blast-aim.js'
import {tremorPreview} from './lian-po-release.js'
import {magmaPreview} from './magma-aim.js'
import {previewCenter} from './area-aim.js'
import {steerBefore} from './ground-steering.js'
import {previewWait} from './skill-buffer.js'
import {piercingLane,canSweep} from './swing-preview.js'
import {sweepShape,sweepOrigin} from './ying-timing.js'
import {aimStyle} from './assets/aim-style.js'
import {clawShape,ahead} from './mech-timing.js'
import {indicators,paintFootprint,shape,indicatorSlot} from './aim.js'
import {canUseCommon,flashLanding} from './common.js'
import {leapArea} from './dian-wei.js'
import {leapDepth,leapWidth} from './dian-motion.js'
import {paintIndicator} from './indicator-blend.js'
import {iceBurstRadius,willBurst} from './zhaojun.js'
import {lockRange} from './targeting.js'
import {rangeLayer} from './range-layer.js'
import {precisionArt,paintGuide} from './precision-art.js'

// The arena stays at the jump destination. The delayed sweep follows
// Lu Bu, including any steps after landing or a wall-adjusted Flash.
function sweepZone(g,blink){
  const {player:u,input:{move}}=g
  const start=blink||u
  const point=move.x||move.y?steerBefore(g,u,u.halberdSlash.at,g.time,start):start
  const center=u.arena?.center
  // Keep the fixed arena clear while it already shows the exact reach.
  if(!blink&&(!center||Math.hypot(point.x-center.x,point.y-center.y)<1e-8))return
  return [{name:'zone',point,radius:shape(u.hero,2).width,opacity:.65,angle:0}]
}

export function castAreas(g,displayPoint=u=>u,leap,magma=magmaPreview(g),tremor=tremorPreview(g),blast=blastPreview(g),smashPlan,thrust){
  const {player:u,input:i}=g,{shape:spec,preview:v,castTarget:target}=i
  if(!u.hp||g.winner!=null||i.cancel)return
  if(i.precision?.fan&&!i.precision.pending)
    return sector(displayPoint(u),i.precision,{texture:'sector90',reach:lockRange})
  if(blast?.spec.kind==='self')return
  if(blast){
    const {width,inner}=blast.spec
    const zones=[width,inner].filter(Boolean).map(radius=>({name:'zone',point:blast.center,radius,angle:0,opacity:.8}))
    if(blast.slot===2&&willBurst(u,g.time+blast.wait))
      zones.unshift({name:'zone',point:blast.wait?blast.origin:displayPoint(u),radius:iceBurstRadius,angle:0,opacity:.48})
    return zones
  }
  if(tremor){
    const {width,inner}=shape(u.hero,2)
    return [width,inner].map(radius=>({name:'zone',point:tremor.goal,radius,angle:0,opacity:.8}))
  }
  if(magma){
    const {inner,middle}=shape(u.hero,1)
    return [inner,middle].map(radius=>({name:'zone',point:magma.origin,radius,angle:0,opacity:.8}))
  }
  if(thrust){
    const center=thrust.frame.origin
    return sector(center===u?displayPoint(u):center,thrust.dir,thrust.spec,thrust.held?1:.65)
  }
  if(smashPlan&&!i.skillIndicator?.fan)
    return smash(smashPlan.center,smashPlan.face,v&&smashPlan.slot===1?1:.65)
  if(!v&&u.halberdSlash?.sweep&&!g.replay&&!g.botPlayer&&!i.aiming&&!i.bufferedSkill&&!i.castError)
    return sweepZone(g)
  if(!v||!spec||i.dashPath)return
  if(i.skillIndicator?.fan)return sector(displayPoint(u),i.skillIndicator,{texture:'sector90',reach:spec.reach})
  if(i.castError||leap?.out)return
  function sector(point,dir,skill,opacity=1){
    return [{name:skill.texture||'sector200',point,radius:skill.reach,
      angle:Math.atan2(dir.y,dir.x),opacity}]
  }
  function smash(origin,face,opacity=1){
    return [{name:'line',origin,point:ahead(origin,face,clawShape.offset),
      radius:clawShape.width,depth:clawShape.depth,angle:Math.atan2(face.y,face.x)-Math.PI/2,opacity}]
  }
  if(spec===clawShape)return smash(displayPoint(u),v)
  if(spec.kind==='sector'){
    const landing=spec===sweepShape&&sweepOrigin(u,2)
    return sector(landing||displayPoint(u),v,spec)
  }
  // Robo Smash turns with Flash. Lu Bu retains his original swing.
  if((u.halberdSlash||u.claw)&&spec===shape(u.hero,3,'flash')&&canUseCommon(g,u)){
    const point=flashLanding(u,v)
    if(point&&u.claw)return smash(point,point.face,.65)
    if(point&&u.halberdSlash.sweep)return sweepZone(g,point)
    if(point)return sector(point,u.halberdSlash.dir,shape(u.hero,0),.65)
  }
  if(spec.kind==='self'&&spec.inner){
    const point=displayPoint(u)
    return [spec.inner,spec.middle].filter(Boolean).map(radius=>({name:'zone',point,radius,angle:0,opacity:.8}))
  }
  if(spec.kind!=='area')return
  const zones=[]
  const add=(point,radius,opacity=.8)=>zones.push({name:'zone',point,radius,angle:0,opacity})
  if(u.hero.id===152&&spec===shape(u.hero,2)&&willBurst(u,g.time+previewWait(g,2)))add(displayPoint(u),iceBurstRadius,.48)
  // Orient the strike from the chosen target even on a short drag.
  let point
  if(target&&spec===shape(u.hero,2)){
    if(u.hero.id===129){
      const {center,dir}=leap??leapArea(u,target)
      return [{name:'line',point:center,radius:leapWidth,depth:leapDepth,opacity:.8,
        angle:Math.atan2(dir.y,dir.x)-Math.PI/2}]
    }
    if(u.hero.id===166)point=leap?.center??displayPoint(target)
  }
  point??=previewCenter(g,spec,v)
  add(point,spec.width)
  if(spec.inner)add(point,spec.inner)
  return zones
}

// The APK projection already includes the full UV layout. Place its pivot
// directly on the cast point so the same scale works on both renderers.
function quad(name,image){
  if(name==='line')return {position:[-1,-1,0,1,-1,0,1,1,0,-1,1,0],
    uv:[0,0,1,0,1,1,0,1],index:[0,1,2,0,2,3]}
  const {origin:[x,y],radius}=aimStyle.shapes[name]
  const left=-x/radius,right=(image.width-x)/radius,top=y/radius,bottom=(y-image.height)/radius
  return {position:[left,bottom,0,right,bottom,0,right,top,0,left,top,0],
    uv:[0,0,1,0,1,1,0,1],index:[0,1,2,0,2,3]}
}

export async function groundAim(scene,tex,active,game,disposed){
  const {player}=game
  const sprites={},meshes={},layers=[]
  const names=['zone']
  if(canSweep(player)||piercingLane(player))names.push('line')
  if(player.hero.id===538)names.push('sector120')
  if(active.some(h=>h.id===123))names.push('sector200')
  async function load(name){
    const map=await tex('aim-'+name)
    if(disposed()){map.dispose();return}
    const image=sprites[name]=map.image
    if(!scene)return
    if(name==='sector200'&&player.hero.id!==123)return
    const geometry=quad(name,image)
    const count=name==='zone'?2:1
    for(let n=0;n<count;n++){
      const key=name+n
      const {mesh}=rangeLayer(scene,'Cast area '+key,geometry,map,[1,1,1],aimStyle.mix,true)
      meshes[key]=mesh
      layers.push(mesh)
    }
  }
  // Skill and basic attack controls can share both the fan and the
  // precision art. A failed download leaves the plain guides usable.
  let fan,sheet,drawPrecision
  async function loadPrecision(){
    const map=await tex('aim-precision.webp')
    if(disposed()){map.dispose();return}
    drawPrecision=precisionArt(scene,map)
  }
  function prepareIndicators(){
    const {preciseAttack,skillIndicator}=game.settings
    const skill=indicatorSlot(player.hero.id)!=null
    if(preciseAttack==='fan'||skill&&skillIndicator==='fan')
      fan??=load('sector90').catch(error=>{fan=null;console.warn(error)})
    if(preciseAttack==='precise'||skill&&skillIndicator==='precise')
      sheet??=loadPrecision().catch(error=>{sheet=null;console.warn(error)})
    return Promise.all([fan,sheet])
  }
  await Promise.all([...names.map(load),prepareIndicators()])
  function place(areas,ctx,screen,s,aspect){
    for(const mesh of layers)mesh.visible=false
    if(!areas||areas[0]?.name==='sector90'&&!sprites.sector90)return
    for(const [index,{point,name,radius,depth,opacity,angle}] of areas.entries()){
      if(scene){
        const mesh=meshes[name+index]
        mesh.visible=true
        mesh.position.set(point.x,.12,point.y)
        mesh.rotation.set(-Math.PI/2,0,-angle)
        // The bright rails span the inner two thirds of aim-line.
        if(depth)mesh.scale.set(radius*1.5,depth,1)
        else mesh.scale.setScalar(radius)
        mesh.material.opacity=aimStyle.mix.alpha*opacity
      }else{
        ctx.save()
        ctx.translate(...screen(point,.12))
        ctx.scale(s,s*aspect)
        ctx.rotate(angle)
        ctx.globalAlpha=opacity
        if(depth)paintIndicator(ctx,sprites[name],aimStyle.mix,-1.5*radius,-depth,3*radius,2*depth,opacity)
        else paintFootprint(ctx,sprites,name,0,0,radius)
        ctx.restore()
      }
    }
  }
  function precision(pose,ctx,screen,s,aspect){
    drawPrecision?.(pose,ctx,screen,s,aspect)
  }
  function guides(pose,ctx,screen,s,aspect){
    if(!pose)return
    if(pose.fan||!drawPrecision)paintGuide(pose,ctx,screen,s,aspect,!!sprites.sector90)
    else if(!scene)drawPrecision(pose,ctx,screen,s,aspect,true)
  }
  return {drawAim:indicators(sprites),place,prepareIndicators,precision,guides}
}
