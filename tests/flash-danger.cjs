const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,slot){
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
    c.fillText=function(label,...args){
      if(/^(Prison|Winter|Clears |In )/.test(label))guides.push(label)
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
  await press('.opponents [value="152"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  await press('.castSlots [value="'+slot+'"]')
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
  const name=winter?'Winter':'Prison'
  const capture=async state=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/flash-'+state+'-'+width+'.jpg'})
  }
  const opening=await step(winter?36:39)
  assert.ok(opening.some(s=>s.startsWith(name+' · ')),opening.join(', '))
  await p.keyboard.down('a')
  await step(winter?12:16)
  await p.keyboard.up('a')
  const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
  await down()
  await move(40)
  const inside=await step(0)
  await capture('risk')
  assert.ok(inside.includes('In '+name)&&!inside.includes('exit'),inside.join(', '))
  await move(-40)
  const clear=await step(0)
  await capture('exit')
  assert.ok(clear.includes('Clears '+name)&&!clear.includes('In '+name),clear.join(', '))
  await up()
  assert.deepEqual(await step(winter?3:11),[])
  await p.waitForSelector('#common.cool')
  assert.deepEqual(errors,[])
  console.log(width,height,name,canvas?'Canvas':'3D','aim, turn and Flash passed')
  await p.close()
}

;(async()=>{
  const browser=await launch()
  try{
    for(const scenario of [[1280,720,2],[390,844,1],[740,320,1],[320,568,2]])await check(browser,...scenario)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
