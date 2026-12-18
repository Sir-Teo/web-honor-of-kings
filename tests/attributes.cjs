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
      assert.deepEqual(await row('Physical attack'),['175','+29','204'])
      if(hasTouch)await press('[aria-label="Next level"]')
      else await p.keyboard.press('ArrowRight')
      assert.deepEqual(await row('Max HP'),['3945','—','3945'])
      await press('.maxLevel')
      assert.deepEqual(await row('Physical defense'),['423','—','423'])
      await press('[aria-label="Previous level"]')
      assert.equal(await p.inputValue('#heroLevel'),'14')
      await press('[aria-label="Close attributes"]')
      await press('.roster button:nth-child(2)')
      await press('#arcanaPick')
      await p.selectOption('.arcEditor select','Tank')
      await press('[data-save]')
      await press('#heroStats')
      await press('.maxLevel')
      assert.deepEqual(await row('Max HP'),['6071','+1187','7258'])
      assert.deepEqual(await row('Max mana'),['1280','—','1280'])
      assert.deepEqual(await row('Physical defense'),['360','+23','383'])
      assert.ok(await p.locator('.attributeScroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      await snap('panel')
      await press('[aria-label="Close attributes"]')
      if(!hasTouch){
        const mismatches=await p.evaluate(async()=>{
          const {Match}=await import('./game.js')
          const {heroes}=await import('./heroes.js')
          const {settings}=await import('./lobby.js')
          const failures=[]
          const buttons=document.querySelectorAll('.roster button')
          for(const [i,h] of heroes.entries()){
            buttons[i].click()
            document.querySelector('#heroStats').click()
            document.querySelector('.maxLevel').click()
            const values=Object.fromEntries([...document.querySelectorAll('.attributes tbody tr')].map(r=>[r.cells[0].textContent,parseFloat(r.cells[3].textContent)]))
            const g=new Match(h,settings),u=g.player
            g.bot=g.defend=()=>{}
            for(let level=2;level<=15;level++){u.xp=120+u.level*20;g.tick(1/30)}
            for(const [name,n] of Object.entries({
              'Max HP':u.max,'Physical attack':u.atk,'Move speed':u.speed*50,
              'Attack speed bonus':100*(.76/u.interval-1),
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
