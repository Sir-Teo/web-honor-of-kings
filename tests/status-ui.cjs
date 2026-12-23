const sendTouch=require('./send-touch.cjs')
const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function changingEffects(p){
  const slots=()=>p.locator('#buffs [data-effect]:not([data-effect=more])').evaluateAll(all=>
    Object.fromEntries(all.map(el=>{
      const {x,y}=el.getBoundingClientRect()
      return [el.dataset.effect,[x,y]]
    })))
  await p.evaluate(()=>Object.assign(hero,{crimson:305,reign:307,guardUntil:303,dewUntil:320}))
  await p.waitForSelector('#buffs .crimson')
  const before=await slots()
  assert.equal(Object.keys(before)[0],'crimson')
  // Azure has higher list priority. It can change page membership, but
  // the effects that still fit should keep their original touch targets.
  await p.evaluate(()=>hero.azure=300)
  await p.waitForSelector('#buffs .azure')
  const after=await slots()
  assert.deepEqual(after.crimson,before.crimson)
  for(const key of Object.keys(after))if(before[key])assert.deepEqual(after[key],before[key])
  await p.evaluate(()=>document.addEventListener('pointerdown',()=>{
    window.touchedEffect=document.querySelector('#effectInfo').dataset.effect
  },{once:true}))
  await p.tap('#buffs .azure')
  assert.equal(await p.evaluate(()=>touchedEffect),'azure')
  await p.keyboard.press('F3')
  for(const key of Object.keys(after)){
    assert.equal(await p.locator('#effectInfo').getAttribute('data-effect'),key)
    assert.equal(await p.locator('#buffs .reading').getAttribute('data-effect'),key)
    if(key!==Object.keys(after).at(-1))await p.keyboard.press('ArrowRight')
  }
  await p.keyboard.press('Escape')
  await p.evaluate(()=>hero.azure=0)
  await p.waitForSelector('#buffs .azure',{state:'detached'})
  assert.deepEqual(await slots(),before)
}

// Grow a two-caption tablet row to the pager and back, one effect per
// refresh. The rightmost slot belongs to the pager when it appears.
async function fillTabletRow(p){
  const extras=['guardUntil','dewUntil','sharedDewUntil','recoverUntil','wounded','reign','primalUntil','stormUntil']
  const row=p.locator('#buffs')
  const capacity=await row.evaluate(bar=>Math.floor((bar.getBoundingClientRect().width+4)/
    (parseFloat(getComputedStyle(bar).fontSize)+4)))
  assert.ok(capacity>=8&&capacity<=9)
  const positions=()=>row.evaluate(bar=>Array.from(bar.children,cell=>{
    const r=(cell.querySelector('img')||cell).getBoundingClientRect()
    const x=r.x+r.width/2,y=r.y+r.height/2
    if(!cell.contains(document.elementFromPoint(x,y)))throw Error('Covered '+cell.dataset.effect)
    return {key:cell.dataset.effect,x,y}
  }))
  let before=await positions()
  for(let i=1;i<=2*(capacity-1);i++){
    const n=Math.min(i,2*(capacity-1)-i)
    await p.evaluate(({extras,n})=>extras.forEach((key,j)=>hero[key]=j<n?175:0),{extras,n})
    await p.waitForFunction(({n,capacity})=>{
      const bar=document.querySelector('#buffs')
      return bar.children.length===Math.min(capacity,n+2)&&!!bar.querySelector('[data-effect=more]')===(n+2>capacity)
    },{n,capacity})
    const after=await positions()
    if(n+2<=capacity)assert.deepEqual(after.map(item=>item.key).sort(),
      ['crimson','azure',...extras.slice(0,n)].sort())
    const end=after.filter(item=>item.key!=='more').at(-1)
    for(const point of before){
      const live=after.find(item=>item.key===point.key)
      if(!live)continue
      // The pager can displace the final icon. A shorter row can
      // also retire the last slot if an earlier effect expires.
      const x=Math.min(point.x,end.x)
      assert.ok(Math.abs(live.x-x)<1&&Math.abs(live.y-point.y)<1,JSON.stringify({n,point,live}))
    }
    before=after
  }
}

