const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(15000)
    await p.route('**/field.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('renderer.render(scene,camera)',`
        renderer.render(scene,camera)
        window.lens={camera,ctx,groundLayer,hudPoint,screen,groundPoint,cx,cy,s,w,h,zoomBy}
      `)
      await route.fulfill({response,body})
    })
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.click('#play')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      Match.prototype.tick=function(){
        if(window.game)return
        window.game=this
        this.time=5
        Object.assign(this.player,{x:50,y:50})
      }
    })
    await p.click('.confirm button')
    await p.waitForFunction(()=>window.lens&&window.game&&lens.cx===50)
    for(const [width,height] of [[1280,720],[390,844],[844,390],[320,568]]){
      await p.setViewportSize({width,height})
      await p.waitForFunction(()=>lens.w===innerWidth&&lens.h===innerHeight)
      for(const zoom of [0,-500]){
        const old=await p.evaluate(delta=>{
          lens.zoomBy(delta)
          return lens.s
        },zoom)
        if(zoom)await p.waitForFunction(old=>lens.s>old,old)
        else await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
        const measured=await p.evaluate(()=>{
          const {camera,ctx,groundLayer,hudPoint,screen,groundPoint,cx,cy,w,h}=lens
          const style=getComputedStyle(groundLayer)
          const [ox,oy]=style.transformOrigin.split(' ').map(parseFloat)
          const transform=new DOMMatrix(style.transform)
          let error=0,miss=0
          for(const dx of [-6,0,6])for(const dy of [-10,0,9])for(const z of [0,.08,2.4]){
            const p={x:cx+dx,y:cy+dy}
            const point=camera.position.clone().set(p.x,z,p.y).project(camera)
            const x=(1+point.x)*w/2,y=(1-point.y)*h/2
            // Convert the actual 2D draw coordinates through both the
            // backing store and the browser's computed CSS matrix.
            const pixel=new DOMPoint(...screen(p,z)).matrixTransform(ctx.getTransform())
            const v=new DOMPoint(pixel.x*parseFloat(style.width)/groundLayer.width-ox,
              pixel.y*parseFloat(style.height)/groundLayer.height-oy).matrixTransform(transform)
            const [hx,hy]=hudPoint(p,z)
            error=Math.max(error,Math.hypot(hx-x,hy-y),
              Math.hypot(v.x/v.w+ox+parseFloat(style.left)-x,v.y/v.w+oy+parseFloat(style.top)-y))
            if(!z){
              const hit=groundPoint(x,y)
              miss=Math.max(miss,Math.hypot(hit.x-p.x,hit.y-p.y))
            }
          }
          return {error,miss,angle:camera.fov,events:style.pointerEvents}
        })
        assert.equal(measured.angle,30)
        assert.equal(measured.events,'none')
        assert.ok(measured.error<.15&&measured.miss<1e-6,JSON.stringify(measured))
        console.log(width,height,zoom?'zoomed':'standard','max error',measured.error.toFixed(4),'px')
      }
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
