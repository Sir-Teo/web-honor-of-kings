const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height){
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
  await p.addInitScript(canvas=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(key,...args){
        return key.startsWith('webgl')?null:get.call(this,key,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText}=c
    localStorage.setItem('hok.preferences',JSON.stringify({holdSkillInfo:false,leadAim:true,autoAttack:false}))
    const clear=c.clearRect
    c.clearRect=function(...args){
      if(this.canvas.id==='overlay')window.labels=[]
      return clear.apply(this,args)
    }
    window.labels=[]
    c.fillText=function(text,x,y,...args){
      if(String(text).startsWith("Sling · "))labels.push({text,x,y,half:Math.ceil(this.measureText(text).width/2)+5})
      return fillText.call(this,text,x,y,...args)
    }
  },canvas)
  await p.goto(url)
  await press('#solo')
  await press('.roster button:has-text("Gao Changgong")')
  await press('#practice')
  await press('.opponents [value="166"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('[data-targets]')
  await press('[data-formation=line]')
  await p.waitForSelector('#practiceStep:visible')
  const {down,up,move}=await skillGesture(p,p.locator('.spell.s1'),touch)
  const sample=()=>p.evaluate(async()=>{
    await new Promise(requestAnimationFrame)
    labels=[]
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return [...new Map(labels.map(v=>[v.x+','+v.y,v])).values()]
  })
  await down()
  const initial=await sample()
  if(process.env.CAPTURE)await p.screenshot({path:'.work/sling-aim-'+width+'.png'})
  assert.equal(initial.length,1,JSON.stringify(initial))
  const [{x,y,half,text}]=initial
  assert.ok(x>=half&&x<=width-half&&y>9&&y<height-9)
  const controls=await p.evaluate(()=>[...document.querySelectorAll('#portraits button,#combat button,#stick,#mini')]
    .map(el=>el.getBoundingClientRect().toJSON()).filter(b=>b.width))
  assert.ok(!controls.some(b=>x-half<b.right&&x+half>b.left&&y-9<b.bottom&&y+9>b.top))
  const [,delay,loss]=text.match(/^Sling · ([\d.]+)s · −(\d+) HP$/)
  const ticks=Math.round(Number(delay)*30)
  await move(42)
  assert.deepEqual(await sample(),[])
  await move(0)
  assert.equal((await sample())[0].text,text)
  await up()
  await step(ticks-1)
  assert.equal((await sample())[0].text,'Sling · 0.03s · −'+loss+' HP')
  await step(1)
  assert.deepEqual(await sample(),[])
  await press('#training')
  await press('#damageToggle')
  await press('#targetDamage')
  const actual=await p.locator('#damageStats .practiceDamage tbody tr strong').allInnerTexts()
  assert.deepEqual(actual,[loss])
  assert.deepEqual(errors,[])
  console.log(width,height,canvas?'Canvas':'3D',text,'matched the only hit')
  await p.close()
}

module.exports=check
if(require.main===module)(async()=>{
  const b=await launch()
  try{
    for(const screen of [[320,568],[390,844],[844,390],[1280,720]])await check(b,...screen)
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
