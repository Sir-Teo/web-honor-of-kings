const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,touch){
  const viewport=touch?{width:390,height:844}:{width:1280,height:720}
  const p=await browser.newPage({viewport,hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(20000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  if(touch)await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(key,...args){
      return key.startsWith('webgl')?null:get.call(this,key,...args)
    }
  })
  await p.goto(url)
  const press=s=>touch?p.tap(s):p.click(s)
  const act=(s,k)=>touch?press(s):p.keyboard.press(k)
  const snap=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/watch-'+name+'-'+(touch?'canvas':'3d')+'.jpg'})
  }
  const roster=()=>p.locator('.ally img').evaluateAll(imgs=>imgs.map(i=>i.alt))
  const history=()=>p.evaluate(()=>localStorage.getItem('hok.history.v1'))
  const before=await history()
  await press('#play')
  await press('.roster button:has-text("Xiao Qiao")')
  const allies=await roster()
  assert.equal(allies[0],'Xiao Qiao')
  await act('#watchDraft','w')
  await p.waitForSelector('.watchPause')
  await act('.watchPause','Space')
  await p.waitForFunction(()=>document.querySelector('.watchScore time').textContent.includes('.'))
  assert.equal(await p.locator('[data-follow]').count(),10)
  const active=()=>p.locator('[data-follow][aria-pressed=true]').getAttribute('data-follow')
  assert.equal(await active(),'0')
  assert.equal(await p.innerText('.watchFocus strong'),allies[0])
  const stamp=()=>p.innerText('.watchScore time')
  const old=await stamp()
  await p.waitForTimeout(120)
  assert.equal(await stamp(),old)
  await act('.watchStep','.')
  await p.waitForFunction(t=>document.querySelector('.watchScore time').textContent!==t,old)
  const value=s=>Number(s.split(':')[0])*60+Number(s.split(':')[1])
  assert.ok(Math.abs(value(await stamp())-value(old)-1/30)<.009)
  await act('[data-follow="9"]','0')
  await p.waitForSelector('[data-follow="9"][aria-pressed=true]')
  const enemy=await p.innerText('.watchFocus strong')
  assert.ok(enemy&&!allies.includes(enemy))
  await snap('focus')
  const pausedTime=await stamp()
  for(const [label,missing] of [['Blue',1],['Red',0],['Both',null]]){
    await act('.watchVision','v')
    await p.waitForFunction(([name,team])=>{
      const hidden=[...document.querySelectorAll('.watchTeam button:disabled')]
      return document.querySelector('.watchVision span').textContent===name&&
        hidden.length===(team==null?0:5)&&hidden.every(b=>Number(b.parentNode.dataset.team)===team)
    },[label,missing])
    assert.equal(await stamp(),pausedTime)
    if(label==='Blue'){
      assert.equal(await p.innerText('.watchStamp'),'No sighting')
      assert.equal(await p.innerText('.watchFocus small'),'Out of sight')
      await snap('blue')
    }
  }
  await press('[data-layer=mini]')
  await p.waitForFunction(()=>!document.querySelector('[data-follow][aria-pressed=true]'))
  await act('.watchFocus','Home')
  await p.waitForSelector('[data-follow="9"][aria-pressed=true]')
  await act('.watchAuto','a')
  assert.equal(await p.getAttribute('.watchAuto','aria-pressed'),'true')
  await act('.watchScore','s')
  assert.equal(await p.locator('.watchBoard [data-observe]').count(),10)
  assert.equal(await p.innerText('.watchBoard [data-observe="9"] span:first-of-type').then(s=>s.split('\n')[0]),enemy)
  await snap('score')
  await press('[data-observe="1"]')
  await p.waitForSelector('[data-follow="1"][aria-pressed=true]')
  assert.equal(await p.getAttribute('.watchAuto','aria-pressed'),'false')
  assert.equal(await p.innerText('.watchFocus strong'),allies[1])
  if(touch){
    for(const [width,height] of [[320,568],[568,320],[844,390]]){
      await p.setViewportSize({width,height})
      await p.waitForFunction(w=>innerWidth===w,width)
      assert.ok(await p.evaluate(()=>{
        const boxes=[...document.querySelectorAll('.watchMatch button:not([hidden]),[data-layer=mini]')].map(b=>b.getBoundingClientRect())
        return boxes.every((a,i)=>a.width>0&&a.left>=0&&a.top>=0&&a.right<=innerWidth&&a.bottom<=innerHeight&&
          boxes.slice(i+1).every(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)<1||Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)<1))
      }),width+' controls overlap or clip')
    }
  }
  for(const label of ['2×','4×','8×']){
    await act('.watchRate','x')
    assert.equal(await p.innerText('.watchRate'),label)
  }
  await act('.watchPause','Space')
  await p.waitForFunction(()=>parseInt(document.querySelector('.watchScore time').textContent.split(':')[1])>=4)
  await snap('running')
  await act('.watchExit','Escape')
  await p.waitForSelector('#watchDraft')
  assert.deepEqual(await roster(),allies)
  assert.equal(await history(),before)
  assert.equal(await p.locator('.watchHUD').count(),0)
  assert.deepEqual(errors,[])
  console.log(touch?'Canvas touch':'WebGL keyboard','watch, speed, camera, scoreboard and return passed')
  await p.close()
}
;(async()=>{
  const browser=await launch()
  try{for(const touch of [false,true])await check(browser,touch)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
