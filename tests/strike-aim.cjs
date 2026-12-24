const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height){
  const touch=width<1000,canvas=width<600
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(15000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  async function capture(tag){
    if(process.env.CAPTURE)await p.screenshot({path:'.work/strike-'+tag+width+'.jpg'})
  }
  await p.addInitScript(canvas=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(key,...args){
        return key.startsWith('webgl')?null:get.call(this,key,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{stroke,fillText}=c
    window.rings=new Set()
    window.forecast=''
    c.stroke=function(...args){
      if(['#ffda72','#a3ffb7'].includes(this.strokeStyle))rings.add(this.strokeStyle)
      return stroke.apply(this,args)
    }
    c.fillText=function(label,...args){
      if(/^\d souls? · \d+ shield$/.test(label))window.forecast=label
      return fillText.call(this,label,...args)
    }
  },canvas)
  await p.goto(url)
  await press('#settings')
  await press('[aria-controls=optionsSkills]')
  await press('[name=groupAim]')
  await press('[name=holdSkillInfo]')
  await press('.settings .gold')
  await press('#solo')
  await press('.roster button:has-text("Lu Bu")')
  await press('#practice')
  await press('.opponents [value="166"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('[data-targets]')
  await p.waitForSelector('.targetPractice')
  assert.ok(await p.evaluate(()=>{
    const panel=document.querySelector('dialog[open]'),arc=panel.querySelector('[data-formation=arc]')
    const a=arc.getBoundingClientRect(),b=panel.getBoundingClientRect()
    return panel.scrollWidth<=panel.clientWidth+1&&a.left>=b.left&&a.right<=b.right&&a.bottom<=b.bottom
  }))
  await capture('picker')
  if(touch)await press('[data-formation=arc]')
  else await p.keyboard.press('4')
  await p.getByText('3 targets · Mid Lane',{exact:true}).waitFor()
  const {down,up,move}=await skillGesture(p,p.locator('.spell.s1'),touch)
  await down()
  await p.waitForFunction(()=>forecast.startsWith('3 souls')&&rings.size===2)
  const strong=await p.evaluate(()=>forecast)
  await capture('tap')
  await move(42)
  await p.waitForFunction(()=>forecast.startsWith('2 souls ·'))
  const weak=await p.evaluate(()=>forecast)
  await capture('drag')
  assert.ok(parseInt(strong.split(' · ')[1])>parseInt(weak.split(' · ')[1]))
  await move(0)
  await p.waitForFunction(s=>forecast===s,strong)
  await up()
  await press('#training')
  await press('#damageToggle')
  await press('#targetDamage')
  const report=await p.innerText('#damageStats')
  for(const hero of ['Arthur','Hou Yi','Angela'])assert.ok(report.includes(hero),report)
  assert.deepEqual(errors,[])
  console.log(width,height,canvas?'Canvas':'3D',strong,weak,'three targets hit')
  await p.close()
}
;(async()=>{
  const b=await launch()
  try{
    for(const size of [[1280,720],[320,568],[844,390],[390,844],[568,320]])await check(b,...size)
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
