const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,reduced] of [[1280,720,false],[320,568,false],[740,320,true],[390,844,false],[568,320,false]]){
      const touch=width<1000
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:reduced?'reduce':'no-preference'})
      const press=s=>touch?page.tap(s):page.click(s)
      const key=s=>page.keyboard.press(s)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(5000)
      await page.goto('http://127.0.0.1:4180/')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const {snapshot}=await import('./history.js')
        const g=new Match(heroes.find(h=>h.id===152))
        g.time=630;g.score=[20,13]
        Object.assign(g.player,{kills:7,deaths:2,assists:8,damage:56475,gold:13735})
        Object.assign(g.heroes[1],{kills:13,deaths:3,assists:6,damage:77540,gold:15800})
        g.heroes[5].damage=999999
        const reports=[3400,410,100,80].map((points,index)=>{
          g.winner=index===1?1:0
          return {...snapshot(g,Date.now()-index*700000),totals:{152:points}}
        })
        localStorage.setItem('hok.history.v1',JSON.stringify(reports))
      })
      const saved=()=>page.evaluate(()=>localStorage.getItem('hok.history.v1'))
      const original=await saved()
      await press('#history')
      await press('[data-match="2"]')
      await press('[data-panel="1"]')
      if(touch)await press('.proficiencyGain')
      else await key('p')
      const panel=page.locator('.profitReport')
      await panel.waitFor()
      if(reduced)assert.equal(await panel.evaluate(d=>d.getAnimations({subtree:true}).length),0)
      await panel.evaluate(async el=>{
        await Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished))
        await Promise.all([...el.querySelectorAll('img')].map(img=>img.decode()))
        await document.fonts.ready
      })
      if(process.env.BOW_CAPTURE)await page.screenshot({path:process.env.BOW_CAPTURE+'progress'+width+'.jpg'})
      assert.equal(await panel.locator('.tierGain strong').innerText(),'Tier 1 → 2')
      assert.equal(await panel.locator('.tierGain small').innerText(),'100 points')
      assert.equal(await panel.locator('[data-axis="2"] b').innerText(),'75%')
      assert.equal(await panel.locator('.comparison strong').innerText(),'77,540')
      assert.deepEqual(await panel.evaluate(el=>{
        const bad=[]
        if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)bad.push([el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight])
        for(const b of el.querySelectorAll('button')){
          const r=b.getBoundingClientRect()
          if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight||b.scrollWidth>b.clientWidth+1||
            !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push(b.innerText)
        }
        return bad
      }),[],width+' panel layout')
      if(touch)await press('[data-axis="4"]')
      else await key('ArrowRight')
      assert.equal(await panel.locator('.comparison strong').innerText(),'7.5')
      if(touch)await press('.profitReport header button')
      else await key('Escape')
      await panel.waitFor({state:'detached'})
      assert.ok(await page.locator('.proficiencyGain').evaluate(b=>b===document.activeElement))
      assert.equal(await page.getAttribute('[data-panel="1"]','aria-pressed'),'true')
      await press('#backHistory')
      await press('[data-match="3"]')
      await press('.proficiencyGain')
      await panel.evaluate(async el=>Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished)))
      assert.deepEqual(await panel.locator('.profitMeter i').evaluateAll(nodes=>nodes.map(el=>
        Math.round(100*el.getBoundingClientRect().width/el.offsetWidth))),[80,60])
      if(process.env.BOW_CAPTURE)await page.screenshot({path:process.env.BOW_CAPTURE+'meter'+width+'.jpg'})
      await key('Escape')
      await panel.waitFor({state:'detached'})
      await press('#backHistory')
      await press('[data-match="0"]')
      await press('.proficiencyGain')
      assert.equal(await panel.locator('.toTier').innerText(),'Highest tier')
      await key('p')
      await panel.waitFor({state:'detached'})
      assert.equal(await saved(),original)
      assert.deepEqual(errors,[])
      console.log(width,'archived points, five axes, focus and layout passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
