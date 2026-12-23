// Exercise both KDASettingOpenType buttons, including real secondary touch
// releases. No generated click is expected for a second finger in Chrome.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[740,320,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:width===320?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(7000)
      const tap=s=>touch?p.tap(s):p.click(s)
      const center=async(s,id=1)=>{
        const b=await p.locator(s).boundingBox()
        return {x:b.x+b.width/2,y:b.y+b.height/2,id}
      }
      const capture=async label=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/score-'+label+'-'+browser.browserType().name()+width+'.jpg'})
      }
      const close=()=>tap('#resume')
      const empty=async()=>{
        assert.equal(await p.isVisible('dialog[open]'),false)
        assert.equal(await p.isVisible('#liveScore'),false)
      }
      const choice=value=>'[name=scoreGesture][value='+value+']'
      const choose=value=>tap(choice(value)+'+span')
      const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')).scoreGesture)
      const options=()=>tap('[aria-controls=optionsBattle]')
      const lobby=async()=>{
        await tap('#settings')
        await options()
        assert.equal(await p.isChecked(choice('single')),true)
        const group=p.getByRole('radiogroup',{name:'Scoreboard/Settings'})
        assert.deepEqual(await group.locator('span').allTextContents(),['Single Tap','Double-tap','Tap and Hold'])
        assert.ok(await group.evaluate(el=>[el,...el.querySelectorAll('label,span')].every(n=>
          n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().right<=innerWidth+1)))
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await lobby()
      await choose('hold')
      await tap('form.settings > [type=button]')
      await lobby()
      await tap('.scoreGesture summary')
      assert.match(await p.innerText('.scoreGesture details'),/all heroes/)
      await choose('double')
      await p.locator('.scoreGesture').evaluate(n=>n.scrollIntoView({block:'center'}))
      await capture('controls')
      await tap('form.settings .gold')
      assert.equal(await saved(),'double')
      await p.reload()
      await tap('#play')
      await tap('.roster button:has-text("Arthur")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.g=this;tick.call(this,dt)}
      })
      await tap('.confirm button')
      await p.waitForFunction(()=>window.g&&document.querySelector('#score b'))
      const score='#score',menu='#pause'
      const board='.board .you',settings='.pauseMenu .liveSettings'
      assert.match(await p.getAttribute(score,'title'),/^Double-tap/)
      await tap(score)
      await empty()
      assert.ok(await p.isVisible('#score.tapAgain'))
      await tap(menu)
      await empty()
      assert.ok(await p.isVisible('#pause.tapAgain'))
      assert.equal(await p.isVisible('#score.tapAgain'),false)
      await p.waitForSelector('#pause.tapAgain',{state:'hidden'})
      const cdp=touch&&!process.env.WEBKIT&&await p.context().newCDPSession(p)
      const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      if(cdp){
        // A stray first tap while steering must not stop the walk.
        const stick=await center('#stick'),right={...stick,x:stick.x+42},second=await center(score,2)
        await send('touchStart',stick)
        await send('touchMove',right)
        await p.waitForFunction(()=>g.input.move.x>.9)
        await send('touchStart',right,second)
        await send('touchEnd',second)
        await empty()
        assert.ok(await p.evaluate(()=>g.input.move.x>.9))
        await send('touchStart',right,second)
        await send('touchEnd',second)
        await p.waitForSelector(board)
        await send('touchEnd')
        await close()
      }
      await tap(menu)
      await empty()
      await tap(score)
      await empty()
      await p.evaluate(()=>window.dispatchEvent(new Event('resize')))
      assert.ok(await p.isVisible('#score.tapAgain'))
      await tap(score)
      await p.waitForSelector(board)
      await close()
      await tap(menu)
      await empty()
      await tap(menu)
      await p.waitForSelector(settings)
      await options()
      assert.ok(await p.isChecked(choice('double')))
      await choose('hold')
      assert.equal(await saved(),'hold')
      await close()

      const down=async pt=>{
        if(cdp)return send('touchStart',pt)
        await p.mouse.move(pt.x,pt.y)
        await p.mouse.down()
      }
      const move=pt=>cdp?send('touchMove',pt):p.mouse.move(pt.x,pt.y)
      const up=()=>cdp?send('touchEnd'):p.mouse.up()
      for(const [button,visible] of [[score,board],[menu,settings]]){
        await tap(button)
        await empty()
        const pt=await center(button)
        await down(pt)
        await move({...pt,y:pt.y+64})
        await move(pt)
        await up()
        await empty()
        if(cdp){
          await down(pt)
          await send('touchCancel')
          await p.waitForTimeout(230)
          await empty()
        }
        await down(pt)
        await p.waitForSelector(visible)
        await up()
        await p.waitForSelector(visible)
        assert.equal(await p.isVisible('#liveScore'),false)
        assert.equal(await p.locator('dialog[open]').count(),1)
        await close()
      }
      // A resize clears a pending hold, even if the pointer stays down.
      await down(await center(score))
      await p.evaluate(()=>window.dispatchEvent(new Event('resize')))
      await p.waitForTimeout(230)
      await up()
      await empty()
      // Keyboard shortcuts still work, including while the menu requires a hold.
      await p.keyboard.press('Tab')
      await p.waitForSelector(board)
      await close()
      await p.keyboard.down('Tab')
      await p.waitForSelector('#liveScore')
      await p.evaluate(()=>window.dispatchEvent(new Event('resize')))
      assert.ok(await p.isVisible('#liveScore'))
      await p.keyboard.up('Tab')
      await empty()
      await p.keyboard.press('Escape')
      await p.waitForSelector('.pauseMenu .abilityList')
      await tap('.pauseMenu nav button:has-text("Settings")')
      await options()
      await choose('single')
      await close()
      // Deliver both events in one task, before the preview timer can run.
      // A delayed release at the hold threshold must not pause the match.
      const stalled=ms=>p.evaluate(ms=>{
        const button=document.querySelector('#score')
        const {left,top}=button.getBoundingClientRect()
        button.setPointerCapture=()=>{}
        try{
          for(const type of ['pointerdown','pointerup']){
            const e=new PointerEvent(type,{pointerId:42,pointerType:'touch',clientX:left+4,clientY:top+4})
            Object.defineProperty(e,'timeStamp',{value:type==='pointerdown'?0:ms})
            button.dispatchEvent(e)
          }
        }finally{delete button.setPointerCapture}
      },ms)
      await stalled(200)
      await empty()
      await stalled(199)
      await p.waitForSelector(board)
      await close()
      await p.evaluate(()=>{
        for(const type of ['keydown','keyup']){
          const e=new KeyboardEvent(type,{key:'Tab',code:'Tab'})
          Object.defineProperty(e,'timeStamp',{value:type==='keydown'?0:200})
          window.dispatchEvent(e)
        }
      })
      await empty()
      const pt=await center(score)
      await down(pt)
      await move({...pt,x:pt.x-105})
      await up()
      await empty()
      if(cdp){
        const stick=await center('#stick'),right={...stick,x:stick.x+42}
        for(const [button,visible] of [[score,board],[menu,settings]]){
          const second=await center(button,2)
          await send('touchStart',stick)
          await send('touchMove',right)
          await p.waitForFunction(()=>g.input.move.x>.9)
          await send('touchStart',right,second)
          await send('touchEnd',second)
          await p.waitForSelector(visible)
          await send('touchEnd')
          await close()
          assert.equal(await p.evaluate(()=>g.input.move.x),0)
        }
        const skill=await center('.spell.s1')
        const second=await center(menu,2)
        await send('touchStart',skill)
        await p.waitForFunction(()=>!!g.input.preview)
        const cooldown=await p.evaluate(()=>g.player.cd[1])
        await send('touchStart',skill,second)
        await send('touchEnd',second)
        await p.waitForSelector(settings)
        await send('touchEnd')
        await close()
        assert.deepEqual(await p.evaluate(()=>[!!g.input.preview,!!g.input.bufferedSkill,g.player.cd[1]]),[false,false,cooldown])
      }
      await tap(score)
      await p.waitForSelector(board)
      await close()
      await tap(menu)
      await p.waitForSelector(settings)
      await close()
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,height,'score and menu settings, gesture cancellation, shortcuts and input ownership passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
