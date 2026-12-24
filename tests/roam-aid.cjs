const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const gesture=require('./skill-gesture.cjs')

async function check(browser,width,height,canvas=false){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,
    reducedMotion:canvas?'reduce':'no-preference'})
  const errors=[]
  p.setDefaultTimeout(10000)
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  const shot=name=>process.env.CAPTURE?p.screenshot({path:'.work/roam-aid-'+name+width+'.jpg'}):null
  if(canvas)await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(t,...args){return t.startsWith('webgl')?null:get.call(this,t,...args)}
  })
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),{indexOf,purchase,sell}=await import('./equipment.js')
      const {roamAim}=await import('./roam-guide.js')
      Match.prototype.tick=function(){
        if(window.game)return
        window.game=this
        this.time=240
        const [u,h,,,,e]=this.heroes
        window.ally=h
        window.enemy=e
        Object.assign(u,{x:50,y:50,gold:12000,commonReady:300})
        Object.assign(h,{x:54,y:50,hp:4000,max:4000,maxMana:1000,mana:1000})
        Object.assign(e,{x:56,y:50,traceUntil:250})
        window.equip=id=>{
          if(u.bag.length)sell(u,0)
          if(!purchase(u,indexOf(id)))throw Error('Failed to buy '+id)
          u.hp=u.max
        }
        window.preview=()=>roamAim(game).targets.length
        equip(1747)
      }
    })
    await press('.confirm button')
    const button=p.locator('#roam'),mate=p.locator('#allies .teammate:first-child')
    await button.waitFor()
    const box=await button.boundingBox()
    async function ready(name,id,reason){
      await p.waitForSelector('#roam[data-aid="'+name+'"][data-item="'+id+'"]')
      await p.waitForSelector('#allies .teammate:first-child[data-aid="'+name+'"]')
      assert.ok((await button.getAttribute('aria-description')).includes(reason))
      assert.ok((await mate.getAttribute('aria-label')).includes(name+' in range'))
      const art=await mate.locator('.allyRing').evaluate(n=>getComputedStyle(n,'::before').backgroundImage)
      assert.ok(art.includes('items/'+id+'.png'),art)
      assert.deepEqual(await button.boundingBox(),box)
    }
    const clear=()=>p.waitForSelector('#battleControls [data-aid]',{state:'detached'})
    await clear()
    await p.evaluate(()=>ally.mana=25)
    await ready('Starburst',1747,'Ally mana low')
    const hold=await gesture(p,button,touch)
    if(touch)await hold.down()
    else await button.hover()
    const caption=async reason=>{
      await p.waitForFunction(s=>document.querySelector('#status span').textContent.includes(s),reason)
      const bounds=await p.locator('#status span').boundingBox()
      assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width,JSON.stringify(bounds))
      assert.ok(bounds.x+bounds.width<box.x||bounds.y+bounds.height<box.y,JSON.stringify({bounds,box}))
    }
    await caption('Ally mana low')
    await p.evaluate(()=>{ally.hp=1500;ally.mana=1000})
    await caption('Ally HP low')
    await shot('star')
    if(touch){await hold.move(-32);await hold.up()}
    else await p.mouse.move(5,5)
    assert.equal(await p.evaluate(()=>game.roaming[0].ready),0)
    await p.evaluate(()=>{equip(1723);ally.heroCombat=240})
    await clear()
    await p.evaluate(()=>enemy.revealed=246)
    await ready('Rally',1723,'Escape pursuit')
    await shot('rally')
    await p.evaluate(()=>equip(1737))
    await ready('Mirror Domain',1737,'Enemy in pursuit')
    await p.evaluate(()=>{enemy.revealed=0})
    await clear()
    assert.equal(await p.evaluate(()=>preview()),0)
    await p.evaluate(()=>{enemy.revealed=246;equip(1754)})
    await ready('Mirror Domain',1754,'Enemy in pursuit')
    await p.evaluate(()=>game.player.stun=245)
    await clear()
    await p.evaluate(()=>game.player.stun=0)
    await ready('Mirror Domain',1754,'Enemy in pursuit')
    const cast=await gesture(p,button,touch)
    await cast.down()
    await caption('Enemy in pursuit')
    await shot('mirror')
    await cast.up()
    await clear()
    assert.equal(await p.evaluate(()=>enemy.mirrorRevealedUntil),242)
    assert.equal(await button.getAttribute('data-aid-hint'),null)
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas reduced':'WebGL','roaming prompts, visibility, cancel, swap and cast passed')
  }catch(e){await shot('error');throw e}
  finally{await p.close()}
}
;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[320,568,true],[568,320],[844,390],[390,844]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
