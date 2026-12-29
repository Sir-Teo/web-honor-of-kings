const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,mode=''){
  const own=mode==='aim',dash=mode==='dash'
  const touch=width<1000,canvas=width<600
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(10000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  async function capture(name){
    if(process.env.CAPTURE)await p.screenshot({path:'.work/cinder-'+name+width+'.jpg'})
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
      if(/^(Cinders stun|Vortex|Stun) · /.test(label))guides.push(label)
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
  const pick=own?'Angela':dash?'Kaizer':'Wukong'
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
    await p.evaluate(()=>{
      const [h,a]=match.heroes
      match.wave=Infinity
      match.settings.autoAttack=false
      Object.assign(h,{x:49,y:52,ranks:[1,1,1],nextShop:Infinity})
      Object.assign(a,{x:45,y:50,ranks:[1,1,1],nextShop:Infinity,revealed:100})
      if(!match.cast(a,1,{x:1,y:0}))throw Error('Cinders')
      window.hp=h.hp
    })
    assert.deepEqual(await step(7),[])
    const {down,move,up}=await skillGesture(p,p.locator('.spell.s1'),touch)
    await down()
    await move(0,-44)
    await up()
    const crossing=await step(0)
    assert.ok(crossing.includes('Cinders stun · 0.20s'),crossing.join(', '))
    assert.ok(!crossing.includes('exit'))
    await capture('crossing')
    assert.ok((await step(5)).includes('Cinders stun · 0.03s'))
    assert.ok(await p.evaluate(()=>match.player.hp===hp&&!!match.player.tempestDash))
    assert.ok((await step(1)).includes('Vortex · 5 hits'))
    assert.ok(await p.evaluate(()=>match.player.hp<hp&&match.player.stun>match.time))
    await capture('stun')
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
    for(const part of ['next','last','Stun · 6 hits'])assert.ok(aim.includes(part),aim.join(', '))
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
    const last=await step(60)
    assert.ok(last.includes('Vortex · 1 hit'),last.join(', '))
    assert.ok(last.includes('next')&&!last.includes('last'))
    assert.deepEqual(await step(15),[])
  }
  assert.deepEqual(errors,[])
  console.log(width,height,pick,canvas?'Canvas':'3D')
  await p.close()
}
;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[568,320,'dash'],[1280,720],[568,320],[390,844],[844,390,'aim'],[1280,720,'aim']])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
