// Hold the ultimate before its free follow-up opens. Keep the real
// input handlers and combat ticks, including a lift between draws.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const webgl=process.env.WEBGL==='1'

async function check(browser,width,height,hero,label,ticks){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  page.setDefaultTimeout(webgl?50000:20000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.draw){
        ${require('./virtual-input.cjs')}
        window.game=g
        g.time=60
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        Object.assign(settings,{autoAttack:false,holdSkillInfo:true,skillLabels:true})
        window.draw=(n=0)=>{
          while(n>8){frame(last+8000/tickRate);n-=8}
          frame(last+n*1000/tickRate)
        }
        window.openUltimate=()=>{
          Object.assign(p,{x:50,y:50,ranks:[1,1,1],level:4,mana:p.maxMana,silence:0})
          p.cd[2]=0
          if(!g.cast(p,2,{x:1,y:0}))throw Error('Opening cast failed')
          p.mana=0
          g.until=0
          draw()
          return p.cd[2]
        }
      }`)
    await route.fulfill({response,body})
  })
  try{
    const tap=s=>touch?page.tap(s):page.click(s)
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await tap('#play')
    await tap('.roster button:has-text("'+hero+'")')
    await tap('.confirm button')
    await page.waitForFunction(()=>!!window.draw)
    const end=await page.evaluate(()=>openUltimate())
    assert.equal(await page.locator('canvas[data-layer=ground]').count(),Number(webgl))
    const button=page.locator('.spell.s2'),box=await button.boundingBox()
    const finger={id:1,x:box.x+box.width/2,y:box.y+box.height/2}
    const send=touch&&await sendTouch(page)
    const down=()=>touch?send('touchStart',finger):page.keyboard.down('r')
    const lift=()=>touch?send('touchEnd'):page.keyboard.up('r')
    const paint=n=>page.evaluate(n=>draw(n),n)
    const shot=async state=>{
      if(process.env.CAPTURE)await page.screenshot({path:'.work/recast-'+state+'-'+width+'.png'})
    }
    const status=page.locator('#status span')
    const held=()=>page.evaluate(()=>[document.querySelector('#castHint'),document.querySelector('[data-effect=castLock].caption'),
      document.querySelector('#status span')].map(el=>el?.textContent).join(' '))
    const opening=label+' in '+(ticks/30).toFixed(1)+'s'
    assert.match(await button.getAttribute('aria-description'),new RegExp(opening))
    assert.doesNotMatch(await button.getAttribute('aria-description'),/more MP/)
    const badge=await button.evaluate(b=>{
      const span=b.firstChild,a=b.getBoundingClientRect(),r=span.getBoundingClientRect()
      return [span.textContent,getComputedStyle(span,'::after').content,
        r.x>=a.x&&r.y>=a.y&&r.right<=a.right&&r.bottom<=a.bottom]
    })
    assert.deepEqual(badge,[label,JSON.stringify((ticks/30).toFixed(1)+'s'),true])
    await down()
    await paint(0)
    assert.ok((await held()).includes(opening),await held())
    const guide=()=>page.evaluate(()=>game.input.preview?game.input.shape.kind:null)
    assert.equal(await guide(),hero==='Angela'?null:'self')
    await shot('opening')
    await lift()
    await paint(0)
    assert.ok((await status.textContent()).includes('Cast blocked · '+opening))
    assert.ok(await page.evaluate(()=>!game.input.bufferedSkill))
    await down()
    await paint(ticks-1)
    assert.ok((await held()).includes(label+' in 0.1s'))
    await paint(1)
    assert.equal(await button.locator('[data-recast-wait]').count(),0)
    assert.ok(await button.evaluate(b=>b.classList.contains('extra')&&!b.classList.contains('empty')))
    assert.equal(await page.locator('#skillTip').isHidden(),true)
    assert.doesNotMatch(await held(),/Cooling down|more MP|Cast blocked/)
    assert.ok((await held()).includes(label),await held())
    assert.equal(await guide(),hero==='Angela'?null:'self')
    await shot('open')
    if(hero==='Ying'){
      await paint(15)
      await page.evaluate(()=>{game.player.silence=game.time+.1;draw()})
      assert.match(await held(),/Spin may expire/)
      await lift()
      await paint(0)
      assert.equal(await button.locator('span[data-queue-wait]').getAttribute('data-queue-wait'),'At risk')
      assert.match(await button.getAttribute('aria-description'),/Recast may expire/)
      await paint(3)
      assert.match(await status.textContent(),/Recast ended · Cast canceled/)
      assert.equal(await button.getAttribute('aria-label'),'Roaring Sun · Sweep')
      await down()
      await paint(0)
      assert.equal(await guide(),'sector')
      assert.match(await held(),/to queue for landing/)
      await lift()
      await paint(6)
      assert.ok(await page.evaluate(()=>game.player.action==='Spell3_2'&&!game.player.star))
    }else{
      if(hero==='Angela')await paint(16)
      await lift()
      await paint(0)
      assert.ok(await page.evaluate(()=>!game.player.beam&&!game.player.volley))
    }
    assert.equal(await page.evaluate(()=>game.player.cd[2]),end)
    assert.ok(await page.evaluate(()=>game.player.mana<game.player.hero.cost[2]))
    // No cooldown in Practice must not turn a stale lift into a
    // second opening cast when the recast ends during input catch-up.
    await paint(30)
    await page.evaluate(()=>{openUltimate();game.player.cd[2]=0;game.player.mana=game.player.maxMana})
    const expiry={Angela:99,Ying:120,Garuda:159}[hero]
    await page.evaluate(n=>{for(let i=0;i<n;i++)game.tick(1/30);draw()},expiry-2)
    await down()
    await paint(0)
    await page.evaluate(()=>{window.at=3})
    await lift()
    await page.evaluate(()=>{window.at=0;draw(3)})
    assert.ok(await page.evaluate(()=>!game.input.preview&&!game.input.bufferedSkill&&
      !game.player.cd[2]&&game.player.mana===game.player.maxMana))
    assert.match(await status.textContent(),/Recast ended · Cast canceled/)
    assert.deepEqual(errors,[])
    console.log(width,height,hero,webgl?'WebGL':'Canvas','opening, early lift, active follow-up and expiry passed')
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const args of webgl?[[844,390,'Ying','Spin',15]]:[
      [320,568,'Garuda','Burst',30],[740,320,'Ying','Spin',15],[1280,720,'Angela','Stop',15]
    ])await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
