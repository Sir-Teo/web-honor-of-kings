const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1136,640],[740,320],[320,568]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true})
      page.setDefaultTimeout(9000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const tap=s=>page.tap(s)
      const save=name=>page.evaluate(k=>JSON.parse(localStorage.getItem('hok.preferences'))[k],name)
      const movement='[name=cameraMovement]',shift='[name=cameraShift]',dynamic='[name=dynamicSensitivity]'
      const mode=value=>page.selectOption(movement,value)
      const layout=()=>tap('[aria-controls=optionsLayout]')
      const capture=name=>process.env.CAPTURE&&page.screenshot({path:'.work/camera-'+name+'-'+width+'.png'})
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await tap('#settings')
      await layout()
      assert.equal(await page.inputValue(movement),'swipe')
      await tap(shift)
      await tap(dynamic)
      await mode('wheel')
      await tap('.cameraPrompt button:first-of-type')
      assert.equal(await page.inputValue(movement),'swipe')
      assert.ok(await page.isChecked(shift)&&await page.isChecked(dynamic))
      await page.locator(shift).evaluate(e=>e.scrollIntoView({block:'center'}))
      await capture('settings')
      assert.ok(await page.locator('#optionsLayout').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
      await tap('form.settings .gold')
      await page.reload()
      await tap('#play')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=48
          Object.assign(this.player,{x:50,y:50,ranks:[1,1,1]})
        }
      })
      await tap('.confirm button')
      await page.waitForFunction(()=>window.game?.audioView?.x===50)
      const eye=page.locator('#cameraShift')
      await eye.waitFor()
      const center=async(selector,id)=>{
        const r=await page.locator(selector).boundingBox()
        return {x:r.x+r.width/2,y:r.y+r.height/2,id}
      }
      const first=await center('#cameraShift',1)
      if(width===1136){
        assert.equal(first.x,width-275)
        assert.equal(first.y,138)
        assert.equal((await eye.locator('img').boundingBox()).width,48)
      }
      assert.ok(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id==='cameraShift',first))
      const chromium=browser.browserType().name()==='chromium'
      const client=chromium&&await page.context().newCDPSession(page)
      const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
      const resize=async h=>{
        await page.setViewportSize({width,height:h})
        await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      }
      const checkHeld=async selectors=>{
        const bounds=()=>page.evaluate(selectors=>selectors.map(selector=>{
          const {x,y,width,height}=document.querySelector(selector).getBoundingClientRect()
          return [x,y,width,height]
        }),selectors)
        const before=await bounds()
        await resize(height+64)
        const after=await bounds()
        for(const [i,rect] of after.entries())for(const [j,n] of rect.entries())
          assert.ok(Math.abs(n-before[i][j])<.1,selectors[i]+' moved during a camera drag '+before[i]+' to '+rect)
      }
      if(chromium){
        await touch('touchStart',first)
        await touch('touchMove',{...first,x:first.x+80,y:first.y-30})
        await page.waitForFunction(()=>game.audioView.x>53&&game.audioView.y<49)
        await capture('shift')
        await checkHeld(['#cameraShift','.cameraBase','#cameraShift img'])
        await touch('touchEnd')
        await page.waitForFunction(()=>!document.querySelector('#cameraShift.engaged'))
        await resize(height)
        const old=await page.evaluate(()=>game.input.cameraOffset)
        assert.ok(old.x>.8&&old.y<-.2)
        await touch('touchStart',first)
        await touch('touchMove',{...first,x:first.x-50})
        await touch('touchCancel')
        assert.deepEqual(await page.evaluate(()=>game.input.cameraOffset),old)
        // Cross the drag threshold and return almost to the center. Deliver
        // the same motion both as two moves and as a single browser batch.
        const near={...first,x:first.x+2}
        await touch('touchStart',first)
        await touch('touchMove',{...first,x:first.x+42})
        await page.waitForFunction(()=>game.input.cameraOffset?.x>.4&&game.input.cameraOffset.y===0)
        await touch('touchMove',near)
        await page.waitForFunction(()=>game.input.cameraOffset?.x<.05)
        const slight=await page.evaluate(()=>game.input.cameraOffset)
        assert.ok(slight.x>0&&slight.x<.05)
        await touch('touchCancel')
        assert.deepEqual(await page.evaluate(()=>game.input.cameraOffset),old)
        await touch('touchStart',first)
        await page.evaluate(()=>window.addEventListener('pointermove',e=>{
          const sample={pointerId:e.pointerId,type:e.type,clientX:e.clientX+40,clientY:e.clientY,timeStamp:e.timeStamp-5}
          Object.defineProperty(e,'getCoalescedEvents',{value:()=>[sample,e]})
        },{once:true,capture:true}))
        await touch('touchMove',near)
        await page.waitForFunction(()=>game.input.cameraOffset?.x<.05)
        assert.deepEqual(await page.evaluate(()=>game.input.cameraOffset),slight)
        const second={...first,id:2,x:first.x-10}
        await touch('touchStart',near,second)
        await touch('touchEnd',second)
        assert.ok(await page.isVisible('#cameraShift.engaged'))
        await touch('touchEnd')
        assert.deepEqual(await page.evaluate(()=>game.input.cameraOffset),slight)
        if(width===1136){
          // A tap inside the five-pixel threshold still centers the camera
          // when the browser rounds only the lift to a whole CSS pixel.
          await touch('touchStart',first)
          await touch('touchMove',{...first,x:first.x+4.75})
          await page.evaluate(()=>window.addEventListener('pointerup',e=>
            Object.defineProperty(e,'clientX',{value:Math.round(e.clientX)}),{once:true,capture:true}))
          await touch('touchEnd')
          assert.equal(await page.evaluate(()=>game.input.cameraOffset),null)
        }
        await tap('#cameraShift')
        await page.waitForFunction(()=>game.audioView.x===50&&game.audioView.y===(innerHeight>innerWidth?53:50))
      }
      await tap('#pause')
      await tap('.pauseMenu nav button:nth-child(3)')
      await layout()
      await mode('wheel')
      assert.equal(await save('cameraMovement'),'swipe')
      await tap('.cameraPrompt .gold')
      assert.equal(await save('cameraShift'),false)
      assert.equal(await save('dynamicSensitivity'),false)
      assert.equal(await save('cameraMovement'),'wheel')
      await tap('#resume')
      assert.ok(await eye.isHidden())
      if(chromium){
        const wheelCenter=async(w,h)=>{
          const box=await page.locator('#cameraArea').boundingBox()
          const scale=box.width/349
          const right=w>h?64*scale:.08*w,top=w>h?70*scale:.25*h
          assert.ok(Math.abs(w-box.x-box.width-right)<.1&&Math.abs(box.y-top)<.1,
            'Camera wheel placement at '+w+'×'+h+' '+JSON.stringify(box))
          return center('#cameraArea',2)
        }
        const home=await center('#stick',1)
        const axis=await wheelCenter(width,height)
        const move={...home,x:home.x+32}
        const step=x=>({...axis,x:axis.x+x})
        await touch('touchStart',home)
        await touch('touchStart',home,axis)
        await page.waitForSelector('#cameraWheel.engaged')
        await touch('touchMove',move,step(12))
        await page.waitForFunction(()=>game.input.move.x>.99)
        assert.equal(await page.evaluate(()=>!!game.input.camera),false)
        await touch('touchMove',move,step(60))
        await page.waitForFunction(()=>game.audioView.x>52)
        await capture('wheel')
        await checkHeld(['#cameraWheel','#cameraWheel img','#stick'])
        await touch('touchMove',move,step(4))
        await page.waitForSelector('#cameraWheel:not(.steering)')
        const x=await page.evaluate(()=>game.audioView.x)
        await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
        assert.equal(await page.evaluate(()=>game.audioView.x),x)
        await touch('touchCancel')
        await page.waitForFunction(()=>game.audioView.x===50&&!game.input.move.x)
        assert.ok(await page.isHidden('#cameraWheel'))
        await resize(height)
        assert.deepEqual(await center('#cameraArea',2),axis)
        assert.ok(await page.evaluate(()=>!game.input.attack&&!game.input.order))
        if(width<height){
          // Rotate during a pinned drag. A fresh touch uses the new anchors.
          await touch('touchStart',axis)
          await touch('touchMove',step(60))
          await page.waitForSelector('#cameraWheel.steering')
          await resize(height+48)
          await page.setViewportSize({width:height,height:width})
          await page.waitForFunction(()=>!game.input.camera&&!document.querySelector('#cameraWheel.engaged'))
          await touch('touchEnd')
          const rotated=await wheelCenter(height,width)
          await touch('touchStart',rotated)
          await touch('touchMove',{...rotated,x:rotated.x-60})
          await page.waitForFunction(()=>game.audioView.x<49)
          await touch('touchEnd')
          await resize(height)
          await wheelCenter(width,height)
        }
      }
      await tap('#pause')
      await tap('.pauseMenu nav button:nth-child(3)')
      await layout()
      await tap(shift)
      await tap('.cameraPrompt .gold')
      assert.equal(await save('cameraMovement'),'swipe')
      assert.equal(await save('cameraShift'),true)
      await tap('#resume')
      assert.ok(await eye.isVisible())
      assert.deepEqual(errors,[])
      await page.close()
      console.log(width,height,'camera settings, ownership and handoff OK')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
