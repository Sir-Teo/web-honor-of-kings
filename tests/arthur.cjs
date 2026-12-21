const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[844,390,true],[1280,720,false],[390,844,true]]){
      const p=await browser.newPage({hasTouch,viewport:{width,height}})
      const errors=[],files=new Set()
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url());else files.add(r.url().split('/').pop())})
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const cast=i=>hasTouch?press('.spell.s'+i):p.keyboard.press('qer'[i])
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/arthur-'+name+width+'.jpg'})
      }
      for(const file of ['client','field'])await p.route('**/'+file+'.js',async route=>{
        const response=await route.fetch()
        const inspect=file==='client'?'window.previewGroup=model.shields':'window.actor=models.get(player);window.world=scene;window.clock=game.time'
        const body=(await response.text()).replace('renderer.render(scene,camera)',inspect+';renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await require('./watch-cast-areas.cjs')(p)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:first-child')
      await press('.skills button[title="Whirling Strike"]')
      await p.waitForFunction(()=>window.previewGroup?.visible&&previewGroup.children[0].scale.x===1)
      assert.equal(await p.evaluate(()=>previewGroup.children[0].name),'yasedun_van_01')
      assert.equal(await p.evaluate(()=>previewGroup.children.filter(m=>m.name==='yasedun_van_01'&&m.visible).length),3)
      await capture('preview')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.g=this
            this.wave=Infinity;this.bot=()=>{};this.defend=()=>{}
            Object.assign(this.player,{x:50,y:50,ranks:[1,1,1]})
            Object.assign(this.heroes[5],{x:56,y:50,shield:0})
          }
          if(!window.freeze){
            const dash=this.player.chargeDash
            // Stop on the eighth swing frame even when the browser is busy.
            if(window.stage==='rush'&&dash){
              const at=dash.wave.start+.8*(dash.end-dash.wave.start)
              dt=Math.min(dt,at-this.time)
              if(this.time+dt>=at-1e-8)window.freeze=true
            }
            tick.call(this,dt)
          }
          if(window.stage==='leap'&&this.player.excalibur&&this.time-this.player.excalibur.start>=.19)window.freeze=true
          if(window.stage&&window.stage!=='rush'&&this.fx.some(f=>f.arthur===window.stage&&this.time-f.start>(window.stage==='seal'?.2:.06)))window.freeze=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      assert.ok(files.has('166-spell1_run.json')&&files.has('166-spell2_idle.json'))
      await cast(0)
      await p.waitForFunction(()=>g.player.charge>g.time&&g.player.busy<g.time&&actor.last==="Spell1_Idle")
      await p.waitForSelector('#attack.empowered[aria-label="Attack · Valiant Charge"]')
      const stage=name=>p.evaluate(name=>{window.stage=name;window.freeze=false},name)
      const verify=async(...names)=>{
        await p.waitForFunction(()=>window.freeze&&clock===g.time)
        for(const name of names)assert.ok(await p.evaluate(n=>world.getObjectsByProperty('name',n).some(m=>m.visible),name),name)
      }
      await stage('rush')
      if(hasTouch)await p.tap('#attack')
      else await p.keyboard.press('Space')
      await verify('Chongjibo_xjj_02')
      await p.waitForSelector('#attack:not(.empowered)[aria-label="Attack"]')
      assert.ok(await p.evaluate(()=>{
        const wave=world.getObjectByName('Chongjibo_xjj_02')
        return g.player.x>52&&g.player.x<54&&Math.abs(wave.position.x-g.player.x)<.001&&
          actor.last==='Atk1'&&!g.heroes[5].holyMark
      }))
      await capture('rush')
      await stage(null)
      await p.waitForFunction(()=>g.heroes[5].holyMark?.owner===g.player)
      await cast(1)
      await p.waitForFunction(()=>document.querySelector('#buffs').textContent.includes('Whirl'))
      await p.waitForFunction(()=>g.player.busy<g.time)
      await p.waitForFunction(()=>world.getObjectByName('yasedun_van_01')?.parent.visible)
      await capture('orbit')
      await p.evaluate(()=>{g.heroes[5].x=g.player.x+6})
      await stage('leap')
      const client=hasTouch?await p.context().newCDPSession(p):null
      if(hasTouch){
        const rect=await p.locator('.spell.s2').boundingBox()
        const x=rect.x+rect.width/2,y=rect.y+rect.height/2
        for(const [type,dx] of [['touchStart',0],['touchMove',28]])
          await client.send('Input.dispatchTouchEvent',{type,touchPoints:[{x:x+dx,y}]})
      }else{
        await p.mouse.move(width*.6,height*.5)
        await p.keyboard.down('r')
      }
      await p.waitForFunction(()=>castMarks().length===1&&g.input.preview&&g.input.shape.kind==='area')
      const aim=await p.evaluate(()=>castMarks()[0])
      assert.ok(Math.abs(aim.x-6)<1e-6&&Math.abs(aim.y)<1e-6&&Math.abs(aim.r-5)<1e-6,JSON.stringify(aim))
      await capture('aim')
      if(hasTouch)await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      else await p.keyboard.up('r')
      await p.waitForFunction(()=>window.freeze&&clock===g.time&&actor.last==='Spell3')
      assert.ok(await p.evaluate(()=>{
        const u=g.player
        return u.x>u.excalibur.from.x+1&&u.x<u.excalibur.center.x-1.25&&actor.leapRoot.position.y>3&&
          !g.fx.some(f=>f.arthur==='seal')&&!(g.heroes[5].launchedUntil>g.time)
      }))
      await capture('leap')
      await stage('seal')
      await p.waitForFunction(()=>g.fx.some(f=>f.kind==='seal'))
      await verify('yuanxuanze_van_01','yuanzhu_van_01','guang_van_01','yasedun_van_04')
      assert.ok(await p.evaluate(()=>!g.player.excalibur&&actor.leapRoot.position.y<1&&g.heroes[5].launchedUntil>g.time))
      await capture('seal')
      const anchored=await p.evaluate(()=>{
        const f=g.fx.find(f=>f.kind==='seal')
        g.player.x-=4
        window.freeze=false;window.stage=null
        return [f.p.x,f.p.y]
      })
      await p.waitForFunction(()=>g.fx.some(f=>f.kind==='seal'&&g.time-f.start>.65))
      assert.deepEqual(await p.evaluate(()=>{
        const m=world.getObjectByName('yuanxuanze_van_01')
        return [m.position.x,m.position.z]
      }),anchored)
      await capture('ground')
      await p.evaluate(()=>{g.time+=5})
      await p.waitForFunction(()=>!world.getObjectByName('yuanxuanze_van_01').visible&&
        !world.getObjectByName('yasedun_van_01').parent.visible&&
        !world.getObjectByName('yasedun_van_04').visible)
      assert.deepEqual(errors,[])
      console.log(hasTouch?'Touch':'Keyboard','Arthur charge, mark, orbit and seal OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
