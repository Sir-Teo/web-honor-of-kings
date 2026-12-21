const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[800,450]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true})
      page.setDefaultTimeout(6500)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.click('#play')
      await page.click('.roster button:has-text("Angela")')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!window.game){
            window.game=this
            this.bot=()=>{}
            this.wave=Infinity
          }
          tick.call(this,dt)
        }
      })
      await page.click('.confirm button')
      await page.waitForFunction(()=>window.game?.time>0)
      const right=async(selector,x,y)=>{
        const b=await page.locator(selector).boundingBox()
        await page.mouse.click(b.x+b.width*x,b.y+b.height*y,{button:'right'})
      }
      const order=()=>page.evaluate(()=>game.input.order??null)
      const map='#signalMap canvas'
      await page.mouse.move(width/2,height/2)
      await page.keyboard.down('q')
      await page.waitForFunction(()=>game.input.preview)
      await right('#mini',.5,.5)
      await page.keyboard.up('q')
      assert.equal(await order(),null)
      await right('#mini',.5,.5)
      const first=(await order()).goal
      assert.ok(Math.hypot(first.x-50,first.y-50)<1)
      assert.equal(await page.evaluate(()=>game.input.camera??null),null)
      await page.keyboard.press('m')
      await page.waitForSelector(map)
      await page.keyboard.down('Shift')
      await page.keyboard.down('Control')
      await right(map,.88,.86)
      await page.keyboard.up('Control')
      await right(map,.88,.15)
      await page.keyboard.up('Shift')
      const route=await order()
      assert.deepEqual(route.goal,first)
      assert.equal(route.attackMove,false)
      assert.deepEqual(route.queue.map(s=>s.attackMove),[true,false])
      await page.waitForFunction(()=>document.querySelector('#routeHint').innerText.includes('2 queued'))
      await page.keyboard.down('Backspace')
      await page.keyboard.down('Backspace')
      await page.keyboard.up('Backspace')
      await page.waitForFunction(()=>document.querySelector('#routeHint').innerText.includes('1 queued'))
      assert.deepEqual((await order()).queue,[route.queue[0]])
      assert.deepEqual((await order()).goal,first)
      await page.keyboard.down('Shift')
      await right(map,.88,.15)
      await page.keyboard.up('Shift')
      assert.ok(await page.isVisible(map))
      assert.ok(!await page.evaluate(()=>game.call?.type))
      await page.waitForFunction(()=>game.player.x>14)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/walk-'+width+'.jpg'})
      await page.keyboard.press('Escape')
      await page.keyboard.down('Shift')
      await page.keyboard.down('Control')
      await right('#mini',.45,.45)
      await right('#overlay',.56,.4)
      await page.keyboard.up('Shift')
      await page.keyboard.up('Control')
      assert.deepEqual((await order()).queue.map(s=>s.attackMove),[true,false,true,true])
      for(let i=0;i<5;i++)await page.keyboard.press('Backspace')
      const active=await order()
      assert.deepEqual(active.goal,first)
      assert.deepEqual(active.queue,[])
      assert.equal(active.attackMove,false)
      await page.keyboard.press('m')
      await right(map,.14,.15)
      assert.ok(!await page.isVisible(map))
      assert.equal((await order()).queue.length,0)
      await page.keyboard.press('m')
      await page.waitForSelector(map)
      await page.keyboard.press('x')
      assert.ok(!await page.isVisible(map))
      assert.equal(await order(),null)
      // Pick real integer screen pixels just inside a sloped bank. Their
      // world positions vary with the viewport and the size of each map.
      async function bank(selector,y0){
        const click=await page.locator(selector).evaluate(async(el,y0)=>{
          const {open,nearGround}=await import('./nav.js')
          const b=el.getBoundingClientRect()
          for(let y=Math.ceil(b.y+b.height*y0);y<b.bottom;y++){
            for(let x=Math.ceil(b.x+b.width*.08);x<b.x+b.width*.42;x++){
              const wx=(x-b.x)*100/b.width,wy=(y-b.y)*100/b.height
              const goal=nearGround(wx,wy,.48)
              if(goal&&!open(wx,wy))return {x,y,goal}
            }
          }
        },y0)
        assert.ok(click)
        await page.mouse.click(click.x,click.y,{button:'right'})
        return click.goal
      }
      const a=await bank('#mini',.29)
      assert.deepEqual((await order()).goal,a)
      await page.keyboard.press('m')
      await page.waitForSelector(map)
      await page.keyboard.down('Shift')
      await page.keyboard.down('Control')
      const b=await bank(map,.57)
      await page.keyboard.up('Control')
      await page.keyboard.up('Shift')
      const [stop]=(await order()).queue
      assert.deepEqual(stop.goal,b)
      assert.equal(stop.attackMove,true)
      assert.deepEqual(stop.path[0],b)
      await page.keyboard.press('x')
      await page.tap('#mini')
      assert.equal(await order(),null)
      assert.ok(await page.isVisible('#stick'))
      assert.deepEqual(errors,[])
      console.log(width,'field and map routes, aim cancellation, touch handoff passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
