const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const cases=webgl?[[740,320,'roam','Farm Lane']]:[
      [320,568,'farm','Farm Lane'],[740,320,'jungle','Azure Golem'],
      [844,390,'roam','Farm Lane'],[390,844,'mid','Mid Lane'],[1136,640,'clash','Clash Lane']]
    for(const [width,height,lane,name] of cases){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
      p.setDefaultTimeout(webgl?45000:18000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const touch=await sendTouch(p)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.tap('#play')
      await p.tap('#lanePick')
      await p.tap('[data-position="'+lane+'"]')
      await p.tap('#applyLane')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const {openingGuide}=await import('./lanes.js')
        Match.prototype.tick=function(){
          if(window.g)return
          const g=window.g=this
          g.wave=Infinity;g.bot=g.defend=()=>{}
          window.step=(n=1)=>{while(n-->0)tick.call(g,1/30)}
          step()
          const guide=openingGuide(g)
          window.goals=guide.stops.map(i=>guide.points[i])
        }
      })
      await p.tap('.confirm button')
      await p.waitForFunction(()=>!!window.goals)
      const walk=p.locator('#openingWalk'),stop=p.locator('#routeStop')
      const point=async el=>{
        const b=await el.boundingBox()
        return {x:b.x+b.width/2,y:b.y+b.height/2,id:1}
      }
      await walk.waitFor()
      assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
      assert.equal(await walk.locator('strong').textContent(),name)
      assert.ok(await walk.evaluate(b=>{
        const r=b.getBoundingClientRect()
        return r.width>=44&&r.height>=44&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
          b.scrollWidth<=b.clientWidth+1&&b.scrollHeight<=b.clientHeight+1&&
          document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b&&
          [...document.querySelectorAll('#stick,#quick,#quickAlt,#shop,#mini,#combat button,#recall,#common,#recovery')].every(el=>{
            const a=el.getBoundingClientRect()
            return !a.width||!a.height||a.left>=r.right||a.right<=r.left||a.top>=r.bottom||a.bottom<=r.top
          })
      }))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/walk-'+(webgl?'3d-':'')+width+'.png'})
      const at=await point(walk)
      await touch('touchStart',at)
      await touch('touchCancel')
      assert.ok(await p.evaluate(()=>!g.input.order))
      await touch('touchStart',at)
      await touch('touchMove',{...at,x:at.x+23})
      await touch('touchEnd')
      assert.ok(await p.evaluate(()=>!g.input.order))
      // A new order, Recall or a second thumb steering supersedes a
      // held Walk button. Neither the lift nor its click may override it.
      await touch('touchStart',at)
      await p.evaluate(()=>{g.order({x:34,y:55});window.newRoute=g.input.order})
      await stop.waitFor()
      await touch('touchEnd')
      assert.ok(await p.evaluate(()=>newRoute&&g.input.order===newRoute))
      await stop.tap()
      await walk.waitFor()
      await p.evaluate(()=>g.player.recall=g.time+5)
      await walk.waitFor({state:'hidden'})
      await p.evaluate(()=>g.player.recall=0)
      await walk.waitFor()
      const thumb={...await point(p.locator('#stick')),id:2}
      await touch('touchStart',at)
      await touch('touchStart',at,thumb)
      await touch('touchMove',at,{...thumb,x:thumb.x+26})
      await walk.waitFor({state:'hidden'})
      await touch('touchEnd',at)
      await touch('touchEnd')
      await walk.waitFor()
      assert.ok(await p.evaluate(()=>!g.input.order))
      const eta=await walk.locator('time').textContent()
      await walk.tap()
      await stop.waitFor()
      assert.ok(!await walk.isVisible())
      assert.equal(await stop.locator('time').textContent(),eta)
      assert.ok(await p.evaluate(()=>{
        const o=g.input.order
        return JSON.stringify([o,...o.queue].map(s=>s.goal))===JSON.stringify(goals)&&
          [o,...o.queue].every(s=>!s.attackMove)
      }))
      await p.evaluate(()=>step(65))
      await stop.tap()
      await walk.waitFor()
      assert.notEqual(await walk.locator('time').textContent(),eta)
      await walk.tap()
      await stop.waitFor()
      const arrival=await p.evaluate(()=>{
        while(g.input.order&&g.time<29)step()
        const end=goals.at(-1)
        return {at:g.time,remaining:Math.hypot(g.player.x-end.x,g.player.y-end.y)}
      })
      assert.ok(arrival.remaining<.1)
      assert.ok(Math.abs(arrival.at-Number(eta.slice(1,-1)))<=1.1,JSON.stringify({arrival,eta}))
      await stop.waitFor({state:'hidden'})
      assert.ok(!await walk.isVisible())
      assert.deepEqual(errors,[])
      console.log(width,height,lane,eta,arrival.at,'passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
