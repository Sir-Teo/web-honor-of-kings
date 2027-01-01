const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      const row=name=>p.locator('.attributes tbody tr').filter({hasText:name}).locator('td').allTextContents()
      const snap=async name=>{
        if(process.env.STATS_CAPTURE)await p.screenshot({path:process.env.STATS_CAPTURE+width+name+'.jpg'})
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#heroes')
      await p.waitForFunction(()=>[...document.querySelectorAll('.roster img,#heroStats img,#arcanaPick img')].every(i=>i.naturalWidth>0))
      await p.waitForFunction(()=>document.querySelector('.stage canvas,.stage img'))
      await snap('heroes')
      if(hasTouch)await press('#heroStats')
      else await p.keyboard.press('s')
      await press('#compareSkills')
      assert.equal(await p.locator('.skillPair article').count(),1)
      await p.selectOption('#compareHero','153')
      await press('.matchupSkills [value="3"]')
      assert.ok(await p.locator('.matchupSkills').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      assert.match(await p.innerText('.skillPair'),/Shadow.*24s/s)
      await p.selectOption('#compareHero','142')
      assert.equal(await p.getAttribute('.matchupSkills [aria-pressed=true]','value'),'2')
      await p.selectOption('#compareHero','')
      await press('#compareSkills')
      await p.selectOption('#compareHero','193')
      assert.deepEqual(await row('Move speed'),['404.25','423.5'])
      assert.deepEqual(await row('Speed out of combat'),['404.25','434.5'])
      assert.ok(await p.locator('.attributeScroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      await p.locator('.attributes tbody tr').filter({hasText:'Speed out of combat'}).scrollIntoViewIfNeeded()
      await snap('rested')
      await p.selectOption('#compareHero','')
      assert.deepEqual(await row('Speed out of combat'),[])
      await p.focus('#heroLevel')
      assert.deepEqual(await row('Physical attack'),['175','—','175'])
      assert.deepEqual(await row('Critical damage'),['185%','—','185%'])
      if(hasTouch)await press('[aria-label="Next level"]')
      else await p.keyboard.press('ArrowRight')
      assert.deepEqual(await row('HP per 5s'),['59','+50','109'])
      assert.deepEqual(await row('MP per 5s'),[])
      assert.deepEqual(await row('Max HP'),['3945','+1187','5132'])
      await press('.maxLevel')
      assert.deepEqual(await row('Physical defense'),['423','+23','446'])
      await press('[aria-label="Previous level"]')
      assert.equal(await p.inputValue('#heroLevel'),'14')
      await press('[aria-label="Close attributes"]')
      await press('.roster button:nth-child(2)')
      await press('#arcanaPick')
      await p.selectOption('.arcEditor select','Tank')
      await press('[data-save]')
      await press('#heroStats')
      await press('.maxLevel')
      assert.deepEqual(await row('HP per 5s'),['77','+50','127'])
      assert.deepEqual(await row('MP per 5s'),['32','—','32'])
      assert.deepEqual(await row('Max HP'),['6071','+1187','7258'])
      assert.deepEqual(await row('Max mana'),['1280','—','1280'])
      assert.deepEqual(await row('Physical defense'),['360','+23','383'])
      assert.ok(await p.locator('.attributeScroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      await snap('panel')
      const compare='#compareHero'
      assert.equal(await p.locator(compare+' option').count(),21)
      await p.selectOption(compare,'166')
      assert.deepEqual(await row('Max HP'),['7258','9252'])
      assert.deepEqual(await row('Max mana'),['1280','—'])
      assert.deepEqual(await row('Physical defense'),['383','446'])
      assert.deepEqual(await row('Attack speed bonus'),['36%','24%'])
      assert.ok(await p.locator('.attributeScroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      assert.deepEqual(await row('Move speed'),['378','404.25'])
      await p.selectOption(compare,'109')
      assert.deepEqual(await row('Attack range'),['650','600'])
      await p.selectOption(compare,'537')
      assert.deepEqual(await row('Attack range'),['650','600'])
      await p.selectOption(compare,'166')
      assert.deepEqual(await row('HP per 5s'),['127','156'])
      assert.deepEqual(await row('MP per 5s'),['32','—'])
      assert.deepEqual(await row('Cooldown reduction'),['5%','5%'])
      await snap('compare')
      await press('[aria-label="Previous level"]')
      assert.notDeepEqual(await row('Max HP'),['7258','9252'])
      await p.selectOption(compare,'')
      assert.equal(await p.inputValue('#heroLevel'),'14')
      await press('.maxLevel')
      assert.deepEqual(await row('Max HP'),['6071','+1187','7258'])
      await press('[aria-label="Close attributes"]')
      if(!hasTouch){
        const mismatches=await p.evaluate(async()=>{
          const {xpNeeded}=await import('./skill-order.js')
          const {levelUnit}=await import('./skill-preview.js')
          const {Match}=await import('./game.js')
          const {heroes}=await import('./heroes.js')
          const {settings}=await import('./settings.js')
          const failures=[]
          const buttons=document.querySelectorAll('.roster button')
          for(const [i,h] of heroes.entries()){
            buttons[i].click()
            document.querySelector('#heroStats').click()
            document.querySelector('.maxLevel').click()
            const values=Object.fromEntries([...document.querySelectorAll('.attributes tbody tr')].map(r=>[r.cells[0].textContent,parseFloat(r.cells[3].textContent)]))
            const selector=document.querySelector('#compareHero')
            selector.selectedIndex=1
            selector.dispatchEvent(new Event('change'))
            for(const r of document.querySelectorAll('.attributes tbody tr')){
              const name=r.cells[0].textContent
              if(name in values&&values[name]!==parseFloat(r.cells[1].textContent))failures.push([h.name,name,'comparison'])
            }
            const g=new Match(h,settings),u=g.player
            Object.assign(u,{x:50,y:50})
            g.bot=g.defend=()=>{}
            for(let level=2;level<=15;level++){u.xp=xpNeeded(u.level);g.tick(1/30)}
            u.ranks=levelUnit(h,settings,15).ranks
            u.combatUntil=g.time+5
            for(const [name,n] of Object.entries({
              'Max HP':u.max,'Physical attack':u.atk,'Move speed':g.walkSpeed(u)*100,'Attack range':100*h.range,
              'Attack speed bonus':100*((({112:.8,129:1.05,152:.8,169:.95})[u.hero.id]??1)/u.interval-1),
              'Physical defense':u.baseDefense.armor+(u.bonus.armor||0),
              'Magic defense':u.baseDefense.resist+(u.bonus.resist||0)
            }))if(!(Math.abs(values[name]-n)<.01))failures.push([h.name,name,n,values[name]])
            document.querySelector('.attributes header button').click()
          }
          return failures
        })
        assert.deepEqual(mismatches,[])
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'attributes and Arcana totals OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
