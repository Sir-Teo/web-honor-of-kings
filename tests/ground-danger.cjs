const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,id){
  const touch=width<1000,canvas=width<600,prison=id===152
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(canvas=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        return name.startsWith('webgl')?null:get.call(this,name,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText,drawImage}=c
    window.guides=[]
    c.fillText=function(label,...args){
      if(/^(Prison|Afterglow) · /.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
    c.drawImage=function(img,...args){
      if(img.src?.endsWith('/lane-arrow.png'))guides.push(this.fillStyle)
      return drawImage.call(this,img,...args)
    }
  },canvas)
  const press=s=>touch?p.tap(s):p.click(s)
  await p.goto(url)
  await press('#solo')
  await press('.roster button:has-text("Arthur")')
  await press('#practice')
  await press('.opponents [value="'+id+'"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  await press('.castSlots [value="1"]')
  await press('.castMenu .gold')
  await p.waitForSelector('#training.casting')
  const step=n=>p.evaluate(async n=>{
    while(n-->0)document.querySelector('#practiceStep').click()
    await new Promise(requestAnimationFrame)
    guides.length=0
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return [...new Set(guides)]
  },n)
  assert.deepEqual(await step(prison?38:37),[])
  const opening=await step(1)
  if(process.env.CAPTURE)await p.screenshot({path:'.work/ground-'+width+'.jpg'})
  assert.ok(opening.includes(prison?'Prison · 0.9s':'Afterglow · Leave center · 0.5s'),opening.join(' '))
  assert.equal(opening.length,2)
  if(!touch){
    await p.keyboard.down('s')
    await p.keyboard.down('d')
    assert.deepEqual(await step(25),[])
    await p.keyboard.up('s')
    await p.keyboard.up('d')
  }else{
    assert.deepEqual(await step(prison?26:14),[(prison?'Prison':'Afterglow · Center')+' · 0.03s'])
    assert.deepEqual(await step(1),[])
  }
  assert.deepEqual(errors,[])
  console.log(width,height,prison?'Prison':'Afterglow',canvas?'Canvas':'3D')
  await p.close()
}

;(async()=>{
  const browser=await launch()
  try{
    for(const scenario of [[1280,720,152],[390,844,169],[844,390,169],[320,568,152]])await check(browser,...scenario)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
