const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[844,390,true],[1280,720,false],[390,844,true],[320,568,true]]){
      const p=await browser.newPage({hasTouch,viewport:{width,height}})
      p.setDefaultTimeout(12000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:first-child')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          window.step=dt=>tick.call(this,dt)
          this.wave=Infinity
          this.bot=this.defend=()=>{}
          Object.assign(this.player,{x:50,y:50,hp:2000,baseGuardUntil:0,cinderSlow:3,cinderRate:.5,
            coldUntil:3,coldAttack:.2,coldRate:.075,vanguardAt:2})
          step(.1)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#buffs img[alt="Holy Vanguard"]')
      assert.match(await p.textContent('#buffs'),/2× Heal · 1.9s/)
      const {walk,interval,baseInterval,heal}=await p.evaluate(()=>{
        const u=g.player
        return {walk:Math.round(125+.5*(100*u.speed*.5*.925)),baseInterval:u.interval,interval:1/(1+(1/u.interval-1-.2)/2),heal:100+.025*(u.bonus?.health||0)}
      })
      await press('#pause')
      assert.match(await p.textContent('.abilityList'),/Passive · \d+ HP \(2×\) · 1.9s/)
      const stats=async()=>{
        await press('.pauseMenu nav button:nth-child(2)')
        return p.locator('.pauseMenu dl').evaluate(dl=>{
          const values=Object.fromEntries([...dl.querySelectorAll('dt')].map(dt=>[dt.textContent,dt.nextElementSibling.textContent]))
          const panel=dl.parentNode
          const fits=[dl,panel,panel.querySelector('nav')].every(el=>el.scrollWidth<=el.clientWidth+1)
          const columns=getComputedStyle(dl).gridTemplateColumns.split(' ').length
          return {...values,fits,columns}
        })
      }
      const values=await stats()
      if(process.env.CAPTURE)await p.screenshot({path:'.work/combat-stats-'+width+'.jpg',animations:'disabled'})
      assert.equal(values.fits,true)
      assert.equal(values.columns,width>=600?2:1)
      assert.equal(values['HP per 5s'],'105')
      assert.equal(values['Next HP regen'],'105 HP · 4.9s')
      assert.equal(values['First Blood value'],'225')
      assert.equal(values['Move speed'],String(walk))
      assert.equal(values['Attack range'],'320')
      assert.equal(values['Attack interval'],interval.toFixed(2)+'s')
      assert.equal(values['Attack speed reduction'],'20%')
      assert.equal(values['Attack speed bonus'],+((1/interval-1)*100).toFixed(1)+'%')
      assert.equal(values['Holy Vanguard'],Math.round(2*heal)+' HP (2×) · 1.9s')
      await p.locator('.pauseMenu dl div:last-child').scrollIntoViewIfNeeded()
      await press('#resume')
      assert.equal(await p.isVisible('#combatStats'),!hasTouch)
      if(!hasTouch){
        if(process.env.CAPTURE)await p.screenshot({path:'.work/combat-dock.jpg'})
        await press('#combatStats')
        assert.equal(await p.textContent('.pauseMenu nav [aria-pressed=true]'),'Stats')
        assert.ok(await p.isVisible('.pauseMenu dl'))
        await p.keyboard.press('F2')
        assert.equal(await p.isVisible('dialog'),false)
        await p.setViewportSize({width:640,height:360})
        assert.equal(await p.isVisible('#combatStats'),false)
        await p.keyboard.press('F2')
        assert.ok(await p.isVisible('.pauseMenu dl'))
        await p.keyboard.press('PageDown')
        assert.ok(await p.locator('.pauseMenu dl').evaluate(el=>el.scrollTop>0))
        await p.keyboard.press('Home')
        assert.equal(await p.locator('.pauseMenu dl').evaluate(el=>el.scrollTop),0)
        await p.keyboard.press('ArrowLeft')
        assert.ok(await p.isVisible('.abilityList'))
        await p.keyboard.press('ArrowLeft')
        assert.ok(await p.isVisible('.keyList'))
        await p.keyboard.press('ArrowRight')
        assert.ok(await p.isVisible('.abilityList'))
        await p.keyboard.press('Escape')
        await p.waitForSelector('dialog',{state:'hidden'})
        await p.setViewportSize({width,height})
      }
      await p.evaluate(()=>{for(let i=0;i<30;i++)step(.1)})
      await p.waitForSelector('#buffs img[alt="Holy Vanguard"]',{state:'detached'})
      await press('#pause')
      const after=await stats()
      assert.equal(after['Next HP regen'],'105 HP · 1.9s')
      assert.equal(after['Holy Vanguard'],Math.round(heal)+' HP · 0.9s')
      assert.equal(after['Attack interval'],baseInterval.toFixed(2)+'s')
      assert.equal(after['Attack speed reduction'],undefined)
      assert.ok(+after['Move speed']>walk)
      await press('#resume')
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,'live combat stats passed')
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
