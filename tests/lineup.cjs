const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,id] of [[1280,720,537],[568,320,110],[320,568,537],[390,844,110],[844,390,110]]){
      const touch=width!==1280,p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child('+(id===537?21:20)+')')
      await press('#commonPick')
      await press('[data-common=intimidate]')
      const spells=await p.locator('.ally .draftSpell').evaluateAll(badges=>badges.map(b=>b.title))
      assert.equal(spells.length,5)
      assert.equal(spells[0],'Intimidate')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/draft-spells'+width+'.jpg'})
      await p.evaluate(async id=>{
        const {recordMatch}=await import('./history.js')
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        for(let i=0;i<(innerWidth===390?170:5);i++){
          const g=new Match(heroes.find(h=>h.id===id))
          g.winner=0
          recordMatch(g)
        }
      },id)
      let release
      const hold=new Promise(resolve=>release=resolve)
      await p.route('**/'+id+'-dead.json',async route=>{await hold;await route.continue()})
      const offlineSky=width===844
      if(offlineSky)await p.route('**/lineup-sky.png',route=>route.abort())
      await press('.confirm button')
      await p.waitForFunction(()=>document.querySelectorAll('.lineup [aria-busy=false]').length===9)
      assert.equal(await p.getAttribute('.lineup [aria-busy=true]','data-hero'),String(id))
      assert.equal(await p.getAttribute('.lineup .you img','src'),'./assets/'+id+'-card.png')
      assert.deepEqual(await p.locator('.lineup span').evaluateAll(nodes=>nodes.slice(0,5).map(n=>n.textContent)),spells)
      await p.waitForFunction(()=>[...document.querySelectorAll('.lineup img')].every(i=>i.naturalWidth))
      assert.ok(await p.locator('.lineup .avatar').count())
      if(offlineSky){
        assert.equal(await p.locator('.lineup canvas').count(),0)
        assert.ok(await p.locator('.lineup .avatar img:visible').count())
      }else await p.waitForFunction(()=>[...document.querySelectorAll('.lineup .avatar')].every(f=>f.querySelector('canvas')))
      assert.equal(await p.locator('.lineup .bust canvas').count(),0)
      assert.equal(await p.locator('.lineup .proficiency').count(),1)
      assert.match(await p.getAttribute('.lineup .you .proficiency','aria-label'),width===390?/Proficiency 5 · 3400 points/:/Proficiency 2 · 100 \/ 400/)
      const pennant=width===390?'proficiency-loading-max.png':'proficiency-loading.png'
      assert.ok(await p.locator('.lineup .you .proficiency').evaluate(async(el,file)=>{
        const image=new Image()
        image.src='assets/'+file
        await image.decode()
        return getComputedStyle(el).backgroundImage.includes(file)&&image.naturalWidth===54&&image.naturalHeight===56
      },pennant))
      const bars=await p.locator('.lineup .heroProgress').evaluateAll(list=>list.map(bar=>({
        value:Number(bar.getAttribute('aria-valuenow')),
        width:bar.getBoundingClientRect().width/bar.parentElement.clientWidth,
        player:bar.parentElement.classList.contains('you')
      })))
      assert.equal(bars.length,10)
      for(const bar of bars){
        assert.ok(bar.player?bar.value>0&&bar.value<100:bar.value===100)
        assert.ok(Math.abs(bar.width-bar.value/100)<.015)
      }
      if(touch)assert.ok(await p.evaluate(()=>{
        const loading=document.querySelector('.loading'),stick=document.querySelector('#stick img')
        return Number(getComputedStyle(loading).zIndex)>Number(getComputedStyle(stick).zIndex)
      }))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/prepared'+width+'.jpg'})
      const overflow=await p.evaluate(()=>[...document.querySelectorAll('.lineup article,.lineup span,.lineup b,.lineup small')].filter(el=>el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1).map(el=>[el.tagName,el.textContent.trim(),el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight]))
      assert.deepEqual(overflow,[])
      release()
      await p.waitForSelector('#score b')
      assert.equal(await p.getAttribute('#common','aria-label'),'Intimidate')
      assert.deepEqual(errors,[])
      console.log(width,height,'Draft spells, full portrait, per-hero loading and battle OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
