const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const canvas=process.env.CANVAS==='1'
  const browser=canvas?await launch.launchChrome({canvas}):await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const loading={timeout:60000}
      async function enterMatch(){
        await press('.confirm button')
        await p.waitForSelector('#score b',loading)
        await p.waitForFunction(()=>window.game?.time>0,null,loading)
      }
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#history')
      await p.waitForSelector('.noMatches')
      await press('.history header button')
      assert.equal(await p.locator('#difficulty [aria-pressed=true]').innerText(),'Standard')
      if(hasTouch)await press('#difficulty [value=Hard]')
      else await p.press('#difficulty [value=Hard]','Enter')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/difficulty'+width+'.jpg'})
      await press('#play')
      await press('#lanePick')
      await press('[data-position="jungle"]')
      await press('#applyLane')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
      })
      await enterMatch()
      await press('#score')
      await press('[data-panel="1"]')
      await press('.metric-tabs button:text-is("Lead")')
      await press('[data-lead="3"]')
      assert.equal(await p.getAttribute('.leadPlot','aria-label'),'XP lead over time')
      // The match runs under the scoreboard. Read both clocks in one frame.
      const [betweenSamples,displayed,current]=await p.evaluate(async()=>{
        const {time}=await import('./match-ui.js')
        const label=document.querySelector('.leadPlot').getAttribute('aria-valuetext')
        return [game.trend.at(-1)[0]<game.time,label.slice(0,5),time(game.time)]
      })
      assert.ok(betweenSamples)
      assert.equal(displayed,current)
      await press('#resume')
      await p.evaluate(()=>{
        game.time=125
        game.buy(game.player,1)
        game.hurt(game.player,game.heroes[5],1e6)
        for(const d of game.defenses.filter(d=>d.team&&d.lane===1).reverse())game.hurt(game.player,d,1e6)
        game.hurt(game.player,game.bases[1],1e6)
      })
      await p.waitForSelector('#lobby')
      assert.match(await p.textContent('.results header'),/Hard AI/)
      assert.equal(await p.innerText('.proficiencyGain b'),'+20')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/earned'+width+'.jpg'})
      const lineup=()=>p.evaluate(()=>game.heroes.map(u=>[u.team,u.hero.id,u.hero.lane]))
      const saved=await lineup()
      const playerDamage=await p.evaluate(()=>Math.floor(game.player.damage).toLocaleString('en-US'))
      assert.notEqual(playerDamage,'0')
      const overview=await p.locator('.boards').innerText()
      await press('#lobby')
      await p.reload()
      assert.equal(await p.locator('#difficulty [aria-pressed=true]').innerText(),'Hard')
      await press('#heroes')
      await p.waitForSelector('.roster')
      assert.equal(await p.locator('.roster .proficiency').count(),1)
      await press('#heroStats')
      assert.equal(await p.getAttribute('.proficiencyTrack progress','value'),'20')
      await press('[aria-label="Close attributes"]')
      await press('.back')
      await press('#difficulty [value=Easy]')
      await press('#history')
      await p.waitForSelector('.historyList')
      assert.equal(await p.locator('.matchRow').count(),1)
      await press('.matchRow')
      assert.equal(await p.locator('.boards').innerText(),overview)
      assert.equal(await p.innerText('.proficiencyGain b'),'+20')
      assert.equal(await p.locator('#replay,#resume').count(),0)
      await press('[data-panel="1"]')
      assert.equal(await p.locator('meter').count(),10)
      await press('.metric-tabs button:text-is("Ally healing")')
      assert.equal(await p.locator('meter').count(),10)
      assert.ok(await p.evaluate(()=>{
        const tabs=document.querySelector('.metric-tabs')
        return tabs.scrollWidth<=tabs.clientWidth+1
      }))
      await press('.metric-tabs button:text-is("Lead")')
      assert.match(await p.textContent('.leadSummary'),/02:05 · Blue/)
      assert.match(await p.textContent('.leadEvents'),/Crystal/)
      await p.waitForFunction(()=>[...document.querySelectorAll('.leadSide img')].every(img=>img.naturalWidth))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/chart'+width+'.jpg'})
      assert.ok(await p.evaluate(()=>{
        const bottom=document.querySelector('.results footer').getBoundingClientRect().top
        return document.querySelector('.leadEvents').getBoundingClientRect().bottom<=bottom+1
      }))
      const chart=p.locator('.leadPlot')
      if(hasTouch)await chart.tap({position:{x:2,y:30}})
      else await chart.press('Home')
      assert.match(await p.textContent('.leadSummary'),/00:00 · Even/)
      await press('[data-lead="3"]')
      assert.match(await p.textContent('.leadSummary'),/00:00 · Even/)
      await chart.press('End')
      assert.match(await p.textContent('.leadSummary'),/02:05 · Blue/)
      assert.equal(await chart.getAttribute('aria-label'),'XP lead over time')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/chartXP'+width+'.jpg'})
      assert.equal(await p.locator('.leadEvents div').count(),3)
      await press('[data-stat="3"]')
      assert.equal(await p.locator('meter').count(),10)
      await press('[data-panel="2"]')
      assert.equal(await p.locator('.timeline li').count(),4)
      await press('[data-panel="3"]')
      assert.match(await p.textContent('.combat-log'),/First Blood/)
      assert.match(await p.textContent('.combat-log .payouts'),/225g/)
      assert.equal(await p.innerText('.combat-log .rewardXP'),'+58 XP')
      await press('.combat-log time')
      assert.equal(await p.innerText('.fightRow.own b'),playerDamage)
      await p.selectOption('.fightTools select','all')
      assert.equal(await p.innerText('.fightRow.own b'),playerDamage)
      if(hasTouch)await press('#backHistory')
      else await p.keyboard.press('Escape')
      await p.waitForSelector('.historyList')
      await press('.history header button')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const {recordMatch}=await import('./history.js')
        for(let i=0;i<12;i++){
          const g=new Match(heroes[i])
          g.time=720+i*20
          g.winner=i%2
          g.score=[18,15]
          Object.assign(g.player,{kills:8,deaths:4,assists:6,bag:[0,1,2,3,4,5]})
          recordMatch(g)
        }
      })
      await press('#history')
      await p.waitForSelector('.historyList')
      await p.evaluate(()=>Promise.all([...document.querySelectorAll('.history img')].map(img=>img.decode())))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/history'+width+'.jpg'})
      assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.history,.matchRow,.historySummary,.lobby nav')].every(el=>el.scrollWidth<=el.clientWidth+1)))
      await p.selectOption('.history select','166')
      assert.equal(await p.locator('.matchRow').count(),2)
      await press('.matchRow:last-child')
      await press('#backHistory')
      assert.equal(await p.inputValue('.history select'),'166')
      await press('.matchRow:last-child')
      assert.ok(await p.locator('.results footer').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      await press('#reuseTeams')
      assert.match(await p.innerText('.confirm'),/Hard AI/)
      assert.match(await p.textContent('#lanePick'),/Jungle/)
      await press('.ally >> nth=1')
      await p.keyboard.press('Escape')
      assert.equal(await p.isVisible('dialog'),false)
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
      })
      await enterMatch()
      assert.deepEqual(await lineup(),saved)
      assert.equal(await p.evaluate(()=>game.difficulty),'Hard')
      assert.equal(await p.evaluate(()=>game.winner),null)
      await p.evaluate(()=>{
        window.previous=game
        for(const d of game.defenses.filter(d=>d.team&&d.lane===1).reverse())game.hurt(game.player,d,1e6)
        game.hurt(game.player,game.bases[1],1e6)
      })
      await press('#replay')
      await p.waitForFunction(()=>game!==previous&&game.time>0,null,loading)
      assert.equal(await p.evaluate(()=>game.difficulty),'Hard')
      assert.deepEqual(errors,[])
      console.log(width,height,'completed report, reload, battle details and hero filter OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
