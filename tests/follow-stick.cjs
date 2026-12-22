const {groundAspect}=require('../web/terrain.js')
const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height] of [[360,780],[740,320],[1024,768]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(6500)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const mode='[name=stickMode]'
      await p.tap('#settings')
      assert.equal(await p.getAttribute(mode,'aria-valuetext'),'Fully Fixed')
      await p.locator(mode).press('Home')
      await p.tap('form.settings .gold')
      await p.reload()
      await p.tap('#play')
      await p.tap('.roster button:nth-child(10)')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
      })
      await p.tap('.confirm button')
      await p.waitForSelector('#score b')
      const cdp=await p.context().newCDPSession(p)
      const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const center=async selector=>{
        const r=await p.locator(selector).boundingBox()
        return {x:r.x+r.width/2,y:r.y+r.height/2}
      }
      const home=await center('#stick')
      const start=await p.evaluate(()=>{
        for(let x=.39;x>.1;x-=.04)for(let y=.65;y<.95;y+=.06){
          const at={x:x*innerWidth,y:y*innerHeight,id:1}
          if(document.elementFromPoint(at.x,at.y)?.id==='overlay')return at
        }
      })
      assert.ok(start)
      await send('touchStart',start)
      const near=async point=>{
        const c=await center('#stick')
        assert.ok(Math.hypot(c.x-point.x,c.y-point.y)<1,JSON.stringify({point,c}))
      }
      const diagonal=async(origin,sign)=>{
        await send('touchMove',{...origin,id:1,x:origin.x+sign*18,y:origin.y-18})
        await p.waitForFunction(sign=>game.input.move.x*sign>.35&&game.input.move.y<-.35,sign)
        const v=await p.evaluate(()=>game.input.move)
        assert.ok(Math.abs(groundAspect*v.y/v.x+sign)<.015,'projected slope '+groundAspect*v.y/v.x)
        assert.ok(Math.abs(Math.hypot(v.x,v.y)-1)<1e-6)
        await near(origin)
      }
      await near(start)
      const dir=x=>p.waitForFunction(x=>game.input.move.x===x&&!game.input.move.y,x)
      await dir(0)
      await diagonal(start,1)
      // Cross the former five-pixel center zone in both directions.
      for(const dx of [2,-1,1]){
        await send('touchMove',{...start,x:start.x+dx})
        await dir(Math.sign(dx))
        await near(start)
      }
      const right={...start,x:start.x+118}
      await send('touchMove',right)
      await dir(1)
      assert.equal(await p.locator('#stick.steering i').count(),4)
      // The preceding one-pixel move already points right. Wait for the
      // full drag to move the circle before reading its new center.
      await p.waitForFunction(x=>{
        const box=document.querySelector('#stick').getBoundingClientRect()
        return box.x+box.width/2>x+10
      },start.x)
      const base=await center('#stick')
      assert.ok(base.x>start.x+10)
      const skill={...await center('.spell.s0'),id:2}
      await send('touchStart',right,skill)
      await p.waitForFunction(()=>game.input.preview)
      const aim={...skill,y:skill.y-35}
      await send('touchMove',right,aim)
      await send('touchMove',{...right,x:base.x-2},aim)
      await p.waitForSelector('#skillWheel:visible')
      await p.waitForFunction(()=>game.input.move.x<-.99)
      await send('touchCancel')
      await dir(0)
      assert.equal(await p.locator('#stick.steering').count(),0)
      await near(home)
      const pan={id:2,x:width*.55,y:height*.49}
      await send('touchStart',start)
      await send('touchMove',right)
      await send('touchStart',right,pan)
      await send('touchMove',right,{...pan,y:pan.y-35})
      await p.waitForSelector('#overlay.panning')
      await dir(1)
      await send('touchEnd')
      await dir(0)
      await near(home)
      await p.waitForFunction(()=>!game.input.camera)
      await p.keyboard.down('a')
      await dir(-1)
      await p.keyboard.up('a')
      await dir(0)
      await p.tap('#pause')
      await p.tap('.pauseMenu nav button:nth-child(3)')
      assert.equal(await p.getAttribute(mode,'aria-valuetext'),'Not Fixed')
      await p.locator(mode).press('End')
      await p.tap('#resume')
      await send('touchStart',{...home,id:1})
      await dir(0)
      await diagonal(home,-1)
      for(const dx of [2,-2,1]){
        await send('touchMove',{...home,x:home.x+dx,id:1})
        await p.waitForFunction(sign=>game.input.move.x*sign>.99,Math.sign(dx))
      }
      await send('touchMove',{...home,x:home.x+16,id:1})
      await dir(1)
      await near(home)
      await send('touchEnd')
      await dir(0)
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')).stickMode),'fixed')
      assert.deepEqual(errors,[])
      console.log(width,height,'Follow, reverse while aiming, cancel and fixed movement passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