// A touch browser can adjust a press near a seam to the opposite
// neighbor. The actual coordinates determine which effect opens.
async function inspectGap(p,send,held){
  const [a,b]=await p.locator('#buffs .azure,#buffs .crimson').evaluateAll(cells=>cells.map(el=>{
    const {x,y,width,height}=el.getBoundingClientRect()
    return {key:el.dataset.effect,x,y,width,height}
  }))
  assert.ok(Math.abs(b.x-a.x-a.width-4)<.1)
  const panel=p.locator('#effectInfo')
  const left={id:2,x:a.x+a.width+1,y:a.y+a.height/2}
  const right={...left,x:b.x-1}
  for(const [point,key,other,direction] of [[left,a.key,b.key,1],[right,b.key,a.key,-1]]){
    await send('touchStart',held,point)
    assert.ok(await panel.isVisible())
    assert.equal(await panel.getAttribute('data-effect'),key)
    const slide={...point,x:point.x+direction*18}
    await send('touchMove',held,slide)
    await p.waitForFunction(key=>document.querySelector('#effectInfo').dataset.effect===key,other)
    assert.ok(await p.evaluate(()=>game.input.move.x>.5&&!game.input.camera))
    await send('touchMove',held,point)
    await p.waitForFunction(key=>document.querySelector('#effectInfo').dataset.effect===key,key)
    await send('touchEnd',point)
    await panel.waitFor({state:'hidden'})
    assert.ok(await p.evaluate(()=>game.input.move.x>.5&&!game.input.camera))
  }
}

