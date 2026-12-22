const assert=require('node:assert/strict')
const replay=require('./dash-replay.cjs')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)

// Hold through the APK skill replacement and through a multi-tick frame
// crossing the charge deadline. Exercise real DOM input and both renderers.
replay({row:5,clip:'Spell3_1',effect:'spear'},async(p,touch,width)=>{
  const cdp=touch&&process.env.WEBKIT!=='1'&&await p.context().newCDPSession(p)
  const finger=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const draw=ticks=>p.evaluate(ticks=>{
    for(;ticks>0;ticks-=3)drawAt(Math.min(3,ticks)/30)
    drawAt(0)
  },ticks)
  let heldPoint
  const hold=async (i,key)=>{
    if(!touch){
      await p.mouse.move(990,360)
      await p.keyboard.down(key)
    }else{
      const {x,y,width:w,height:h}=await p.locator('.spell.s'+i).boundingBox()
      const point={x:x+w/2,y:y+h/2,id:1}
      if(cdp){
        await finger('touchStart',point)
        heldPoint={...point,x:point.x+25}
        await finger('touchMove',heldPoint)
      }else{
        await p.mouse.move(point.x,point.y)
        await p.mouse.down()
        await p.mouse.move(point.x+25,point.y)
      }
    }
    await draw(0)
  }
  const release=key=>cdp?finger('touchEnd'):touch?p.mouse.up():p.keyboard.up(key)
  const capture=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/ying-'+name+'-'+width+'.jpg'})
  }
  const state=()=>p.evaluate(async()=>{
    const {castAreas}=await import('./ground-aim.js')
    const {input:i,player:u,time:t}=game
    const area=castAreas(game)?.[0]
    return {t,reach:i.shape?.reach,kind:i.shape?.kind,split:i.shape?.split,dash:i.dashPath?.distance,
      area:area?.name,x:area?.point.x,actor:u.x,held:!!i.preview,queued:i.bufferedSkill?.i,
      action:u.action,start:u.yingCast?.start,mana:u.mana,cd:u.cd[2],stacks:u.stacks,
      hint:document.querySelector('#castHint').textContent}
  })
  await hold(2,'r')
  const initial=await state()
  assert.equal(initial.dash,7)
  assert.equal(initial.reach,8)
  await release('r')
  await draw(21)
  await hold(2,'r')
  const spin=await state()
  assert.equal(spin.kind,'self')
  assert.equal(spin.reach,3.5)
  await capture('circle')
  await draw(13)
  if(!touch){
    // Aim between the returning player and the landing, to the left of the
    // current model but to the right of the fan pivot.
    await p.mouse.move(560,360)
    await draw(0)
    const {point,x,dx}=await p.evaluate(()=>({point:view.groundPoint(560,360).x,
      x:game.player.x,dx:game.input.preview.x}))
    assert.ok(point>50&&point<x&&dx>0,`point ${point}, player ${x}, direction ${dx}`)
  }
  const sweep=await state()
  assert.equal(sweep.area,'sector120')
  assert.equal(sweep.reach,5.5)
  near(sweep.x,50)
  assert.ok(sweep.actor>sweep.x)
  if(!touch)assert.match(sweep.hint,/Sweep.*queue for landing/)
  assert.equal(await p.locator('.s2.extra img[src$="-sweep.png"]').count(),1)
  await capture('fan')
  await release('r')
  assert.equal((await state()).queued,2)
  await draw(5)
  const landing=await state()
  assert.equal(landing.queued,undefined)
  assert.equal(landing.action,'Spell3_2')
  assert.equal(landing.cd,spin.cd)
  assert.ok(landing.mana>=sweep.mana)
  near(landing.actor,50)
  await draw(24)
  await hold(1,'e')
  const gauge=()=>p.evaluate(rects=>{
    const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,seen=[]
    proto.drawImage=function(image,...args){
      if(image.src?.endsWith('/bars.png'))
        for(const key of ['Battle_red_charge','Battle_yellow_charge']){
          const [x,y,w,h]=rects[key]
          if(args[0]===x&&args[1]===y&&args[3]===h)seen.push([key,args[2]/w])
        }
      return draw.call(this,image,...args)
    }
    try{drawAt(0)}finally{proto.drawImage=draw}
    return seen
  },require('../web/assets/bars.json'))
  const tap=await state()
  near(tap.dash,4)
  near(tap.reach,9)
  await draw(15)
  const [[sprite,fill]]=await gauge()
  assert.equal(sprite,'Battle_red_charge')
  near(fill,1/3)
  await draw(30)
  const full=await state()
  near(full.dash,5)
  near(full.reach,10)
  assert.ok(full.split<full.dash)
  if(!touch)assert.match(full.hint,/Auto in 1.5s/)
  assert.equal(await p.getAttribute('#buffs [data-effect="chargeLevel"]','data-timer'),'1.5s')
  assert.deepEqual(await gauge(),[['Battle_yellow_charge',1]])
  await capture('charge')
  const pose=()=>p.evaluate(()=>actor.last)
  const trails=()=>p.evaluate(()=>skillScene.children.filter(m=>m.visible&&
    ['tuowei_trail','trail_03_trail'].includes(m.name)).map(m=>{
      const points=m.geometry.attributes.position.array
      if(!points.every(Number.isFinite))throw Error('Nonfinite trail vertex')
      return m.name
    }).sort())
  assert.equal(await pose(),'Idle01')
  assert.deepEqual(await trails(),[])
  if(cdp){
    const b=await p.locator('#stick').boundingBox()
    const stick={x:b.x+b.width/2,y:b.y+b.height/2,id:2}
    await finger('touchStart',heldPoint,stick)
    await finger('touchMove',heldPoint,{...stick,x:stick.x+30})
    await p.waitForFunction(()=>game.input.move.x>.9)
  }else await p.keyboard.down('d')
  await draw(14)
  assert.equal(await pose(),'Spell2')
  assert.deepEqual(await trails(),['trail_03_trail','tuowei_trail'])
  await capture('charge-stride')
  await draw(12)
  assert.equal(await pose(),'Spell2_1')
  await draw(18)
  assert.ok((await state()).held)
  if(!cdp)await p.keyboard.up('d')
  await draw(3)
  const auto=await state()
  near(auto.start,tap.t+3)
  assert.equal(auto.action,'Spell2_2')
  assert.equal(auto.held,false)
  assert.deepEqual(await gauge(),[])
  assert.deepEqual(await trails(),[])
  assert.equal(auto.stacks,3)
  await release('e')
  assert.deepEqual(await state(),auto)
}).catch(e=>{console.error(e);process.exitCode=1})
