const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,id,edge=false){
  const touch=width<1000,canvas=width<600,oak=id===174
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
      if(/^(Oak Bolt|Soul Impact) · /.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
    c.drawImage=function(img,...args){
      if(img.src?.endsWith('/lane-arrow.png'))guides.push('exit')
      return drawImage.call(this,img,...args)
    }
  },canvas)
  const press=s=>touch?p.tap(s):p.click(s)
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
  await press('.castSlots [value="0"]')
  if(edge)await press('.castMenu input[aria-keyshortcuts="F"]')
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
  const name=oak?'Oak Bolt':'Soul Impact'
  const start=oak?52:41,count=oak?3:6
  if(edge){
    // Step toward a flank during the windup. The heading stays private.
    const moves=oak?6:14
    assert.deepEqual(await step(start-1-moves),[])
    await p.keyboard.down('s')
    await p.keyboard.down('d')
    assert.deepEqual(await step(moves),[])
    await p.keyboard.up('s')
    await p.keyboard.up('d')
  }else assert.deepEqual(await step(start-1),[])
  const opening=await step(1)
  if(process.env.CAPTURE)await p.screenshot({path:'.work/incoming-'+width+'.jpg'})
  assert.ok(opening.includes(name+(oak?' · 0.10s':' · 0.20s')),opening.join(' '))
  assert.equal(opening.includes('exit'),edge,opening.join(' '))
  if(edge){
    await p.keyboard.down('s')
    await p.keyboard.down('d')
    assert.deepEqual(await step(count-1),[])
    await p.keyboard.up('s')
    await p.keyboard.up('d')
    assert.deepEqual(await step(4),[])
  }else if(touch){
    await p.waitForSelector('.spell.s0[data-block]')
    await press('.spell.s0')
    assert.deepEqual(await step(1),[])
    assert.deepEqual(await step(count+6),[])
  }else{
    assert.deepEqual(await step(count-1),[name+' · 0.03s'])
    assert.deepEqual(await step(1),[])
  }
  assert.deepEqual(errors,[])
  console.log(width,height,name,canvas?'Canvas':'3D',edge?'dodged':touch?'blocked':'hit')
  await p.close()
}

;(async()=>{
  const browser=await launch()
  try{
    for(const scenario of [[1280,720,109,true],[1024,680,174,true],[390,844,109],[844,390,174],[320,568,174],[1366,768,109]])await check(browser,...scenario)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
