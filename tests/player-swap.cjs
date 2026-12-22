const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[320,568],[568,320],[390,844],[740,320]]){
      const touch=width<1000,reduced=width===320||width===740
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
        reducedMotion:reduced?'reduce':'no-preference'})
      p.setDefaultTimeout(12000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?p.tap(s):p.click(s)
      const use=(s,k)=>touch?press(s):p.keyboard.press(k)
      const confirm=()=>use('#acceptSwap','Enter')
      const cancel=()=>use('#cancelSwap','Escape')
      const lane=()=>use('#lanePick','l')
      const seats=()=>p.locator('.ally').evaluateAll(all=>all.map(button=>[
        +button.querySelector('img').src.split('/').at(-1).split('.')[0],
        button.querySelector('small').textContent,button.querySelector('.draftSpell').title
      ]))
      const ally=lane=>'[data-side="0"][data-lane="'+lane+'"]'
      const trade=()=>use('#swapWithMe','s')
      const show=async state=>{
        await p.evaluate(()=>document.fonts.ready)
        await p.evaluate(()=>Promise.all(Array.from(document.querySelectorAll('dialog[open] img')).filter(i=>i.src).map(i=>i.decode())))
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+state+width+'.jpg'})
        const overflow=await p.evaluate(()=>[...document.querySelectorAll(
          '.swapPrompt,.bpTradePair,.bpRecipient,.swapPrompt button,.teamPicker header,.laneChoice footer,.lanePicker,.laneChoice,.lanePicker footer button,dialog:has(.lanePicker)')]
          .filter(el=>el.offsetWidth&&(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1||
            el.getBoundingClientRect().right>innerWidth+1||el.getBoundingClientRect().bottom>innerHeight+1))
          .map(el=>[el.className||el.id,el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight]))
        assert.deepEqual(overflow,[],JSON.stringify({width,state,overflow}))
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.waitForSelector('.ally[aria-label$="Jungle"]')
      const original=await seats()
      const index=lane=>original.findIndex(h=>h[1]===lane)
      const j=index('Jungle'),m=index('Mid Lane')
      await press('.ally[aria-label$="Jungle"]')
      await press('#botPopular')
      await press('.popular article:last-child button')
      await p.waitForSelector('.popular',{state:'detached'})
      const plan=await p.evaluate(async id=>{
        const {popularLoadouts}=await import('./popular-loadouts.js')
        const {buildFor}=await import('./equipment.js')
        const {heroes}=await import('./heroes.js')
        const setup=popularLoadouts({id})[1]
        return [buildFor(heroes.find(h=>h.id===id),setup.builds,'execute'),setup.arcana[id]]
      },original[j][0])
      await p.selectOption('#botSpell','execute')
      await press('#applyTeams')
      original[j][2]='Execute'
      await lane()
      assert.ok(await p.isHidden('#offerSwap'))
      await use('[data-position="jungle"]','2')
      await press('#keepLane')
      await show('lane')
      await use('#offerSwap','s')
      await p.waitForSelector('.swapPrompt')
      assert.deepEqual(await p.locator('.bpRecipient b').allTextContents(),['Jungle','Clash Lane'])
      assert.deepEqual(await p.locator('.bpRecipient>span:last-child').allTextContents(),['Smite','Execute'])
      const frames=await p.locator('.bpTradePair').evaluate(el=>el.getAnimations()[0]?.effect.getKeyframes().length||0)
      assert.equal(frames,reduced?0:47)
      await cancel()
      assert.deepEqual(await seats(),original)
      await use('#offerSwap','s')
      await p.waitForTimeout(820)
      await show('offer')
      await confirm()
      await p.waitForSelector('.lanePicker',{state:'hidden'})
      const first=structuredClone(original)
      first[0]=[166,'Jungle','Smite']
      first[j][1]='Clash Lane'
      assert.deepEqual(await seats(),first)
      assert.equal(await p.locator('#lanePick.fixedLane').count(),1)
      await press('.ally[aria-label$="Mid Lane"]')
      await show('setup')
      await trade()
      await confirm()
      assert.equal(await p.getAttribute('.teamPairs [aria-pressed=true]','data-lane'),'Jungle')
      assert.equal(await p.inputValue('#botSpell'),'smite')
      await press('.teamPicker header button')
      assert.deepEqual(await seats(),first)
      await press('.ally[aria-label$="Mid Lane"]')
      await press('[data-side="1"][data-lane="Jungle"]')
      assert.ok(await p.isHidden('#swapWithMe'))
      await press(ally('Mid Lane'))
      await trade()
      await confirm()
      await press('#applyTeams')
      const expected=structuredClone(first)
      expected[0]=[166,'Mid Lane','Flash']
      expected[m]=[first[m][0],'Jungle','Smite']
      assert.deepEqual(await seats(),expected)
      assert.match(await p.textContent('#lanePick.fixedLane'),/Mid Lane/)
      assert.match(await p.textContent('#commonPick'),/Flash/)
      assert.ok(await p.locator('.roster .laneMatch').count()>0)
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.time>.1)
      assert.deepEqual(await p.evaluate(()=>game.heroes.slice(0,5).map(u=>[u.hero.id,u.hero.lane,u.common])),
        expected.map(([id,lane,spell])=>[id,lane,spell.toLowerCase()]))
      assert.deepEqual(await p.evaluate(j=>[game.heroes[j].botBuild,game.heroes[j].arcana],j),plan)
      assert.deepEqual(errors,[])
      console.log(width,'player lane swap, cancellation, fixed lane, spells and combat passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
