const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const record=require('./recorded-touch.cjs')

async function main(){
  const browser=await launchChrome({canvas:true})
  try{
    for(const [width,height,mode] of [[320,568,'press'],[740,320,'release']]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(18000)
      const touch=await sendTouch(page)
      const center=async(selector,id=1)=>{
        const {x,y,width,height}=await page.locator(selector).boundingBox()
        return {x:x+width/2,y:y+height/2,id}
      }
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.tap('#play')
      await page.tap('.roster button:has-text("Arthur")')
      // Keep the physical gesture clock running and advance match time on demand.
      await page.evaluate(async mode=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          const g=window.game=this,u=window.u=g.player
          g.time=30
          g.wave=Infinity
          g.bot=g.defend=()=>{}
          Object.assign(g.settings,{auto:true,holdSkillInfo:true,touchCast:mode,autoBuy:false})
          Object.assign(u,{x:50,y:50,level:4,ranks:[1,1,0],points:2,autoAt:36})
          window.step=n=>{while(n-->0)tick.call(g,1/30)}
        }
      },mode)
      await page.tap('.confirm button')
      await page.waitForSelector('.upgrade.s0')
      const panel=page.locator('#upgradePreview')
      const state=()=>page.evaluate(()=>[u.ranks,u.points,u.cd])
      const stick=await center('#stick'),right={...stick,x:stick.x+30},plus=await center('.upgrade.s0',2)
      await touch('touchStart',stick)
      await touch('touchMove',right)
      await touch('touchStart',right,plus)
      await panel.waitFor()
      assert.match(await panel.innerText(),/Valiant Charge.*2 points.*Rank 1.*cooldown.*damage.*Rank 2.*cooldown.*damage.*Auto-upgrade in 6s/s)
      assert.deepEqual(await panel.locator('.autoRanks span').allInnerTexts(),[
        'Whirling Strike · Rank 2','Might of Excalibur · Rank 1'
      ])
      assert.ok(await panel.evaluate(el=>{
        const box=el.getBoundingClientRect(),stick=document.querySelector('#stick').getBoundingClientRect()
        return el.scrollWidth<=el.clientWidth+1&&box.bottom<stick.top+stick.height*.3&&
          [...el.querySelectorAll('.autoRanks span')].every(row=>{
            const r=row.getBoundingClientRect()
            return r.left>=box.left&&r.right<=box.right&&r.height>0&&r.bottom<box.bottom
          })
      }),'Keep every planned upgrade legible above the movement thumb')
      assert.equal(await panel.locator('.rankShared').innerText(),'Both ranks · 300 ms to hit after Attack')
      assert.equal(await panel.locator('.rankValues span').count(),4)
      assert.equal(await page.getAttribute('.upgrade.s0','aria-describedby'),'upgradePreview')
      const box=await panel.boundingBox()
      assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height)
      await page.evaluate(()=>step(60))
      await page.waitForFunction(()=>document.querySelector('#upgradePreview').textContent.includes('Auto-upgrade in 4s'))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/upgrade-preview-'+width+'.png'})
      await touch('touchEnd',plus)
      await panel.waitFor({state:'hidden'})
      assert.equal(await page.evaluate(()=>game.input.move.x),1)
      assert.deepEqual(await state(),[[1,1,0],2,[0,0,0]])
      await touch('touchEnd')
      await page.tap('.upgrade.s0')
      assert.deepEqual(await state(),[[2,1,0],1,[0,0,0]])

      // An automatic upgrade can consume the last point during inspection.
      const ultimate=await center('.upgrade.s2')
      await touch('touchStart',ultimate)
      await panel.waitFor()
      assert.match(await panel.innerText(),/Not learned.*Rank 1.*max HP/s)
      assert.equal(await panel.locator('.autoRanks').innerText(),'Whirling Strike · Rank 2')
      assert.equal(await panel.locator('.firstRank').count(),1)
      assert.ok(await panel.evaluate(el=>{
        const box=el.getBoundingClientRect(),stick=document.querySelector('#stick').getBoundingClientRect()
        const caption=document.querySelector('#status>span').getBoundingClientRect()
        return box.bottom<stick.top+stick.height*.3&&el.scrollWidth<=el.clientWidth+1&&
          (box.bottom<=caption.top||box.right<=caption.left||box.left>=caption.right||!caption.width)
      }),'A first learn leaves the manual rank notice visible and clears the joystick')
      if(process.env.CAPTURE)await page.screenshot({path:'.work/upgrade-first-'+width+'.png'})
      await page.evaluate(()=>{u.autoAt=game.time+1/30;step(2)})
      await panel.waitFor({state:'hidden'})
      assert.deepEqual(await state(),[[2,2,0],0,[0,0,0]])
      await touch('touchEnd')

      await page.evaluate(()=>{
        game.settings.auto=false
        Object.assign(u,{level:5,points:1,ranks:[2,1,1]})
      })
      await page.waitForSelector('.upgrade.s0')
      await touch('touchStart',await center('.upgrade.s0'))
      await panel.waitFor()
      assert.doesNotMatch(await panel.innerText(),/Auto-upgrade/)
      assert.equal(await panel.locator('.autoRanks').count(),0)
      await touch('touchCancel')
      await panel.waitFor({state:'hidden'})
      // A delayed press and lift may both reach the handler before a paint.
      await record(page,1100)
      await page.tap('.upgrade.s0')
      assert.deepEqual(await state(),[[2,1,1],1,[0,0,0]])
      await page.evaluate(()=>{game.settings.holdSkillInfo=false})
      await record(page,1100)
      await page.tap('.upgrade.s0')
      assert.deepEqual(await state(),[[3,1,1],0,[0,0,0]])
      await page.evaluate(()=>{
        game.settings.holdSkillInfo=true
        Object.assign(u,{level:8,points:1,ranks:[3,3,1]})
      })
      await page.waitForSelector('.upgrade.s2')
      await touch('touchStart',await center('.upgrade.s2'))
      await panel.waitFor()
      assert.match(await panel.innerText(),/16% max HP.*85 per burn.*20% max HP.*105 per burn/s)
      assert.equal(await panel.locator('.rankShared').innerText(),'Both ranks · 350 ms to hit · Up to 5 burns at 0.9s intervals')
      const [a,b]=await panel.locator('.rankValues div').evaluateAll(cols=>cols.map(c=>
        Array.from(c.children,e=>Math.round(e.getBoundingClientRect().top))))
      assert.deepEqual(a,b)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/arthur-upgrade-'+width+'.png'})
      await touch('touchEnd')
      assert.deepEqual(await state(),[[3,3,1],1,[0,0,0]])
      // A pause stops rendering, so cleanup cannot wait until the next frame.
      await page.evaluate(()=>{u.points=1;u.level=8})
      await page.waitForSelector('.upgrade.s1')
      await touch('touchStart',await center('.upgrade.s1'))
      await panel.waitFor()
      await page.evaluate(()=>document.querySelector('#pause').click())
      await page.waitForSelector('#resume')
      assert.ok(await panel.isHidden())
      await touch('touchEnd')
      assert.deepEqual(errors,[])
      console.log(width,height,mode,'rank comparison, steering, timer, cancellation and opt-out passed')
      await page.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
