const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function check(browser,width,height){
  const touch=width<1000,canvas=width<600
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,
    reducedMotion:canvas?'reduce':'no-preference'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  p.setDefaultTimeout(15000)
  await p.addInitScript(canvas=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.startsWith('webgl')?null:get.call(this,type,...args)
      }
    }
    const ctx=CanvasRenderingContext2D.prototype,{fillText,drawImage}=ctx
    window.labels=[]
    ctx.fillText=function(text,...args){
      if(/^Impact · /.test(text))labels.push(text)
      return fillText.call(this,text,...args)
    }
    ctx.drawImage=function(img,...args){
      if(img.src?.endsWith('/frost.png'))labels.push('Frost')
      if(img.src?.endsWith('/lane-arrow.png'))labels.push('Exit')
      return drawImage.call(this,img,...args)
    }
  },canvas)
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=label=>process.env.CAPTURE?p.screenshot({path:'.work/impact-'+label+width+'.jpg'}):null
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#solo')
  await press('.roster button:has-text("Hou Yi")')
  await press('#practice')
  await press('.opponents [value="166"]')
  await p.evaluate(async()=>{
    const {Match}=await import('./game.js'),{purchase,indexOf}=await import('./equipment.js')
    const {useActive}=await import('./active-items.js')
    const tick=Match.prototype.tick
    Match.prototype.tick=function(dt){
      if(window.game)return
      const [p,e]=this.heroes
      window.game=this
      this.time=30
      this.defend=this.bot=()=>{}
      Object.assign(p,{x:50,y:50,common:'flash'})
      Object.assign(e,{x:46.6,y:50,gold:20000,revealed:60})
      purchase(e,indexOf(1341))
      if(!useActive(this,e))throw Error('Impact cast')
      window.step=n=>{while(n-->0)tick.call(this,1/30)}
    }
  })
  await press('.practicePicker .gold')
  await p.waitForFunction(()=>window.step&&labels.length>0)
  const frame=(count,change)=>p.evaluate(async([n,key])=>{
    const e=game.heroes[1]
    if(key==='hide')Object.assign(e,{revealed:0,hiddenUntil:60})
    if(key==='show')e.hiddenUntil=0
    if(key==='out')e.x=44
    if(key==='in')e.x=47.5
    step(n)
    await new Promise(requestAnimationFrame)
    labels.length=0
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return [...new Set(labels)]
  },[count,change])
  try{
    let hints=await frame(4)
    assert.ok(hints.includes('Exit')&&hints.includes('Impact · 0.7s'),hints)
    hints=await frame(10)
    assert.ok(hints.includes('Frost')&&hints.includes('Impact · 0.3s'),hints)
    await capture('near')
    assert.deepEqual(await frame(0,'hide'),[])
    assert.ok((await frame(0,'show')).includes('Frost'))
    assert.deepEqual(await frame(0,'out'),['Frost'])
    hints=await frame(8,'in')
    assert.ok(hints.includes('Impact · 0.03s')&&!hints.includes('Exit'),hints)
    assert.deepEqual(await frame(1),['Frost'])
    assert.ok(await p.evaluate(()=>game.player.frozen>game.time))
    await capture('burst')
    assert.deepEqual(await frame(24),[])
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':'WebGL','Impact, visibility, escape and freeze OK')
  }finally{await p.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[740,320],[320,568]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
