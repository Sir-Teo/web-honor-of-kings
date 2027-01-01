const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,mode=''){
  const own=mode==='aim',barrage=mode==='barrage',thunder=mode==='thunder'
  const dash=mode==='dash'||barrage||thunder
  const touch=width<1000,canvas=width<600
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(10000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  async function capture(name){
    if(process.env.CAPTURE)await p.screenshot({path:'.work/'+(barrage?'barrage-':thunder?'cinder-thunder-':'cinder-')+name+width+'.jpg'})
  }
  await p.addInitScript(canvas=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(key,...args){
        return key.startsWith('webgl')?null:get.call(this,key,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText,drawImage,stroke}=c
    window.guides=[]
    c.fillText=function(label,...args){
      if(/^(Cinders stun|Vortex|Stun|Fireballs ×[1-5]) · /.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
    c.stroke=function(...args){
      if(this.strokeStyle==='#7ef9ec'||this.strokeStyle==='#ff7964')guides.push(this.getLineDash().length?'last':'next')
      return stroke.apply(this,args)
    }
    c.drawImage=function(img,...args){
      if(img.src?.endsWith('/lane-arrow.png'))guides.push('exit')
      return drawImage.call(this,img,...args)
    }
  },canvas)
  if(dash)await p.route('**/health.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('function clearBars(){','$& window.barBoxes=targets')
    await route.fulfill({response,body})
  })
  await p.goto(url)
  if(dash)await p.evaluate(async()=>{
    const {Match}=await import('./game.js')
    const tick=Match.prototype.tick
    Match.prototype.tick=function(...args){
      window.match=this
      return tick.apply(this,args)
    }
  })
  await press('#solo')
  const pick=own?'Angela':thunder?'Devara':dash?'Kaizer':'Wukong'
  await press('.roster button:has-text("'+pick+'")')
  await press('#practice')
  await press('.opponents [value="'+(own?167:142)+'"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  const step=n=>p.evaluate(async n=>{
    while(n-->0)document.querySelector('#practiceStep').click()
    await new Promise(requestAnimationFrame)
    guides.length=0
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return [...guides]
  },n)
  if(dash){
    await press('#resume')
    await p.evaluate(({barrage,thunder})=>{
      const [h,a]=match.heroes
      match.settings.tapHealthBars=true
      match.wave=Infinity
      match.settings.autoAttack=false
      Object.assign(h,{x:barrage?53:49,y:thunder?53:52,ranks:[1,1,1],nextShop:Infinity})
      Object.assign(a,{x:45,y:50,ranks:[1,1,1],nextShop:Infinity,revealed:100})
      if(!match.cast(a,barrage?0:1,{x:1,y:0,distance:9}))throw Error('Angela cast')
      window.hp=h.hp
    },{barrage,thunder})
    assert.deepEqual(await step(barrage?11:7),[])
    const {down,move,up}=await skillGesture(p,p.locator(thunder?'.spell.s0':'.spell.s1'),touch)
    await down()
    await move(0,-44)
    await up()
    const crossing=await step(0)
    assert.ok(crossing.includes(barrage?'Fireballs ×5 · 0.4s':'Cinders stun · 0.20s'),crossing.join(', '))
    assert.ok(!crossing.includes('exit'))
    await capture('crossing')
    const last=await step(barrage?10:5)
    assert.ok(last.includes(barrage?'Fireballs ×5 · 0.03s':'Cinders stun · 0.03s'),last.join(', '))
    if(thunder){
      const shield=await p.evaluate(()=>match.player.lightningDash&&match.player.shield)
      assert.ok(shield>0)
      assert.ok((await step(1)).includes('Vortex · 5 hits'))
      assert.ok(await p.evaluate(before=>match.player.hp===hp&&match.player.shield<before&&
        match.player.burning===1&&match.player.stun>match.time,shield))
      await capture('stun')
      assert.deepEqual(errors,[])
      console.log(width,height,pick,mode,'Cinders hits the dash shield')
      return p.close()
    }
    assert.ok(await p.evaluate(()=>match.player.hp===hp&&!!match.player.tempestDash))
    if(barrage){
      // Two lanes land a tick before the other three.
      const split=await step(1)
      assert.ok(split.includes('Fireballs ×3 · 0.03s'),split.join(', '))
      assert.ok(await p.evaluate(()=>match.player.hp<hp&&match.player.burning===2))
      await capture('split')
      assert.deepEqual(await step(1),[])
      assert.equal(await p.evaluate(()=>match.player.burning),5)
    }else{
      assert.ok((await step(1)).includes('Vortex · 5 hits'))
      assert.ok(await p.evaluate(()=>match.player.hp<hp&&match.player.stun>match.time))
      await capture('stun')
      const plate=()=>p.evaluate(()=>{
        const [h,a]=match.heroes
        const enemy=barBoxes.find(b=>b.u===a),player=barBoxes.find(b=>b.u===h)
        return {left:enemy.left,right:enemy.right,y:(enemy.top+enemy.bottom)/2,
          clear:enemy.right<player.left||enemy.bottom<player.top,
          locked:match.lockedHero()===a}
      })
      const before=await plate()
      assert.ok(before.clear)
      const tap=async()=>{
        // Practice is paused. Give the native touch a short duration even
        // when a slow draw delays delivery beyond the 350 ms tap window.
        await p.evaluate(()=>{
          let start
          const once={capture:true,once:true}
          window.addEventListener('pointerdown',e=>{
            start=performance.now()
            Object.defineProperty(e,'timeStamp',{value:start})
          },once)
          window.addEventListener('pointerup',e=>{
            Object.defineProperty(e,'timeStamp',{value:Math.min(performance.now(),start+50)})
          },once)
        })
        await p.touchscreen.tap((before.left+before.right)/2,before.y)
      }
      await tap()
      await step(0)
      const selected=await plate()
      await capture('selected')
      assert.deepEqual(selected,{...before,locked:true})
      await tap()
      await step(0)
      assert.deepEqual(await plate(),before)
    }
  }else if(own){
    await press('#resume')
    let release
    if(touch){
      const send=await sendTouch(p),b=await p.locator('.spell.s1').boundingBox()
      await send('touchStart',{x:b.x+b.width/2,y:b.y+b.height/2,id:1})
      release=()=>send('touchEnd')
    }else{
      await p.mouse.move(750,286)
      await p.keyboard.down('e')
      release=()=>p.keyboard.up('e')
    }
    const aim=await step(0)
    await capture('aim')
    for(const part of ['next','last'])assert.ok(aim.includes(part),aim.join(', '))
    assert.ok(aim.some(label=>/^Stun · 6 hits · −\d+ HP$/.test(label)),aim.join(', '))
    await release()
    assert.deepEqual(await step(1),[])
  }else{
    await press('#enemyCast')
    await press('.castSlots [value="1"]')
    await press('.castMenu .gold')
    await p.waitForSelector('#training.casting')
    assert.deepEqual(await step(35),[])
    const flight=await step(1)
    await capture('flight')
    for(const part of ['next','last','exit','Cinders stun · 0.4s'])assert.ok(flight.includes(part),flight.join(', '))
    await p.waitForSelector('.spell.s0[data-block]')
    if(touch)await press('.spell.s0')
    const hit=await step(11)
    await capture('hit')
    assert.ok(hit.includes('Vortex · 5 hits'),hit.join(', '))
    assert.equal(hit.includes('exit'),touch)
    const slow=p.locator('#buffs [data-effect="cinderSlow"]')
    if(touch)assert.equal(await slow.count(),0)
    else assert.match(await slow.getAttribute('aria-label'),/Chaos Cinders · Slow −[0-9]+% · 1.5s/)
    const last=await step(60)
    assert.ok(last.includes('Vortex · 1 hit'),last.join(', '))
    assert.ok(last.includes('next')&&!last.includes('last'))
    assert.deepEqual(await step(15),[])
  }
  assert.deepEqual(errors,[])
  console.log(width,height,pick,mode,canvas?'Canvas':'3D')
  await p.close()
}
;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[568,320,'dash'],[568,320,'barrage'],[568,320,'thunder'],[1280,720],[568,320],[390,844],[844,390,'aim'],[1280,720,'aim']])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
