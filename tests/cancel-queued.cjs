const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function main(){
  const browser=await launchChrome({canvas:true})
  try{
    for(const [width,height,touch] of [[320,568,true],[740,320,true],[1280,720,false]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(18000)
      const send=await sendTouch(page)
      const tap=s=>touch?page.tap(s):page.click(s)
      const center=async(s,id=1)=>{
        const box=await page.locator(s).boundingBox()
        assert.ok(box,s)
        return {x:box.x+box.width/2,y:box.y+box.height/2,id}
      }
      // Move the physical input clock independently from the last painted frame.
      await page.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.draw){
            ${require('./virtual-input.cjs')}
            window.g=g
            window.u=p
            g.bot=g.defend=()=>{}
            g.time=30
            g.wave=Infinity
            g.settings.autoBuy=g.settings.autoAttack=false
            g.settings.skillLabels=true
            Object.assign(p,{x:50,y:50,level:4,ranks:[1,1,1]})
            window.draw=n=>{frame(last+n*1000/tickRate);window.at=0}
            window.arm=(i=0,n=3)=>{
              draw(7)
              Object.assign(p,{x:50,y:50,cd:[0,0,0],mana:p.maxMana,ranks:[1,1,1],level:4,
                stun:(Math.round(g.time*tickRate)+n)/tickRate})
              Object.assign(g.heroes[5],{x:35,y:50,revealed:100})
              if(!requestSkill(g,i,{x:-1,y:0,fraction:1}))throw Error('Could not queue skill')
              draw(0)
            }
          }`)
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await tap('#play')
      await tap('.roster button:has-text("Daji")')
      await tap('.confirm button')
      await page.waitForFunction(()=>!!window.arm)
      const cancel='#cancelQueued'
      const at=n=>page.evaluate(n=>window.at=n,n)
      const draw=n=>page.evaluate(n=>draw(n),n)
      if(touch){
        await page.evaluate(()=>arm(1,12))
        const b=await page.locator(cancel).boundingBox()
        assert.ok(b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=width&&b.y+b.height<=height,JSON.stringify(b))
        assert.match(await page.getAttribute(cancel,'aria-label'),/Cancel queued Strike a Pose/)
        const point=await center(cancel)
        await send('touchStart',point)
        await page.evaluate(()=>{u.ranks[1]++;draw(0)})
        await draw(6)
        await draw(7)
        assert.ok(await page.evaluate(()=>g.input.order?.skill===1))
        const queued=page.locator('.spell.s1[data-queued]')
        assert.equal(await queued.locator('span').textContent(),'Queued')
        assert.equal(await queued.locator('.skillUpgrade').count(),1)
        assert.equal(await queued.locator('.skillUpgrade:visible,.skillLabel:visible').count(),0)
        if(process.env.CAPTURE){
          await page.evaluate(async()=>{
            await document.fonts.ready
            await Promise.all([...document.images].filter(img=>img.src&&!img.complete).map(img=>img.decode()))
            draw(1)
          })
          await page.screenshot({path:'.work/cancel-queued-'+width+'.png'})
        }
        await send('touchEnd')
        assert.ok(await page.evaluate(()=>!g.input.order&&!u.cd[1]&&!g.input.attack))
        await draw(1)
        assert.ok(await page.isHidden(cancel))
        // A swipe or a replacement under the same thumb cannot drop a new order.
        await page.evaluate(()=>arm(0,15))
        await send('touchStart',point)
        await send('touchMove',{...point,x:point.x-27})
        await send('touchMove',point)
        await send('touchEnd')
        assert.ok(await page.evaluate(()=>g.input.bufferedSkill?.i===0))
        await send('touchStart',point)
        await page.evaluate(()=>arm(0,15))
        await send('touchEnd')
        assert.ok(await page.evaluate(()=>g.input.bufferedSkill?.i===0))
        // A second finger can cancel without stopping the steering finger.
        const stick=await center('#stick'),right={...stick,x:stick.x+30}
        await send('touchStart',stick)
        await send('touchMove',right)
        await send('touchStart',right,{...point,id:2})
        await send('touchEnd',{...point,id:2})
        assert.ok(await page.evaluate(()=>g.input.move.x>0&&!g.input.bufferedSkill&&!g.input.attack))
        await send('touchEnd')
        await draw(7)
      }
      for(const method of touch?['tap','attack']:['Escape','right','Space']){
        for(const tick of [2,3,4]){
          await page.evaluate(()=>arm())
          assert.equal(await page.isVisible(cancel),touch)
          if(method==='tap'){
            await send('touchStart',await center(cancel))
            await at(tick)
            await send('touchEnd')
          }else{
            await at(tick)
            if(method==='attack')await tap('#attack')
            else if(method==='right')await page.mouse.click(750,345,{button:'right'})
            else await page.keyboard.press(method)
          }
          await draw(6)
          assert.ok(await page.evaluate(()=>!g.input.bufferedSkill&&!g.input.order))
          assert.equal(await page.evaluate(()=>u.cd[0]>g.time),tick>=3,method+' at tick '+tick)
          assert.ok(await page.isHidden(cancel))
          assert.ok(await page.isHidden('.pauseMenu'))
        }
      }
      if(touch){
        // Return the shared slot to the normal drag-to-cancel wheel.
        await page.evaluate(()=>{g.settings.edgeCancel=false;u.cd[0]=0;u.stun=0;draw(1)})
        const start=await center('.spell.s0')
        await send('touchStart',start)
        await send('touchMove',{...start,x:start.x-35})
        assert.ok(await page.isVisible('#cancelCast .wheelCancel'))
        assert.ok(await page.isHidden(cancel))
        await send('touchMove',await center('#cancelCast'))
        await send('touchEnd')
        await draw(2)
        assert.ok(await page.evaluate(()=>!u.cd[0]&&!g.input.bufferedSkill))
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'queue cancellation and cast deadlines passed')
      await page.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
