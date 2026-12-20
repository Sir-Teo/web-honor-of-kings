import * as T from './lib/three.module.min.js'

// The same actor poses, sight mask and map indicators are used by both
// cameras. Keep the main projection, pointer coordinates and audio unchanged.
export function aimInset(canvas,game,radar,bar,aspect){
  const ctx=canvas.getContext('2d'),tilt=Math.sqrt(1-aspect*aspect)
  const w=canvas.width,h=canvas.height,s=w/16
  const camera=new T.OrthographicCamera(-8,8,h/2/s,-h/2/s,.1,220)
  const viewport=new T.Vector4(),scissor=new T.Vector4()
  let view
  function begin(next){
    if(!!view!==!!next)canvas.hidden=!next
    view=next
  }
  function contains(p){
    return Math.abs(p.x-view.x)<12&&Math.abs(p.y-view.y)<12
  }
  function screen(p,z=0){
    return [w/2+(p.x-view.x)*s,h/2+((p.y-view.y)*aspect-z*tilt)*s]
  }
  function world(renderer,scene){
    if(!view)return
    camera.position.set(view.x,80*aspect,view.y+80*tilt)
    camera.lookAt(view.x,0,view.y)
    // Render only the small rectangle and copy it before the main clear.
    // Three takes logical pixels, drawImage takes drawing-buffer pixels.
    const source=renderer.domElement,ratio=renderer.getPixelRatio()
    const factor=Math.min(1,source.width/w,source.height/h)
    const width=Math.floor(w*factor),height=Math.floor(h*factor)
    renderer.getViewport(viewport)
    renderer.getScissor(scissor)
    const clipping=renderer.getScissorTest()
    const shadows=renderer.shadowMap
    const wasUpdating=shadows.autoUpdate
    try{
      // The main view updates the shadow map around the player every frame.
      shadows.autoUpdate=false
      renderer.setViewport(0,0,width/ratio,height/ratio)
      renderer.setScissor(0,0,width/ratio,height/ratio)
      renderer.setScissorTest(true)
      renderer.render(scene,camera)
      ctx.drawImage(source,0,source.height-height,width,height,0,0,w,h)
    }finally{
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
    radar.shade(ctx,...screen({x:0,y:0}),100*s,100*s*aspect)
    ctx.save()
    ctx.translate(w/2,h/2)
    ctx.scale(s,s*aspect)
    radar.aimDetail(ctx,view,hit)
    ctx.restore()
    for(const u of game.heroes){
      if(!u.hp||hidden.has(u)||!contains(u))continue
      const [x,y]=screen(u,3.7)
      if(y<0&&u!==view.target)continue
      const top=Math.max(3,y)
      const width=3.35*s,height=.34*s
      bar(ctx,'bl_organ_empty',x-width/2-2,top-2,width+4,height+4)
      bar(ctx,u.team===game.player.team?'bl_organ_self':'bl_organ_enemy',x-width/2,top,width*u.hp/u.max,height)
    }
  }
  return {begin,contains,world,terrain,finish}
}
