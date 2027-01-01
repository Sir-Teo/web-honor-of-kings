const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,canvas] of [[1280,720,false],[844,390,true],[390,844,false]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      p.setDefaultTimeout(15000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?p.tap(s):p.click(s)
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('const skillScene=renderer?scene:new T.Scene()',
          'const skillScene=window.fxScene=renderer?scene:new T.Scene();window.isGL=!!renderer')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Luban No.7")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          Object.assign(this.player,{x:40,y:50,level:4,ranks:[1,1,1]})
          Object.assign(this.heroes[5],{x:48,y:50,hp:12000,max:12000})
          if(!this.cast(this.player,2,{x:1,y:0}))throw Error('cast')
          window.advance=n=>{for(let i=0;i<n;i++)tick.call(g,1/30)}
          advance(100)
          this.input.camera={x:this.airships[0].x,y:50}
          window.ship=this.airships[0]
          window.fieldLayer=()=>fxScene.children.find(m=>m.name==='fazhen'&&m.visible)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.fieldLayer?.()&&fieldLayer().material.opacity===.5)
      const layer=()=>p.evaluate(()=>{
        const m=fieldLayer()
        return {rgb:m.material.color.toArray(),width:m.scale.x,x:m.position.x,
          ship:ship.x,yaw:m.rotation.y,icon:m.material.map.image.src,gl:isGL}
      })
      const blue=await layer()
      assert.equal(blue.gl,!canvas)
      assert.ok(Math.abs(blue.width-10)<1e-5)
      assert.ok(blue.rgb[2]>blue.rgb[1]&&blue.rgb[1]>blue.rgb[0])
      assert.match(blue.icon,/luban-field\.png$/)
      assert.equal(blue.x,blue.ship)
      assert.ok(await p.evaluate(()=>g.heroes[5].hp<12000&&g.bombs.some(b=>b.kind==='air')))
      const shot=label=>process.env.BOW_CAPTURE&&p.screenshot({path:process.env.BOW_CAPTURE+label+width+'.jpg'})
      const send=touch&&await require('./send-touch.cjs')(p)
      const inspect=async (text,label)=>{
        const badge=p.locator('#buffs [data-effect=airSupport]')
        await badge.waitFor()
        if(touch){
          const {x,y,width,height}=await badge.boundingBox()
          await send('touchStart',{id:1,x:x+width/2,y:y+height/2})
        }else await badge.hover()
        const panel=p.locator('#effectInfo[data-effect=airSupport]')
        await panel.waitFor()
        assert.ok((await panel.innerText()).includes(text),await panel.innerText())
        await shot(label)
        if(touch)await send('touchEnd')
        else await p.mouse.move(1,1)
      }
      await inspect('Next scan in 0.5s · 14 scans left','scan')
      await shot('ally')
      await p.evaluate(()=>advance(30))
      await p.waitForFunction(()=>Math.abs(fieldLayer().position.x-ship.x)<.01)
      const next=await layer()
      assert.ok(Math.abs(next.yaw-blue.yaw-Math.PI/18*15/14)<1e-5)
      await p.evaluate(()=>{ship.team=ship.sight.team=1;ship.color='#ff8e62'})
      await p.waitForFunction(()=>fieldLayer()?.material.color.g===0)
      const red=await layer()
      assert.deepEqual(red.rgb,[1,0,0])
      await shot('enemy')
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>Math.abs(fieldLayer()?.rotation.y-Math.PI/2)<1e-5)
      await p.evaluate(()=>{for(const u of g.units)if(!u.team){u.x=8;u.y=88}})
      await p.waitForFunction(()=>!fieldLayer())
      await p.evaluate(()=>ship.team=ship.sight.team=0)
      await p.waitForFunction(()=>!!fieldLayer())
      await p.evaluate(()=>advance(275))
      await inspect('No more scans','last')
      await p.evaluate(()=>advance(40))
      await p.waitForFunction(()=>!g.airships.length&&!fieldLayer())
      assert.deepEqual(errors,[])
      console.log(width,'scout, team, motion, visibility, expiry passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
