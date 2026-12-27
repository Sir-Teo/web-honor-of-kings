const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,id,approach=false){
  const touch=width<1000,canvas=!webgl&&(width<600||process.env.CANVAS==='1'),winter=id===152
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(12000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  async function capture(name){
    if(process.env.CAPTURE)await p.screenshot({path:'.work/pulses-'+id+'-'+name+'-'+width+'.png'})
  }
  await p.addInitScript(canvas=>{
    localStorage.setItem('hok.preferences',JSON.stringify({autoAttack:false,shotWarnings:true,holdSkillInfo:false}))
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(key,...args){
        return key.startsWith('webgl')?null:get.call(this,key,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText,drawImage}=c
    window.guides=[]
    c.fillText=function(label,...args){
      if(/^(In )?(Winter|Arrows of Gold) · /.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
    c.drawImage=function(img,...args){
      if(img.src?.endsWith('/lane-arrow.png'))guides.push('exit')
      return drawImage.call(this,img,...args)
    }
  },canvas)
  await p.goto(url)
  await press('#solo')
  await press('.roster button:has-text("'+(approach?'Arthur':'Wukong')+'")')
  await press('#practice')
  await press('.opponents [value="'+id+'"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  if(webgl)assert.equal(await p.locator('canvas[data-layer=ground]').count(),1)
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  await press('.castSlots [value="'+(winter?2:0)+'"]')
  if(approach)await press('.castOptions [aria-keyshortcuts=F]')
  assert.equal(await p.innerText('.castNotes small'),(approach?'Aim fixed here.':'Aims at you in 1s.')+
    ' First pulse '+(winter?'0.7':'0.8')+'s after cast. Leave the '+(winter?5:3)+
    '-unit circle to avoid up to '+(winter?10:5)+' hits at 0.5s intervals.')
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
  const name=winter?'Winter':'Arrows of Gold',count=winter?10:5
  const label=(n,time='0.5s')=>name+' · '+n+(n===1?' pulse':' pulses')+' left · '+time
  if(approach){
    const walk=await skillGesture(p,p.locator('#stick'),true)
    await walk.down()
    await walk.move(-36,36)
    const out=await step(winter?48:39)
    await walk.up()
    const stopped=await step(0)
    await walk.down()
    await walk.move(36,-36)
    const entry=await step(0)
    await capture('entry')
    await walk.up()
    const rest=await step(0)
    const blink=await skillGesture(p,p.locator('#common'),true)
    await blink.down()
    await blink.move(40,-40)
    const landing=await step(0)
    await capture('flash')
    assert.deepEqual([...out,...stopped,...rest],[])
    assert.deepEqual(entry,[name+' · Entering · '+(winter?'0.4s':'0.8s')])
    assert.deepEqual(landing,['In '+name+' · '+(winter?'0.10s':'0.5s')])
    assert.ok((await p.getAttribute('#common','aria-description')).includes(landing[0]))
    await blink.up()
    assert.ok((await step(winter?3:15)).includes(label(count-1)))
    await capture('landed')
    console.log(width,height,canvas?'Canvas':'3D',entry[0],landing[0])
    assert.deepEqual(errors,[])
    return p.close()
  }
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
    assert.ok(final.includes(label(1,'0.03s')))
    assert.ok(!final.includes('exit'))
    assert.deepEqual(await step(1),[])
  }
  assert.deepEqual(errors,[])
  console.log(width,height,name,canvas?'Canvas':'3D')
  await p.close()
}

;(async()=>{
  const browser=webgl?await launch.launchChrome({swiftshader:true}):await launch()
  try{
    const sizes=webgl?[[844,390,152,true],[844,390,110,true]]:
      [[320,568,110,true],[390,844,152,true],[1280,720,152],[568,320,110],[390,844,152],[844,390,110],[320,568,110]]
    for(const size of sizes)await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
