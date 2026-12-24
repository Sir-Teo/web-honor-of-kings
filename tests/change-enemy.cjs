const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome({canvas:process.env.CANVAS==='1'})
  try{
    for(const [width,height] of [[1280,720],[320,568],[568,320],[740,320],[390,844]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(15000)
      const press=s=>touch?p.tap(s):p.click(s)
      const capture=async stage=>{
        assert.ok(await p.locator('dialog[open]').evaluate(d=>d.scrollWidth<=d.clientWidth+1),stage+' fits '+width)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/enemy-'+stage+width+'.jpg'})
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#solo')
      await press('.roster button:has-text("Angela")')
      await press('#practice')
      await press('.opponents [value="166"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          window.game=this
          tick.call(this,dt)
        }
      })
      await press('.practicePicker .gold')
      await p.waitForFunction(()=>window.game?.time>.1)
      const panel=async()=>{
        if(touch)await press('#training')
        else await p.keyboard.press('7')
        await p.waitForSelector('.practicePanel')
      }
      const barrage=async target=>{
        if(touch)await press('.spell.s0')
        else{await p.hover('#training');await p.keyboard.press('q')}
        await p.waitForFunction(name=>game.practice.combo?.opponent===name&&game.practice.combo.hits===5,target)
      }
      await barrage('Arthur')
      await panel()
      await press('.trainees section:first-child [data-action=unlimited]')
      await press('.trainees section:last-child [data-action=level]')
      await p.evaluate(()=>{
        window.session=game
        window.you=game.player
        window.enemy=game.heroes[1]
        window.elapsed=game.time
      })
      const open=async()=>{
        if(touch)await press('#changeEnemy')
        else await p.keyboard.press('e')
        await p.waitForSelector('.practicePicker')
        assert.ok(await p.isDisabled('.practicePicker .gold'))
        await press('.opponents [value="142"]')
        assert.match(await p.textContent('.opponentName'),/Mirror/)
        await p.selectOption('.practicePicker select','heal')
      }
      await open()
      await capture('picker')
      if(touch)await press('.practicePicker footer button:first-of-type')
      else await p.keyboard.press('Escape')
      await p.waitForSelector('#changeEnemy')
      assert.ok(await p.evaluate(()=>game.time===elapsed&&game.heroes[1]===enemy&&enemy.common!=='heal'))
      await open()
      if(touch)await press('.practicePicker .gold')
      else{
        await p.focus('.opponents [value="142"]')
        await p.keyboard.press('Enter')
      }
      await p.waitForFunction(()=>game.time>elapsed&&game.heroes[1].hero.id===142)
      assert.ok(await p.evaluate(()=>game===session&&game.player===you&&game.heroes[1]!==you&&
        game.heroes[1].common==='heal'&&you.common==='flash'&&game.heroes[1].level===5))
      await p.waitForFunction(()=>game.time>you.busy)
      await barrage('Angela')
      if(touch)await press('#attack')
      else await p.keyboard.press('Space')
      await p.waitForFunction(()=>game.practice.combo.actions.has('Basic attack'))
      await panel()
      await capture('panel')
      assert.ok(await p.locator('.practicePanel').evaluate(panel=>{
        const top=panel.querySelector('footer').getBoundingClientRect().top
        return [...panel.querySelectorAll('.trainees button')].every(b=>b.getBoundingClientRect().bottom<=top+1)
      }),'practice commands clear the footer at '+width)
      await press('#damageToggle')
      const columns=()=>p.locator('#damageStats thead small').allTextContents()
      assert.deepEqual(await columns(),['vs Angela','vs Arthur'])
      await press('#actionDamage')
      assert.deepEqual(await columns(),['vs Angela','vs Arthur'])
      await press('#recentHits')
      const log=p.locator('.practiceTimeline tbody tr')
      assert.equal(await log.count(),11)
      assert.match(await log.first().innerText(),/You → Angela/)
      assert.match(await log.last().innerText(),/Angela → Arthur/)
      await press('#backDamage')
      const rows=p.locator('#damageStats .practiceDamage tbody tr')
      assert.equal(await rows.count(),2)
      assert.deepEqual(await rows.first().locator('small').allTextContents(),['5 hits','5 hits'])
      assert.equal(await rows.last().locator('td').last().innerText(),'—')
      assert.equal(await rows.first().locator('img').getAttribute('src'),'assets/skills/142-0.png')
      assert.ok(await p.isVisible('#damageStats .actionKey'))
      const note=p.locator('.practiceDamage > div > small:first-child')
      assert.equal(await note.count(),1)
      assert.ok(await note.isHidden())
      await capture('actions')
      await press('#actionDamage')
      assert.ok(await p.isHidden('#damageStats .actionKey'))
      assert.ok(await note.isVisible())
      await capture('summary')
      await press('#actionDamage')
      await press('[data-action=resetDamage]')
      assert.ok(await p.isDisabled('#actionDamage'))
      assert.equal(await p.locator('#damageStats td').first().innerText(),'—')
      assert.ok(await p.evaluate(()=>!game.practice.combo&&!game.practice.previous&&you.damage>0))
      await press('#resume')
      await press('#score')
      await press('.board .you .identity')
      const totals=await p.evaluate(()=>{
        const show=n=>Math.floor(n).toLocaleString('en-US')
        const dealt=id=>show(you.damageTo[id].reduce((s,n)=>s+n,0))
        return [show(you.damage),dealt(142),dealt(166)]
      })
      assert.deepEqual(await p.locator('.duels button span:nth-child(2)').allTextContents(),totals)
      await press('.duels button:last-child')
      assert.equal(await p.innerText('.damageSplit h3'),'Arthur')
      await press('[aria-label="Next hero"]')
      assert.equal(await p.locator('.duels button span:nth-child(3)').first().innerText(),totals[0])
      await press('[aria-label="Close hero report"]')
      await press('#resume')
      await panel()
      await press('#replay')
      await p.waitForFunction(()=>game!==session&&game.time>.1)
      assert.deepEqual(await p.evaluate(()=>game.heroes.map(u=>[u.hero.id,u.level,u.common])),[[142,4,'flash'],[142,4,'heal']])
      assert.deepEqual(errors,[])
      console.log(width,'enemy swap, cancellation, mirror spells, action comparison, reset and restart passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
