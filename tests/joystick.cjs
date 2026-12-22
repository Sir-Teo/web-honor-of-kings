const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const near=(v,expected)=>assert.ok(Math.abs(v-expected)<.1,v+' vs '+expected)

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1136,640],[740,320],[320,568]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true})
      p.setDefaultTimeout(8000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const slider=p.locator('[name=stickMode]')
      const label=()=>slider.getAttribute('aria-valuetext')
      const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences'))?.stickMode)
      const layout=async()=>{
        await p.tap('[aria-controls=optionsLayout]')
        await slider.evaluate(e=>e.scrollIntoView({block:'center'}))
        assert.ok(await slider.evaluate(e=>{
          const section=e.closest('section')
          return section.scrollWidth<=section.clientWidth+1&&
            [...e.nextElementSibling.children].every(l=>l.scrollWidth<=l.clientWidth+1)
        }))
        return slider.boundingBox()
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const prior=await saved()
      await p.tap('#settings')
      const b=await layout()
      assert.equal(await label(),'Fully Fixed')
      const x=b.x+b.width/2,y=b.y+b.height/2
      await p.mouse.move(x+b.width/3,y)
      await p.mouse.down()
      await p.mouse.move(x-b.width/3,y,{steps:4})
      await p.mouse.up()
      assert.equal(await label(),'Not Fixed')
      await slider.press('ArrowRight')
      assert.equal(await label(),'Fix Visual Only')
      assert.equal(await saved(),prior)
      await p.tap('form.settings>button[type=button]')
      assert.equal(await saved(),prior)
      await p.tap('#settings')
      await layout()
      await slider.tap()
      assert.equal(await label(),'Fix Visual Only')
      await p.tap('form.settings .gold')
      assert.equal(await saved(),'visual')
      await p.reload()
      await p.tap('#play')
      await p.tap('.roster button:has-text("Wang Zhaojun")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=42
          Object.assign(this.player,{x:50,y:50,ranks:[1,1,1]})
        }
      })
      await p.tap('.confirm button')
      await p.waitForSelector('#score b')
      const stick=p.locator('#stick'),home=await stick.boundingBox()
      const thumb=stick.locator('img')
      assert.equal(await thumb.evaluate(i=>i.naturalWidth),99)
      near((await thumb.boundingBox()).width,home.width*90/240)
      if(width===1136){
        near(home.width,240)
        near(home.x+120,150.074)
        near(height-home.y-120,130.763)
      }
      if(browser.browserType().name()==='chromium'){
        const cdp=await p.context().newCDPSession(p)
        const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        // Deliberately press above the former bottom 45% region and
        // outside the wheel. The visual base should remain stationary.
        const a=await p.evaluate(()=>{
          for(let x=.41;x>.19;x-=.03)for(let y=.42;y<.54;y+=.04){
            const at={id:1,x:x*innerWidth,y:y*innerHeight}
            if(document.elementFromPoint(at.x,at.y)?.id==='overlay')return at
          }
        })
        assert.ok(a)
        await touch('touchStart',a)
        await p.waitForSelector('#stick.engaged')
        assert.deepEqual(await p.evaluate(()=>game.input.move),{x:0,y:0})
        const far={...a,x:a.x+home.width*.64}
        await touch('touchMove',far)
        await p.waitForFunction(()=>game.input.move.x>.99)
        assert.deepEqual(await stick.boundingBox(),home)
        const knob=await thumb.boundingBox()
        near(knob.x+knob.width/2,home.x+home.width/2+home.width/3)
        const arc=await stick.locator('span b').boundingBox()
        near(arc.x+arc.width/2,home.x+home.width/2+home.width*116/240)
        near(arc.height,home.width*190/240)
        const skill=await p.locator('.spell.s0').boundingBox()
        const finger={x:skill.x+skill.width/2,y:skill.y+skill.height/2,id:2}
        await touch('touchStart',far,finger)
        const reverse={...a,x:far.x-home.width/3-1}
        await touch('touchMove',reverse,{...finger,y:finger.y-27})
        await p.waitForFunction(()=>game.input.move.x<-.99&&game.input.preview)
        await p.waitForSelector('#skillWheel')
        assert.deepEqual(await stick.boundingBox(),home)
        assert.ok((await stick.locator('span b').boundingBox()).x<home.x)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/joystick-visual-'+width+'.png'})
        await touch('touchCancel')
        await p.waitForSelector('#stick:not(.engaged):not(.steering)')
        assert.ok(await stick.locator('span').isHidden())
        assert.deepEqual(await p.evaluate(()=>game.input.move),{x:0,y:0})
        assert.equal(await thumb.evaluate(i=>getComputedStyle(i).opacity),'0.6')
      }
      await p.tap('#pause')
      await p.tap('.pauseMenu nav button:nth-child(3)')
      const live=await layout()
      assert.equal(await label(),'Fix Visual Only')
      await p.touchscreen.tap(live.x+live.width*.85,live.y+live.height/2)
      assert.equal(await label(),'Fully Fixed')
      assert.equal(await saved(),'fixed')
      await p.tap('#resume')
      assert.equal(await p.evaluate(()=>game.settings.stickMode),'fixed')
      assert.deepEqual(errors,[])
      console.log(width,'movement slider, save and pause OK',browser.browserType().name()==='chromium'?'including two-finger steering':'')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
