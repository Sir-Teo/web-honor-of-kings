const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,mode=''){
  const thunder=mode==='thunder',own=mode==='aim'||thunder,crossing=mode==='crossing'
  const touch=width<1000,canvas=width<600
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.setDefaultTimeout(12000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  async function capture(name){
    if(process.env.CAPTURE)await p.screenshot({path:'.work/beam-'+name+width+'.jpg'})
  }
  await p.addInitScript(canvas=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(key,...args){
        return key.startsWith('webgl')?null:get.call(this,key,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText,drawImage}=c
    window.guides=[]
    c.fillText=function(label,...args){
      if(String(label).startsWith('Beam · ')||/^\d+ hits · /.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
    c.drawImage=function(img,...args){
      const name=img.src?.split('/').pop()
      if(name==='lane-arrow.png'||name==='map-aim-normal.png'||name==='map-aim-red.png')guides.push(name)
      return drawImage.call(this,img,...args)
    }
  },canvas)
  await p.goto(url)
  if(crossing||thunder)await p.evaluate(async()=>{
    const {Match}=await import('./game.js')
    const tick=Match.prototype.tick
    Match.prototype.tick=function(...args){
      window.match=this
      return tick.apply(this,args)
    }
  })
  await press('#solo')
  await press('.roster button:has-text("'+(own?'Angela':'Wukong')+'")')
  await press('#practice')
  await press('.opponents [value="'+(thunder?537:own?167:142)+'"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  const step=n=>p.evaluate(n=>{
    guides.length=0
    while(n-->0)document.querySelector('#practiceStep').click()
  },n)
  const drawn=label=>p.waitForFunction(label=>guides.includes(label),label)
  const cleared=async name=>{
    await p.evaluate(async()=>{
      await new Promise(requestAnimationFrame)
      guides.length=0
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
    })
    assert.deepEqual(await p.evaluate(name=>guides.filter(s=>s===name||s.startsWith('Beam · ')),name),[])
  }
  if(thunder){
    await press('#resume')
    await p.evaluate(()=>{
      const [u,v]=match.heroes
      match.wave=Infinity
      Object.assign(match.settings,{leadAim:false,autoAttack:false})
      Object.assign(u,{x:46,y:44,ranks:[1,1,1],nextShop:Infinity})
      Object.assign(v,{x:52,y:40.5,ranks:[1,1,1],nextShop:Infinity,revealed:100,hp:10000,max:10000})
      if(!match.cast(v,0,{x:0,y:1}))throw Error('Thunderblaze')
      window.guard=v.shield
    })
    const beam=await skillGesture(p,p.locator('.spell.s2'),touch)
    const hits=n=>p.waitForFunction(n=>guides.some(t=>t.startsWith(n+' hits · ')),n)
    await beam.down()
    await beam.move(40)
    await step(0)
    await hits(12)
    await capture('thunder')
    await beam.up()
    await step(9)
    await hits(11)
    assert.ok(await p.evaluate(()=>{
      const [,v]=match.heroes
      return v.shield<guard&&v.hp===v.max&&v.burning===1
    }))
    await capture('guard')
  }else if(crossing){
    await press('#resume')
    await p.evaluate(()=>{
      const [h,a]=match.heroes
      match.wave=Infinity
      match.settings.autoAttack=false
      Object.assign(h,{x:51,y:51.7,nextShop:Infinity})
      Object.assign(a,{x:43,y:50,ranks:[1,1,1],nextShop:Infinity,revealed:Infinity})
      if(!match.cast(a,2,{x:1,y:0}))throw Error('Beam cast')
      a.beamShot.fixed=true
      window.hp=h.hp
    })
    await cleared('map-aim-red.png')
    const walk=await skillGesture(p,p.locator('#stick'),true)
    await walk.down()
    await walk.move(0,-40)
    await drawn('Beam · Entering · 0.3s')
    await capture('entering')
    await step(8)
    await drawn('Beam · 2 pulses left')
    assert.ok(await p.evaluate(()=>match.player.hp===hp))
    await step(1)
    await drawn('Beam · 1 pulse left')
    await capture('crossing')
    assert.ok(await p.evaluate(()=>match.player.hp<hp&&match.player.burning===1))
    await step(8)
    await cleared('map-aim-red.png')
    await step(7)
    await walk.up()
    assert.equal(await p.evaluate(()=>match.player.burning),2)
  }else if(own){
    await press('#resume')
    await press('.spell.s2')
    await step(16)
    await drawn('map-aim-normal.png')
    await capture('own')
    await press('.spell.s2')
    await step(1)
    await cleared('map-aim-normal.png')
  }else{
    await press('#enemyCast')
    await press('.castSlots [value="2"]')
    assert.match(await p.textContent('.castNotes small'),/Steers the beam/)
    await press('.castOptions [aria-keyshortcuts=F]')
    assert.match(await p.textContent('.castNotes small'),/Holds the beam/)
    await press('.castMenu .gold')
    await p.waitForSelector('#training.casting')
    await step(30)
    await drawn('Beam · 12 pulses left')
    await drawn('map-aim-red.png')
    await drawn('lane-arrow.png')
    await p.waitForSelector('.spell.s0[data-block]')
    await capture('start')
    await press('.spell.s0')
    await step(9)
    await drawn('Beam · 11 pulses left')
    await p.waitForSelector('.spell.s0.cool:not([data-block])')
    await capture('hit')
    if(!touch){
      const walk=async(x,y)=>{
        await p.keyboard.down(x)
        await p.keyboard.down(y)
        await step(12)
        await p.keyboard.up(x)
        await p.keyboard.up(y)
      }
      await walk('d','s')
      await cleared('map-aim-red.png')
      await capture('clear')
      await walk('a','w')
      await drawn('Beam · 8 pulses left')
      await step(58)
    }else await step(82)
    await drawn('Beam · 1 pulse left')
    await step(1)
    await cleared('map-aim-red.png')
  }
  assert.deepEqual(errors,[])
  console.log(width,height,thunder?'Beam through Thunderblaze':own?'Steer and Stop':crossing?'Beam crossing':'Beam warning and Shroud',canvas?'Canvas':'3D')
  await p.close()
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[568,320,'crossing'],[568,320,'thunder'],[1280,720],[568,320],[390,844],[844,390,'aim'],[1280,720,'aim']])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
