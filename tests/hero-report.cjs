const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      async function close(){
        if(hasTouch)await press('[aria-label="Close hero report"]')
        else await p.keyboard.press('Escape')
        await p.waitForSelector('.heroReport',{state:'detached'})
      }
      async function check(tab){
        await p.waitForSelector('.heroReport section')
        await p.evaluate(()=>Promise.all([...document.querySelectorAll('.heroReport img')].map(img=>img.decode())))
        assert.ok(await p.evaluate(()=>{
          const d=document.querySelector('.heroReport'),r=d.getBoundingClientRect(),panel=d.querySelector('section')
          const columns=[...panel.children]
          return columns.every(c=>c.clientWidth>panel.clientWidth*.35&&c.scrollWidth<=c.clientWidth+1)&&r.top>=0&&r.bottom<=innerHeight&&panel.scrollWidth<=panel.clientWidth+1&&d.scrollWidth<=d.clientWidth+1
        }),tab+' fits '+width)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/report-'+tab+width+'.jpg'})
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await p.evaluate(async()=>{
        const {indexOf,sell}=await import('./equipment.js')
        const u=game.player,v=game.heroes[5]
        u.gold=30000
        for(const id of [1111,1111,1121])game.buy(u,indexOf(id))
        sell(u,0)
        for(const id of [1421,1131,1132,1325,1323,1136])game.buy(u,indexOf(id))
        game.hurt(u,v,230)
        game.hurt(u,v,500,true)
        game.hurt(v,u,370,false,true)
        game.hurt(game.heroes[1],game.heroes[6],1e6)
      })
      if(hasTouch)await press('#score')
      else await p.keyboard.press('Tab')
      assert.match(await p.innerText('[data-player="6"] .kda'),/Revive/)
      if(hasTouch)await press('.board .you .identity')
      else await p.locator('.board .you').press('Enter')
      await press('.duels button:nth-of-type(2)')
      const original=await p.innerText('.damageSplit')
      assert.match(original,/370/)
      await check('damage')
      if(hasTouch)await press('[aria-label="Next hero"]')
      else await p.keyboard.press('ArrowRight')
      assert.notEqual(await p.innerText('.heroReport header b'),'Arthur')
      await close()
      await press('.board .you .gear [data-slot="1"]')
      assert.equal(await p.innerText('.gearInfo h3'),'Star Breaker')
      await check('equipment')
      const preferences=()=>p.evaluate(()=>localStorage.getItem('hok.preferences'))
      const before=await preferences()
      await press('.gearInfo .copyButton')
      assert.equal(await p.locator('.copyGear .copied').count(),6)
      if(hasTouch)await press('.copyBuild footer button')
      else await p.keyboard.press('Escape')
      await p.waitForSelector('.copyBuild',{state:'detached'})
      assert.equal(await preferences(),before)
      await press('.heroReport nav button:nth-child(3)')
      assert.match(await p.innerText('.abilityList'),/Valiant Charge/)
      assert.match(await p.innerText('.abilityList'),/Arcana/)
      const skills=await p.innerText('.abilityList')
      await check('skills')
      await press('.heroReport nav button:text-is("Stats")')
      await check('attributes')
      const attributes=await p.innerText('.matchAttributes')
      assert.match(attributes,/Cooldown reduction/)
      const skillDrain=p.locator('.matchAttributes tr').filter({hasText:'Physical skill lifesteal'})
      assert.deepEqual(await skillDrain.locator('td').allTextContents(),['0%','25%'])
      assert.equal(await p.locator('.matchAttributes tbody tr').count(),20)
      assert.ok(await p.locator('.matchAttributes b').count()>0)
      const build='.heroReport nav button:nth-child(4)'
      await press(build)
      const events=await p.innerText('.buildEvents')
      assert.equal(await p.locator('.buildSlots img').count(),6)
      assert.match(events,/Sold/)
      await check('build')
      await press('.buildSlots button:nth-child(2)')
      assert.equal(await p.innerText('.buildNote summary'),'Star Breaker')
      assert.ok(await p.isVisible('.buildNote p'))
      await check('pastItem')
      if(!hasTouch){
        await p.keyboard.press('ArrowDown')
        assert.equal(await p.locator('.buildSlots img').count(),5)
      }
      await press('.buildEvents button:nth-child(8)')
      assert.match(await p.innerText('.buildAfter'),/Iron Sword \+ Iron Sword/)
      assert.equal(await p.innerText('.buildCost b'),'850')
      await check('upgrade')
      await press('.buildAfter .copyButton')
      if(hasTouch)await press('.copyBuild nav button:nth-child(2)')
      else{
        await p.keyboard.press('ArrowRight')
        assert.match(await p.innerText('.copyBuild .gold'),/3/)
        await p.keyboard.press('2')
      }
      assert.equal(await p.locator('.copyGear .copied').count(),1)
      assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.copyBuild,.copyPreview,.copyGear')].every(el=>el.scrollWidth<=el.clientWidth+1)))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/copy-'+width+'.jpg'})
      await press('.copyBuild .gold')
      const saved=JSON.parse(await preferences()).loadouts[166]
      assert.equal(saved.active,0)
      assert.equal(saved.slots[1].builds[166][0],1121)
      await press('.buildEvents button:nth-child(7)')
      assert.equal(await p.innerText('.buildCost b'),'340')
      assert.equal(await p.locator('.buildSlots img').count(),0)
      await close()
      await press('[data-panel="1"]')
      await press('.board .you .identity')
      await close()
      assert.equal(await p.getAttribute('[data-panel="1"]','aria-pressed'),'true')
      // End the match between closing the live score and delivery of its
      // queued close event. Result recovery must not bypass the match save.
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.evaluate(()=>{
        const score=document.querySelector('#resume').closest('dialog')
        score.addEventListener('close',()=>{
          for(const d of game.defenses.filter(d=>d.team&&d.lane===1).reverse())game.hurt(game.player,d,1e6)
          game.hurt(game.player,game.bases[1],1e6)
        },{capture:true,once:true})
      })
      await press('#resume')
      await p.waitForSelector('#lobby')
      const records=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hok.history.v1')||'[]').length)
      assert.equal(await records(),1,'save the match before showing the results')
      await p.evaluate(()=>document.querySelector('#lobby').closest('dialog').close())
      await p.waitForSelector('#lobby')
      assert.equal(await records(),1,'reopening the results must not duplicate a match')
      await press('#lobby')
      await p.reload()
      await press('#history')
      await press('.matchRow')
      await press('.board .you .identity')
      await press('.duels button:nth-of-type(2)')
      assert.equal(await p.innerText('.damageSplit'),original)
      await press('.heroReport nav button:nth-child(3)')
      assert.equal(await p.innerText('.abilityList'),skills)
      await press('.heroReport nav button:text-is("Stats")')
      assert.equal(await p.innerText('.matchAttributes'),attributes)
      await press(build)
      assert.equal(await p.innerText('.buildEvents'),events)
      await press('.buildAfter .copyButton')
      await press('.copyBuild nav button:nth-child(3)')
      await press('.copyBuild .gold')
      const again=JSON.parse(await preferences()).loadouts[166]
      assert.deepEqual(again.slots[1],saved.slots[1])
      assert.deepEqual(again.slots[2].builds[166],[1421,1131,1132,1325,1323,1136])
      await close()
      await press('#backHistory')
      if(!hasTouch){
        await p.evaluate(()=>{
          const key='hok.history.v1',r=JSON.parse(localStorage.getItem(key))
          for(const u of r[0].heroes){
            delete u.buildLog
            delete u.damageTo
            delete u.arcana
            delete u.common
            delete u.ranks
          }
          localStorage.setItem(key,JSON.stringify(r))
        })
        await p.reload()
        await press('#history')
        await press('.matchRow')
        await press('.board .you .identity')
        assert.match(await p.innerText('.duels'),/before opponent breakdowns/)
        await press('.heroReport nav button:text-is("Stats")')
        assert.match(await p.innerText('.attributeNote'),/Skill ranks unavailable.*Arcana unavailable/s)
        await press(build)
        assert.match(await p.innerText('.matchBuild'),/before build history/)
        await close()
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'Hero damage, gear, skills, keyboard/touch and history OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
