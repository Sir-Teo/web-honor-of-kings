const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function check(browser,width,height,canvas){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'no-preference'})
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
      if(/^−3[05]%$/.test(text))labels.push(text)
      return fillText.call(this,text,...args)
    }
    ctx.drawImage=function(img,...args){
      if(img.src?.endsWith('/bars.png')&&args[0]===window.strip?.[0]&&args[1]===strip[1])labels.push('timer')
      return drawImage.call(this,img,...args)
    }
  },canvas)
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=label=>process.env.CAPTURE?p.screenshot({path:'.work/sky-'+label+width+'.jpg'}):null
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#solo')
  await press('.roster button:has-text("Hou Yi")')
  await press('#practice')
  await press('.opponents [value="166"]')
  await p.evaluate(async()=>{
    const {Scene}=await import('./lib/three.module.min.js')
    const {Match}=await import('./game.js'),{purchase,indexOf}=await import('./equipment.js')
    const {useActive}=await import('./active-items.js')
    window.strip=(await (await fetch('./assets/bars.json')).json()).Battle_Img_DurationTimeBar
    const tick=Match.prototype.tick,add=Scene.prototype.add
    Scene.prototype.add=function(...objects){
      for(const o of objects)if(o.name==='sky-burst')window.rays=o
      return add.apply(this,objects)
    }
    Match.prototype.tick=function(dt){
      if(window.game)return
      const [p,e]=this.heroes
      window.game=this
      this.time=30
      this.defend=this.bot=()=>{}
      Object.assign(p,{x:50,y:50})
      Object.assign(e,{x:46.6,y:50,gold:20000,roamClock:1200,revealed:60})
      if(!purchase(e,indexOf(1157))||!useActive(this,e))throw Error('Sky Dome cast')
      window.step=n=>{while(n-->0)tick.call(this,1/30)}
    }
  })
  await press('.practicePicker .gold')
  await p.waitForFunction(()=>window.step&&window.rays&&labels.length>0)
  const frame=(count,change)=>p.evaluate(async([n,key])=>{
    const e=game.heroes[1]
    if(key==='hide')Object.assign(e,{revealed:0,hiddenUntil:60})
    if(key==='show')e.hiddenUntil=0
    step(n)
    await new Promise(requestAnimationFrame)
    labels.length=0
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return [rays.visible,...new Set(labels)]
  },[count,change])
  try{
    assert.deepEqual(await frame(4),[true,'−35%','timer'])
    await capture('cast')
    assert.deepEqual(await frame(6),[true,'−35%','timer'])
    await capture('fade')
    assert.deepEqual(await frame(1,'hide'),[false])
    assert.deepEqual(await frame(1,'show'),[false,'−35%'])
    await capture('return')
    assert.deepEqual(await frame(78),[false])
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':'WebGL','Sky Dome activation, broken sight and expiry OK')
  }finally{await p.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720,false],[740,320,true],[390,844,false]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
