const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launchChrome({canvas:process.env.CANVAS})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const cast=i=>hasTouch?press('.spell.s'+i):p.keyboard.press('qer'[i])
      for(const [name,from,to] of [
        ['client','renderer.render(scene,camera)',`renderer.render(scene,camera)
          if(preview&&skillSlot===2&&t>.28&&t<.36&&!window.peak){
            const vertex=model.position.clone(),ys=[]
            model.traverse(m=>{
              if(!m.isSkinnedMesh)return
              for(let i=0;i<m.geometry.attributes.position.count;i++){
                m.getVertexPosition(i,vertex)
                ys.push(vertex.applyMatrix4(m.matrixWorld).project(camera).y)
              }
            })
            window.peak=[Math.min(...ys),Math.max(...ys)]
          }`],
        ['field','for(const b of sorted){','window.actor=models.get(player);window.mesh=n=>skillScene.getObjectByName(n);for(const b of sorted){']
      ])await p.route('**/'+name+'.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace(from,to)
          .replace('let t=(now-played)/1000','let t=(now-played)/1000; if(preview&&skillSlot===2)t=Math.min(t,.3)')
        await route.fulfill({response,body})
      })
      await require('./watch-cast-areas.cjs')(p)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Dian Wei")')
      await press('.skills button[title="Holding On to Sanity"]')
      await p.waitForTimeout(1100)
      await press('.skills button[title="Leap of Fury"]')
      await p.waitForFunction(()=>window.peak)
      const [bottom,top]=await p.evaluate(()=>window.peak)
      assert.ok(bottom>=-1&&top<=1&&top>bottom,JSON.stringify({bottom,top}))
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:48,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:57,y:48,hp:10000,max:10000})
          }
          if(!window.freeze)tick.call(this,dt)
          if(this.fx.some(f=>f.dian===window.holdAt&&f.dian&&this.time-f.start>.12))window.freeze=true
          if(window.capture&&this.player.dianMotion&&this.time-this.player.dianStart>=.26)window.freeze=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      if(!hasTouch)await p.mouse.move(width*.6,height*.5)
      await p.evaluate(()=>window.capture=true)
      const guide=async()=>{
        await p.waitForFunction(()=>castMarks().some(m=>m.name==='aim-line.png'&&
          Math.abs(m.x-7.9)<.001&&Math.abs(m.y)<.001&&m.halfLength===2&&
          Math.abs(m.r-1.875)<1e-6&&Math.abs(m.angle+Math.PI/2)<1e-6))
        if(process.env.CAPTURE)await p.screenshot({path:'.work/dw-guide'+width+(process.env.CANVAS?'c':'')+'.jpg'})
      }
      if(hasTouch){
        const client=await p.context().newCDPSession(p)
        const rect=await p.locator('.spell.s2').boundingBox()
        const x=rect.x+rect.width/2,y=rect.y+rect.height/2
        for(const [type,dx] of [['touchStart',0],['touchMove',36]]){
          await client.send('Input.dispatchTouchEvent',{type,touchPoints:[{x:x+dx,y}]})
        }
        await guide()
        await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }else{
        await p.keyboard.down('r')
        await guide()
        await p.keyboard.up('r')
      }
      await p.waitForFunction(()=>window.freeze&&actor.last==='Spell3'&&mesh('ms_dianwei_CPmj_QX_pmq_002')?.visible)
      assert.ok(await p.evaluate(()=>mesh('ms_CPmj_lzq_230').matrixWorld.equals(actor.axe.matrixWorld)))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/dian'+width+'.jpg'})
      assert.ok(await p.evaluate(()=>game.player.x===48.5))
      const resume=hold=>p.evaluate(hold=>{window.capture=window.freeze=false;window.holdAt=hold},hold)
      const check=async(name,id)=>{
        await p.waitForFunction(id=>window.freeze&&mesh(id)?.visible,id)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/dian'+width+name+'.jpg'})
      }
      await resume('leap')
      await check('leap','ms_CPmj_QX_pmq_082')
      await resume('stomp')
      await p.waitForFunction(()=>document.querySelector('#buffs').textContent.includes('Rage 1/6'))
      await cast(1)
      await check('stomp','ms_CPmj_QX_pmq_079')
      // On a phone the nearby tower penalty can push Outburst to page two.
      if(!await p.locator('#buffs [data-effect=outburst]').count())
        await press('#buffs [data-effect=more]')
      await p.waitForFunction(()=>document.querySelector('#buffs [data-effect=outburst]')?.textContent.includes('+200%'))
      await resume('cleave')
      await cast(0)
      await p.waitForSelector('#attack.empowered')
      await p.waitForFunction(()=>game.time>=game.player.busy)
      if(hasTouch)await press('#attack')
      else await p.keyboard.press('Space')
      await p.waitForFunction(()=>actor.last==='Spell1')
      await check('cleave','ms_CPmj_pxy_142_s3')
      assert.ok(await p.evaluate(()=>{
        const buffs=document.querySelector('#buffs').getBoundingClientRect()
        return ['#allies','#score'].every(selector=>{
          const box=document.querySelector(selector).getBoundingClientRect()
          return buffs.left>=box.right||buffs.right<=box.left||buffs.top>=box.bottom||buffs.bottom<=box.top
        })
      }),'Buffs must clear teammate portraits and the score')
      await resume(null)
      await p.waitForFunction(()=>!mesh('ms_CPmj_pxy_142_s3').visible)
      await press('#pause')
      await press('.pauseMenu nav button:has-text("Skills")')
      const details=await p.innerText('.abilityList')
      assert.match(details,/lifesteal/)
      assert.match(details,/264 ms to hit/)
      assert.match(details,/594 ms to hit/)
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Dian Wei leap and cleave passed',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
