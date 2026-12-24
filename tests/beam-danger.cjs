const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,own=false){
  const touch=width<1000,canvas=width<600
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(12000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  async function capture(name){
    if(process.env.CAPTURE)await p.screenshot({path:'.work/beam-'+name+width+'.jpg'})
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
      if(String(label).startsWith('Beam · '))guides.push(label)
      return fillText.call(this,label,...args)
    }
    c.drawImage=function(img,...args){
      const name=img.src?.split('/').pop()
      if(name==='lane-arrow.png'||name==='map-aim-normal.png'||name==='map-aim-red.png')guides.push(name)
      return drawImage.call(this,img,...args)
    }
  },canvas)
  await p.goto(url)
  await press('#solo')
  await press('.roster button:has-text("'+(own?'Angela':'Wukong')+'")')
  await press('#practice')
  await press('.opponents [value="'+(own?167:142)+'"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  const step=n=>p.evaluate(n=>{
    guides.length=0
    while(n-->0)document.querySelector('#practiceStep').click()
  },n)
  const drawn=label=>p.waitForFunction(label=>guides.includes(label),label)
  const cleared=async name=>{
    await p.evaluate(async()=>{
      await new Promise(requestAnimationFrame)
      guides.length=0
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
    })
    assert.deepEqual(await p.evaluate(name=>guides.filter(s=>s===name||s.startsWith('Beam · ')),name),[])
  }
  if(own){
    await press('#resume')
    await press('.spell.s2')
    await step(16)
    await drawn('map-aim-normal.png')
    await capture('own')
    await press('.spell.s2')
    await step(1)
    await cleared('map-aim-normal.png')
  }else{
    await press('#enemyCast')
    await press('.castSlots [value="2"]')
    assert.match(await p.textContent('.castNotes small'),/Steers the beam/)
    await press('.castOptions [aria-keyshortcuts=F]')
    assert.match(await p.textContent('.castNotes small'),/Holds the beam/)
    await press('.castMenu .gold')
    await p.waitForSelector('#training.casting')
    await step(30)
    await drawn('Beam · 12 pulses left')
    await drawn('map-aim-red.png')
    await drawn('lane-arrow.png')
    await p.waitForSelector('.spell.s0[data-block]')
    await capture('start')
    await press('.spell.s0')
    await step(9)
    await drawn('Beam · 11 pulses left')
    await p.waitForSelector('.spell.s0.cool:not([data-block])')
    await capture('hit')
    if(!touch){
      const walk=async(x,y)=>{
        await p.keyboard.down(x)
        await p.keyboard.down(y)
        await step(12)
        await p.keyboard.up(x)
        await p.keyboard.up(y)
      }
      await walk('d','s')
      await cleared('map-aim-red.png')
      await capture('clear')
      await walk('a','w')
      await drawn('Beam · 8 pulses left')
      await step(58)
    }else await step(82)
    await drawn('Beam · 1 pulse left')
    await step(1)
    await cleared('map-aim-red.png')
  }
  assert.deepEqual(errors,[])
  console.log(width,height,own?'Steer and Stop':'Beam warning and Shroud',canvas?'Canvas':'3D')
  await p.close()
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[568,320],[390,844],[844,390,true],[1280,720,true]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
