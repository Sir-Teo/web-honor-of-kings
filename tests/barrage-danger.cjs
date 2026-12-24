const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,own=false){
  const touch=width<1000,canvas=width<600
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(10000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  async function capture(name){
    if(process.env.CAPTURE)await p.screenshot({path:'.work/barrage-'+name+width+'.jpg'})
  }
  await p.addInitScript(canvas=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(key,...args){
        return key.startsWith('webgl')?null:get.call(this,key,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText,drawImage}=c
    window.guides=[]
    c.fillText=function(label,...args){
      if(/^(Fireball|[1-5] hits? · )/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
    c.drawImage=function(img,...args){
      if(img.src?.endsWith('/aim-arrow.png')&&args.at(-1)===.64)guides.push('lane')
      if(img.src?.endsWith('/map-aim-red.png'))guides.push('danger')
      if(img.src?.endsWith('/lane-arrow.png'))guides.push('exit')
      return drawImage.call(this,img,...args)
    }
  },canvas)
  await p.goto(url)
  await press('#solo')
  const pick=own?'Angela':'Wukong'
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
  if(own){
    await press('#resume')
    let release
    if(touch){
      const send=await sendTouch(p),b=await p.locator('.spell.s0').boundingBox()
      await send('touchStart',{x:b.x+b.width/2,y:b.y+b.height/2,id:1})
      release=()=>send('touchEnd')
    }else{
      await p.mouse.move(750,286)
      await p.keyboard.down('q')
      release=()=>p.keyboard.up('q')
    }
    const aim=await step(0)
    await capture('aim')
    const loss=aim.find(label=>label.startsWith('5 hits · '))?.match(/−(\d+) HP/)?.[1]
    assert.ok(loss,aim.join(', '))
    assert.ok(aim.filter(x=>x==='lane').length>=5)
    await release()
    assert.deepEqual(await step(1),[])
    await step(23)
    assert.match(await p.innerText('#training small'),new RegExp(loss+' DPS'))
  }else{
    await press('#enemyCast')
    await press('.castSlots [value="0"]')
    await press('.castMenu .gold')
    await p.waitForSelector('#training.casting')
    assert.deepEqual(await step(35),[])
    const flight=await step(1)
    await capture('flight')
    for(const part of ['danger','exit','Fireballs ×5 · 0.5s'])assert.ok(flight.includes(part),flight.join(', '))
    await p.waitForSelector('.spell.s0[data-block]')
    if(touch){
      await press('.spell.s0')
      assert.deepEqual(await step(1),[])
      assert.deepEqual(await step(13),[])
    }else{
      const hit=await step(13)
      await capture('hit')
      assert.ok(hit.includes('Fireballs ×2 · 0.03s'),hit.join(', '))
      assert.ok(!hit.includes('exit'))
      assert.deepEqual(await step(1),[])
    }
  }
  assert.deepEqual(errors,[])
  console.log(width,height,pick,canvas?'Canvas':'3D')
  await p.close()
}
;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[568,320],[390,844],[844,390,true],[1280,720,true]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
