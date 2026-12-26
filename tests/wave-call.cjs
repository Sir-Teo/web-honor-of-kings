const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const [width,height,touch] of [[320,568,true],[1280,720,false],[844,390,true],[480,320,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
      page.setDefaultTimeout(25000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?page.tap(s):page.click(s)
      const capture=async name=>{
        if(process.env.CAPTURE)await page.screenshot({path:'.work/wave-'+name+'-'+width+'.png'})
      }
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Arthur")')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.g)return
          const g=window.g=this
          const [p,a,b,c,d]=g.heroes
          g.time=80
          g.wave=Infinity
          g.spawnWave()
          g.settings.autoBuy=false
          g.settings.avatarGold=true
          const mid=g.units.filter(m=>m.kind==='minion'&&m.team===1&&m.lane===1)
          for(const [i,m] of mid.entries())Object.assign(m,{x:54+i,y:46-i,step:4,moving:true,revealed:100,hp:20000,max:20000})
          // Measure walking independent of the drafted heroes' gap closers
          // and spell windups. The simulation test also covers live casts.
          for(const [u,x] of [[a,43],[b,40],[c,37],[d,49]]){
            Object.assign(u,{x,y:100-x,speed:4,range:3,nextShop:100,level:4,ranks:[1,2,1],cd:[200,200,200],commonReady:200})
          }
          d.retreat=true
          d.hp=d.max*.1
          Object.assign(p,{x:48,y:56})
          Object.assign(window,{a,b,c,mid,step:n=>{while(n-->0)tick.call(g,1/30)}})
        }
      })
      await press('.confirm button')
      await page.waitForFunction(()=>!!window.g)
      const report=page.locator('.clear-report')
      const open=async()=>{
        await press('#score')
        await press('[data-panel="2"]')
        await report.scrollIntoViewIfNeeded()
      }
      await open()
      const send=report.getByRole('button',{name:'Clear Mid Lane wave'})
      if(touch)await send.tap()
      else await send.press('Enter')
      await report.waitFor({state:'hidden'})
      const [one,two,third]=await page.evaluate(()=>[a,b,c].map(u=>u.hero.name))
      const reply=page.locator('#scoreMessage b')
      await reply.waitFor()
      assert.equal(await reply.textContent(),one+' ~2s · '+two+' ~3s')
      const assigned=page.locator('#allies .teammate[data-signal=attack]')
      assert.equal(await assigned.count(),2)
      const cdp=await page.context().newCDPSession(page)
      const input=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      if(touch){
        const r=await assigned.first().boundingBox()
        await input('touchStart',[{x:r.x+r.width/2,y:r.y+r.height/2}])
      }else await page.keyboard.down('7')
      await page.waitForFunction(()=>g.input.camera===a)
      const peek=page.locator(touch?'#allyPeek small':'#allies .watching span')
      assert.match(await peek.textContent(),touch?/Mid wave ~2s/:/Clear Mid Lane wave · Walking ~2s/)
      await page.evaluate(()=>{step(15);b.hp=b.max*.1;step(15)})
      await page.waitForFunction(([one,third])=>document.querySelector('#scoreMessage b').textContent.startsWith(one+' ~1s · '+third+' ~'),[one,third])
      assert.equal(await assigned.count(),2)
      assert.match(await peek.textContent(),touch?/Mid wave ~1s/:/Walking ~1s/)
      const fits=el=>{
        const r=el.getBoundingClientRect()
        return r.width&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth+1
      }
      await capture('call')
      assert.ok(await peek.evaluate(fits))
      assert.ok(await page.locator('#scoreMessage').evaluate(fits))
      const parts=reply.locator('.callMember')
      assert.equal(await parts.count(),2)
      assert.equal((await parts.allTextContents())[0],one+' ~1s')
      assert.ok(await parts.evaluateAll(els=>els.every(el=>el.clientHeight<1.7*parseFloat(getComputedStyle(el).fontSize))))
      await page.evaluate(()=>step(30))
      await page.waitForFunction(()=>document.querySelector('#scoreMessage b').textContent.includes('in range'))
      assert.match(await peek.textContent(),/in range/)
      if(touch)await input('touchEnd',[])
      else await page.keyboard.up('7')
      await page.waitForFunction(()=>!g.input.camera)
      await page.evaluate(()=>step(50))
      await page.waitForSelector('#scoreMessage',{state:'hidden'})
      await open()
      const team=report.locator('.waveTeam')
      await team.waitFor()
      await team.scrollIntoViewIfNeeded()
      const detail=await team.innerText()
      assert.match(detail,/Mid call · 4s left/)
      assert.ok(detail.includes(one)&&detail.includes(third)&&!detail.includes(two),detail)
      assert.equal(await report.locator('.markedWave th').innerText(),'Mid')
      assert.ok(await team.evaluate(fits))
      assert.ok(await report.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      await capture('team')
      await page.evaluate(()=>{for(const m of mid)m.hp=0;step(10)})
      await team.waitFor({state:'hidden'})
      assert.equal(await page.evaluate(()=>g.teamMessages.length),1)
      assert.deepEqual(errors,[])
      console.log(width,height,'moving interception, replacement, range, assignment report and clearing passed')
      await page.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
