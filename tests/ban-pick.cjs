const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[740,320,true],[390,844,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
      p.setDefaultTimeout(12000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('console',msg=>{if(msg.text().includes('Shader Error'))errors.push(msg.text())})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(width===320)await p.addInitScript(()=>{
        const context=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(name,...args){
          if(name.startsWith('webgl'))return null
          return context.call(this,name,...args)
        }
      })
      const capture=async phase=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/ban-pick-'+phase+width+'.jpg'})
      }
      const press=s=>touch?p.tap(s):p.click(s)
      const key=k=>p.keyboard.press(k)
      const enter=()=>touch?press('#bpConfirm'):key('Enter')
      const fit=async()=>{
        const bad=await p.evaluate(()=>{
          const visible=[...document.querySelectorAll('.banPick button,.bpSlot,.bpBar,.bpFooter,#bpGrid,#bpReady,.bpBans,.bpArena')].filter(b=>b.offsetWidth)
          return visible.filter(b=>{
            const r=b.getBoundingClientRect()
            if(b.closest('#bpGrid,#bpReady')&&b.tagName==='BUTTON'&&r.bottom>innerHeight)return false
            return r.left<-.1||r.right>innerWidth+.2||b.scrollWidth>b.clientWidth+1||
              b.matches('.bpBar,.bpFooter,.bpArena,.bpSlot,.bpBans,#bpConfirm')&&b.scrollHeight>b.clientHeight+1
          }).map(b=>[b.id||b.className,b.clientWidth,b.scrollWidth,b.clientHeight,b.scrollHeight])
        })
        assert.deepEqual(bad,[],width+'×'+height)
      }
      await p.goto(url)
      await press('#difficulty [value=Hard]')
      if(touch)await press('#banPick')
      else await key('d')
      await p.waitForSelector('.banPick[data-phase=intent]')
      if(touch)assert.ok(!await p.isVisible('#bpKeys'))
      await p.evaluate(()=>document.fonts.ready)
      await capture('intent')
      await fit()
      if(touch){
        await press('[data-side="0"] [data-seat="4"]')
        await press('#bpSide')
        await press('[data-filter="Jungle"]')
        assert.equal(await p.locator('#bpGrid button:visible').count(),4)
        await press('[data-hero="167"]')
      }else{
        await key('5')
        await key('f')
        await key('ArrowRight')
        assert.equal(await p.textContent('#bpChoice b'),'Angela')
      }
      assert.equal(await p.getAttribute('[data-side="0"]','data-color'),'red')
      assert.equal(await p.getAttribute('.bpSlot.me','data-seat'),'4')
      await enter()
      await p.waitForSelector('[data-phase=ban]')
      assert.equal(await p.getAttribute('#bpGrid [aria-label*="Your preference"]','disabled'),'')
      assert.ok(await p.isDisabled('#bpConfirm'))
      await capture('ban')
      if(touch)await press('[data-hero="166"]')
      else await key('ArrowRight')
      await enter()
      await p.waitForSelector('[data-turn=bot]')
      assert.equal(await p.locator('.bpBans .bpPortrait').count(),6)
      assert.ok(await p.isDisabled('[data-hero="166"]'))
      await enter()
      await p.waitForSelector('[data-turn=player]')
      assert.equal(await p.locator('.bpSlot[data-pick]:not([data-pick=""])').count(),9)
      await fit()
      await capture('pick')
      const mine=await p.getAttribute('#bpGrid [aria-pressed=true]','data-hero')
      await enter()
      await p.waitForSelector('#bpStage[aria-busy=false] canvas')
      assert.equal(await p.getAttribute('.bpSlot.me','data-pick'),mine)
      await fit()
      await capture('ready')
      const motion=p.waitForResponse(r=>r.url().endsWith('/assets/'+mine+'-atk1.json'))
      if(touch)await press('#bpStage')
      else await key('Space')
      assert.ok((await motion).ok())
      assert.ok(await p.isVisible('#bpReady'))
      const trade='[data-side="0"] [data-seat="1"]'
      const next=await p.getAttribute(trade,'data-pick')
      await press(trade)
      await p.waitForSelector('#bpCancel')
      await press('#bpCancel')
      assert.equal(await p.getAttribute('.bpSlot.me','data-pick'),mine)
      await press(trade)
      await press('#bpConfirm')
      await p.waitForSelector('#bpStage[aria-busy=false][data-hero="'+next+'"]')
      assert.equal(await p.getAttribute('.bpSlot.me','data-pick'),next)
      assert.equal(await p.getAttribute(trade,'data-pick'),mine)
      await press('#bpGear')
      await press('.loadouts [aria-label=Cancel]')
      await press('#bpArcana')
      await press('.arcEditor [aria-label=Cancel]')
      await press('#bpMatch')
      await press('.attributes [aria-label="Close attributes"]')
      await press('#bpSpell')
      const recommendation=touch?'Smite':'Flash'
      assert.ok((await p.innerText('.spellbook .laneDefault')).includes(recommendation))
      await press('[data-common=sprint]')
      await press('#bpSpell')
      assert.equal(await p.getAttribute('.spellbook .laneDefault','aria-pressed'),'false')
      await press('.spellbook .laneDefault')
      assert.equal(await p.innerText('#bpSpell'),recommendation)
      await press('#bpSpell')
      await press('[data-common=sprint]')
      const teams=await p.evaluate(()=>[...document.querySelectorAll('[data-side]')].map(side=>
        [...side.querySelectorAll('[data-pick]')].map(b=>Number(b.dataset.pick)).sort()))
      assert.equal(new Set(teams.flat()).size,10)
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
      })
      await press('#bpConfirm')
      await p.waitForFunction(()=>window.game?.time>.1)
      const actual=await p.evaluate(()=>[game.player.hero.id,game.player.hero.lane,game.player.common,game.difficulty,
        [0,1].map(side=>game.heroes.filter(u=>u.team===side).map(u=>u.hero.id).sort())])
      assert.deepEqual(actual,[+next,touch?'Jungle':'Mid Lane','sprint','Hard',teams])
      await p.waitForSelector(touch?'#stick':'.battle.desktop')
      assert.deepEqual(errors,[])
      console.log(width,height,'Draft, swap, setup and exact 5v5 lineup passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
