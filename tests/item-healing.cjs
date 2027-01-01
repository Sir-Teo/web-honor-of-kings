const assert=require('node:assert/strict')
const sendTouch=require('./send-touch.cjs')
const launch=require('./launch-browser.cjs')

async function check(browser,width,height){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#play')
  await p.evaluate(async()=>{
    const {Match}=await import('./game.js')
    const {purchase,indexOf}=await import('./equipment.js')
    const {weaponTick}=await import('./weapons.js')
    const {defenseTick}=await import('./defense-items.js')
    Match.prototype.tick=function(){
      if(window.advanceItems)return
      const u=this.player,v=this.heroes[5]
      this.time=1810/30
      Object.assign(u,{x:50,y:50,gold:8000,invulnerable:0})
      for(const id of [11210,1347])if(!purchase(u,indexOf(id)))throw Error('Purchase failed')
      this.hurt(v,u,u.max*.8,false,true)
      window.applyMaim=()=>{
        Object.assign(v,{x:52,y:50,gold:5000,revealed:100})
        if(!purchase(u,indexOf(1422))||!purchase(v,indexOf(11311)))throw Error('Maim equipment unavailable')
        this.hurt(v,u,10,false,false,false,v.hero.skills[0][0])
        window.hideMarker=()=>{v.revealed=0;v.hiddenUntil=100}
        return v.hero.name
      }
      let tick=1810
      window.advanceItems=(n,wounded)=>{
        if(wounded)u.wounded=this.time+1
        for(let i=0;i<n;i++){
          this.time=++tick/30
          weaponTick(this,u,1/30)
          defenseTick(this,u,1/30)
        }
      }
    }
  })
  await press('.confirm button')
  if(touch)await checkBadges(p,width,height)
  else await checkVitals(p)
  assert.deepEqual(errors,[])
  await p.close()
  console.log(width,height,touch?'item timers, touch, Wounded and expiry passed':'desktop healing strip passed')
}

// With no other incoming healing or damage, the green preview must
// turn into HP without changing their combined width.
async function checkVitals(p){
  await p.waitForSelector('#vitals:visible')
  let previous=Infinity,total
  for(const ticks of [0,30,60,30,30]){
    if(ticks)await p.evaluate(n=>advanceItems(n),ticks)
    await p.waitForFunction(limit=>{
      const preview=parseFloat(document.querySelectorAll('#vitals .health i')[3].style.width)
      return limit==null?preview>0:preview<limit
    },ticks?previous:null)
    const [hp,,,pending]=await p.locator('#vitals .health i').evaluateAll(nodes=>nodes.map(el=>parseFloat(el.style.width)))
    total??=hp+pending
    assert.ok(Math.abs(hp+pending-total)<.001)
    previous=pending
  }
  assert.equal(previous,0)
}

async function checkBadges(p,width,height){
  const send=await sendTouch(p)
  const panel=p.locator('#effectInfo')
  const badge=key=>p.locator('#buffs [data-effect="'+key+'"]')
  const wait=async(key,value)=>p.waitForFunction(([key,timer])=>
    document.querySelector('#buffs [data-effect="'+key+'"]')?.dataset.timer===timer,[key,value])
  await wait('punisher','5.0s')
  await wait('guardian','3.0s')
  if(process.env.CAPTURE)await p.screenshot({path:'.work/item-both-'+width+'.png'})
  for(const key of ['guardian','punisher']){
    const {x,y,width:w,height:h}=await badge(key).boundingBox()
    await send('touchStart',{id:1,x:x+w/2,y:y+h/2})
    await panel.waitFor({state:'visible'})
    assert.equal(await panel.getAttribute('data-effect'),key)
    const detail=panel.locator('p')
    assert.match(await detail.innerText(),/HP per second/)
    const box=await panel.boundingBox()
    assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+.1&&box.y+box.height<=height+.1,JSON.stringify(box))
    if(key==='punisher')assert.equal(await panel.locator('b').innerText(),'+150 HP · 2.0s')
    if(process.env.CAPTURE)await p.screenshot({path:'.work/item-'+key+'-'+width+'.png'})
    if(key==='punisher'){
      await p.evaluate(()=>advanceItems(1,true))
      await p.waitForFunction(()=>document.querySelector('#effectInfo p').innerText.includes('8 HP per second'))
    }
    await p.evaluate(n=>advanceItems(n),key==='guardian'?89:58)
    await wait(key,'0.1s')
    assert.match(await panel.locator('b').innerText(),/0\.1s/)
    await p.evaluate(()=>advanceItems(1))
    await wait(key,'–')
    assert.equal(await panel.locator('b').innerText(),'Ended')
    await send('touchEnd')
    await panel.waitFor({state:'hidden'})
    await badge(key).waitFor({state:'detached'})
  }

  // Hold the same icon across the slow's expiry and loss of vision.
  const name=await p.evaluate(()=>applyMaim())
  await wait('maimSlow','3.0s')
  const {x,y,width:w,height:h}=await badge('maimSlow').boundingBox()
  await send('touchStart',{id:1,x:x+w/2,y:y+h/2})
  await panel.waitFor({state:'visible'})
  assert.equal(await panel.locator('strong').innerText(),'Maim')
  assert.equal(await panel.locator('b').innerText(),'3.0s · Slow · 2.3s')
  assert.ok((await panel.locator('p').innerText()).includes(name))
  if(process.env.CAPTURE)await p.screenshot({path:'.work/maim-full-'+width+'.png'})
  await p.evaluate(()=>advanceItems(69))
  await wait('maimSlow','0.7s')
  assert.equal(await panel.locator('b').innerText(),'0.7s')
  assert.doesNotMatch(await panel.locator('p').innerText(),/slower/)
  if(process.env.CAPTURE)await p.screenshot({path:'.work/maim-damage-'+width+'.png'})
  await p.evaluate(()=>hideMarker())
  await p.waitForFunction(()=>document.querySelector('#effectInfo p').innerText.includes('unseen enemy'))
  assert.ok(!(await panel.innerText()).includes(name))
  await p.evaluate(()=>advanceItems(21))
  await wait('maimSlow','–')
  await send('touchEnd')
  await badge('maimSlow').waitFor({state:'detached'})
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[740,320],[320,568],[844,390]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
