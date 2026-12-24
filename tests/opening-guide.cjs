const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,role] of [[1280,720,'clash'],[844,390,'roam'],[390,844,'jungle']]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(12000)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.click('#play')
      await page.click('#lanePick')
      await page.click('[data-position="'+role+'"]')
      await page.click('#applyLane')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {openingGuide}=await import('./lanes.js')
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          window.guide=openingGuide(this)
        }
      })
      await page.click('.confirm button')
      await page.waitForFunction(()=>window.guide&&document.querySelector('#score time'))
      const order=()=>page.evaluate(()=>g.input.order||null)
      const expected=await page.evaluate(()=>guide.stops.map(i=>guide.points[i]))
      const marker=async selector=>{
        const b=await page.locator(selector).boundingBox()
        const p=await page.evaluate(()=>guide.points.at(-1))
        const coord=v=>Math.max(14/240,Math.min(226/240,v/100))
        return [b.x+b.width*coord(p.x),b.y+b.height*coord(p.y)]
      }
      const verify=async attack=>{
        const o=await order()
        assert.ok(o?.goal)
        const list=[o,...o.queue]
        assert.deepEqual(list.map(s=>s.goal),expected)
        assert.ok(list.every(s=>s.attackMove===attack))
      }
      await page.mouse.move(width/2,height/2)
      await page.waitForSelector('.battle.desktop')
      const point=await marker('#mini')
      await page.mouse.move(...point)
      await page.waitForFunction(()=>document.querySelector('#mini').title.includes('End'))
      if(width===1280){
        await page.waitForSelector('#openingHint:visible')
        await page.waitForFunction(()=>document.querySelector('#vitals strong').textContent)
      }
      if(process.env.CAPTURE)await page.screenshot({path:'.work/guide-'+width+'.jpg'})
      await page.mouse.click(...point,{button:'right'})
      await verify(false)
      await page.keyboard.press('x')
      assert.equal(await order(),null)
      await page.keyboard.press('End')
      await verify(false)
      if(width===1280)await page.waitForSelector('#cycleHint:visible')
      if(expected.length>1){
        await page.keyboard.press('Backspace')
        assert.equal((await order()).queue.length,expected.length-2)
      }
      await page.keyboard.press('x')
      await page.keyboard.press('m')
      const map='#signalMap canvas'
      await page.waitForSelector(map)
      const big=await marker(map)
      await page.keyboard.down('Control')
      await page.mouse.click(...big,{button:'right'})
      await page.keyboard.up('Control')
      await verify(true)
      assert.ok(!await page.isVisible(map))
      await page.keyboard.press('x')
      await page.keyboard.down('Shift')
      await page.mouse.click(...point,{button:'right'})
      await page.keyboard.up('Shift')
      assert.equal((await order()).queue.length,0)
      await page.keyboard.press('x')
      await page.evaluate(()=>{
        document.querySelector('#mini').addEventListener('pointerdown',()=>{
          window.panStart=g.input.camera&&{...g.input.camera}
        },{once:true})
      })
      await page.touchscreen.tap(...point)
      assert.equal(await order(),null)
      assert.ok(await page.evaluate(()=>panStart&&Number.isFinite(panStart.x+panStart.y)&&!g.input.camera))
      assert.ok(await page.isVisible('#stick'))
      await page.tap('#expandMap')
      await page.tap('[data-map-tab=route]')
      await page.tap('[data-route=attack]')
      await page.touchscreen.tap(...await marker(map))
      await verify(true)
      assert.equal(await page.evaluate(()=>!!g.call),false)
      await page.keyboard.press('x')
      await page.evaluate(()=>g.time=31)
      await page.keyboard.press('End')
      assert.equal(await order(),null)
      assert.deepEqual(errors,[])
      await page.close()
      console.log(width,role,'badge, End, both maps, attack-move, queue, touch and expiry OK')
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
