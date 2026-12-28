const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  const canvas=process.env.CANVAS==='1'
  try{
    for(const [width,height,id] of [[1280,720,537],[568,320,110],[320,568,537],[390,844,110],[844,390,110]]){
      const touch=width!==1280,p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      const press=s=>touch?p.tap(s):p.click(s)
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("'+(id===537?'Devara':'Garuda')+'")')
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
      const failFirst=canvas&&width===390
      let attempts=0
      await p.route('**/'+id+'-dead.json',async route=>{
        await hold
        attempts++
        if(failFirst&&attempts===1)await route.abort()
        else await route.continue()
      })
      let start
      if(canvas){
        const map=new Promise(resolve=>start=resolve)
        await p.route('**/terrain/battlefield*.webp',async route=>{await map;await route.continue()})
        await p.route('**/field.js',async route=>{
          const response=await route.fetch()
          const body=(await response.text()).replace('models.set(u,body);scene.add(body)',`
            models.set(u,body);scene.add(body)
            if(u===game.player)window.playerModel=body
          `)
          await route.fulfill({response,body})
        })
      }
      const offlineSky=width===844
      if(offlineSky)await p.route('**/lineup-sky.png',route=>route.abort())
      // The held field keeps the signal controls out of the DOM.
      // Their artwork should already be on its way on a phone.
      const signals=new Set()
      // A failed warmup must not block entry or leave an empty chat button.
      if(offlineSky)await p.route('**/ping-chat.png',r=>r.abort(),{times:1})
      p.on('request',req=>{
        const icon=req.url().match(/\/ping-(attack|retreat|gather|chat)\.png$/)
        if(icon)signals.add(icon[1])
      })
      await press('.confirm button')
      await p.waitForFunction(()=>document.querySelectorAll('.lineup [aria-busy=false]').length===9)
      assert.equal(await p.locator('#directSignals').count(),0)
      if(touch)assert.deepEqual([...signals].sort(),['attack','chat','gather','retreat'])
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
      const value=bars.find(bar=>bar.player).value
      assert.equal(await p.locator('.lineup [data-percent]').count(),1)
      assert.equal(await p.getAttribute('.lineup .you span','data-percent'),value+'%')
      assert.equal(await p.locator('.lineup em:visible').count(),9)
      for(const bar of bars){
        assert.ok(bar.player?bar.value>0&&bar.value<100:bar.value===100)
        assert.ok(Math.abs(bar.width-bar.value/100)<.015)
      }
      if(touch)assert.ok(await p.evaluate(()=>{
        const loading=document.querySelector('.loading'),stick=document.querySelector('#stick img')
        return Number(getComputedStyle(loading).zIndex)>Number(getComputedStyle(stick).zIndex)
      }))
      await p.waitForFunction(()=>document.querySelector('.loading').getAnimations({subtree:true}).length===0)
      const bounds=await p.evaluate(()=>{
        const [upper,lower]=[...document.querySelectorAll('.lineup')].map(e=>e.getBoundingClientRect())
        return [...document.querySelectorAll('.loadingHint,.vsMark')].every(e=>{
          const r=e.getBoundingClientRect()
          return r.top>=upper.bottom-1&&r.bottom<=lower.top+1
        })
      })
      assert.ok(bounds,'center strip covers a team')
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'prepared'+width+'.jpg'})
      const overflow=await p.evaluate(()=>[...document.querySelectorAll('.lineup article,.lineup span,.lineup b,.lineup small')].filter(el=>el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1).map(el=>[el.tagName,el.textContent.trim(),el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight]))
      assert.deepEqual(overflow,[])
      await press('.you .inspectHero')
      assert.equal(await p.textContent('.hintText b:first-child'),'Spell · Intimidate · 90s')
      await press('.you .inspectHero')
      assert.equal(await p.isVisible('#heroHint'),false)
      await press('.loadingHint:first-of-type')
      await p.waitForSelector('#heroHint')
      await press('.hintIcons button:last-child')
      assert.match(await p.textContent('.hintText b'),/^Passive/)
      await p.keyboard.press('Escape')
      await p.waitForSelector('#heroHint',{state:'hidden'})
      await press('.loadingHint:last-of-type')
      await p.waitForSelector('#heroHint.enemy')
      await p.waitForFunction(()=>[...document.querySelectorAll('.hintIcons img')].every(i=>i.naturalWidth))
      assert.equal(await p.locator('.heroProgress[aria-valuenow="100"]').count(),9)
      // An open bubble must never hold a completed load.
      if(canvas){
        const value=await p.locator('.loading progress').evaluate(node=>node.value)
        assert.ok(value>0&&value<100)
        // A late required hero clip cannot delay the software battlefield.
        start()
      }else release()
      await p.waitForSelector('#score b')
      if(canvas){
        assert.ok(await p.evaluate(()=>window.playerModel?.clips.Atk1&&!playerModel.clips.Dead))
        release()
        await p.waitForFunction(()=>playerModel.clips.Dead)
        assert.equal(attempts,failFirst?2:1)
      }
      if(touch){
        const icons=p.locator('#directSignals img,#shareSkill img')
        assert.equal(await icons.count(),4)
        await icons.evaluateAll(list=>Promise.all(list.map(i=>i.decode())))
      }
      assert.equal(await p.locator('#heroHint').count(),0)
      assert.equal(await p.getAttribute('#common','aria-label'),'Intimidate')
      assert.deepEqual(errors,[])
      console.log(width,height,'Draft spells, full portrait, per-hero loading and battle OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
