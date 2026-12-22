const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const watch=require('./watch-cast-areas.cjs')

async function run(){
  const browser=await launch()
  try{
    const cases=[[1280,720]]
    if(browser.browserType().name()==='chromium')cases.push([740,320],[390,844],[320,568])
    for(const [width,height] of cases){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      p.setDefaultTimeout(9000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?p.tap(s):p.click(s)
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/flash-'+name+width+'.jpg'})
      }
      await watch(p)
      await p.addInitScript(()=>localStorage.setItem('hok.preferences',JSON.stringify({spells:{114:'flash'}})))
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Liu Shan")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        // Freeze at one point in Robo Smash's nine-tick windup. Input
        // events and both preview renderers still run at browser speed.
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=1
          Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
          Object.assign(this.heroes[5],{x:58,y:50})
          window.reset=()=>{
            Object.assign(this.player,{x:50,y:50,commonReady:0})
            this.player.cd[1]=0
            this.player.claw=null
            this.player.busy=0
            if(!this.cast(this.player,1,{x:0,y:-1}))throw Error('claw failed')
            this.time+=.1
          }
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game)
      assert.equal(await p.evaluate(()=>game.player.common),'flash')
      const cdp=touch&&await p.context().newCDPSession(p)
      const dispatch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const center=async(sel,id)=>{
        const b=await p.locator(sel).boundingBox()
        return {id,x:b.x+b.width/2,y:b.y+b.height/2}
      }
      const check=async([x,y])=>{
        await p.waitForFunction(([x,y])=>{
          const v=game.input.preview
          return v&&Math.abs(x-v.x)<.01&&Math.abs(y-v.y)<.01&&castMarks().some(a=>
            a.name==='aim-line.png'&&Math.hypot(a.x-6*x,a.y-6*y)<.04&&
            Math.abs(a.r-2.25)<.001&&Math.abs(a.halfLength-2.5)<.001&&
            Math.hypot(-Math.sin(a.angle)-x,Math.cos(a.angle)-y)<.01)
        },[x,y])
      }
      for(const [mode,v] of [['move',[-1,0]],['face',[0,-1]],['smart',[1,0]],['manual',[0,1]]]){
        if(mode!=='manual'){
          await press('#pause')
          await press('.pauseMenu nav button:nth-child(3)')
          const select=p.locator('[name=flashAim]')
          await select.scrollIntoViewIfNeeded()
          assert.match(await select.evaluate(el=>el.parentElement.nextElementSibling.textContent),/Robo Smash/)
          if(mode==='move')assert.equal(await select.inputValue(),'face')
          await select.selectOption(mode)
          if(mode==='smart')await capture('settings')
          await press('#resume')
          assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')).flashAim),mode)
        }
        await p.evaluate(()=>reset())
        if(touch){
          const stick=await center('#stick',1),button=await center('#common',2)
          await dispatch('touchStart',stick)
          stick.x-=35
          await dispatch('touchMove',stick)
          await dispatch('touchStart',stick,button)
          if(mode==='manual')await dispatch('touchMove',stick,{...button,y:button.y+32})
        }else{
          await p.keyboard.down('a')
          if(mode==='manual')await p.mouse.move(width/2,height/2+110)
          await p.keyboard.down('g')
        }
        await check(v)
        if(mode==='smart')await capture('claw')
        if(touch)await dispatch('touchEnd')
        else{await p.keyboard.up('g');await p.keyboard.up('a')}
        await p.waitForFunction(()=>game.player.commonReady>game.time)
        const result=await p.evaluate(()=>{
          const {x,y,claw}=game.player
          return [x,y,claw.face.x,claw.face.y]
        })
        const expected=[50+4*v[0],50+4*v[1],...v]
        assert.ok(result.every((n,i)=>Math.abs(n-expected[i])<.04),result+' vs '+expected)
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'Flash settings, Robo Smash preview, landing and override OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
