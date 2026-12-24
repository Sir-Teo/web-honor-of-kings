const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[390,844,true],[568,320,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.wave=Infinity;this.defend=()=>{}
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await p.evaluate(()=>{
        const p=game.player,e=game.heroes[5]
        p.moonUntil=p.invulnerable=game.time+1.5
        game.hurt(e,p,1300)
        game.time+=2
        p.shield=155
        game.hurt(e,p,100,false,true)
        game.time+=.5
        game.hurt(e,p,500,true,false,false,e.hero.skills[0][0])
        game.hurt(e,p,100,true,false,false,e.hero.skills[0][0])
        game.hurt(e,p,340,false,false,false,'Basic attack',true)
        game.hurt(game.defenses.find(u=>u.kind==='tower'&&u.team===1),p,1e6)
        p.deadUntil=game.time+30
      })
      await p.waitForSelector('#deathRecap')
      await p.evaluate(()=>game.heroes[3].heroCombat=game.time)
      if(hasTouch)await press('#spectate')
      else await p.keyboard.press('Backquote')
      await p.waitForFunction(()=>game.input.spectator===game.heroes[3])
      await p.waitForSelector('#spectate[data-mode=auto]')
      if(!hasTouch){
        await p.waitForSelector('#watchKeys:visible')
        assert.ok(await p.isHidden('#keys > b'))
      }
      if(process.env.RECAP_CAPTURE)await p.screenshot({path:process.env.RECAP_CAPTURE+'auto'+width+'.jpg'})
      await p.evaluate(()=>{
        game.heroes[3].heroCombat=-10
        game.heroes[1].heroCombat=game.time+2
      })
      await p.waitForFunction(()=>game.input.spectator===game.heroes[1])
      await p.waitForSelector('#allies button:first-child[aria-pressed=true]')
      if(hasTouch)await press('#allies button:nth-child(2)')
      else await p.keyboard.press('ArrowRight')
      await p.waitForFunction(()=>game.input.spectator===game.heroes[2])
      await p.waitForSelector('#spectate[data-mode=manual]')
      if(hasTouch){
        await p.waitForSelector('#watchInfo:not(:empty)')
        const overlaps=await p.evaluate(()=>{
          const rect=document.querySelector('#status').getBoundingClientRect()
          return ['#recall','#common','#recovery','#attack','#quick','.s0'].filter(selector=>{
            const b=document.querySelector(selector).getBoundingClientRect()
            return b.width&&b.left<rect.right&&b.right>rect.left&&b.top<rect.bottom&&b.bottom>rect.top
          })
        })
        assert.deepEqual(overlaps,[],width+' spectator controls')
      }
      if(process.env.RECAP_CAPTURE)await p.screenshot({path:process.env.RECAP_CAPTURE+'watch'+width+'.jpg'})
      if(hasTouch)await press('#deathRecap')
      else await p.keyboard.press('k')
      await p.waitForSelector('dialog[open] .liveRecap')
      assert.match(await p.textContent('.recapHit'),/Final hit\s*Tower/)
      assert.equal(await p.locator('.recapHit').count(),4)
      assert.match(await p.textContent('.credited summary'),/Killer/)
      assert.match(await p.textContent('.sources summary:has(.recapUnit)'),/TowerFinal hit/)
      assert.ok(await p.isDisabled('.hitControls [data-kind=true]'))
      assert.ok(await p.evaluate(()=>{
        const dial=getComputedStyle(document.querySelector('.damageDial'),':before')
        const remaining=parseFloat(document.querySelector('#status').style.getPropertyValue('--remaining'))
        return dial.maskImage.includes('recap-ring.png')&&dial.backgroundImage.includes('conic-gradient')&&remaining>0&&remaining<100
      }))
      assert.doesNotMatch(await p.textContent('.liveRecap'),/−0.0s/)
      const protection='.recapProtection summary'
      const inspect=async()=>{
        assert.match(await p.innerText(protection),/155 absorbed/)
        assert.match(await p.innerText(protection),/1 blocked/)
        await press(protection)
        await p.waitForSelector('.protectionHit:visible')
        assert.equal(await p.locator('.protectionHit').count(),3)
        assert.match(await p.locator('.protectionHit').first().innerText(),/55[\s\S]*−[0-9]+ HP/)
        assert.match(await p.locator('.protectionHit').last().innerText(),/Moonguard[\s\S]*Blocked/)
        assert.ok(await p.locator('.recapProtection').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      }
      await inspect()
      if(process.env.RECAP_CAPTURE)await p.screenshot({path:process.env.RECAP_CAPTURE+'protection'+width+'.jpg'})
      await press(protection)
      const attacker='.sources details:has(summary img)'
      if(hasTouch)await press(attacker+' summary')
      else{
        await p.focus(attacker+' summary')
        await p.keyboard.press('Enter')
      }
      await p.waitForSelector(attacker+'[open] .recapAction')
      assert.equal(await p.locator('.recapAction:visible').count(),2)
      assert.match(await p.innerText(attacker),/2 hits/)
      await p.waitForFunction(()=>{
        const box=document.querySelector('.sources details[open]').getBoundingClientRect()
        return box.bottom<=document.querySelector('dialog').getBoundingClientRect().bottom+1&&
          box.top>=document.querySelector('.liveRecap header').getBoundingClientRect().bottom-1
      })
      await p.waitForFunction(()=>[...document.querySelectorAll('.recapAction img')].every(i=>i.naturalWidth))
      assert.match(await p.innerText(attacker),/1 critical/)
      assert.equal(await p.locator('.recapHit .critical').count(),1)
      const shares=await p.textContent('.damageKey')
      assert.equal(shares.match(/\d+/g).reduce((a,b)=>a+Number(b),0),100)
      assert.ok(await p.evaluate(()=>document.querySelector('dialog').scrollWidth<=innerWidth))
      if(process.env.RECAP_CAPTURE)await p.screenshot({path:process.env.RECAP_CAPTURE+width+'.jpg'})
      const magic='.hitControls [data-kind=magic]'
      if(hasTouch)await press(magic)
      else await p.press(magic,'Enter')
      assert.equal(await p.locator('.recapHit:visible').count(),2)
      assert.match(await p.textContent('.hitCount'),/^2 hits · [0-9,]+ damage$/)
      assert.equal(await p.locator('.recapHit:visible .magic').count(),2)
      assert.equal(await p.locator('.sources details[open]').count(),1)
      await press('.hitControls [data-kind=all]')
      assert.equal(await p.locator('.recapHit:visible').count(),4)
      const start=await p.evaluate(()=>game.time)
      await p.waitForFunction(t=>game.time>t+.1,start)
      if(hasTouch)await press('.liveRecap button')
      else await p.keyboard.press('Escape')
      await p.waitForSelector('dialog[open]',{state:'detached'})
      assert.ok(await p.evaluate(()=>game.input.spectator===game.heroes[2]))
      await p.evaluate(()=>game.hurt(game.heroes[5],game.heroes[2],1e6))
      await p.waitForFunction(()=>game.input.spectator===game.heroes[3])
      if(hasTouch)await press('#spectate')
      else await p.keyboard.press('Escape')
      await p.waitForFunction(()=>!game.input.spectator)
      if(hasTouch)await press('#allies button:first-child')
      else await p.keyboard.press('7')
      await p.waitForFunction(()=>game.input.spectator===game.heroes[1])
      await press('#deathRecap')
      await p.evaluate(()=>game.player.deadUntil=game.time+.1)
      await p.waitForSelector('dialog[open]',{state:'detached'})
      await p.waitForSelector('#deathRecap',{state:'hidden'})
      await p.waitForSelector('#spectate',{state:'hidden'})
      if(!hasTouch)await p.waitForSelector('#keys > b:visible')
      assert.ok(await p.evaluate(()=>!game.input.spectator&&!game.input.camera))
      await press('#score')
      await press('[data-panel="3"]')
      await press('.combat-log li > details > summary')
      await p.waitForSelector('.combat-log .recapHit')
      await press(attacker+' summary')
      await p.waitForSelector(attacker+'[open] .recapAction')
      assert.ok(await p.evaluate(()=>document.querySelector('.results').scrollWidth<=innerWidth))
      await press('.combat-log .hitControls [data-kind=physical]')
      assert.equal(await p.locator('.recapHit:visible').count(),2)
      await p.evaluate(async()=>{
        const {recordMatch}=await import('./history.js')
        game.winner=1
        recordMatch(game)
      })
      await p.reload()
      await press('#history')
      await press('.matchRow')
      await press('[data-panel="3"]')
      await press('.combat-log li > details > summary')
      assert.match(await p.textContent('.credited summary'),/Killer/)
      await press(magic)
      assert.equal(await p.locator('.recapHit:visible .magic').count(),2)
      assert.equal(await p.locator('.recapHit:visible .physical').count(),0)
      await inspect()
      assert.equal(await p.locator('.recapHit:visible .magic').count(),2)
      assert.ok(await p.evaluate(()=>{
        const report=document.querySelector('.report')
        return report.scrollWidth<=report.clientWidth+1
      }))
      if(process.env.RECAP_CAPTURE)await p.screenshot({path:process.env.RECAP_CAPTURE+'history'+width+'.jpg'})
      assert.deepEqual(errors,[])
      console.log(width,height,'Live recap, respawn, combat log OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
