const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[390,844,true],[740,320,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(10000)
      const press=s=>hasTouch?page.tap(s):page.click(s)
      if(width===390)await page.emulateMedia({reducedMotion:'reduce'})
      await page.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'window.world=scene;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('#commonPick')
      await press('[data-common="smite"]')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const {transmitting}=await (await fetch('./assets/status.json')).json()
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        proto.drawImage=function(image,...args){
          if(image.src?.endsWith('/status.png')&&transmitting.every((v,i)=>args[i]===v))window.badge=true
          if(this.canvas.id==='mini'&&image.src?.endsWith('/map-hp-blue.png')&&args[6]>=32){
            const [x,y,w,h]=args.slice(-4)
            window.arrival=[(x+w/2)/2.4,(y+h/2)/2.4]
          }
          return draw.call(this,image,...args)
        }
        window.showing=name=>world.children.some(m=>m.name===name&&m.visible)
        Match.prototype.tick=function(dt){
          // The scoreboard and destination picker are live. Keep the test
          // portal available while inspecting them on slow software WebGL.
          if(this.portal.owner&&!this.portal.channel&&this.time>=this.sprite.deadUntil-10)return
          if(window.hold&&this.portal.channel&&this.portal.channel.end-this.time<2.4)return
          // Several ticks can run between paints. Hold the arrival long
          // enough to inspect both the world ring and the minimap together.
          if(window.watchArrival&&this.player.portalUsedAt!=null&&this.time>=this.player.portalUsedAt+.1)return
          if(!this.time){
            window.game=this
            this.time=60
            this.bot=()=>{}
            this.wave=Infinity
            Object.assign(this.player,this.sprite.spawn,{y:this.sprite.spawn.y+2})
            tick.call(this,dt)
            this.sprite.hp=1400
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await page.waitForSelector('#score b')
      if(hasTouch)await press('#common')
      else await page.keyboard.press('g')
      await page.waitForSelector('#portal')
      await press('#score')
      await press('[data-panel="2"]')
      assert.match(await page.textContent('.river-report'),/Portal open/)
      assert.match(await page.textContent('.river-report'),/Fire Falcon/)
      await press('#resume')
      if(hasTouch)await press('#portal')
      else await page.keyboard.press('p')
      await page.waitForSelector('#portalMap canvas')
      await page.waitForTimeout(180)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/map'+width+'.jpg'})
      const box=await page.locator('#portalMap canvas').boundingBox()
      const tower=await page.evaluate(()=>{
        const {x,y}=game.defenses.find(v=>v.team===0&&v.lane===2&&v.tier===2)
        return {x,y}
      })
      const x=box.x+box.width*tower.x/100,y=box.y+box.height*tower.y/100
      const select=()=>hasTouch?page.touchscreen.tap(x,y):page.mouse.click(x,y)
      await page.evaluate(()=>window.hold=true)
      await select()
      await page.waitForFunction(()=>game.portal.channel?.end-game.time<2.4&&window.badge&&
        showing('ms_CPgt_yym_001')&&showing('ms_circle_CPmj_WF_hys_020'))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/channel-'+width+'.jpg'})
      await page.evaluate(point=>game.input.camera=point,tower)
      await page.waitForFunction(()=>showing('raylang_yuanpan_001'))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/dest-'+width+'.jpg'})
      await page.evaluate(()=>game.input.camera=null)
      if(hasTouch)await press('#portal')
      else await page.keyboard.press('Escape')
      await page.waitForFunction(()=>!game.portal.channel&&!showing('ms_CPgt_yym_001')&&!showing('raylang_yuanpan_001'))
      await page.evaluate(()=>{window.hold=false;window.watchArrival=true})
      await press('#portal')
      await page.waitForSelector('#portalMap canvas')
      await select()
      await page.waitForFunction(()=>game.portal.channel?.v.kind==='tower')
      await page.waitForFunction(()=>game.portal.ready>game.time&&window.arrival&&
        showing('raylang_yuanpan_001')&&!showing('ms_CPgt_yym_001'))
      await page.evaluate(()=>window.watchArrival=false)
      await page.waitForFunction(()=>!showing('raylang_yuanpan_001'))
      assert.deepEqual(await page.evaluate(()=>[game.player.x,game.player.y]),[tower.x,tower.y])
      const [ax,ay]=await page.evaluate(()=>window.arrival)
      assert.ok(Math.hypot(ax-tower.x,ay-tower.y)<.01,'allied arrival ring at the landing point')
      assert.deepEqual(errors,[])
      console.log(width,height,'Smite, portal map and allied tower arrival OK')
      await page.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
