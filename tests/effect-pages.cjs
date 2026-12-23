const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const record=require('./recorded-touch.cjs')
const sendTouch=require('./send-touch.cjs')

// Keep a steering thumb on the stick while inspecting multiple pages.
async function slidePages(p,keys){
  const touch=await sendTouch(p)
  const center=async (selector,id=2)=>{
    const {x,y,width,height}=await p.locator(selector).boundingBox()
    return {x:x+width/2,y:y+height/2,id}
  }
  const pager=p.locator('#buffs [data-effect=more]')
  const panel=p.locator('#effectInfo')
  const more=await center('#buffs [data-effect=more]')
  const first=await center('#buffs [data-effect=approach]')
  const stick=await center('#stick',1),held={...stick,x:stick.x+31}
  const opening=await pager.innerText()
  const read=async key=>{
    await p.waitForFunction(k=>document.querySelector('#effectInfo').dataset.effect===k,key)
    assert.equal(await p.locator('#buffs .reading').getAttribute('data-effect'),key)
  }
  await touch('touchStart',stick)
  await touch('touchMove',held)
  await touch('touchStart',held,first)
  await read('approach')
  await touch('touchMove',held,more)
  await touch('touchMove',held,first)
  await p.waitForTimeout(420)
  assert.equal(await pager.innerText(),opening)
  await read('approach')
  const pageSize=await p.locator('#buffs [data-effect]').count()
  await p.evaluate(()=>game.player.crimson=0)
  await touch('touchMove',held,more)
  await p.setViewportSize({width:390,height:755})
  await read(keys[pageSize-1])
  assert.match(await panel.innerText(),/Ended/)
  assert.deepEqual(await center('#buffs [data-effect=more]'),more)
  await touch('touchMove',held,{...more,x:more.x-2})
  await p.waitForTimeout(420)
  await read(keys[pageSize-1])
  const next=await center('#buffs [data-effect="'+keys[pageSize]+'"]')
  await touch('touchMove',held,next)
  await read(keys[pageSize])
  await touch('touchMove',held,more)
  await read(keys[pageSize*2-1])
  assert.ok(await p.evaluate(()=>game.input.move.x>.5))
  await p.evaluate(()=>game.player.crimson=210)
  await touch('touchEnd',more)
  await panel.waitFor({state:'hidden'})
  assert.ok(await p.evaluate(()=>game.input.move.x>.5))
  await touch('touchEnd')
  // Restoring Crimson adds a fifth page on the next live HUD update.
  await p.waitForFunction(()=>document.querySelector('#buffs [data-effect=more]').innerText==='3/5 ›')
  const samePage=await pager.innerText()
  const chip=await center('#buffs [data-effect]:first-child')
  await touch('touchStart',chip)
  await touch('touchMove',await center('#buffs [data-effect=more]'))
  await touch('touchCancel')
  await p.waitForTimeout(420)
  assert.equal(await pager.innerText(),samePage)
  assert.ok(await panel.isHidden())
  assert.equal(await p.locator('#buffs.paging').count(),0)
  // A single dispatch can contain a complete hold over the pager
  // followed by a return to the first slot. Inspect it on the new page.
  const button=await center('#buffs [data-effect=more]')
  const size=await p.locator('#buffs [data-effect]').count()-1
  const resized=await center('#stick',1),right={...resized,x:resized.x+31}
  await touch('touchStart',resized)
  await touch('touchMove',right)
  const back={...chip,x:chip.x+3}
  // Two short visits separated by another icon do not make a hold.
  await record(p,450,[[400,button],[190,chip],[100,button]])
  await touch('touchStart',right,chip)
  await touch('touchMove',right,back)
  await touch('touchEnd',back)
  assert.equal(await pager.innerText(),samePage)
  // Keep an aimed skill open under the other thumb. The third finger
  // should only control the effect list, including when it lifts.
  await p.evaluate(()=>{
    window.keepPursuit=false
    game.player.ranks[1]=1
    Object.assign(game.settings,{holdSkillInfo:false,touchCast:'release'})
  })
  const skill=await center('.spell.s1',3),aim={...skill,x:skill.x-32,y:skill.y-24}
  await touch('touchStart',right,skill)
  await touch('touchMove',right,aim)
  await p.waitForFunction(()=>game.input.aiming&&!document.querySelector('#skillWheel').hidden&&
    document.querySelector('#buffs [data-effect=more]').innerText==='3/4 ›')
  const controls=()=>p.evaluate(()=>[game.input.move.x,game.input.aiming,
    document.querySelector('#skillWheel').firstElementChild.style.transform])
  const before=await controls()
  assert.ok(before[0]>.5&&before[2])
  await record(p,430,[[370,button]])
  await touch('touchStart',right,aim,chip)
  await touch('touchMove',right,aim,back)
  // Starting the skill removed the two-slot approach instruction.
  await read(keys.slice(1)[3*size])
  assert.equal(await pager.innerText(),'4/4 ›')
  assert.deepEqual(await controls(),before)
  await touch('touchEnd',back)
  await panel.waitFor({state:'hidden'})
  assert.deepEqual(await controls(),before)
  await touch('touchCancel')
  console.log('Steering, aim, expiry, toolbar resizing, grouped holds and canceled slides passed')
}

