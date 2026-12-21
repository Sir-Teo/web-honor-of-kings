const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  const webkit=browser.browserType().name()==='webkit'
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[800,450,false],[844,390,true],[320,568,true],[568,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(9000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const tap=s=>hasTouch?p.tap(s):p.click(s)
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/effects-'+name+width+'.jpg'})
      }
      const center=async(selector,id=1)=>{
        const {x,y,width,height}=await p.locator(selector).boundingBox()
        return {id,x:x+width/2,y:y+height/2}
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await tap('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=125
          window.hero=Object.assign(this.player,{x:50,y:50,azure:127,crimson:165,captivated:128,
            stacksMagic:2,resistPerStack:42})
        }
      })
      await tap('.confirm button')
      await p.waitForSelector('#buffs .azure')
      const first=await center('#buffs .azure',2)
      const next=await center('#buffs .crimson',2)
      const panel=p.locator('#effectInfo')
      const expect=async name=>{
        await p.waitForFunction(name=>{
          const el=document.querySelector('#effectInfo')
          return !el.hidden&&el.innerText.includes(name)&&el.querySelector('img').naturalWidth
        },name)
        if(name==='Azure Golem')assert.match(await panel.innerText(),/Effective bonus .*40% cap/)
        const box=await panel.boundingBox()
        assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+.1&&box.y+box.height<=height,JSON.stringify(box))
      }
      if(!hasTouch){
        await p.mouse.move(first.x,first.y)
        await expect('Azure Golem')
        await capture('hover')
        await p.mouse.move(width*.55,height*.5)
        await panel.waitFor({state:'hidden'})
        await p.keyboard.press('F3')
        await expect('Azure Golem')
        await p.evaluate(()=>game.time=127)
        await expect('Ended')
        await p.keyboard.press('ArrowRight')
        await expect('Crimson Golem')
        await p.keyboard.press('ArrowRight')
        await expect('Daji')
        await expect('2/3 · −84 magic defense')
        await p.evaluate(()=>hero.stacksMagic=3)
        await expect('3/3 · −126 magic defense')
        await p.evaluate(()=>hero.stacksMagic=2)
        await expect('2/3 · −84 magic defense')
        await capture('negative')
        await p.keyboard.press('Escape')
        await panel.waitFor({state:'hidden'})
        assert.ok(!await p.evaluate(()=>document.querySelector('dialog').open))
        assert.ok(await p.evaluate(()=>!game.input.move.x&&!game.input.order))
      }else if(!webkit){
        const cdp=await p.context().newCDPSession(p)
        const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        const stick=await center('#stick'),held={...stick,x:stick.x+27}
        await touch('touchStart',stick)
        await touch('touchMove',held)
        await p.waitForFunction(()=>game.input.move.x>.5)
        await touch('touchStart',held,first)
        await expect('Azure Golem')
        await p.evaluate(()=>game.time=127)
        await expect('Ended')
        assert.deepEqual(await center('#buffs .crimson',2),next)
        await touch('touchMove',held,next)
        await expect('Crimson Golem')
        await capture('slide')
        await touch('touchEnd',next)
        await panel.waitFor({state:'hidden'})
        assert.ok(await p.evaluate(()=>game.input.move.x>.5))
        await touch('touchEnd')
        const skill=await center('.spell.s1')
        const aim={...skill,x:skill.x-32}
        await touch('touchStart',skill)
        await touch('touchMove',aim)
        await p.waitForSelector('#skillWheel')
        const preview=await p.evaluate(()=>game.input.preview)
        assert.ok(preview)
        const effect=await center('#buffs .crimson',2)
        await touch('touchStart',aim,effect)
        await expect('Crimson Golem')
        await touch('touchEnd',effect)
        await panel.waitFor({state:'hidden'})
        assert.deepEqual(await p.evaluate(()=>game.input.preview),preview)
        await touch('touchCancel')
        await p.waitForSelector('#skillWheel',{state:'hidden'})
        assert.ok(await p.evaluate(()=>!game.input.preview&&!hero.cd[1]))
      }else{
        await tap('#buffs .azure')
        await panel.waitFor({state:'hidden'})
        await p.evaluate(()=>game.time=127)
      }
      await p.waitForSelector('#buffs .azure',{state:'detached'})
      await capture('pair')
      await tap('#pause')
      await tap('.pauseMenu nav button:nth-child(2)')
      const row=p.locator('.pauseMenu dl>div').filter({hasText:'Captivate'})
      await row.scrollIntoViewIfNeeded()
      assert.equal(await row.locator('dd').innerText(),'2/3 · −84 magic defense · 1s')
      assert.ok(await row.evaluate(el=>el.scrollWidth<=el.clientWidth))
      await capture('stats')
      await tap('#resume')
      await p.evaluate(()=>Object.assign(hero,{dewUntil:130,sharedDewUntil:129,recoverUntil:131,guardUntil:129,
        wounded:128,imperil:130,reign:152,primalUntil:180,stormUntil:145,smiteSpeed:129,scarSlow:128}))
      await p.waitForSelector('[data-effect=more]')
      await p.waitForFunction(()=>new Set([...document.querySelectorAll('#buffs span')].map(el=>el.offsetTop)).size===1)
      const count=await p.locator('#buffs [data-effect]').count()
      assert.ok(count<=11&&count>1)
      if(width===1280)assert.equal(count,11)
      await capture('full')
      if(width===320){
        const calls=await p.locator('#directSignals').boundingBox()
        const next=await p.locator('#buffs [data-effect=more]').boundingBox()
        assert.ok(next.x+next.width<=calls.x,'The effects pager must clear the signal buttons')
      }
      assert.ok(await p.evaluate(()=>[...document.querySelectorAll('#buffs [data-effect]')].every(el=>{
        const box=el.getBoundingClientRect()
        return box.left>=0&&box.right<=innerWidth&&box.top>=0&&box.bottom<innerHeight&&
          document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)?.closest('[data-effect]')===el
      })))
      const seen=new Set()
      for(let i=0;i<12;i++){
        const keys=await p.locator('#buffs [data-effect]').evaluateAll(all=>all.map(el=>el.dataset.effect))
        if(seen.has(keys[0]))break
        for(const key of keys)if(key!=='more')seen.add(key)
        await tap('[data-effect=more]')
      }
      assert.deepEqual(seen,new Set(['crimson','captivated','dewUntil','sharedDewUntil','recoverUntil','guardUntil',
        'wounded','imperil','reign','primalUntil','stormUntil','smiteSpeed','scarSlow']))
      if(width===320){
        await p.setViewportSize({width:700,height:320})
        await p.waitForFunction(()=>document.querySelectorAll('#buffs [data-effect]').length>5)
        await tap('[data-effect=more]')
        await p.setViewportSize({width,height})
        await p.waitForFunction(()=>document.querySelectorAll('#buffs [data-effect]').length<=4)
      }
      await p.evaluate(()=>game.time=200)
      await p.waitForSelector('#buffs [data-effect]',{state:'detached'})
      await p.evaluate(()=>Object.assign(hero,{imperil:203,imperilItem:1331}))
      await p.waitForSelector('#buffs [data-effect=imperil]')
      await p.keyboard.press('F3')
      await expect('Blazing Cape')
      await expect('65% of normal')
      await p.evaluate(()=>Object.assign(hero,{imperilItem:12211,wounded:201}))
      await expect('Venomous Staff')
      await expect('50% of normal')
      assert.match(await panel.locator('img').getAttribute('src'),/12211\.png/)
      await capture('imperil')
      await p.evaluate(()=>game.time=202)
      await expect('65% of normal')
      await p.keyboard.press('Escape')
      await p.evaluate(()=>game.time=204)
      await p.waitForSelector('#buffs [data-effect]',{state:'detached'})
      if(!hasTouch){
        await p.keyboard.press('F3')
        await p.waitForFunction(()=>document.querySelector('#effectInfo').innerText.includes('No active effects'))
        await p.evaluate(()=>hero.azure=270)
        await expect('Azure Golem')
        await p.keyboard.press('F3')
        await panel.waitFor({state:'hidden'})
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'effects, expiry, overflow and controls OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
