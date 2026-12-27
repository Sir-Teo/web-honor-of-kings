const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,slot,dian=false){
  const cleave=dian&&slot===0,stomp=dian&&slot===1
  const touch=width<1000,canvas=width<600,winter=slot===2
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(canvas=>{
    // Software WebGL can take longer than the inspection delay between
    // touchStart and touchMove. Keep the drag independent of that delay.
    localStorage.setItem('hok.preferences',JSON.stringify({holdSkillInfo:false}))
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        return name.startsWith('webgl')?null:get.call(this,name,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText,drawImage}=c
    window.guides=[]
    window.rows={}
    c.fillText=function(label,...args){
      if(/^(Prison|Winter|Cleave|Outburst|Clears |In )/.test(label)){
        guides.push(label)
        rows[label]={x:args[0],y:args[1],half:this.measureText(label).width/2}
      }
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
  await press('.roster button:has-text("Arthur")')
  await press('#practice')
  await press('.opponents [value="'+(dian?129:152)+'"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  if(process.env.WEBGL==='1')assert.equal(await p.locator('canvas[data-layer=ground]').count(),1)
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  if(cleave)await press('.trainees section:first-child [data-action=unlimited]')
  await press('#enemyCast')
  await press('.castSlots [value="'+slot+'"]')
  if(cleave){
    await press('.castOptions [aria-keyshortcuts=A]')
    assert.match(await p.innerText('.castNotes small'),/Cleave range 5.3 · Move 0.4 units closer/)
    if(process.env.CAPTURE)await p.screenshot({path:'.work/cleave-drill-'+width+'.png'})
  }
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
  const name=cleave?'Cleave':stomp?'Outburst':winter?'Winter':'Prison'
  const capture=async state=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/flash-'+(dian?name+'-':'')+state+'-'+width+(cleave?'.png':'.jpg')})
  }
  if(dian){
    await p.keyboard.down('w')
    await p.keyboard.down('d')
    await step(15)
    await p.keyboard.up('d')
    await p.keyboard.up('w')
    if(cleave){
      assert.deepEqual(await step(15),[])
      assert.deepEqual(await step(1),['Cleave · 0.10s'])
    }else assert.ok((await step(15)).includes('Outburst · 0.3s'))
  }else{
    const opening=await step(winter?36:39)
    assert.ok(opening.some(s=>s.startsWith(name+' · ')),opening.join(', '))
    await p.keyboard.down('a')
    await step(winter?12:16)
    await p.keyboard.up('a')
  }
  const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
  await down()
  await move(40,dian?-40:0)
  const inside=await step(0)
  await capture('risk')
  assert.ok(inside.includes('In '+name+(cleave?' · 0.10s':stomp?' · 0.3s':''))&&!inside.includes('exit'),inside.join(', '))
  await move(-40,dian?40:0)
  const clear=await step(0)
  await capture('exit')
  assert.ok(clear.includes('Clears '+name)&&!clear.some(s=>s.startsWith('In '+name)),clear.join(', '))
  if(stomp){
    // Dragging down crosses the old countdown row. The baseline of
    // the warning must now be below the landing badge and arrow tip.
    assert.ok(clear.includes('Outburst · 0.3s'))
    assert.ok(await p.evaluate(()=>rows['Outburst · 0.3s'].y-rows['Clears Outburst'].y>=24))
  }
  if(cleave)assert.ok(await p.evaluate(()=>{
    const {x,y,half}=rows['Cleave · 0.10s']
    const r=document.querySelector('#skillWheel').getBoundingClientRect()
    return r.width>0&&(x+half<r.left||x-half>r.right||y+3<r.top||y-15>r.bottom)
  }),'Countdown must stay clear of the touch wheel')
  await up()
  if(cleave){
    // No cooldown lets us aim back at the same field. The charge is
    // over, but an unhit player can still Flash into its final scan.
    assert.deepEqual(await step(10),[])
    // The first touch switches the keyboard layout back to mobile.
    const again=await skillGesture(p,p.locator('#common'),touch)
    await again.down()
    await again.move(40,-40)
    assert.deepEqual(await step(0),['In Cleave · 0.03s'])
    assert.equal(await p.getAttribute('#common','data-landing'),'danger')
    await capture('return')
    assert.deepEqual(await step(1),[])
    assert.equal(await p.getAttribute('#common','data-landing'),null)
    await again.up()
  }else{
    assert.deepEqual(await step(stomp?15:winter?3:11),[])
    await p.waitForSelector('#common.cool')
  }
  assert.deepEqual(errors,[])
  console.log(width,height,name,canvas?'Canvas':'3D','aim, turn and Flash passed')
  await p.close()
}

;(async()=>{
  const webgl=process.env.WEBGL==='1'
  const browser=webgl?await launch.launchChrome({swiftshader:true}):await launch()
  try{
    const sizes=webgl?[[844,390,0,true]]:[[320,568,0,true],[390,844,1,true],[1280,720,2],[390,844,1],[740,320,1],[320,568,2]]
    for(const scenario of sizes)await check(browser,...scenario)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