async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:740,height:320},isMobile:true,hasTouch:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(10000)
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.tap('.roster button:has-text("Luban")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      const {indexOf}=await import('./equipment.js')
      Match.prototype.tick=function(){
        if(!window.game){
          window.game=this
          window.keepPursuit=true
          this.time=170
          this.player.bag=[indexOf(1157),indexOf(1350)]
          Object.assign(this.player,{x:50,y:50,azure:200,crimson:210,bloodUntil:250,
            skyUntil:210,wounded:201,frostEnd:199,reign:232,darkReign:true,primalUntil:260,stormUntil:190,smiteSpeed:189})
          for(const u of this.heroes.slice(5))Object.assign(u,{x:53,y:48,revealed:300})
          this.heroes[5].x=64
        }
        // Rotation clears orders. Keep the same out-of-range pursuit in each layout.
        const target=this.heroes[5]
        if(window.keepPursuit)this.input.order={target,life:target.life,skill:1}
      }
    })
    await p.tap('.confirm button')
    await p.waitForSelector('#buffs [data-effect=approach]')
    const keys=await p.evaluate(async()=>{
      const {statusList}=await import('./status-list.js')
      return statusList(game).map(e=>e.key)
    })
    assert.equal(keys.length,12)
    const row=p.locator('#buffs')
    const pager=p.locator('#buffs [data-effect=more]')
    for(const [width,height,inset=0,taller] of [
      [320,260],[360,300],[389,320],[390,320],[390,389],[454,416,32],[410,320],[420,340,32],[466,320,32],[480,320],
      [540,320,32],[568,320,32],[568,320,0,470],[740,320,0,445],[844,320,47,440],
      [688,320,54,390],[601,830,32],[320,568,16],[320,568,32,688],[360,720,32],[320,568],[390,844]
    ]){
      await p.setViewportSize({width,height})
      await p.evaluate(inset=>{
        const style=document.documentElement.style
        style.setProperty('--safe-insets','0px '+inset+'px')
        style.setProperty('--safe-width','calc(100vw - '+2*inset+'px)')
      },inset)
      await p.waitForSelector('#buffs [data-effect=approach]')
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
      const layout=await row.evaluate(bar=>{
        const rect=bar.getBoundingClientRect()
        const clear=[...document.querySelectorAll('#portraits button,#score,#pause,#allies,#directSignals button,#quick,#quickAlt,#shop')]
          .every(el=>{
            const r=el.getBoundingClientRect()
            return !r.width||r.left>=rect.right||r.right<=rect.left||r.top>=rect.bottom||r.bottom<=rect.top
          })
        const allies=document.querySelector('#allies').getBoundingClientRect()
        const score=document.querySelector('#score').getBoundingClientRect()
        const n=Math.min(11,Math.floor((rect.width+4)/(parseFloat(getComputedStyle(bar).fontSize)+4)))
        return {clear,n,separate:allies.right<=score.left||allies.top>=score.bottom}
      })
      const tiny=inset===54||width===320&&inset===32
      assert.ok(layout.clear&&layout.separate&&(tiny?layout.n===2:layout.n>=3),width+' '+JSON.stringify(layout))
      const anchor=await pager.boundingBox(),seen=[]
      const pages=Math.ceil((keys.length+(tiny?0:1))/(layout.n-1))
      for(let i=0;i<pages;i++){
        if(taller&&i===1){
          // No finger is pinning the strip. The same effects and pager
          // must stay under their original coordinates through both resizes.
          const targets=()=>row.evaluate(el=>Array.from(el.children,child=>{
            const {x,y,width,height}=child.getBoundingClientRect()
            return [child.dataset.effect,x,y,width,height]
          }))
          const before=await targets()
          for(const h of [taller,height]){
            await p.setViewportSize({width,height:h})
            await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
            assert.deepEqual(await targets(),before,width+'px toolbar moved effects')
          }
        }
        assert.deepEqual(await pager.boundingBox(),anchor,width+' pager moved')
        assert.equal(await pager.innerText(),(i+1)+'/'+pages+' ›')
        const items=await row.evaluate(bar=>[...bar.children].map(el=>{
          const r=el.getBoundingClientRect()
          const box=bar.getBoundingClientRect()
          if(r.left<box.left-.1||r.right>box.right+.1||r.top<box.top-.1||r.bottom>box.bottom+.1)
            throw Error('Overflowing effect '+el.dataset.effect)
          const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
          if(hit?.closest('[data-effect]')!==el)throw Error('Obstructed '+el.dataset.effect)
          return el.dataset.effect
        }))
        if(width===320&&height===260){
          // A native tap closes the panel on lift. Measure the live
          // touch layout at first contact in Chrome and WebKit.
          for(const key of items.slice(0,-1)){
            await p.evaluate(()=>document.addEventListener('pointerdown',()=>{
              const tip=document.querySelector('#effectInfo')
              window.openEffect={key:tip.dataset.effect,box:tip.getBoundingClientRect().toJSON(),hint:tip.innerText}
            },{once:true}))
            await p.tap('#buffs [data-effect="'+key+'"]')
            const effect=await p.evaluate(()=>openEffect)
            assert.equal(effect.key,key)
            assert.match(effect.hint,/Hold › for more/)
            const {left,right,top,bottom}=effect.box
            assert.ok(left>=0&&right<=width&&top>=0&&bottom<=height,JSON.stringify(effect))
          }
        }
        seen.push(...items.slice(0,-1))
        await p.touchscreen.tap(anchor.x+anchor.width/2,anchor.y+anchor.height/2)
      }
      assert.deepEqual(seen,keys,width+' paging order')
      assert.ok(await row.locator('[data-effect=approach]').isVisible())
      console.log(width,height,'insets',inset,'all effects accessible in',pages,'pages')
    }
    await p.keyboard.press('F3')
    const active=p.locator('#buffs .reading')
    for(const key of keys){
      assert.equal(await active.getAttribute('data-effect'),key)
      await p.keyboard.press('ArrowRight')
    }
    assert.equal(await active.getAttribute('data-effect'),keys[0])
    await p.keyboard.press('ArrowLeft')
    assert.equal(await active.getAttribute('data-effect'),keys.at(-1))
    await p.keyboard.press('ArrowRight')
    assert.equal(await active.getAttribute('data-effect'),keys[0])
    await p.keyboard.press('Escape')
    await p.locator('#effectInfo').waitFor({state:'hidden'})
    await slidePages(p,keys)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
