import {drawStride} from './stride-guide.js'
import {battleProjection} from './battle-projection.js'
import {battleCamera} from './assets/terrain/camera.js'
import * as T from './lib/three.module.min.js'

// The same actor poses, sight mask and map indicators are used by both
// cameras. Keep the main projection, pointer coordinates and audio unchanged.
export function aimInset(canvas,game,radar,bar,aspect,perspective){
  const ctx=canvas.getContext('2d'),tilt=Math.sqrt(1-aspect*aspect)
  const w=canvas.width,h=canvas.height,s=w/16
  const lens=battleProjection(w,h,s,perspective)
  const camera=new T.PerspectiveCamera(battleCamera.fov,w/h,.1,400)
  // The sight mask and map guide must cover exactly the same trapezoid
  // as the actors. Allocate the small texture only on first use.
  let layer,paint
  function prepareLayer(){
    const [north,east,south]=lens.bounds
    const width=east.x-north.x,height=south.y-north.y
    const sheet=document.createElement('canvas')
    sheet.dataset.layer='aimGuide'
    sheet.width=Math.ceil(width*s)
    sheet.height=Math.ceil(height*s*aspect)
    paint=sheet.getContext('2d')
    paint.setTransform(sheet.width/width,0,0,sheet.height/height,
      -north.x*sheet.width/width,-north.y*sheet.height/height)
    const map=new T.CanvasTexture(sheet)
    map.colorSpace=T.SRGBColorSpace
    map.generateMipmaps=false
    map.minFilter=T.LinearFilter
    layer=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({
      map,transparent:true,depthWrite:false,depthTest:false
    }))
    layer.rotation.x=-Math.PI/2
    layer.name='Aim inset ground'
  }
  function guide(pen,hit){
    radar.shade(pen,-view.x,-view.y,100,100)
    radar.aimDetail(pen,view,hit)
  }
  function dispose(){
    if(!layer)return
    layer.geometry.dispose()
    layer.material.map.dispose()
    layer.material.dispose()
  }
  const viewport=new T.Vector4(),scissor=new T.Vector4()
  let view
  function begin(next){
    if(!!view!==!!next)canvas.hidden=!next
    view=next
    if(!view||!perspective)return
    camera.position.set(view.x,lens.distance*aspect,view.y+lens.distance*tilt)
    camera.lookAt(view.x,0,view.y)
    return camera
  }
  function contains(p){
    return Math.abs(p.x-view.x)<12&&Math.abs(p.y-view.y)<12
  }
  function screen(p,z=0){
    return lens.project(p.x-view.x,p.y-view.y,z)
  }
  function world(renderer,scene,hit){
    if(!view)return
    if(!layer)prepareLayer()
    const [north,east,south]=lens.bounds
    paint.clearRect(north.x,north.y,east.x-north.x,south.y-north.y)
    guide(paint,hit)
    layer.material.map.needsUpdate=true
    layer.position.set(view.x,0,view.y+(north.y+south.y)/2)
    // Render only the small rectangle and copy it before the main clear.
    // Three takes logical pixels, drawImage takes drawing-buffer pixels.
    const source=renderer.domElement,ratio=renderer.getPixelRatio()
    const factor=Math.min(1,source.width/w,source.height/h)
    const width=Math.floor(w*factor),height=Math.floor(h*factor)
    renderer.getViewport(viewport)
    renderer.getScissor(scissor)
    const clipping=renderer.getScissorTest()
    const shadows=renderer.shadowMap
    const wasUpdating=shadows.autoUpdate,autoClear=renderer.autoClear
    try{
      // The main view updates the shadow map around the player every frame.
      shadows.autoUpdate=false
      renderer.setViewport(0,0,width/ratio,height/ratio)
      renderer.setScissor(0,0,width/ratio,height/ratio)
      renderer.setScissorTest(true)
      renderer.render(scene,camera)
      renderer.autoClear=false
      renderer.render(layer,camera)
      ctx.drawImage(source,0,source.height-height,width,height,0,0,w,h)
    }finally{
      renderer.autoClear=autoClear
      shadows.autoUpdate=wasUpdating
      renderer.setScissorTest(clipping)
      renderer.setScissor(scissor)
      renderer.setViewport(viewport)
    }
  }
  function terrain(flat,models,paintTargets){
    if(!view)return
    ctx.clearRect(0,0,w,h)
    flat.draw(ctx,...screen({x:0,y:0}),s,aspect)
    flat.actors.shade?.(ctx,models,screen,s,game.time,w,h)
    paintTargets(ctx,screen,s,aspect)
    flat.actors.paint(ctx,models,screen,s,game.time)
  }
  function finish(hidden,hit){
    if(!view)return
    if(!perspective){
      ctx.save()
      ctx.translate(w/2,h/2)
      ctx.scale(s,s*aspect)
      guide(ctx,hit)
      ctx.restore()
    }
    if(view.trails)for(const {target,p,inside} of view.trails)drawStride(ctx,screen,s,target,p,inside)
    for(const u of game.heroes){
      if(!u.hp||hidden.has(u)||!contains(u))continue
      const [x,y]=screen(u,3.7)
      if(y<0&&u!==view.target)continue
      const top=Math.max(3,y)
      const width=3.35*s,height=.34*s
      bar(ctx,'bl_organ_empty',x-width/2-2,top-2,width+4,height+4)
      bar(ctx,u.team===game.player.team?'bl_organ_self':'bl_organ_enemy',x-width/2,top,width*u.hp/u.max,height)
      const forecast=hit?.target===u?hit.forecast:hit?.splash?.get(u)
      if(forecast?.remaining<u.hp){
        const left=width*forecast.remaining/u.max
        bar(ctx,'Battle_redHp_deductionHigh',x-width/2+left,top,width*u.hp/u.max-left,height)
      }
    }
  }
  return {begin,contains,world,terrain,finish,dispose}
}
