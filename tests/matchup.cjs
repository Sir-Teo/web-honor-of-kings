const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const open=()=>hasTouch?press('#heroStats'):p.keyboard.press('s')
      const close=()=>press('[aria-label="Close attributes"]')
      const selector='#compareHero'
      const hp=()=>p.locator('.attributes tbody tr').filter({hasText:'Max HP'}).locator('td').allTextContents()
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      // Save a custom page for both heroes. Only the player brings it into a match.
      await p.evaluate(async()=>{
        const {preset}=await import('./arcana.js')
        localStorage.setItem('hok.preferences',JSON.stringify({arcana:{166:preset('Tank'),142:preset('Tank')}}))
      })
      await p.reload()
      await press('#play')
      await p.waitForSelector('.ally')
      assert.ok(await p.evaluate(()=>{
        const [a,b,c]=['.back','.browse','.heroTools'].map(s=>document.querySelector(s).getBoundingClientRect())
        return a.right<=b.left+1&&b.right<=c.left+1&&c.right<=innerWidth
      }))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/match-draft'+width+'.jpg'})
      await open()
      assert.match(await p.locator(selector+' option:checked').textContent(),/Clash Lane/)
      assert.equal(await p.locator('optgroup[label=Enemies] option').count(),5)
      assert.equal(await p.locator('optgroup[label=Allies] option').count(),4)
      await close()
      await press('#lanePick')
      await press('[data-position=mid]')
      await press('#applyLane')
      await press('.ally')
      await press('[data-bot="142"]')
      await p.selectOption('#botSpell','intimidate')
      await press('#applyTeams')
      await open()
      assert.equal(await p.inputValue(selector),'142')
      assert.match(await p.innerText('.attributes header'),/Mid Lane/)
      assert.match(await p.innerText('.matchSpells td:last-child'),/Intimidate\s*90s/)
      assert.equal(await p.innerText('.matchSpells td:first-of-type small'),'120s')
      assert.match(await p.innerText('.attributeScroll > small'),/recommended bot Arcana/)
      assert.equal(await p.innerText('.comparing thead th:last-child small'),'Enemy')
      await press('#compareSkills')
      const skill=value=>press('.matchupSkills button[value="'+value+'"]')
      const pair=()=>p.locator('.skillPair article').allTextContents()
      await skill('common')
      assert.match((await pair())[1],/Enemy · Angela.*Intimidate/s)
      await skill('2')
      assert.ok((await pair()).every(s=>s.includes('Unlocks at Lv. 4')))
      for(let i=0;i<3;i++)await press('[aria-label="Next level"]')
      assert.ok((await pair()).every(s=>s.includes('Rank 1')))
      await p.waitForFunction(()=>[...document.querySelectorAll('.skillPair img')].every(i=>i.naturalWidth))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/skillpair'+width+'.jpg'})
      if(!hasTouch){
        await p.locator('.matchupSkills button[value="2"]').focus()
        await p.keyboard.press('ArrowRight')
        assert.equal(await p.getAttribute('.matchupSkills [aria-pressed=true]','value'),'common')
      }
      await skill('passive')
      assert.ok((await pair()).every(s=>s.includes('Passive')))
      assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.comparePicker,.matchupSkills,.skillPair article,.matchupSkills nav button:not([hidden])')]
        .filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.tagName)),[])
      await press('#compareSkills')
      assert.equal(await p.inputValue('#heroLevel'),'4')
      for(let i=0;i<3;i++)await press('[aria-label="Previous level"]')
      const initial=await hp()
      await p.waitForFunction(()=>[...document.querySelectorAll('.attributes img')].every(i=>i.naturalWidth>0))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/matchup'+width+'.jpg'})
      assert.ok(await p.evaluate(()=>['.attributes','.attributeScroll','.comparePicker'].every(s=>{
        const box=document.querySelector(s)
        return box.scrollWidth<=box.clientWidth+1&&box.getBoundingClientRect().bottom<=innerHeight+1
      })))
      await press('.maxLevel')
      assert.ok((await hp()).every((n,i)=>+n>+initial[i]))
      const unequipped=await hp()
      await p.selectOption('#gearCount','3')
      assert.equal(await p.locator('.gearPair img').count(),6)
      await p.selectOption('#gearCount','6')
      assert.equal(await p.locator('.gearPair img').count(),12)
      assert.ok((await hp()).every((n,i)=>+n>+unequipped[i]))
      await p.waitForFunction(()=>[...document.querySelectorAll('.gearPair img')].every(i=>i.naturalWidth))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/gearstats'+width+'.jpg'})
      await press('#compareSkills')
      await skill('2')
      assert.match((await pair())[1],/12s.*501 per strike/s)
      assert.ok(await p.evaluate(()=>['.attributes','.gearPair','.matchupSkills','.comparePicker'].every(s=>{
        const el=document.querySelector(s)
        return el.scrollWidth<=el.clientWidth+1&&el.clientHeight>=30
      })))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/gearskills'+width+'.jpg'})
      await p.selectOption('#gearCount','0')
      assert.match((await pair())[1],/20s.*239 per strike/s)
      await press('#compareSkills')
      assert.deepEqual(await hp(),unequipped)
      const ally=await p.locator('optgroup[label=Allies] option').first().getAttribute('value')
      await p.selectOption(selector,ally)
      assert.equal(await p.inputValue('#heroLevel'),'15')
      assert.equal(await p.innerText('.comparing thead th:last-child small'),'Ally')
      await p.selectOption(selector,'')
      assert.equal(await p.locator('.matchSpells').count(),0)
      await close()
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!window.check){
            const enemy=this.heroes.find(h=>h.team===1&&h.hero.id===142)
            window.check=[this.player.max,enemy.max,enemy.common]
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.check)
      assert.deepEqual(await p.evaluate(()=>window.check),[...initial.map(Number),'intimidate'])
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,height,'Draft comparison matches live heroes and common skill')
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
