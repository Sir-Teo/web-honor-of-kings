const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launch()
  try{
    for(const [width,height,library] of [[1280,720,true],[320,568,false],[568,320,true],[390,844,false]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',err=>errors.push(err.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(7000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press(library?'#heroes':'#play')
      await press('.roster button:has-text("Angela")')
      await press('.skills button:nth-child(3)')
      if(hasTouch)await press('#skillDetails')
      else await p.keyboard.press('d')
      const text=()=>p.innerText('.rankScroll')
      assert.match(await text(),/159 per strike/)
      await press('.skillPreview label')
      assert.match(await text(),/150 per strike/)
      if(hasTouch)await press('.skillPreview nav button:nth-child(2)')
      else await p.keyboard.press('ArrowLeft')
      assert.equal(await p.locator('.rankScroll tbody tr').count(),6)
      assert.match(await text(),/60 MP/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/ranks'+width+'.jpg'})
      assert.ok(await p.evaluate(()=>{
        const scroll=document.querySelector('.rankScroll')
        return scroll.scrollWidth<=scroll.clientWidth&&scroll.clientHeight>110
      }))
      await p.locator('.rankScroll tbody tr:last-child').scrollIntoViewIfNeeded()
      const firstLevel=()=>p.textContent('.rankScroll tbody tr:first-child td')
      assert.equal(await firstLevel(),'2')
      await press('.planLine button')
      await press('[data-rank="1"]')
      await press('.orderEditor .gold')
      await p.waitForSelector('.orderEditor',{state:'detached'})
      assert.equal(await firstLevel(),'1')
      await press('.planLine button')
      await press('[data-rank="0"]')
      await press('.orderEditor header button')
      await p.waitForSelector('.orderEditor',{state:'detached'})
      assert.equal(await firstLevel(),'1')
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')).orders[142][0]),1)
      await press('.skillPreview nav button:last-child')
      assert.match(await text(),/Flame Incantation/)
      assert.deepEqual(await p.locator('.passiveLevels tbody th').allTextContents(),['1','8','15'])
      assert.match(await text(),/\+10 damage per Burning stack/)
      await press('.skillPreview label')
      assert.match(await text(),/\+11 damage per Burning stack/)
      if(hasTouch)await press('.skillPreview header button')
      else await p.keyboard.press('Escape')
      await press('.roster button:has-text("Wukong")')
      if(hasTouch){
        await press('.skills .passive')
        await press('#skillDetails')
      }else{
        await p.keyboard.press('p')
        await p.keyboard.press('d')
      }
      assert.match(await text(),/The Great Sage/)
      await press('.skillPreview label')
      assert.match(await text(),/956 empowered damage · 1434 critical/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/passive'+width+'.jpg'})
      await press('.skillPreview header button')
      await press('.roster button:has-text("Gao Changgong")')
      await press('.skills button:nth-child(4)')
      await press('#skillDetails')
      assert.match(await text(),/18s/)
      assert.equal(await p.locator('.rankScroll tbody tr').count(),4)
      if(width===320){
        await press('.skillPreview header button')
        const overflow=await p.evaluate(async()=>{
          const {heroes}=await import('./heroes.js')
          const {showSkillPreview}=await import('./skill-preview-ui.js')
          const dialog=document.querySelector('dialog'),problems=[]
          for(const hero of heroes){
            showSkillPreview(dialog,hero,0,{orders:{},arcana:{}},()=>{})
            for(const tab of dialog.querySelectorAll('nav button')){
              tab.click()
              const scroll=dialog.querySelector('.rankScroll')
              if(scroll.scrollWidth>scroll.clientWidth+1||dialog.scrollWidth>dialog.clientWidth+1||
                dialog.scrollHeight>dialog.clientHeight+1)problems.push([hero.name,tab.title])
            }
            dialog.close()
          }
          return problems
        })
        assert.deepEqual(overflow,[])
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'Skill previews OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
