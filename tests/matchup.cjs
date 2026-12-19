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
      const selector='.comparePicker select'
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
      const initial=await hp()
      await p.waitForFunction(()=>[...document.querySelectorAll('.attributes img')].every(i=>i.naturalWidth>0))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/matchup'+width+'.jpg'})
      assert.ok(await p.evaluate(()=>['.attributes','.attributeScroll','.comparePicker'].every(s=>{
        const box=document.querySelector(s)
        return box.scrollWidth<=box.clientWidth+1&&box.getBoundingClientRect().bottom<=innerHeight+1
      })))
      await press('.maxLevel')
      assert.ok((await hp()).every((n,i)=>+n>+initial[i]))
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
