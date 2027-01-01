const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const gesture=require('./skill-gesture.cjs')

async function check(browser,width,height,canvas=false,eco=false){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'no-preference'})
  p.setDefaultTimeout(12000)
  const errors=[],requests=[]
  p.on('console',m=>{
    if(m.type()==='error'&&!(canvas&&m.text().includes('Error creating WebGL context')))errors.push(m.text())
  })
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{
    if(r.status()>=400)errors.push(r.url())
    if(/\/(intimidate.json|intimidate-\w+.png)$/.test(r.url()))requests.push(r.url().split('/').pop())
  })
  const press=s=>touch?p.tap(s):p.click(s)
  const shot=name=>process.env.CAPTURE?p.screenshot({path:'.work/intimidate-'+name+width+'.jpg'}):null
  await p.addInitScript(eco=>localStorage.setItem('hok.preferences',JSON.stringify({holdSkillInfo:false,quality:eco?'eco':'high'})),eco)
  if(canvas)await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.startsWith('webgl')?null:get.call(this,type,...args)
    }
  })
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      const {Scene}=await import('./lib/three.module.min.js')
      const add=Scene.prototype.add
      window.layers=[]
      Scene.prototype.add=function(...parts){
        for(const m of parts)if(m.name?.startsWith('Intimidate '))layers.push(m)
        return add.apply(this,parts)
      }
      window.active=()=>layers.filter(m=>m.visible)
      const proto=CanvasRenderingContext2D.prototype,fill=proto.fillText,clear=proto.clearRect
      window.labels=[]
      proto.clearRect=function(...args){
        if(this.canvas.id==='overlay')labels.length=0
        return clear.apply(this,args)
      }
      proto.fillText=function(text,x,y,...rest){
        if(this.canvas.id==='overlay')labels.push({text,x,y})
        return fill.call(this,text,x,y,...rest)
      }
      Match.prototype.tick=function(){
        if(this.time)return
        window.g=this
        g.time=20
        window.me=Object.assign(g.player,{x:50,y:50})
        window.a=Object.assign(g.heroes[5],{x:47,y:49,revealed:30})
        window.b=Object.assign(g.heroes[6],{x:53,y:48,revealed:30})
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        window.step=()=>tick.call(g,1/30)
        if(me.common==='stun'){
          a.recall=23;b.indomitable=21
        }else{
          a.weakenedUntil=22;a.intimidatedUntil=23;a.weakness=.25
        }
      }
    })
    const marks=async(...list)=>{
      await p.waitForFunction(names=>names.every(n=>labels.some(m=>m.text===n)),list)
      const boxes=await p.evaluate(names=>labels.filter(m=>names.includes(m.text)),list)
      for(const {x,y} of boxes)assert.ok(x>10&&x<width-10&&y>8&&y<height-8)
    }
    const button=p.locator('#common')
    await press('#play')
    for(const key of ['stun','intimidate']){
      await press('#commonPick')
      await press('[data-common='+key+']')
      await press('.confirm button')
      await p.waitForFunction(key=>window.g?.player.common===key&&g.time===20,key)
      const hold=await gesture(p,button,touch)
      await hold.down()
      if(key==='stun'){
        await p.waitForSelector('#common.interrupt:has-text("Stop")')
        await marks('Stop Recall','Immune')
        assert.match(await button.getAttribute('aria-description'),/Stop Recall/)
        await shot('interrupt')
        await p.evaluate(()=>{a.recall=0;a.stun=20.5;b.indomitable=0;b.boots=1422})
        await p.waitForSelector('#common:not(.interrupt)')
        await marks('+0.25s','Stun 0.56s')
        await shot('chain')
        await p.evaluate(()=>{b.revealed=0;b.hiddenUntil=23})
        await p.waitForFunction(()=>!labels.some(m=>m.text==='Stun 0.56s')&&
          document.querySelector('#common').dataset.damage?.includes('+0.25s'))
        await hold.up()
        await p.evaluate(()=>step())
        const result=await p.evaluate(()=>[a.stun,b.stun,me.commonReady])
        assert.ok(result[0]>=20.75&&result[1]>=20.5625&&result[2]>=110,result.join(', '))
        assert.deepEqual(requests,[])
        await press('#pause')
        await press('#leave')
      }else{
        await marks('25→12.5%','−25%')
        assert.match(await button.getAttribute('aria-description'),/2 heroes · 1 at half strength/)
        await shot('risk')
        await p.evaluate(()=>{b.x=60})
        await p.waitForSelector('#common[data-damage="Half strength · Full in 3.0s"]')
        await p.evaluate(()=>{g.time=23})
        await p.waitForSelector('#common[data-damage*="Enemy damage"]')
        await marks('−25%')
        await hold.up()
        await p.evaluate(()=>step())
        await p.waitForSelector('#buffs [data-effect=guardUntil]')
        await p.evaluate(()=>{g.time=me.guardUntil-3.85})
        await p.waitForFunction(()=>active().some(m=>m.name==='Intimidate guard'))
        await shot('wave')
        await p.evaluate(()=>{g.time=me.guardUntil-2.5})
        await p.waitForFunction(n=>active().length===n,eco?1:3)
        assert.ok(await p.evaluate(()=>a.weakness===.25&&a.weakenedUntil===me.guardUntil))
        await shot('guard')
        assert.ok(await p.evaluate(()=>{
          b.x=me.x+4.501;b.y=me.y
          step()
          if(b.weakenedUntil>g.time)return false
          me.x+=.001
          step()
          return b.weakness===.25&&b.weakenedUntil===me.guardUntil
        }))
        await p.emulateMedia({reducedMotion:'reduce'})
        await p.waitForFunction(()=>active().length===1&&active()[0].material.map.offset.y===0)
        await p.evaluate(()=>{g.time=me.guardUntil})
        await p.waitForFunction(()=>!active().length)
        const maps=eco?['spiral']:['spiral','spark']
        assert.deepEqual(requests.sort(),['intimidate.json',...maps.map(k=>'intimidate-'+k+'.png')].sort())
      }
    }
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':eco?'Eco':'WebGL','Stun timing, visibility and Intimidate guard passed')
  }catch(e){await shot('error');throw e}
  finally{await p.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[320,568,true],[844,390],[740,360,false,true]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
