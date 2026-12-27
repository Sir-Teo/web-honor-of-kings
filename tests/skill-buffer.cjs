const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[320,568,true],[740,320,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,
        reducedMotion:width===390?'reduce':'no-preference'})
      p.setDefaultTimeout(10000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?p.tap(s):p.click(s)
      const cast=i=>touch?press('.s'+i):p.keyboard.press('qer'[i])
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Wuyan")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        // Drive individual simulation frames between real input events.
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.wave=Infinity;this.bot=this.defend=()=>{}
          this.time=1
          this.settings.holdSkillInfo=false
          Object.assign(this.player,{x:50,y:50,ranks:[1,1,1],level:4})
          window.advance=n=>{while(n--)tick.call(this,1/30)}
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.g?.time>0,null,{timeout:30000})
      if(!touch)await p.mouse.move(820,354)
      await cast(0)
      assert.ok(await p.evaluate(()=>!!g.player.hammerDash))
      const slot='.spell.s1'
      const gesture=touch&&await skillGesture(p,p.locator(slot),true)
      if(touch)await gesture.down()
      else{
        // Aim across the dash so the landing pivot matters.
        await p.mouse.move(640,230)
        await p.keyboard.down('e')
      }
      await p.waitForFunction(()=>!!g.input.preview)
      const center=await p.evaluate(async()=>{
        const {castAreas}=await import('./ground-aim.js')
        return castAreas(g)[0].point
      })
      if(touch)await gesture.up()
      else await p.keyboard.up('e')
      await p.waitForFunction(()=>document.querySelector('.spell.s1[data-queued] span')?.textContent==='Queued')
      assert.match(await p.getAttribute(slot,'aria-description'),/^Queued/)
      assert.ok(await p.locator(slot).evaluate(el=>{
        const b=el.getBoundingClientRect(),label=el.querySelector('span').getBoundingClientRect()
        return label.width<=b.width&&b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight
      }))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/queued-'+width+'.jpg'})
      await p.evaluate(()=>advance(7))
      assert.equal(await p.evaluate(()=>g.player.cd[1]),0)
      await p.evaluate(()=>advance(1))
      assert.ok(await p.evaluate(()=>!!g.player.quake&&g.player.cd[1]>g.time))
      const actual=await p.evaluate(()=>g.player.quake.center)
      assert.ok(Math.hypot(center.x-actual.x,center.y-actual.y)<1e-6,JSON.stringify({center,actual}))
      await p.waitForSelector('[data-queued]',{state:'detached'})
      await p.evaluate(()=>advance(30))
      const arm=async()=>{
        await p.evaluate(()=>{
          g.player.stun=g.time+.4
          g.player.cd[1]=0
        })
        await cast(1)
        await p.waitForSelector('.spell.s1[data-queued]')
      }
      await arm()
      if(touch)await press('#attack')
      else await p.keyboard.press('Escape')
      await p.waitForSelector('[data-queued]',{state:'detached'})
      assert.ok(!await p.isVisible('.pauseMenu'))
      if(!touch){
        await arm()
        await p.mouse.click(785,360,{button:'right'})
        await p.waitForSelector('[data-queued]',{state:'detached'})
        assert.ok(await p.evaluate(()=>!g.input.order))
        await arm()
        await p.keyboard.press('x')
        await p.waitForSelector('[data-queued]',{state:'detached'})
      }
      await arm()
      await press('#pause')
      await p.waitForSelector('.pauseMenu')
      assert.ok(await p.evaluate(()=>!g.input.bufferedSkill))
      await press('#resume')
      await p.evaluate(()=>advance(18))
      assert.equal(await p.evaluate(()=>g.player.cd[1]),0)
      assert.deepEqual(errors,[])
      console.log(width,'dash, follow-up, cancellation and pause OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
