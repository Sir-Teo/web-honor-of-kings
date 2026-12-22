import * as T from './lib/three.module.min.js'
import {precisionStyle as art} from './assets/precision-style.js'
import {paintIndicator} from './indicator-blend.js'
import {rangeLayer} from './range-layer.js'
import {lockRange} from './targeting.js'

// A skill cursor marks the gesture even if the target is off-axis.
// Basic attacks snap to the displayed enemy, including between ticks.
export function precisionPose(g,displayPoint=u=>u){
  const {player,input}=g
  if(!player.hp||g.winner!=null||input.cancel)return
  const skill=input.preview&&input.skillIndicator
  const aim=skill||input.precision
  if(!aim||aim.pending)return
  const origin=displayPoint(player)
  const target=skill?input.castTarget:aim.target
  const scale=skill?aim.distance:1
  const cursor=!skill&&target?displayPoint(target):{x:origin.x+aim.x*scale,y:origin.y+aim.y*scale}
  const dx=cursor.x-origin.x,dy=cursor.y-origin.y
  const angle=skill||aim.fan?Math.atan2(aim.y,aim.x):Math.atan2(dy,dx)
  const range=aim.range??lockRange
  if(aim.fan)return {origin,cursor,angle,range,target,fan:true}
  return {origin,cursor,angle,range,target,length:skill?range:Math.hypot(dx,dy),
    arc:skill?'arc':target?'normalArc':'redArc',
    line:skill?'strip':target?'normalLine':'redLine',
    marker:!target?'redCursor':skill?'cursor':'normalCursor'}
}

// The APK draws a stencil before the line. Clip in ground units without
// allocating a separate stencil buffer on every mobile drawing surface.
function cutout(material,mask){
  const compile=material.onBeforeCompile
  material.defines.PRECISION_CUTOUT=1
  material.onBeforeCompile=shader=>{
    compile(shader)
    shader.uniforms.cursorMask={value:mask}
    shader.vertexShader='varying vec2 groundPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      groundPos=(modelMatrix*vec4(transformed,1.)).xz;`)
    shader.fragmentShader='varying vec2 groundPos; uniform vec3 cursorMask;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        if(distance(groundPos,cursorMask.xy)<cursorMask.z)discard;
        #include <map_fragment>`)
  }
}

function quad([x,y,w,h],image){
  const left=x/image.width,right=(x+w)/image.width
  const top=1-y/image.height,bottom=1-(y+h)/image.height
  return {position:[-1,-1,0,1,-1,0,1,1,0,-1,1,0],
    uv:[left,bottom,right,bottom,right,top,left,top],index:[0,1,2,0,2,3]}
}

export function precisionArt(scene,map){
  const layers={},mask=new T.Vector3()
  const {image}=map
  for(const [name,style] of Object.entries(art)){
    // The directional prefab's faint cursor is easy to lose on the river
    // at phone scale. Use the normal cursor's gain-adjusted opacity.
    const alpha=name==='cursor'?art.normalCursor.alpha:style.alpha
    const mix={...style,alpha,tint:[style.gain,style.gain,style.gain]}
    layers[name]={mix}
    if(!scene)continue
    const {mesh}=rangeLayer(scene,'Precision '+name,quad(style.crop,image),map,[1,1,1],mix,true)
    mesh.material.depthTest=style.depth
    mesh.material.forceSinglePass=true
    if(style.halfWidth)cutout(mesh.material,mask)
    layers[name].mesh=mesh
  }
  function place(name,x,y,width,height,angle,order){
    const mesh=layers[name].mesh
    mesh.visible=true
    mesh.position.set(x,.1,y)
    mesh.rotation.set(-Math.PI/2,0,-angle)
    mesh.scale.set(width/2,height/2,1)
    mesh.renderOrder=order
  }
  function paint(ctx,key,x,y,width,height){
    paintIndicator(ctx,image,layers[key].mix,x,y,width,height,1)
  }
  let previous
  return (pose,ctx,screen,s,aspect,foreground=false)=>{
    if(previous){
      for(const key of ['arc','line','marker'])layers[previous[key]].mesh.visible=false
      previous=null
    }
    if(!pose||pose.fan)return
    const {origin,cursor,angle,range,length,arc,line,marker}=pose
    const size=range*art[arc].crop[2]/art[arc].radius
    const width=art[line].halfWidth*2
    const {mask:hole,radius}=art[marker]
    if(scene){
      previous=pose
      mask.set(cursor.x,cursor.y,hole)
      place(arc,origin.x,origin.y,size,size,angle,0)
      if(length>0)place(line,origin.x+Math.cos(angle)*length/2,origin.y+Math.sin(angle)*length/2,length,width,angle,1)
      place(marker,cursor.x,cursor.y,radius*2,radius*2,0,2)
    }else{
      // Canvas has no depth buffer. Match the material depth tests by
      // painting the always-visible layers after the units.
      const drawLine=length>0&&art[line].depth!==foreground
      const drawMarker=art[marker].depth!==foreground
      if(foreground&&!drawLine&&!drawMarker)return
      ctx.save()
      ctx.translate(...screen(origin,.1))
      ctx.scale(s,s*aspect)
      if(!foreground||drawLine){
        ctx.save()
        ctx.rotate(angle)
        if(!foreground)paint(ctx,arc,-size/2,-size/2,size,size)
        if(drawLine){
          ctx.beginPath()
          ctx.rect(0,-width/2,length,width)
          const offset=Math.hypot(cursor.x-origin.x,cursor.y-origin.y)
          ctx.moveTo(offset+hole,0)
          ctx.arc(offset,0,hole,0,2*Math.PI)
          ctx.clip('evenodd')
          paint(ctx,line,0,-width/2,length,width)
        }
        ctx.restore()
      }
      if(drawMarker)paint(ctx,marker,cursor.x-origin.x-radius,cursor.y-origin.y-radius,2*radius,2*radius)
      ctx.restore()
    }
  }
}

// Fan mode keeps its connecting line. If a sheet is still loading or
// failed, draw the guide from the same pose as the textured version.
export function paintGuide({origin,cursor,angle,range,target,fan,line,marker},ctx,screen,s,aspect,fanReady){
  const [x,y]=screen(origin),[tx,ty]=screen(cursor)
  ctx.save()
  if(!fan||!fanReady){
    const r=range*s
    ctx.beginPath()
    if(fan)ctx.moveTo(x,y)
    ctx.ellipse(x,y,r,r*aspect,0,fan?angle-Math.PI/4:0,fan?angle+Math.PI/4:Math.PI*2)
    ctx.closePath()
    ctx.strokeStyle='#94eaff98'
    ctx.lineWidth=1.5
    ctx.stroke()
    if(line==='strip'){
      const side=art.strip.halfWidth*s
      ctx.save()
      ctx.translate(x,y)
      ctx.scale(1,aspect)
      ctx.rotate(angle)
      ctx.strokeRect(0,-side,r,side*2)
      ctx.restore()
    }
  }
  ctx.strokeStyle=target?'#ffe598':'#f59898'
  ctx.lineWidth=2
  ctx.beginPath()
  ctx.moveTo(x,y)
  ctx.lineTo(tx,ty)
  ctx.stroke()
  if(!fan){
    const r=art[marker].radius*s
    ctx.beginPath()
    ctx.ellipse(tx,ty,r,r*aspect,0,0,Math.PI*2)
    ctx.stroke()
  }
  ctx.restore()
}
