const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const sendTouch=require('./send-touch.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,own=false,steer=false){
  const touch=width<1000,canvas=width<600,thunder=steer==='thunder'
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(10000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  async function capture(name){
    if(process.env.CAPTURE)await p.screenshot({path:'.work/fan-'+name+width+'.jpg'})
  }
  await p.addInitScript(canvas=>{
    // Holding a cast through slow WebGL frames can open the skill info panel.
    localStorage.setItem("hok.preferences",JSON.stringify({holdSkillInfo:false}))
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(key,...args){
        return key.startsWith('webgl')?null:get.call(this,key,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText,drawImage}=c
    window.guides=[]
    c.fillText=function(label,...args){
      if(/^(Step for return|Fan |(Both|Out|Return) · )/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
    c.drawImage=function(img,...args){
      if(img.src?.endsWith('/lane-arrow.png'))guides.push('exit')
      return drawImage.call(this,img,...args)
    }
  },canvas)
  await p.goto(url)
  await press('#solo')
  const pick=own?'Xiao Qiao':thunder?'Devara':'Wukong'
  await press('.roster button:has-text("'+pick+'")')
  await press('#practice')
  await press('.opponents [value="'+(own?167:106)+'"]')
  if(thunder)await p.evaluate(async()=>{
    const {Match}=await import('./game.js')
    const tick=Match.prototype.tick
    Match.prototype.tick=function(...args){
      window.hero=this.player
      return tick.apply(this,args)
    }
  })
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
  if(own){
    await press('#resume')
    let release
    if(touch){
      const send=await sendTouch(p),b=await p.locator('.spell.s0').boundingBox()
      await send('touchStart',{x:b.x+b.width/2,y:b.y+b.height/2,id:1})
      release=()=>send('touchEnd')
    }else{
      await p.mouse.move(750,300)
      await p.keyboard.down('q')
      release=()=>p.keyboard.up('q')
    }
    const aim=await step(0)
    await capture('aim')
    const loss=aim.find(label=>label.startsWith('Both · '))?.match(/−(\d+) HP/)?.[1]
    assert.ok(loss,aim.join(', '))
    await release()
    const out=await step(12)
    assert.ok(out.some(x=>x.startsWith('Both · ')),out.join(', '))
    if(!touch){
      await p.mouse.move(790,410)
      await p.keyboard.down('g')
      const blink=await step(0)
      await capture('redirect')
      assert.ok(blink.some(x=>x.startsWith('Out · ')),blink.join(', '))
      await p.mouse.click(790,410,{button:'right'})
      await p.keyboard.up('g')
      assert.ok((await step(0)).some(x=>x.startsWith('Both · ')))
    }
    const back=await step(7)
    await capture('return')
    assert.ok(back.some(x=>x.startsWith('Return · ')),back.join(', '))
    assert.deepEqual(await step(22),[])
    assert.match(await p.innerText('#training small'),new RegExp(loss+' DPS'))
    // Throw past the left shoulder. A step to the right bends just
    // the return into range without changing the outgoing direction.
    await step(120)
    let walk,stop
    if(touch){
      const send=await sendTouch(p)
      const center=async s=>{
        const b=await p.locator(s).boundingBox()
        return {x:b.x+b.width/2,y:b.y+b.height/2,id:2}
      }
      const spell=await center('.spell.s0'),stick=await center('#stick')
      await send('touchStart',spell)
      await send('touchMove',{...spell,x:spell.x+24,y:spell.y-68})
      await send('touchEnd')
      walk=async()=>{
        await send('touchStart',stick)
        await send('touchMove',{...stick,x:stick.x+55})
      }
      stop=()=>send('touchEnd')
    }else{
      await p.mouse.move(width/2+45,height/2-98)
      await p.keyboard.press('q')
      walk=()=>p.keyboard.down('d')
      stop=()=>p.keyboard.up('d')
    }
    assert.deepEqual(await step(7),[])
    const cue=await step(3)
    await capture('step')
    assert.ok(cue.includes('Step for return'),cue.join(', '))
    await walk()
    const aligned=await step(22)
    await stop()
    await capture('aligned')
    assert.ok(aligned.some(x=>x.startsWith('Return · ')),aligned.join(', '))
    assert.ok(!aligned.includes('Step for return'))
    assert.deepEqual(await step(30),[])
    const damage=aligned.find(x=>x.startsWith('Return · ')).match(/−(\d+) HP/)[1]
    assert.match(await p.innerText('#training small'),new RegExp(damage+' DPS'))
  }else{
    await press('#enemyCast')
    await press('.castSlots [value="0"]')
    await press('.castMenu .gold')
    await p.waitForSelector('#training.casting')
    assert.deepEqual(await step(37),[])
    const flight=await step(1)
    await capture('flight')
    for(const part of ['exit','Fan ×2 · 0.4s'])assert.ok(flight.includes(part),flight.join(', '))
    if(thunder){
      const dash=await skillGesture(p,p.locator('.spell.s0'),touch)
      await dash.down()
      await dash.move(42,42)
      await dash.up()
      assert.deepEqual(await step(1),[])
      const shield=await p.evaluate(()=>hero.lightningDash&&hero.shield)
      assert.ok(shield>0)
      await capture('thunder')
      assert.deepEqual(await step(33),[])
      assert.equal(await p.evaluate(()=>hero.shield),shield)
      assert.deepEqual(errors,[])
      console.log(width,height,'Thunderblaze clears both fan sweeps')
      return p.close()
    }
    await p.waitForSelector('.spell.s0[data-block]')
    if(steer){
      // One pass still connects, but the held direction clears the
      // return. Reverse between ticks to walk back into the danger box.
      const stick=touch&&await skillGesture(p,p.locator('#stick'),true)
      if(touch){await stick.down();await stick.move(30,30)}
      else{await p.keyboard.down('d');await p.keyboard.down('s')}
      const out=await step(0)
      assert.ok(out.includes('Fan out · 0.4s'),out.join(', '))
      assert.deepEqual(await step(17),[])
      if(touch)await stick.move(-30,-30)
      else{
        await p.keyboard.up('d');await p.keyboard.up('s')
        await p.keyboard.down('a');await p.keyboard.down('w')
      }
      const crossing=await step(0)
      await capture('crossing')
      assert.ok(crossing.includes('Fan return · Entering · 0.5s'),crossing.join(', '))
      assert.ok(!crossing.includes('exit'))
      if(touch)await stick.up()
      else{await p.keyboard.up('a');await p.keyboard.up('w')}
      assert.deepEqual(await step(0),[])
    }else{
      if(touch){
        await press('.spell.s0')
        const guarded=await step(1)
        assert.ok(guarded.some(x=>x.startsWith('Fan return · ')),guarded.join(', '))
        await step(9)
      }else{
        const hit=await step(9)
        assert.ok(hit.includes('Fan ×2 · 0.03s'),hit.join(', '))
        await step(1)
      }
      const back=await step(3)
      await capture('back')
      assert.ok(back.includes('Fan return · 0.7s'),back.join(', '))
      assert.deepEqual(await step(19),[])
    }
  }
  assert.deepEqual(errors,[])
  console.log(width,height,pick,canvas?'Canvas':'3D')
  await p.close()
}
;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[568,320,false,'thunder'],[740,320,false,true],[1280,720,false,true],[1280,720],[568,320],[390,844],[390,844,true],[844,390,true],[1280,720,true]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
