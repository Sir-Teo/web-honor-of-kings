const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const [name,slot,tag] of [['Luban No.7',1,'cannon'],['Hou Yi',2,'arrow'],['Luban No.7',2,'support']])
      await check(name,slot,tag)
  }finally{await browser.close()}

  async function check(name,slot,tag){
    const shot=tag!=='support'
    const width=740,height=320
    const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
    p.setDefaultTimeout(webgl?55000:18000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(()=>localStorage.setItem('hok.preferences',JSON.stringify({
      holdSkillInfo:false,autoAttack:false,followSkills:false
    })))
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#solo')
    await p.tap('.roster button:has-text("'+name+'")')
    await p.tap('#practice')
    await p.tap('.opponents [value="166"]')
    await p.evaluate(async shot=>{
      const {Match}=await import('./game.js')
      const {airSupport}=await import('./projectiles.js')
      const {tick}=Match.prototype
      Match.prototype.tick=function(){
        if(window.g)return
        const g=window.g=this
        g.bot=g.defend=()=>{}
        const [u,v]=g.heroes
        Object.assign(u,{x:46,y:50,silence:(shot?15:14)/30})
        Object.assign(v,{x:shot?55:51,y:shot?50.9:50,revealed:30})
        window.step=n=>{while(n-->0)tick.call(g,1/30)}
      }
      // Read each layer independently. The field is foreshortened but
      // its first matrix row still gives the heading before projection.
      const proto=CanvasRenderingContext2D.prototype,{drawImage,clearRect}=proto
      proto.clearRect=function(...args){
        if(this.canvas.id==='overlay')window.path={}
        return clearRect.apply(this,args)
      }
      proto.drawImage=function(img,...a){
        if(img.src?.endsWith('/aim-arrow.png')&&a[0]===airSupport.offset&&a[2]===airSupport.reach-airSupport.offset){
          const {a:x,c:y}=this.getTransform()
          path.heading=Math.atan2(-y,x)
        }
        if(shot&&img.src?.endsWith('/aim-line.png'))path.field=a[3]
        if(this.canvas.id==='mini'&&img.src?.includes('/map-aim-')&&a[0]===12){
          path.hit=img.src.endsWith('red.png')
          const m=this.getTransform(),scale=this.canvas.width/100
          const end=m.transformPoint({x:a[4]+a[6],y:0})
          path.end={x:end.x/scale,y:end.y/scale}
          path.length=(a[4]+a[6])/scale
        }
        return drawImage.call(this,img,...a)
      }
    },shot)
    await p.tap('.practicePicker .gold')
    await p.waitForFunction(()=>window.g?.audioView)
    assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
    const send=await sendTouch(p)
    const center=async(selector,id)=>{
      const b=await p.locator(selector).boundingBox()
      return {id,x:b.x+b.width/2,y:b.y+b.height/2}
    }
    const stick=await center('#stick',1),button=await center('.spell.s'+slot,2)
    const up={...stick,y:stick.y-42},down={...stick,y:stick.y+42}
    const read=async label=>{
      const route=await p.evaluate(async()=>{
        await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
        return {...path,move:g.input.move,queued:!!g.input.bufferedSkill}
      })
      if(process.env.CAPTURE)await p.screenshot({path:'.work/'+tag+'-route-'+(webgl?'3d-':'')+label+'-'+width+'.png'})
      return route
    }
    await send('touchStart',stick)
    await send('touchMove',up)
    await send('touchStart',up,button)
    if(shot){
      // A horizontal shot misses after walking north. Turn south while
      // queued to bring the same swipe back over the target.
      const east={...button,x:button.x+40}
      await send('touchMove',up,east)
      const held=await read('held')
      assert.ok(!held.hit&&held.end.y<49&&Math.abs(held.field-held.length)<1e-4,JSON.stringify(held))
      await send('touchEnd',east)
      assert.deepEqual(await read('queued'),{...held,queued:true})
      await send('touchMove',down)
      const turn=await read('turn')
      assert.ok(turn.hit&&turn.queued&&turn.end.y>51&&Math.abs(turn.field-turn.length)<1e-4,JSON.stringify(turn))
      const hint=await p.locator('.spell.s'+slot).getAttribute('aria-description')
      assert.match(hint,/Arthur · Hit in/)
      const remaining=Number(hint.match(/· (\d+) HP/)[1])
      const actual=await p.evaluate(()=>{
        const v=g.heroes[1],hp=v.hp
        step(15)
        const [s]=[...g.rockets,...g.sunArrows]
        const y=s.y
        for(let n=0;n<35&&v.hp===hp;n++)step(1)
        return {y,remaining:Math.ceil(v.hp),hit:v.hp<hp}
      })
      assert.ok(Math.abs(turn.end.y-actual.y)<1e-4)
      assert.ok(actual.hit)
      assert.equal(actual.remaining,remaining)
      assert.deepEqual(errors,[])
      console.log(width,height,webgl?'WebGL':'Canvas',tag,'queued miss, turn and damage')
      await p.close()
      return
    }
    const held=await read('held')
    assert.ok(held.heading>0&&held.end.y>50,JSON.stringify(held))
    await send('touchEnd',button)
    const queued=await read('queued')
    assert.deepEqual(queued,{...held,queued:true})
    await send('touchMove',down)
    const turn=await read('turn')
    assert.ok(turn.queued&&turn.heading<0&&turn.end.y<50,JSON.stringify(turn))
    const actual=await p.evaluate(async()=>{
      const {supportPosition}=await import('./projectiles.js')
      step(14)
      const [ship]=g.airships
      return {end:supportPosition(ship,ship.until),heading:Math.atan2(ship.dy,ship.dx)}
    })
    assert.ok(Math.abs(turn.heading-actual.heading)<1e-5)
    assert.ok(Math.hypot(turn.end.x-actual.end.x,turn.end.y-actual.end.y)<1e-4)
    await send('touchEnd',down)
    await p.evaluate(()=>step(15))
    const live=await read('live')
    assert.equal(live.heading,undefined)
    assert.ok(live.length<turn.length)
    assert.deepEqual(errors,[])
    console.log(width,height,webgl?'WebGL':'Canvas','held, buffered, reversed and live Air Support route')
    await p.close()
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
