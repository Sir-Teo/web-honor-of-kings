const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,id,own=false,crossing=false){
  const touch=width<1000,canvas=width<600,hammer=id===117
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(10000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  async function capture(name){
    if(process.env.CAPTURE)await p.screenshot({path:'.work/spin-'+name+width+'.jpg'})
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
      if(/pulses? left$|^After Shroud · |^(Hammer( edge)?|Mech spin) · Entering · /.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
    c.stroke=function(...args){
      if(this.strokeStyle==='#a2ffed')guides.push('projection')
      return stroke.apply(this,args)
    }
    c.drawImage=function(img,...args){
      if(img.src?.endsWith('/lane-arrow.png'))guides.push('exit')
      return drawImage.call(this,img,...args)
    }
  },canvas)
  await p.goto(url)
  await press('#solo')
  const pick=own?(hammer?'Wuyan':'Liu Shan'):hammer?'Consort Yu':'Wukong'
  await press('.roster button:has-text("'+pick+'")')
  await press('#practice')
  await press('.opponents [value="'+(own?167:id)+'"]')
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
  if(own&&!hammer){
    await press('[data-targets]')
    await press('[data-formation=line]')
    await p.waitForSelector('#practiceStep:visible')
    const description=()=>p.getAttribute('.spell.s2','aria-description')
    await press('.spell.s2')
    assert.ok((await step(17)).includes('6 pulses left'))
    assert.match(await description(),/Spin 0\.03s · 15% slow · 6 pulses left · .*15% slow · −\d+ HP/)
    await capture('slow')
    assert.ok((await step(1)).includes('5 pulses left'))
    assert.match(await description(),/Spin 0\.5s · 5 pulses left · .*Pulse · −\d+ HP/)
    assert.ok((await step(74)).includes('1 pulse left'))
    assert.deepEqual(await step(1),[])
    assert.doesNotMatch(await description()||'',/pulses? left/)
    const smash=()=>p.getAttribute('.spell.s1','aria-description')
    await press('.spell.s1')
    await step(8)
    assert.match(await smash(),/Smash 0\.03s/)
    assert.doesNotMatch(await description()||'',/Smash 0/)
    await capture('smash')
    await step(1)
    assert.doesNotMatch(await smash()||'',/Smash 0/)
  }else if(own){
    await press('#resume')
    await press('.spell.s2')
    assert.ok((await step(4)).includes('8 pulses left'))
    if(touch){
      const send=await sendTouch(p),b=await p.locator('.spell.s0').boundingBox()
      await send('touchStart',{x:b.x+b.width/2,y:b.y+b.height/2,id:1})
      const aim=await step(0)
      assert.ok(aim.includes('projection'),aim.join(', '))
      await send('touchEnd')
    }else{
      await p.mouse.move(750,286)
      await p.keyboard.down('q')
      const aim=await step(0)
      assert.ok(aim.includes('projection'),aim.join(', '))
      await p.keyboard.up('q')
    }
    const dash=await step(1)
    await capture('dash')
    assert.ok(dash.includes('projection'),dash.join(', '))
    assert.ok(dash.includes('Edge ×1.5 · 8 pulses left'),dash.join(', '))
    const hit=await step(7)
    assert.ok(hit.includes('7 pulses left'))
    assert.deepEqual(await step(84),[])
  }else{
    await press('#enemyCast')
    await press('.castSlots [value="2"]')
    await press('.castMenu .gold')
    await p.waitForSelector('#training.casting')
    if(crossing){
      // Cross the spin diagonally, then back out before the first contact.
      assert.deepEqual(await step(30),[])
      const walk=await skillGesture(p,p.locator('#stick'),true)
      const skill=hammer?'.spell.s1':'.spell.s0'
      const prompt=()=>p.getAttribute(skill,'aria-description')
      const guard=hammer?/Guard physical hit/:/Block Take It for a Spin/
      const title=hammer?'Hammer edge · Entering · 0.8s':'Mech spin · Entering · 0.6s'
      await walk.down()
      await walk.move(27,-40)
      const entry=await step(0)
      assert.ok(entry.includes(title)&&!entry.includes('exit'),entry)
      await p.waitForSelector(skill+'[data-block]')
      assert.match(await prompt(),guard)
      await capture(hammer?'rim':'mech-entry')
      await walk.move(-27,40)
      assert.deepEqual(await step(0),[])
      await p.waitForSelector(skill+':not([data-block])')
      await walk.move(27,-40)
      // Wait for the second touchmove to reach the paused game before
      // advancing multiple simulation ticks in one browser task.
      assert.ok((await step(0)).includes(title))
      const last=await step(hammer?23:17)
      assert.ok(last.includes(hammer?'Hammer edge · 4 pulses left':'Mech spin · 4 pulses left'),last)
      assert.match(await prompt(),guard)
      if(!hammer){
        const slowed=await step(1)
        assert.ok(slowed.includes('Mech spin · 3 pulses left'),slowed)
      }
      await capture(hammer?'contact':'mech-slow')
      await walk.up()
      assert.deepEqual(errors,[])
      console.log(width,height,pick,hammer?'Canvas Hammer crossing':'Canvas Mech crossing')
      await p.close()
      return
    }
    if(touch){
      const send=await sendTouch(p),b=await p.locator('#stick').boundingBox()
      const x=b.x+b.width/2,y=b.y+b.height/2
      await send('touchStart',{x,y,id:1})
      await send('touchMove',{x:x+34,y:y-34,id:1})
      await step(20)
      await send('touchEnd')
    }else{
      await p.keyboard.down('w')
      await p.keyboard.down('d')
      await step(20)
      await p.keyboard.up('w')
      await p.keyboard.up('d')
    }
    const start=await step(10)
    await capture('start')
    assert.ok(start.includes(hammer?'Hammer edge · 8 pulses left':'Mech spin · 6 pulses left'),start.join(', '))
    assert.ok(start.includes('exit'))
    const button=hammer?'.spell.s1':'.spell.s0'
    await p.waitForSelector(button+'[data-block]')
    assert.match(await p.getAttribute(button,'aria-description'),hammer?/Guard physical hit/:/Block Take It for a Spin/)
    await press(button)
    if(!hammer){
      const guarded=await step(0)
      assert.ok(guarded.some(s=>s.startsWith('After Shroud · ')),guarded.join(', '))
      await capture('shroud')
    }
    const hit=await step(hammer?12:18)
    await capture('hit')
    assert.ok(hit.includes(hammer?'Hammer edge · 7 pulses left':'Mech spin · 5 pulses left'),hit.join(', '))
    assert.deepEqual(await step(hammer?84:75),[])
  }
  assert.deepEqual(errors,[])
  console.log(width,height,pick,canvas?'Canvas':'3D')
  await p.close()
}
;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[568,320,117,false,true],[568,320,114,false,true],[1280,720,117],[568,320,114],[390,844,117],[844,390,117,true],[1280,720,117,true],[568,320,114,true],[844,390,114,true]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
