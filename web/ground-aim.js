import {aimStyle} from './assets/aim-style.js'
import {clawShape,ahead} from './mech-timing.js'
import {areaLanding,indicators,paintFootprint,shape} from './aim.js'
import {canUseCommon,flashLanding} from './common.js'
import {leapArea} from './dian-wei.js'
import {leapDepth,leapWidth} from './dian-motion.js'
import {paintIndicator} from './indicator-blend.js'
import {iceBurstRadius} from './zhaojun.js'
import {rangeLayer} from './range-layer.js'

export function castAreas(g,displayPoint=u=>u){
  const {player:u,input:i}=g,{shape:spec,preview:v,castTarget:target}=i
  if(!u.hp||g.winner!=null||!v||!spec||i.cancel||i.castError||i.dashPath)return
  function sector(point,dir,skill,opacity=1){
    return [{name:'sector200',point,radius:skill.reach,
      angle:Math.atan2(dir.y,dir.x),opacity}]
  }
  function smash(origin,face,opacity=1){
    return [{name:'line',origin,point:ahead(origin,face,clawShape.offset),
      radius:clawShape.width,depth:clawShape.depth,angle:Math.atan2(face.y,face.x)-Math.PI/2,opacity}]
  }
  if(spec===clawShape)return smash(displayPoint(u),v)
  if(spec.kind==='sector')return sector(displayPoint(u),v,spec)
  // Robo Smash turns with Flash. Lu Bu retains his original swing.
  if((u.halberdSlash||u.claw)&&spec===shape(u.hero,3,'flash')&&canUseCommon(g,u)){
    const point=flashLanding(u,v)
    if(point&&u.claw)return smash(point,point.face,.65)
    if(point&&u.halberdSlash.sweep)
      return [{name:'zone',point,radius:shape(u.hero,2).width,opacity:.65,angle:0}]
    if(point)return sector(point,u.halberdSlash.dir,shape(u.hero,0),.65)
  }
  if(spec.kind==='self'&&spec.inner){
    const point=displayPoint(u)
    return [spec.inner,spec.middle].filter(Boolean).map(radius=>({name:'zone',point,radius,angle:0,opacity:.8}))
  }
  if(spec.kind!=='area')return
  const zones=[]
  const add=(point,radius,opacity=.8)=>zones.push({name:'zone',point,radius,angle:0,opacity})
  if(u.hero.id===152&&spec===shape(u.hero,2)&&u.shield>0)add(displayPoint(u),iceBurstRadius,.48)
  // Orient the strike from the chosen target even on a short drag.
  let point
  if(target&&spec===shape(u.hero,2)){
    if(u.hero.id===129){
      const {center,dir}=leapArea(u,target)
      return [{name:'line',point:center,radius:leapWidth,depth:leapDepth,opacity:.8,
        angle:Math.atan2(dir.y,dir.x)-Math.PI/2}]
    }
    if(u.hero.id===166)point=displayPoint(target)
  }
  point??=areaLanding(u,spec,v)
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

export async function groundAim(scene,tex,active,player){
  const sprites={},meshes={}
  const names=['zone']
  if(player.hero.id===129||player.hero.id===114)names.push('line')
  if(active.some(h=>h.id===123))names.push('sector200')
  await Promise.all(names.map(async name=>{
    const map=await tex('aim-'+name)
    const image=sprites[name]=map.image
    if(!scene)return
    if(name==='sector200'&&player.hero.id!==123)return
    const geometry=quad(name,image)
    const count=name==='zone'?2:1
    for(let n=0;n<count;n++){
      const key=name+n
      const {mesh}=rangeLayer(scene,'Cast area '+key,geometry,map,[1,1,1],aimStyle.mix,true)
      meshes[key]=mesh
    }
  }))
  const layers=Object.values(meshes)
  function place(areas,ctx,screen,s,aspect){
    for(const mesh of layers)mesh.visible=false
    if(!areas)return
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
  return {drawAim:indicators(sprites),place}
}
