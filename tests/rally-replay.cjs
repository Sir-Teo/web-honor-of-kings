const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const flat of [false,true]){
      const page=await browser.newPage({viewport:flat?{width:844,height:390}:{width:1280,height:720},
        hasTouch:true,reducedMotion:flat?'reduce':'no-preference'})
      page.setDefaultTimeout(13000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.stack))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(flat)await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await page.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('radar.signal(','window.tracked=game.input.camera?.x;radar.signal(')
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.tap('#play')
      await page.tap('.roster button:has-text("Arthur")')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {captureFrame}=await import('./map-recording.js')
        const {sendSignal,trackCall}=await import('./signals.js')
        // Drive a scripted fight inside the live match. Leave the winner,
        // recording finalization and transition to Results to the game.
        Match.prototype.tick=function(){
          if(window.fixture)return
          const g=this,b=g.camps[0],allies=g.heroes.filter(u=>!u.team&&u!==g.player)
          const j=allies.find(u=>u.common==='smite')
          const [a,c]=allies.filter(u=>u!==j)
          const slot=u=>g.heroes.indexOf(u)
          window.fixture={x:b.spawn.x,lead:slot(j),first:slot(a),second:slot(c),name:j.hero.name}
          Object.assign(j,b.spawn,{commonReady:29})
          Object.assign(a,{x:b.x+1,y:b.y+1})
          Object.assign(c,{x:b.x+5,y:b.y})
          for(let i=1;i<=1080;i++){
            g.time=i/30
            if(i===750&&!sendSignal(g,'objective',b))throw Error('Missed the rally')
            if(i===810)a.recall=35
            if(i===900)g.golem(b,0)
            if(i===930)b.x+=1
            if(i===960){
              b.hp=1000
              if(!g.useCommon(j,{smiteUnit:b})||b.hp)throw Error('Failed to secure the golem')
            }
            trackCall(g)
            captureFrame(g)
          }
          g.time=125
          for(const d of g.defenses.filter(d=>d.team&&d.lane===1).reverse())g.hurt(g.player,d,1e6)
          g.hurt(g.player,g.bases[1],1e6)
        }
      })
      await page.tap('.confirm button')
      await page.waitForSelector('#lobby')
      const {x,lead,first,second,name}=await page.evaluate(()=>fixture)
      await page.waitForTimeout(220)
      await page.reload()
      await page.tap('#history')
      await page.tap('.matchRow')
      await page.tap('[data-panel="5"]')
      const slider=page.locator('.trackTools input'),jump=page.locator('.trackTools select:last-child')
      const bar=page.locator('.trackRally'),back=page.locator('.trackReturn')
      const seek=t=>slider.evaluate((el,t)=>{
        el.value=t
        el.dispatchEvent(new Event('input'))
      },t)
      const shot=async name=>{
        if(process.env.CAPTURE)await page.screenshot({path:'.work/order-review-'+name+Number(flat)+'.jpg'})
      }
      const layout=async()=>{
        assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.mapReplay,.trackRally,.trackTools,.report')].filter(el=>
          el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2).map(el=>[el.className,el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight,getComputedStyle(el).gridTemplateColumns])),[])
      }
      await jump.locator('option').nth(2).waitFor({state:'attached'})
      assert.match(await jump.innerText(),/Team · Assemble · Azure Golem/)
      await jump.selectOption('0')
      assert.equal(+await slider.inputValue(),25)
      assert.match(await bar.innerText(),/Assemble · 5s/)
      assert.match(await bar.innerText(),/Smite · 4s/)
      assert.equal(await page.getAttribute(`[data-track="${lead}"]`,'data-duty'),'cooldown')
      assert.equal(await page.getAttribute(`[data-track="${first}"]`,'data-duty'),'guard')
      await layout()
      await shot('map')
      await seek(27)
      assert.equal(await page.getAttribute(`[data-track="${first}"]`,'data-duty'),null)
      assert.equal(await page.getAttribute(`[data-track="${second}"]`,'data-duty'),'guard')
      await page.tap('.trackView')
      await page.waitForSelector('.trackView[aria-pressed=true]')
      await back.waitFor()
      assert.equal(await page.evaluate(()=>tracked),x)
      await jump.selectOption('1')
      assert.equal(+await slider.inputValue(),30)
      assert.match(await bar.innerText(),/Azure Golem · Attack/)
      assert.equal(await page.getAttribute(`[data-track="${lead}"]`,'data-duty'),'smite')
      await seek(31.5)
      assert.equal(await page.evaluate(()=>tracked),x+1)
      await layout()
      await shot('field')
      await bar.getByRole('button',{name:'Finish'}).tap()
      assert.equal(+await slider.inputValue(),32)
      assert.match(await bar.innerText(),/Secured/)
      assert.ok((await bar.innerText()).includes(name+' · Smite'))
      assert.equal(await page.locator('[data-duty]').count(),0)
      assert.equal(await page.evaluate(()=>tracked),x+1)
      await shot('finish')
      await seek(34.5)
      assert.ok(await back.isHidden())
      await bar.getByRole('button',{name:'Start'}).tap()
      assert.equal(+await slider.inputValue(),25)
      assert.doesNotMatch(await bar.innerText(),/Secured/)
      await back.waitFor()
      await page.setViewportSize({width:320,height:568})
      await layout()
      await shot('portrait')
      await back.tap()
      assert.ok(await bar.isHidden())
      await page.tap('.trackView')
      await jump.selectOption('1')
      await shot('small')
      await layout()
      await page.tap(`[data-track="${second}"]`)
      assert.ok(await bar.isHidden())
      assert.equal(await page.locator('[data-duty]').count(),2)
      await seek(24.9)
      assert.equal(await page.locator('[data-duty]').count(),0)
      assert.deepEqual(errors,[])
      console.log(flat?'Canvas':'WebGL','objective tracking, substitutions, Smite finish and rewind passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
