const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=process.env.CANVAS==='1'?await launch.launchChrome({canvas:true}):await launch()
  try{
    const layouts=[[1280,720,false,'standard']]
    if(process.env.WEBKIT!=='1')layouts.push([740,320,true,'high'],[320,568,true,'eco'])
    for(const [width,height,hasTouch,quality] of layouts){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(10000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const tap=s=>hasTouch?p.tap(s):p.click(s)
      const scope='[name=wheelHero]',mode='[name=heroAuto]'
      const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences'))?.autoByHero)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await tap('#settings')
      await p.selectOption('[name=quality]',quality)
      await tap('form.settings .gold')
      await tap('#settings')
      await p.selectOption(scope,'166')
      await p.selectOption(mode,'off')
      await tap('form.settings > [type=button]')
      await tap('#settings')
      await p.selectOption(scope,'166')
      assert.equal(await p.inputValue(mode),'inherit')
      await p.selectOption(mode,'off')
      await p.selectOption(scope,'538')
      await p.selectOption(mode,'on')
      await tap('form.settings .gold')
      await p.reload()
      assert.deepEqual(await saved(),{166:false,538:true})
      await tap('#play')
      await tap('.roster button:has-text("Arthur")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.wave=Infinity
          this.bot=this.defend=()=>{}
          this.settings.autoAttack=false
          window.u=this.player
          this.time=20
          Object.assign(u,{level:2,points:1,ranks:[0,1,0],autoAt:10})
          window.advance=steps=>{for(let i=0;i<steps;i++)tick.call(g,1/30)}
        }
      })
      await tap('.confirm button')
      const plus='.upgrade.s0.suggested',skill='.spell.s0'
      await p.waitForSelector(plus)
      await p.evaluate(()=>advance(4))
      assert.equal(await p.getAttribute(plus,'data-seconds'),null)
      assert.equal(await p.evaluate(()=>u.points),1)
      await tap('#pause')
      await tap('.pauseMenu nav button:nth-child(3)')
      assert.equal(await p.inputValue(scope),'166')
      assert.equal(await p.inputValue(mode),'off')
      assert.match(await p.innerText('.autoScope'),/Arthur.*Off/)
      assert.match(await p.getAttribute(mode,'aria-label'),/Arthur/)
      await tap('[name=auto]')
      assert.equal(await p.textContent(mode+' option:first-child'),'Use global (Off)')
      await p.selectOption(mode,'inherit')
      assert.deepEqual(await saved(),{538:true})
      assert.match(await p.innerText('.autoScope'),/override this default/)
      assert.equal(await p.evaluate(()=>u.autoAt),10)
      await tap('[name=auto]')
      if(process.env.CAPTURE){
        await p.locator(mode).scrollIntoViewIfNeeded()
        await p.screenshot({path:'.work/learn-settings-'+width+'.jpg'})
      }
      assert.equal(await p.evaluate(()=>u.autoAt-g.time),6)
      await p.selectOption(scope,'538')
      await p.selectOption(mode,'off')
      assert.equal(await p.evaluate(()=>u.autoAt-g.time),6)
      await tap('#resume')
      await p.waitForSelector(plus+'[data-seconds="6s"]')
      await p.evaluate(()=>advance(90))
      await p.waitForSelector(plus+'[data-seconds="3s"]')
      const ring=p.locator(plus+' .learnCountdown'),pulse=p.locator(plus+' .learnPulse')
      const remaining=()=>ring.evaluate(el=>parseFloat(el.style.getPropertyValue('--remaining')))
      assert.ok(Math.abs(await remaining()-.5)<.01)
      await p.waitForFunction(()=>Number(document.querySelector('.upgrade.suggested .learnPulse').style.opacity)>.45)
      const details=p.locator(plus+' .learnDetails')
      assert.equal(await p.evaluate(()=>g.settings.quality),quality)
      if(quality==='eco')assert.equal(await details.count(),0)
      else{
        await p.waitForFunction(high=>{
          const canvas=document.querySelector('.upgrade.suggested .learnDetails')
          if(!canvas)return false
          const {width:w,height:h}=canvas
          const pixels=canvas.getContext('2d').getImageData(0,0,w,h).data
          let visible=0
          for(let i=3;i<pixels.length;i+=4)if(pixels[i]>8)visible++
          return high?visible>1000:visible>0&&visible<1000
        },quality==='high')
        assert.equal(await details.evaluate(el=>getComputedStyle(el).pointerEvents),'none')
      }
      assert.match(await p.getAttribute(plus,'aria-description'),/3 seconds/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/learn-mid-'+width+'.jpg'})
      await p.emulateMedia({reducedMotion:'reduce'})
      await pulse.waitFor({state:'hidden'})
      await details.waitFor({state:'detached'})
      await ring.waitFor()
      await p.emulateMedia({reducedMotion:'no-preference'})
      await pulse.waitFor()
      if(quality!=='eco')await details.waitFor()
      await tap('#pause')
      const frozen=await remaining()
      await tap('.pauseMenu nav button:nth-child(3)')
      assert.equal(await remaining(),frozen)
      await tap('#resume')
      await p.evaluate(()=>advance(87))
      await p.waitForSelector(plus+'[data-seconds="1s"]')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/learn-'+width+'.jpg'})
      const b=await p.locator(skill).boundingBox()
      const pos={x:b.x+b.width/2,y:b.y+b.height/2}
      const c=hasTouch&&await p.context().newCDPSession(p)
      const touch=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
      const down=async()=>{
        if(hasTouch)return touch('touchStart',pos)
        await p.mouse.move(pos.x,pos.y)
        await p.mouse.down()
      }
      const up=()=>hasTouch?touch('touchEnd'):p.mouse.up()
      const state=()=>p.evaluate(()=>[u.points,u.ranks[0],u.cd[0],!!g.input.bufferedSkill])
      await down()
      await p.evaluate(()=>advance(4))
      await up()
      assert.deepEqual(await state(),[0,1,0,false])
      await tap(skill)
      assert.ok(await p.evaluate(()=>u.cd[0]>g.time))
      await p.evaluate(()=>{u.ranks[0]=0;u.cd[0]=0;u.level=1})
      await p.waitForSelector(skill+'.locked')
      await down()
      await p.evaluate(()=>{u.level=2;u.points=1;u.autoAt=g.time+6})
      await up()
      assert.deepEqual(await state(),[1,0,0,false])
      await p.waitForSelector(plus)
      await down()
      if(hasTouch)await touch('touchCancel')
      else{
        await p.mouse.move(pos.x+20,pos.y)
        await p.keyboard.press('Escape')
        await up()
      }
      assert.deepEqual(await state(),[1,0,0,false])
      await tap(skill)
      assert.deepEqual(await state(),[0,1,0,false])
      await p.locator('.learnDetails').waitFor({state:'detached'})
      assert.deepEqual(errors,[])
      console.log(width,height,'saved preferences, live inheritance, auto deadline, release, cancel and learn passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
