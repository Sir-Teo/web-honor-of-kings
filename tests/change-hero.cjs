const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[740,320],[320,568],[390,844]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?p.tap(s):p.click(s)
      const capture=async stage=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/switch-'+stage+width+'.jpg'})
      }
      p.setDefaultTimeout(11000)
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
          window.lastPick=this.player.hero.id
        }
      })
      await press('.practicePicker .gold')
      await p.waitForFunction(()=>window.lastPick===142)
      await press('#quick')
      if(touch)await press('.spell.s0')
      else await p.keyboard.press('q')
      await p.waitForFunction(()=>game.practice.combo?.total>0)
      const panel=async()=>{
        if(touch)await press('#training')
        else await p.keyboard.press('7')
        await p.waitForSelector('.practicePanel')
      }
      await panel()
      await press('.trainees section:first-child [data-action=level]')
      await press('.trainees section:first-child [data-action=unlimited]')
      await p.evaluate(()=>{
        window.session=game
        window.opponent=game.heroes[1]
        window.elapsed=game.time
      })
      await capture('panel')
      assert.ok(await p.evaluate(()=>{
        const footer=document.querySelector('.practicePanel footer').getBoundingClientRect()
        return [...document.querySelectorAll('.trainees [data-action]')].every(b=>b.getBoundingClientRect().bottom<=footer.top+1)
      }),'Training commands fit above the footer')
      const open=async()=>{
        if(touch)await press('#changeHero')
        else await p.keyboard.press('h')
        await p.waitForSelector('.practicePicker')
        assert.ok(await p.isDisabled('.practicePicker .gold'))
        assert.equal(await p.locator('.opponents button').count(),21)
      }
      await open()
      await press('.opponents [value="166"]')
      assert.match(await p.textContent('.opponentName'),/Mirror/)
      await press('.practicePicker footer button:first-of-type')
      assert.ok(await p.evaluate(()=>game.time===elapsed&&game.player.bag.length===1))
      await open()
      await press('.opponents [value="166"]')
      if(touch)await press('.spellChoice button')
      else{
        await p.focus('.opponents [value="166"]')
        await p.keyboard.press('Shift+g')
      }
      await press('[data-common=sprint]')
      assert.ok(await p.evaluate(()=>game.time===elapsed&&session===game))
      assert.equal(await p.inputValue('.practiceOptions select'),'sprint')
      assert.equal(await p.getAttribute('.spellChoice img','src'),'assets/skills/common-sprint.png')
      await capture('pick')
      if(touch)await press('.practicePicker .gold')
      else{
        assert.ok(await p.locator('.opponents [value="166"]:focus').count())
        await p.keyboard.press('Enter')
      }
      await p.waitForFunction(()=>lastPick===166&&game.time>elapsed)
      assert.ok(await p.evaluate(()=>session===game&&game.heroes[1]===opponent&&game.player!==opponent))
      assert.deepEqual(await p.evaluate(()=>[game.player.level,game.player.common,game.player.bag.length,
        game.player.gold>=300,game.practice.unlimited.has(game.player)]),[5,'sprint',0,true,true])
      await capture('field')
      if(touch)await press('.spell.s0')
      else await p.keyboard.press('q')
      await p.waitForFunction(()=>game.player.charge>game.time&&game.time>game.player.busy)
      if(touch)await press('#attack')
      else await p.keyboard.press('Space')
      await p.waitForFunction(()=>game.practice.combo?.hero==='Arthur')
      await panel()
      await press('#damageToggle')
      assert.deepEqual(await p.locator('#damageStats thead small').allTextContents(),['Arthur','Angela'])
      await capture('damage')
      await press('#damageToggle')
      await open()
      await press('.opponents [value="153"]')
      if(!touch){
        await p.route('**/153-dead.json',route=>route.abort(),{times:1})
        await p.evaluate(()=>window.switchAt=game.time)
      }
      await press('.practicePicker .gold')
      if(!touch){
        await press('.loading footer button')
        assert.ok(await p.evaluate(()=>game.time===switchAt))
      }
      await p.waitForFunction(()=>lastPick===153)
      assert.ok(await p.evaluate(()=>game===session&&game.heroes[1]===opponent&&game.player.level===5))
      await panel()
      await press('#replay')
      await p.waitForFunction(()=>session!==game&&lastPick===153&&game.player.level===4)
      await panel()
      await press('#leave')
      await p.waitForSelector('.bio h1')
      assert.equal(await p.textContent('.bio h1'),await p.evaluate(()=>game.player.hero.name))
      assert.equal(await p.evaluate(()=>localStorage.getItem('hok.history.v1')),null)
      assert.deepEqual(errors,[])
      console.log(width,'cancel, switch, mirror, damage comparison, restart and exit passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
