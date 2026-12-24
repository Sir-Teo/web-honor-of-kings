const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,slot,flash=false){
  const name=slot===2?'Hou Yi':'Luban No.7'
  const touch=width<1000,canvas=width<600
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(14000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  const step=n=>p.evaluate(n=>{
    const button=document.querySelector('#practiceStep')
    while(n-->0)button.click()
  },n)
  const capture=tag=>process.env.CAPTURE?p.screenshot({path:'.work/'+tag+width+'-'+slot+(flash?'-flash':'')+'.jpg'}):null
  await p.addInitScript(canvas=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(key,...args){
        return key.startsWith('webgl')?null:get.call(this,key,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{stroke,drawImage}=c
    c.stroke=function(...args){
      if(this.strokeStyle==='#9ffff7'&&this.getLineDash().join()==='1,5')window.trail=true
      return stroke.apply(this,args)
    }
    c.drawImage=function(img,...args){
      if(this.canvas.id==='mini'&&img.src?.includes('/map-aim-')&&!img.src.endsWith('circle.png'))
        window.path=img.src.endsWith('red.png')?'hit':'miss'
      return drawImage.call(this,img,...args)
    }
  },canvas)
  await p.goto(url)
  await press('#settings')
  await press('[aria-controls=optionsSkills]')
  await press('[name=groupAim]')
  await press('[name=leadAim]')
  if(flash)await p.selectOption('[name=flashAim]','smart')
  await press('[name=holdSkillInfo]')
  await press('.settings .gold')
  await press('#solo')
  await press('.roster button:has-text("'+name+'")')
  await press('#practice')
  await press('.opponents [value="166"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('[data-targets]')
  await press('[data-motion=strafe]')
  await press('[data-formation=solo]')
  await p.getByText('Solo target · Mid Lane',{exact:true}).waitFor()
  await p.waitForSelector('#practiceStep:visible')
  await step(6)
  const {down,up,move}=await skillGesture(p,p.locator('.spell.s'+slot),touch)
  const sample=()=>p.evaluate(async()=>{
    await new Promise(requestAnimationFrame)
    window.trail=false
    window.path=null
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return {caption:document.querySelector('#status span').textContent,trail:window.trail,path:window.path}
  })
  async function checkHit(travel=true){
    const {caption,trail,path}=await sample()
    assert.equal(path,'hit',caption)
    if(travel)assert.ok(trail,caption)
    assert.match(caption,/^Hit in [0-9.]+s · [0-9]+ HP/)
    assert.equal(caption.endsWith('s stun'),slot===2)
    return caption.match(/(\d+) HP/)[1]
  }
  async function checkClear(path){
    const state=await sample()
    assert.equal(state.path,path,JSON.stringify(state))
    assert.doesNotMatch(state.caption,/Hit in/)
  }
  await down()
  await p.waitForFunction(()=>window.trail)
  const remaining=await checkHit()
  await capture('global-lead-')
  await move(42)
  await checkClear('miss')
  if(flash){
    await up()
    await step(2)
    await checkClear('miss')
    const blink=await skillGesture(p,p.locator('#common'),touch)
    await blink.down()
    await capture('global-blink-')
    assert.equal(await checkHit(),remaining)
    await blink.move(42)
    await checkClear('miss')
    await blink.move(0)
    assert.equal(await checkHit(),remaining)
    await blink.up()
  }else{
    await move(0)
    assert.equal(await checkHit(),remaining)
    await up()
  }
  const launch=slot===2?9:6
  await step(launch-1-(flash?2:0))
  await capture('global-draw-')
  // In the last frame before a point-blank hit the projected stride
  // may be too short for a separate diamond.
  assert.equal(await checkHit(false),remaining)
  await step(1)
  await checkClear(null)
  await step(30)
  await press('#training')
  await press('#damageToggle')
  await press('#actionDamage')
  const row=p.locator('#damageStats .practiceDamage tbody tr')
  assert.equal(await row.count(),1)
  const loss=Number((await row.locator('strong').innerText()).replace(/\D/g,''))
  // Practice Arthur starts at level four with the default arcana.
  // The forecast rounds up and the damage report rounds to nearest.
  const startingHP=5766
  assert.ok(Math.abs(Number(remaining)+loss-startingHP)<=1)
  assert.deepEqual(errors,[])
  console.log(name,width,height,canvas?'Canvas':'3D',flash?'Flash':'tap',remaining,loss)
  await p.close()
}
;(async()=>{
  const b=await launch()
  try{
    for(const viewport of [[844,390,2],[320,568,1,true],[1280,720,2,true],[568,320,1],
      [320,568,2,true],[844,390,1,true],[1280,720,1],[390,844,2]])
      await check(b,...viewport)
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
