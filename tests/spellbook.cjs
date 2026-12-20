const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[740,320],[390,844],[320,568],[360,360]]){
      const touch=width<1000,reduced=width===320
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
        reducedMotion:reduced?'reduce':'no-preference'})
      const errors=[],clips=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('request',r=>{
        if(/\/demos\/[a-z]+\.webp$/.test(r.url()))clips.push(r.url())
      })
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      const press=s=>touch?p.tap(s):p.click(s)
      const src=()=>p.getAttribute('#commonPick img','src')
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      const before=await src()
      await press('#commonPick')
      await p.waitForFunction(()=>document.querySelector('dialog[open] .spellDemo img')?.naturalWidth===420)
      const book=p.locator('.spellbook')
      const animations=await book.evaluate(async el=>{
        const a=el.getAnimations({subtree:true}).filter(a=>a.effect.getKeyframes().length>10)
        await Promise.all(a.map(e=>e.finished))
        return a.map(e=>e.effect.getKeyframes().length)
      })
      assert.deepEqual(animations,reduced?[]:[21,21,21,21])
      const toggles=book.locator('[data-common]')
      const keys=await toggles.evaluateAll(list=>list.map(b=>b.dataset.common))
      const supported=await p.evaluate(async()=>Object.keys((await import('./common.js')).commonSkills))
      assert.deepEqual([...keys].sort(),supported.sort())
      const fit=async()=>{
        const bad=await book.evaluate(el=>{
          const bad=[]
          for(const b of el.querySelectorAll('button')){
            const r=b.getBoundingClientRect()
            if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
              !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push(b.outerHTML.slice(0,80))
          }
          for(const b of el.querySelectorAll('header,div,aside,aside p'))if(b.scrollWidth>b.clientWidth+1)bad.push(b.tagName)
          return bad
        })
        assert.deepEqual(bad,[],width+' fit')
      }
      await fit()
      const title=()=>p.textContent('.spellbook h3')
      if(!touch){
        await p.hover('[data-common=heal]')
        await p.waitForFunction(()=>document.querySelector('.spellbook h3').textContent==='Heal')
        assert.equal(await book.locator('.spellDemo img').getAttribute('src'),'assets/spell-heal.png')
        await p.keyboard.press('ArrowLeft')
      }else{
        const target=book.locator('[data-common=smite]')
        if(!process.env.WEBKIT){
          const cdp=await p.context().newCDPSession(p)
          const r=await target.boundingBox()
          await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]})
          await p.waitForTimeout(400)
          await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        }else{
          await target.dispatchEvent('pointerdown',{pointerId:7,pointerType:'touch',isPrimary:true})
          await p.waitForTimeout(400)
          await target.dispatchEvent('pointerup',{pointerId:7,pointerType:'touch',isPrimary:true})
          await target.dispatchEvent('click',{detail:1})
        }
      }
      assert.equal(await title(),'Smite')
      assert.equal(await p.evaluate(()=>document.activeElement.dataset.common),'smite')
      await book.locator('.spellDemo img').evaluate(img=>img.decode())
      assert.equal(await src(),before)
      assert.ok(await book.isVisible())
      assert.deepEqual(clips,[])
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/spell-')+width+'-detail.jpg'})
      if(touch)await press('.spellDemo')
      else await p.keyboard.press('Space')
      await p.waitForFunction(()=>document.querySelector('.spellDemo img').src.endsWith('/smite.webp')&&document.querySelector('.spellDemo img').naturalWidth===420)
      const still=await p.locator('.spellDemo').screenshot()
      await p.waitForTimeout(755)
      assert.notDeepEqual(await p.locator('.spellDemo').screenshot(),still)
      assert.equal(clips.length,1)
      await press('.spellDemo')
      assert.equal(await book.locator('.spellDemo').getAttribute('aria-pressed'),'false')
      if(!touch){
        for(const key of keys){
          await p.focus('[data-common='+key+']')
          await p.keyboard.press('Space')
          await p.waitForFunction(k=>{
            const pic=document.querySelector('.spellDemo img')
            return pic.src.endsWith('/'+k+'.webp')&&pic.complete&&pic.naturalWidth===420
          },key)
          await fit()
        }
      }
      await press('.spellbook header button')
      await book.waitFor({state:'hidden'})
      assert.equal(await src(),before)
      await press('#commonPick')
      await p.keyboard.press('Escape')
      await book.waitFor({state:'hidden'})
      assert.equal(await src(),before)
      await press('#commonPick')
      await press('[data-common=teleport]')
      assert.equal(await src(),'assets/skills/common-teleport.png')
      assert.deepEqual(errors,[])
      console.log(width,height,'skill details, playback, cancellation and selection passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