async function run(){
  const browser=await launch()
  const webkit=browser.browserType().name()==='webkit'
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[800,450,false],[844,390,true],[320,568,true],[568,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(9000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const send=hasTouch&&await sendTouch(p)
      const tap=s=>hasTouch?p.tap(s):p.click(s)
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/effects-'+name+width+'.jpg'})
      }
      const center=async(selector,id=1)=>{
        const {x,y,width,height}=await p.locator(selector).boundingBox()
        return {id,x:x+width/2,y:y+height/2}
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await tap('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=125
          window.hero=Object.assign(this.player,{x:50,y:50,azure:127,crimson:165,captivated:128,
            stacksMagic:2,resistPerStack:42})
        }
      })
      await tap('.confirm button')
      await p.waitForSelector('#buffs .azure')
      const first=await center('#buffs .azure',2)
      const next=await center('#buffs .crimson',2)
      const panel=p.locator('#effectInfo')
      const expect=async name=>{
        await p.waitForFunction(name=>{
          const el=document.querySelector('#effectInfo')
          return !el.hidden&&el.innerText.includes(name)&&el.querySelector('img').naturalWidth
        },name)
        if(name==='Azure Golem')assert.match(await panel.innerText(),/Effective bonus .*40% cap/)
        const box=await panel.boundingBox()
        assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+.1&&box.y+box.height<=height,JSON.stringify(box))
      }
      if(!hasTouch){
        await p.mouse.move(first.x,first.y)
        await expect('Azure Golem')
        await capture('hover')
        await p.mouse.move(width*.55,height*.5)
        await panel.waitFor({state:'hidden'})
        await p.keyboard.press('F3')
        await expect('Azure Golem')
        await p.evaluate(()=>game.time=127)
        await expect('Ended')
        await p.keyboard.press('ArrowRight')
        await expect('Crimson Golem')
        await p.keyboard.press('ArrowRight')
        await expect('Daji')
        await expect('2/3 · −84 magic defense')
        await p.evaluate(()=>hero.stacksMagic=3)
        await expect('3/3 · −126 magic defense')
        await p.evaluate(()=>hero.stacksMagic=2)
        await expect('2/3 · −84 magic defense')
        await capture('negative')
        await p.keyboard.press('Escape')
        await panel.waitFor({state:'hidden'})
        assert.ok(!await p.evaluate(()=>document.querySelector('dialog').open))
        assert.ok(await p.evaluate(()=>!game.input.move.x&&!game.input.order))
      }else{
        if(webkit){
          await tap('#buffs .azure')
          await panel.waitFor({state:'hidden'})
        }
        const stick=await center('#stick'),held={...stick,x:stick.x+27}
        await send('touchStart',stick)
        await send('touchMove',held)
        await p.waitForFunction(()=>game.input.move.x>.5)
        await inspectGap(p,send,held)
        if(width===844){
          // The unused space after the final icon is still battlefield.
          const bar=await p.locator('#buffs').boundingBox()
          const last=await p.locator('#buffs [data-effect]').last().boundingBox()
          const edge=last.x+last.width,end=bar.x+bar.width
          assert.ok(end-edge>40)
          const empty={id:2,x:(edge+end)/2,y:first.y}
          const pan={...empty,y:empty.y+34}
          await send('touchStart',held,empty)
          await send('touchMove',held,pan)
          await p.waitForFunction(()=>game.input.camera?.manualPan)
          assert.ok(await panel.isHidden())
          await send('touchEnd',pan)
          assert.ok(await p.evaluate(()=>game.input.move.x>.5&&!game.input.camera))
        }
        await send('touchStart',held,first)
        await expect('Azure Golem')
        await p.evaluate(()=>game.time=127)
        await expect('Ended')
        assert.deepEqual(await center('#buffs .crimson',2),next)
        await send('touchMove',held,next)
        await expect('Crimson Golem')
        await capture('slide')
        await send('touchEnd',next)
        await panel.waitFor({state:'hidden'})
        assert.ok(await p.evaluate(()=>game.input.move.x>.5))
        await send('touchEnd')
        const skill=await center('.spell.s1')
        const aim={...skill,x:skill.x-32}
        await send('touchStart',skill)
        await send('touchMove',aim)
        await p.waitForSelector('#skillWheel')
        // The wheel appears on pointerdown. The next battle frame
        // applies the direction from the drag to the aim preview.
        await p.waitForFunction(()=>!!game.input.preview)
        const preview=await p.evaluate(()=>game.input.preview)
        const effect=await center('#buffs .crimson',2)
        await send('touchStart',aim,effect)
        await expect('Crimson Golem')
        await send('touchEnd',effect)
        await panel.waitFor({state:'hidden'})
        assert.deepEqual(await p.evaluate(()=>game.input.preview),preview)
        await send('touchCancel')
        await p.waitForSelector('#skillWheel',{state:'hidden'})
        assert.ok(await p.evaluate(()=>!game.input.preview&&!hero.cd[1]))
      }
      await p.waitForSelector('#buffs .azure',{state:'detached'})
      await capture('pair')
      await tap('#pause')
      await tap('.pauseMenu nav button:nth-child(2)')
      const row=p.locator('.pauseMenu dl>div').filter({hasText:'Captivate'})
      await row.scrollIntoViewIfNeeded()
      assert.equal(await row.locator('dd').innerText(),'2/3 · −84 magic defense · 1s')
      assert.ok(await row.evaluate(el=>el.scrollWidth<=el.clientWidth))
      await capture('stats')
      await tap('#resume')
      if(width===844){
        // Wide touch screens show two full captions. Keep the second
        // target stationary before, during and after inspection.
        await p.setViewportSize({width:1024,height})
        const target=p.locator('#buffs [data-effect=captivated]')
        const timer=async n=>{
          await p.evaluate(n=>hero.crimson=game.time+n,n)
          await p.waitForSelector('#buffs:not(.compact) .crimson[data-timer="'+n+'s"]')
        }
        // Higher-priority Azure joins Crimson, then a third effect
        // turns the row compact. Both existing icons stay reachable.
        await p.evaluate(()=>hero.captivated=0)
        await target.waitFor({state:'detached'})
        const crimson=await center('#buffs .crimson img')
        await p.evaluate(()=>hero.azure=150)
        await p.waitForSelector('#buffs .azure')
        const azure=await center('#buffs .azure img')
        assert.deepEqual(await center('#buffs .crimson img'),crimson)
        await p.evaluate(()=>hero.guardUntil=140)
        await p.waitForSelector('#buffs.compact [data-effect=guardUntil]')
        assert.deepEqual(await center('#buffs .crimson img'),crimson)
        assert.deepEqual(await center('#buffs .azure img'),azure)
        await send('touchStart',azure)
        await expect('Azure Golem')
        await p.evaluate(()=>hero.guardUntil=0)
        await p.waitForSelector('#buffs [data-effect=guardUntil].ended')
        assert.deepEqual(await center('#buffs .azure img'),azure)
        await send('touchEnd')
        await p.waitForSelector('#buffs:not(.compact) .azure')
        assert.deepEqual(await center('#buffs .azure img'),azure)
        assert.deepEqual(await center('#buffs .crimson img'),crimson)
        const steering=await center('#stick')
        const right={...steering,x:steering.x+32}
        await send('touchStart',steering)
        await send('touchMove',right)
        await p.waitForFunction(()=>game.input.move.x>.5)
        await inspectGap(p,send,right)
        await send('touchEnd')
        await fillTabletRow(p)
        await p.evaluate(()=>Object.assign(hero,{azure:0,captivated:128}))
        await target.waitFor()
        await timer(10)
        const before=await target.boundingBox()
        await timer(9)
        assert.deepEqual(await target.boundingBox(),before)
        const stick=await center('#stick'),held={...stick,x:stick.x+32}
        const skill=await center('.spell.s1',2),aim={...skill,x:skill.x-32}
        await send('touchStart',stick)
        await send('touchMove',held)
        await send('touchStart',held,skill)
        await send('touchMove',held,aim)
        await p.waitForFunction(()=>game.input.move.x>.5&&game.input.preview)
        await timer(10)
        assert.deepEqual(await target.boundingBox(),before)
        const point={id:3,x:before.x+before.width-2,y:before.y+before.height/2}
        await send('touchStart',held,aim,point)
        await expect('Daji')
        await timer(9)
        assert.deepEqual(await target.boundingBox(),before)
        await send('touchEnd',point)
        await panel.waitFor({state:'hidden'})
        assert.deepEqual(await target.boundingBox(),before)
        assert.ok(await p.evaluate(()=>game.input.move.x>.5&&!!game.input.preview))
        await send('touchCancel')
        await p.waitForFunction(()=>!game.input.move.x&&!game.input.preview)
        await p.evaluate(()=>Object.assign(hero,{crimson:0,breeze:129}))
        await p.waitForSelector('#buffs [data-effect=breeze]')
        assert.deepEqual(await target.boundingBox(),before)
        assert.ok(await p.locator('#buffs [data-effect=breeze]').evaluate(el=>
          el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1))
        await p.evaluate(()=>Object.assign(hero,{crimson:165,breeze:0}))
        await p.setViewportSize({width,height})
        await p.waitForSelector('#buffs.compact .crimson')
      }
      await p.evaluate(()=>Object.assign(hero,{dewUntil:130,sharedDewUntil:129,recoverUntil:131,guardUntil:129,
        wounded:128,imperil:130,reign:152,primalUntil:180,stormUntil:145,smiteSpeed:129,scarSlow:128}))
      await p.waitForSelector('[data-effect=more]')
      await p.waitForFunction(()=>new Set([...document.querySelectorAll('#buffs span')].map(el=>el.offsetTop)).size===1)
      const count=await p.locator('#buffs [data-effect]').count()
      assert.ok(count<=11&&count>1)
      if(width===1280)assert.equal(count,11)
      await capture('full')
      if(width===320){
        const calls=await p.locator('#directSignals').boundingBox()
        const next=await p.locator('#buffs [data-effect=more]').boundingBox()
        assert.ok(next.x+next.width<=calls.x,'The effects pager must clear the signal buttons')
      }
      assert.ok(await p.evaluate(()=>[...document.querySelectorAll('#buffs [data-effect]')].every(el=>{
        const box=el.getBoundingClientRect()
        return box.left>=0&&box.right<=innerWidth&&box.top>=0&&box.bottom<innerHeight&&
          document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)?.closest('[data-effect]')===el
      })))
      if(hasTouch){
        const last=p.locator('#buffs [data-effect]:not([data-effect=more])').last()
        const key=await last.getAttribute('data-effect')
        const drag=await center('#buffs [data-effect="'+key+'"]',2)
        const stick=await center('#stick'),right={...stick,x:stick.x+34}
        const slots=()=>p.locator('#buffs [data-effect]').evaluateAll(all=>all.map(el=>{
          const {x,y,width,height}=el.getBoundingClientRect()
          return [el.dataset.effect,x,y,width,height]
        }))
        const before=await slots()
        const surviving=await p.locator('#buffs [data-effect=reign] img').elementHandle()
        await send('touchStart',stick)
        await send('touchMove',right)
        await send('touchStart',right,drag)
        await panel.waitFor()
        const tip=await panel.boundingBox()
        // Growing the toolbar area used to push the last icon onto a new
        // page. Even if several effects end, sliding should use the old slots.
        await p.setViewportSize({width,height:height+64})
        await p.evaluate(()=>{hero.crimson=hero.stormUntil=0})
        await p.waitForSelector('#buffs .crimson.ended')
        assert.deepEqual(await slots(),before)
        assert.deepEqual(await panel.boundingBox(),tip)
        const first=await center('#buffs .crimson',2)
        await send('touchMove',right,first)
        await expect('Ended')
        assert.ok(await p.evaluate(()=>game.input.move.x>.5))
        await send('touchEnd',first)
        await panel.waitFor({state:'hidden'})
        await p.waitForSelector('#buffs .crimson',{state:'detached'})
        assert.ok(await p.evaluate(()=>game.input.move.x>.5&&!document.querySelector('#buffs').style.position))
        assert.ok(await surviving.evaluate(el=>el.isConnected),'expiry replaced an unrelated effect icon')
        await send('touchEnd')
        await p.setViewportSize({width,height})
        await p.evaluate(()=>{hero.crimson=165;hero.stormUntil=145})
        await p.waitForSelector('#buffs .crimson')
        await p.waitForFunction(n=>document.querySelectorAll('#buffs [data-effect]').length===n,count)
        assert.ok(await surviving.evaluate(el=>el.isConnected),'new effects replaced an existing icon')
        await surviving.dispose()
      }
      const seen=new Set(),pager=await center('[data-effect=more]')
      for(let i=0;i<12;i++){
        const keys=await p.locator('#buffs [data-effect]').evaluateAll(all=>all.map(el=>el.dataset.effect))
        if(hasTouch)assert.deepEqual(await center('[data-effect=more]'),pager,'the effects pager moved between taps')
        if(seen.has(keys[0]))break
        for(const key of keys)if(key!=='more')seen.add(key)
        if(hasTouch)await p.touchscreen.tap(pager.x,pager.y)
        else await tap('[data-effect=more]')
      }
      assert.equal(await p.locator('#buffs [data-effect]').first().getAttribute('data-effect'),'crimson')
      assert.deepEqual(seen,new Set(['crimson','captivated','dewUntil','sharedDewUntil','recoverUntil','guardUntil',
        'wounded','imperil','reign','primalUntil','stormUntil','smiteSpeed','scarSlow']))
      if(width===320){
        await p.setViewportSize({width:700,height:320})
        await p.waitForFunction(()=>document.querySelectorAll('#buffs [data-effect]').length>5)
        await tap('[data-effect=more]')
        await p.setViewportSize({width,height})
        await p.waitForFunction(()=>document.querySelectorAll('#buffs [data-effect]').length<=4)
      }
      await p.evaluate(()=>game.time=200)
      await p.waitForSelector('#buffs [data-effect]',{state:'detached'})
      await p.evaluate(()=>Object.assign(hero,{imperil:203,imperilItem:1331}))
      await p.waitForSelector('#buffs [data-effect=imperil]')
      await p.keyboard.press('F3')
      await expect('Blazing Cape')
      await expect('65% of normal')
      await p.evaluate(()=>Object.assign(hero,{imperilItem:12211,wounded:201}))
      await expect('Venomous Staff')
      await expect('50% of normal')
      assert.match(await panel.locator('img').getAttribute('src'),/12211\.png/)
      await capture('imperil')
      await p.evaluate(()=>game.time=202)
      await expect('65% of normal')
      await p.keyboard.press('Escape')
      await p.evaluate(()=>game.time=204)
      await p.waitForSelector('#buffs [data-effect]',{state:'detached'})
      if(hasTouch)await changingEffects(p)
      else{
        await p.keyboard.press('F3')
        await p.waitForFunction(()=>document.querySelector('#effectInfo').innerText.includes('No active effects'))
        await p.evaluate(()=>hero.azure=270)
        await expect('Azure Golem')
        await p.keyboard.press('F3')
        await panel.waitFor({state:'hidden'})
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'effects, expiry, overflow and controls OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
