const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,id,edge=false,flash=false){
  const touch=width<1000,canvas=width<600,oak=id===174,sling=id===153
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(canvas=>{
    localStorage.setItem('hok.preferences',JSON.stringify({autoAttack:false,shotWarnings:true,holdSkillInfo:false}))
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        return name.startsWith('webgl')?null:get.call(this,name,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText,drawImage}=c
    window.guides=[]
    c.fillText=function(label,...args){
      if(/^((Sling|Oak Bolt|Soul Impact) · |In Sling|Clears Sling)/.test(label))guides.push(label)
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
  await press('.roster button:has-text("'+(flash?'Arthur':'Wukong')+'")')
  await press('#practice')
  await press('.opponents [value="'+id+'"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  await press('.castSlots [value="'+(sling?1:0)+'"]')
  if(edge)await press('.castMenu input[aria-keyshortcuts="F"]')
  if(sling)assert.match(await p.textContent('.castNotes small'),edge?
    /Sling range 9\.5 .*Aim fixed here/:/Sling range 9\.5 .*Aims at you in 1s/)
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
  const name=sling?'Sling':oak?'Oak Bolt':'Soul Impact'
  const start=sling?33:oak?52:41,count=sling?7:oak?3:6
  if(edge){
    // Step toward a flank during the windup. The heading stays private.
    const moves=sling?8:oak?6:14
    assert.deepEqual(await step(start-1-moves),[])
    await p.keyboard.down('s')
    await p.keyboard.down('d')
    assert.deepEqual(await step(moves),[])
    await p.keyboard.up('s')
    await p.keyboard.up('d')
  }else assert.deepEqual(await step(start-1),[])
  const opening=await step(1)
  if(process.env.CAPTURE)await p.screenshot({path:'.work/incoming-'+width+'.jpg'})
  assert.ok(opening.includes(name+(sling?' · 0.23s':oak?' · 0.10s':' · 0.20s')),opening.join(' '))
  assert.equal(opening.includes('exit'),edge,opening.join(' '))
  if(edge){
    await p.keyboard.down('s')
    await p.keyboard.down('d')
    assert.deepEqual(await step(count-1),[])
    await p.keyboard.up('s')
    await p.keyboard.up('d')
    assert.deepEqual(await step(4),[])
  }else if(flash){
    const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
    await down()
    await move(40,-40)
    const unsafe=await step(0)
    assert.ok(unsafe.some(label=>label.startsWith('In Sling · ')),unsafe.join(', '))
    await move(40,40)
    const clear=await step(0)
    assert.ok(clear.includes('Clears Sling'),clear.join(', '))
    if(process.env.CAPTURE)await p.screenshot({path:'.work/sling-flash-'+width+'.png'})
    await up()
    assert.deepEqual(await step(1),[])
    assert.deepEqual(await step(count),[])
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
  const renderer=await p.locator('canvas[data-layer=ground]').count()?'WebGL':'Canvas'
  console.log(width,height,name,renderer,edge?'dodged':flash?'Flashed':touch?'blocked':'hit')
  await p.close()
}

;(async()=>{
  const browser=await launch()
  try{
    for(const scenario of [
      [390,844,153,false,true],[320,568,153],[844,390,153,true],[1280,720,153],
      [1280,720,109,true],[1024,680,174,true],[390,844,109],[844,390,174],[320,568,174],[1366,768,109]])await check(browser,...scenario)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
