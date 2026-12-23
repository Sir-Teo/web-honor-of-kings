const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch,flat] of [[1280,720,false],[320,568,true],[740,320,true],[390,844,true,true],[844,390,true,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      let downloads=0
      p.on('request',r=>{if(r.url().endsWith('/assets/shields.json'))downloads++})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      if(width===320)await p.emulateMedia({reducedMotion:'reduce'})
      if(flat)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text())
          .replace('ctx.strokeText(text,x,row);ctx.fillText(text,x,row)',`$&
            const half=ctx.measureText(text).width/2+2
            window.labels.push({text,top:row-12,bottom:row+2,left:x-half,right:x+half})`)
          .replace('placeUnitBars(otherBars,sorted,occupied,barControls,w,h)',
            'window.labels=[];window.blockers=occupied.concat(barControls);$&;window.towerBar=otherBars.find(b=>b.u===window.d)?.bounds')
          .replace('drawDisrupt?.(hidden,visible,reduced.matches,ending!=null)',
          '$&;window.world=skillScene;window.clock=game.time;window.flat=!renderer')
        await route.fulfill({response,body})
      })
      const capture=async key=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'fortify-'+key+width+'.jpg'})
      }
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('#commonPick')
      await press('[data-common="disrupt"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        window.parts=key=>world.children.filter(m=>m.visible&&m.name===key)
        window.count=key=>parts(key).length
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.time=15
          window.d=this.defenses.find(u=>!u.team&&u.tier===3&&u.lane===1)
          Object.assign(this.player,{x:d.x+3,y:d.y+3})
          if(!this.useCommon(this.player))throw Error('No allied tower')
        }
      })
      await press('.confirm button')
      const step=async t=>{
        await p.evaluate(t=>g.time=15+t,t)
        await p.waitForFunction(()=>clock===g.time)
      }
      await p.waitForFunction(()=>window.world&&window.g&&count('lizi_zhezhao'))
      if(flat)assert.ok(await p.evaluate(()=>window.flat))
      await step(.21)
      const reduced=width===320
      assert.equal(await p.evaluate(()=>count('lizi_bao')),reduced?0:1)
      await capture('burst')
      await step(.55)
      assert.deepEqual(await p.evaluate(()=>['lizi_zhezhao','lizi_baohu01','lizi_baohu02','lizi_guanq_02','lizi_01','lizi_02'].map(count)),
        [1,1,1,1,reduced?0:4,reduced?0:5])
      await capture('shell')
      const phase=()=>p.evaluate(()=>parts('lizi_baohu01')[0].material.map.offset.x)
      const textureStart=await phase()
      await step(1.6)
      assert.equal(await phase()===textureStart,reduced)
      assert.equal(await p.evaluate(()=>count('lizi_bao')+count('lizi_02')),0)
      await p.evaluate(()=>{
        const ally=g.heroes[1],enemy=g.heroes[5]
        for(const actor of [ally,enemy]){
          Object.assign(actor,{x:d.x+2,y:d.y,common:'disrupt'})
          if(!g.useCommon(actor))throw Error('Repeat cast failed')
        }
      })
      await step(1.8)
      await p.waitForFunction(()=>count('Disrupt · Disabled')===1)
      assert.equal(await p.evaluate(()=>count('lizi_baohu01')),1)
      await capture('both')
      // Check the two actual labels, excluding padding for tower shields.
      assert.deepEqual(await p.evaluate(()=>labels.map(l=>l.text)),['Disabled · 1s','Fortified · 4s'])
      assert.ok(await p.evaluate(()=>towerBar&&labels.every(l=>
        l.left>=towerBar.left&&l.right<=towerBar.right&&l.top>=towerBar.top&&l.bottom<=towerBar.bottom)))
      assert.ok(await p.evaluate(()=>!blockers.some(b=>b.top<towerBar.bottom&&b.bottom>towerBar.top&&
        b.right>towerBar.left&&b.left<towerBar.right)))
      await step(2.61)
      assert.equal(await p.evaluate(()=>count('Disrupt · Disabled')),0)
      await step(4.35)
      assert.equal(await p.evaluate(()=>count('lizi_baohu01')),1)
      await step(5.01)
      const active=()=>p.evaluate(()=>world.children.filter(m=>m.visible&&/^(lizi_|Disrupt ·)/.test(m.name)).map(m=>m.name))
      assert.deepEqual(await active(),[])
      const atTick=async tick=>{
        await p.evaluate(tick=>g.time=tick/30,tick)
        await p.waitForFunction(()=>clock===g.time)
      }
      // Cast after the previous repeats wear off, at a phase where
      // adding 90 seconds rounds past the first ready tick.
      const start=3725,tick=start+90*30
      await atTick(start)
      await press('#common')
      await p.waitForFunction(()=>d.fortifiedUntil>g.time)
      await atTick(start+120)
      assert.deepEqual(await active(),[])
      await atTick(tick-1)
      assert.ok(await p.isVisible('#common.cool'))
      await atTick(tick)
      assert.ok(!await p.isVisible('#common.cool'))
      await press('#common')
      await p.waitForFunction(()=>labels.some(l=>l.text==='Fortified · 4s'))
      assert.equal(await p.evaluate(()=>d.fortifiedUntil),(tick+120)/30)
      await atTick(tick+17)
      assert.equal(await p.evaluate(()=>count('lizi_baohu01')),1)
      await p.evaluate(()=>d.hp=0)
      await atTick(tick+18)
      assert.deepEqual(await active(),[])
      assert.deepEqual(errors,[])
      assert.equal(downloads,1)
      console.log(width,height,await p.evaluate(()=>window.flat)?'Canvas':'WebGL','fortification, disable and expiry passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
