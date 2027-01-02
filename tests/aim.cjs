const groundPoint=require('./ground-point.cjs')
const {groundAspect}=require('../web/terrain.js')
const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function checkRing(p,width){
  await p.waitForSelector('.spell.s0.recharging')
  await p.evaluate(()=>{
    game.tick=()=>{}
    const u=game.player
    // Haste changes affect future casts. The current timer retains its scale.
    u.haste=.6
    game.time=u.cd[0]-u.cdDuration[0]/2
  })
  const progress=turn=>p.waitForFunction(expected=>
    document.querySelector('.spell.s0').style.getPropertyValue('--sweep')===expected,turn)
  await progress('0.50000turn')
  assert.ok(await p.locator('.spell.s0').evaluate(b=>{
    const shade=getComputedStyle(b,'::before')
    return shade.backgroundImage.includes('skill-cooldown.png')&&shade.maskImage.includes('conic-gradient')
  }))
  if(process.env.CAPTURE)await p.screenshot({path:'.work/cooldown'+width+'.jpg'})
  await p.evaluate(()=>game.player.cd[0]-=game.player.cdDuration[0]/4)
  await progress('0.75000turn')
  await p.evaluate(()=>game.player.cd[0]=0)
  await progress('')
  assert.ok(await p.isHidden('.spell.s0.recharging'))
}
async function main(){
  const browser=await launchChrome()
  try{
    for(const [width,height] of [[844,390],[390,844],[320,568],[1350,720]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(10)')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){window.game=this;this.bot=()=>{};Object.assign(this.player,{x:50,y:50})}
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      if(!hasTouch){
        // At 30 CSS pixels per unit, cast 3 units east and 2 north.
        await p.mouse.move(...groundPoint(width,height,3,-2))
        await p.keyboard.press('q')
        await p.waitForSelector('.spell.s0.cool')
        await p.waitForFunction(()=>game.scouts.length===1)
        const target=await p.evaluate(()=>game.scouts[0])
        assert.ok(Math.hypot(target.x-53,target.y-48)<.05)
        await checkRing(p,width)
        assert.deepEqual(errors,[])
        console.log(width,height,'Mouse area spell landed at cursor')
        await p.close()
        continue
      }
      const cdp=await p.context().newCDPSession(p)
      const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const center=async sel=>{
        const b=await p.locator(sel).boundingBox()
        return {x:b.x+b.width/2,y:b.y+b.height/2,id:1}
      }
      const a=await center('.spell.s0')
      // Hold still to track the automatic area target, then release without
      // turning the preview into a manual aim or moving the camera.
      await p.evaluate(()=>{
        game.tick=()=>{}
        Object.assign(game.heroes[5],{x:54,y:50,revealed:100})
      })
      // The preview is frozen between samples. Advance through Zhaojun's
      // windup and recovery before checking the field or attempting a recast.
      const settle=async()=>{
        await p.evaluate(()=>{
          for(let i=0;i<30&&game.player.busy>game.time;i++)
            Object.getPrototypeOf(game).tick.call(game,1/30)
        })
        assert.ok(await p.evaluate(()=>game.scouts.length===1&&!game.input.preview))
      }
      // The wheel is round in screen pixels. The same length should
      // set the same range on every heading, even on a tilted map.
      const diagonal={...a,x:a.x-19,y:a.y-19}
      await touch('touchStart',a)
      await touch('touchMove',diagonal)
      await p.waitForFunction(()=>game.input.preview?.fraction>0)
      const {x,y,fraction:amount}=await p.evaluate(()=>game.input.preview)
      const radiusAtStart=(await p.locator('#skillWheel').boundingBox()).width/2
      assert.ok(Math.abs(y*groundAspect/x-1)<.01,'projected slope '+y*groundAspect/x)
      assert.ok(Math.abs(Math.hypot(x,y)-1)<.001)
      assert.ok(Math.abs(amount-Math.hypot(19,19)/radiusAtStart)<.01)
      await touch('touchEnd')
      await settle()
      const landing=await p.evaluate(()=>game.scouts[0])
      assert.ok(Math.abs((landing.y-50)*groundAspect/(landing.x-50)-1)<.01)
      assert.ok(Math.abs(Math.hypot(landing.x-50,landing.y-50)-8.5*amount)<.01)
      await p.evaluate(()=>{
        const u=game.player
        u.cd[0]=0;u.mana=u.maxMana;game.scouts=[]
      })
      await touch('touchStart',a)
      await p.waitForFunction(()=>game.input.autoAim&&game.input.preview?.distance===4)
      await p.evaluate(()=>Object.assign(game.heroes[5],{x:50,y:45}))
      await p.waitForFunction(()=>game.input.preview?.distance===5&&game.input.preview.y===-1)
      assert.ok(await p.isHidden('#skillWheel'))
      await touch('touchEnd')
      await settle()
      assert.deepEqual(await p.evaluate(()=>[game.scouts[0].x,game.scouts[0].y]),[50,45])
      await p.evaluate(()=>{
        const u=game.player
        u.cd[0]=0;u.mana=u.maxMana;game.scouts=[]
        Object.assign(game.heroes[5],{x:92,y:8})
        delete game.tick
      })
      const begin=async()=>{
        await touch('touchStart',a)
        await touch('touchMove',{...a,y:a.y-25})
        await p.waitForSelector('#cancelCast:visible')
      }
      await begin()
      await touch('touchMove',await center('#cancelCast'))
      await p.waitForSelector('#cancelCast.active')
      await touch('touchEnd')
      await begin()
      await p.keyboard.press('Escape')
      await touch('touchEnd')
      assert.ok(await p.evaluate(()=>game.player.mana===game.player.maxMana&&!game.player.cd[0]&&!game.scouts.length))
      await begin()
      await p.waitForSelector('#skillWheel')
      // The wheel moves on pointer input. Wait for the next rendered
      // preview before comparing the three settings on the same drag.
      const previewFraction=async()=>{
        await p.waitForFunction(()=>!game.input.autoAim&&game.input.preview?.fraction>0&&
          game.input.preview.fraction<1,null,{timeout:2500})
        return p.evaluate(()=>game.input.preview.fraction)
      }
      const normal=await previewFraction()
      await touch('touchCancel')
      await p.waitForSelector('#skillWheel',{state:'hidden'})
      const adjust=async(mode,edge)=>{
        await press('#pause')
        await press('.pauseMenu nav button:nth-child(3)')
        await p.selectOption('[name=skillWheel]',mode)
        if(await p.isChecked('[name=edgeCancel]')!==edge)await press('[name=edgeCancel]')
        await press('#resume')
        const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')))
        assert.equal(saved.skillWheel,mode)
        assert.equal(saved.edgeCancel,edge)
      }
      await adjust('quick',true)
      await touch('touchStart',a)
      await touch('touchMove',{...a,y:a.y-25})
      await p.waitForSelector('#skillWheel.edge')
      assert.ok(await p.isHidden('#cancelCast'))
      assert.ok(await previewFraction()>normal)
      const radius=(await p.locator('#skillWheel').boundingBox()).width/2
      await touch('touchMove',{...a,y:a.y-radius*1.15})
      await p.waitForFunction(()=>!game.input.cancel&&game.input.preview?.fraction===1,null,{timeout:2500})
      await touch('touchMove',{...a,y:a.y-radius*1.5})
      await p.waitForSelector('#skillWheel.active')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/edge'+width+'.jpg'})
      await touch('touchEnd')
      assert.ok(await p.evaluate(()=>!game.player.cd[0]&&!game.scouts.length))
      await adjust('precise',true)
      await touch('touchStart',a)
      await touch('touchMove',{...a,y:a.y-150})
      await p.waitForSelector('#skillWheel.active')
      await touch('touchMove',{...a,y:a.y-25})
      await p.waitForSelector('#skillWheel:not(.active)')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/wheel'+width+'.jpg'})
      const fraction=await previewFraction()
      assert.ok(fraction>0&&fraction<normal)
      await touch('touchEnd')
      await p.waitForSelector('.spell.s0.cool')
      await p.waitForFunction(()=>game.scouts.length===1)
      assert.ok(await p.evaluate(f=>Math.abs(game.scouts[0].y-(50-f*9))<.01,fraction))
      assert.deepEqual(errors,[])
      await checkRing(p,width)
      console.log(width,height,'Skill cancellation and variable targeting OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
