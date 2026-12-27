const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[390,844,true],[740,320,true],[320,568,true],[844,390,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
        reducedMotion:width===320?'reduce':'no-preference'})
      p.setDefaultTimeout(8000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=sel=>touch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#difficulty [value=Hard]')
      await press('#settings')
      const toggle=p.locator('[name=matchConfirm]')
      assert.equal(await toggle.isChecked(),false)
      await toggle.check()
      await press('.settings > .gold')
      await p.waitForFunction(()=>JSON.parse(localStorage.getItem('hok.preferences')).matchConfirm===true)
      const plan={order:['Clash Lane','Jungle'],fill:false,starters:{Jungle:167,'Clash Lane':123}}
      await p.evaluate(prepick=>{
        const saved=JSON.parse(localStorage.getItem('hok.preferences'))
        localStorage.setItem('hok.preferences',JSON.stringify({...saved,prepick}))
      },plan)
      await p.reload()
      await press('#play')
      await p.waitForSelector('.readyClock')
      await p.evaluate(async()=>{
        await document.fonts.ready
        await Promise.all([...document.querySelectorAll('.matchConfirm img')].map(img=>img.decode()))
      })
      await p.waitForTimeout(500)
      if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'ready'+width+'.jpg'})
      assert.equal(await p.locator('.readyPlayer').count(),10)
      assert.equal(await p.locator('.readyTeam .own').count(),1)
      assert.match(await p.locator('.readyHeading').innerText(),/Hard AI · Hero Selection/)
      // Rotate the same open dialog through compact screens and both sides
      // of the team layout breakpoint. Confirm and Cancel must never share a tap.
      const sizes=width===320?[[740,260],[480,320],[384,320],[385,320],[480,400],[480,401],[640,530],[320,260]]:[]
      for(const [w,h] of [[width,height],...sizes]){
        if(w!==width||h!==height)await p.setViewportSize({width:w,height:h})
        assert.deepEqual(await p.evaluate(()=>{
          const nodes=document.querySelectorAll('.readyBoard button,.readyHeading,.readyPlayer,.readyPlayer span,.readyClock,.readyCount')
          const seen=[],bad=[]
          for(const el of nodes){
            const r=el.getBoundingClientRect(),name=el.className||el.tagName
            if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)bad.push(name+' clipped')
            for(const [other,s] of seen)if(Math.min(r.right,s.right)>Math.max(r.left,s.left)+.5&&
              Math.min(r.bottom,s.bottom)>Math.max(r.top,s.top)+.5)bad.push(name+' overlaps '+other)
            seen.push([name,r])
          }
          return bad
        }),[],w+'×'+h+' match confirmation')
      }
      if(sizes.length){
        await p.keyboard.press('ArrowRight')
        assert.ok(await p.locator('.readyCancel').evaluate(el=>document.activeElement===el))
        await p.keyboard.press('ArrowLeft')
        assert.ok(await p.locator('.readyAccept').evaluate(el=>document.activeElement===el))
      }
      if(touch)await press('.readyCancel')
      else{
        await p.keyboard.press('ArrowDown')
        assert.ok(await p.locator('.readyCancel').evaluate(el=>document.activeElement===el))
        await p.keyboard.press('Escape')
      }
      await p.waitForSelector('dialog',{state:'hidden'})
      if(sizes.length)await p.setViewportSize({width,height})
      assert.ok(await p.locator('#play').evaluate(el=>document.activeElement===el))
      assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')).prepick),plan)
      await press('#play')
      await p.evaluate(()=>{
        const now=performance.now.bind(performance)
        performance.now=()=>now()+31000
      })
      await p.waitForSelector('dialog',{state:'hidden'})
      assert.equal(await p.locator('.draft').count(),0)
      await p.reload()
      if(touch)await press('#banPick')
      else await p.keyboard.press('d')
      assert.match(await p.locator('.readyHeading').innerText(),/Hard AI · Draft/)
      if(touch)await press('.readyAccept')
      else await p.keyboard.press('Enter')
      await p.waitForSelector('.banPick[data-phase=intent]')
      await p.reload()
      if(touch)await press('#play')
      else await p.keyboard.press('Enter')
      await p.waitForSelector('.readyAccept')
      if(touch)await press('.readyAccept')
      else await p.keyboard.press('Enter')
      await p.waitForSelector('.draft .confirm')
      assert.match(await p.locator('#lanePick.fixedLane').textContent(),/Jungle|Clash/)
      assert.ok(['Wukong','Lu Bu'].includes(await p.locator('.bio h1').textContent()))
      assert.equal(await p.locator('.matchConfirm').count(),0)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,'settings, cancel, timeout, draft and quick selection passed')
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
