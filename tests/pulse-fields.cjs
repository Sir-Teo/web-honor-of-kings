const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,id){
  const touch=width<1000,canvas=width<600,winter=id===152
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(12000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  async function capture(name){
    if(process.env.CAPTURE)await p.screenshot({path:'.work/pulses-'+name+width+'.jpg'})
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
      if(/^(Winter|Arrows of Gold) · /.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
    c.drawImage=function(img,...args){
      if(img.src?.endsWith('/lane-arrow.png'))guides.push('exit')
      return drawImage.call(this,img,...args)
    }
  },canvas)
  await p.goto(url)
  await press('#solo')
  await press('.roster button:has-text("Wukong")')
  await press('#practice')
  await press('.opponents [value="'+id+'"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  await press('.castSlots [value="'+(winter?2:0)+'"]')
  await press('.castMenu .gold')
  await p.waitForSelector('#training.casting')
  const step=n=>p.evaluate(async n=>{
    while(n-->0)document.querySelector('#practiceStep').click()
    await new Promise(requestAnimationFrame)
    guides.length=0
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return [...guides]
  },n)
  const name=winter?'Winter':'Arrows of Gold',count=winter?10:5
  const label=n=>name+' · '+n+(n===1?' pulse':' pulses')+' left'
  assert.deepEqual(await step(30+(winter?5:8)),[])
  await step(1)
  await capture('start')
  await p.waitForFunction(s=>guides.includes(s)&&guides.includes('exit'),label(count))
  await p.waitForSelector('.spell.s0[data-block]')
  await press('.spell.s0')
  assert.ok((await step(15)).includes(label(count-1)))
  await p.waitForSelector('.spell.s0.cool:not([data-block])')
  await capture('hit')
  if(!touch){
    await p.keyboard.down('s')
    await p.keyboard.down('d')
    assert.deepEqual(await step(48),[])
    await p.keyboard.up('s')
    await p.keyboard.up('d')
    await capture('clear')
  }else{
    const final=await step(15*(count-1)-1)
    assert.ok(final.includes(label(1)))
    assert.ok(!final.includes('exit'))
    assert.deepEqual(await step(1),[])
  }
  assert.deepEqual(errors,[])
  console.log(width,height,name,canvas?'Canvas':'3D')
  await p.close()
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720,152],[568,320,110],[390,844,152],[844,390,110],[320,568,110]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
