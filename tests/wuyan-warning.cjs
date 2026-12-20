const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {rim,charge}=require('../web/assets/wuyan.json')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,flat] of [[1280,720,false],[740,320,false],[390,844,true]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
      const press=s=>touch?p.tap(s):p.click(s)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      let parts
      if(!flat)await require('./watch-actor.cjs')(p)
      else await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('skills.draw(hidden,visible,models,reduced.matches,aspect)',
          'skills.draw(hidden,visible,models,reduced.matches,aspect);window.world=skillScene')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#solo')
      await press('.roster button:has-text("Wuyan")')
      await press('#practice')
      await press('.opponents [value="117"]')
      await p.evaluate(async flat=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        if(flat){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            if(this.id==='world'&&type.startsWith('webgl'))return null
            return get.call(this,type,...args)
          }
        }
        const ctx=CanvasRenderingContext2D.prototype,draw=ctx.drawImage
        window.aimZones=[]
        window.corners={}
        ctx.drawImage=function(image,x,y,w,h){
          if(this.canvas.id==='overlay'){
            const src=image.src?.split('/').pop()
            if(src==='aim-zone.png'&&this.globalCompositeOperation==='source-over'){
              aimZones.push([x+w/2,y+h/2,w*248/512])
              if(aimZones.length>2)aimZones.shift()
            }
            if(src==='wuyan-ally.png'||src==='wuyan-enemy.png'){
              const {a,d}=this.getTransform()
              ;(corners[src]??=new Set()).add([Math.sign(a),Math.sign(d)].join())
            }
          }
          return draw.apply(this,arguments)
        }
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            Object.assign(this.player,{x:50,y:50})
            Object.assign(this.heroes[1],{x:46,y:50})
          }
          if(window.freeze)return
          if(this.player.quake&&!window.released){
            this.cast(this.heroes[1],1,{x:0,y:1,distance:4})
            tick.call(this,.2)
            window.freeze=true
          }else tick.call(this,dt)
        }
      },flat)
      // Hold the mesh response until both fallback warnings have drawn.
      if(flat)await p.route('**/assets/wuyan.json',route=>{parts=route})
      await press('.practicePicker .gold')
      await p.waitForFunction(()=>window.game?.time>.05)
      let cdp
      if(touch){
        cdp=await p.context().newCDPSession(p)
        const b=await p.locator('.spell.s1').boundingBox()
        const x=b.x+b.width/2,y=b.y+b.height/2
        for(const [type,d] of [['touchStart',0],['touchMove',35]])
          await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[{id:1,x:x-d,y}]})
      }else{
        await p.mouse.move(width/2+110,height/2)
        await p.keyboard.down('e')
      }
      await p.waitForFunction(()=>aimZones.length===2)
      const [outer,inner]=await p.evaluate(()=>aimZones)
      assert.ok(Math.hypot(outer[0]-inner[0],outer[1]-inner[1])<1e-6)
      assert.ok(Math.abs(outer[2]-3.5)<1e-6&&Math.abs(inner[2]-1.8)<1e-6)
      if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      else await p.keyboard.up('e')
      await p.waitForFunction(()=>window.freeze)
      const center=await p.evaluate(()=>game.player.quake.center)
      assert.ok(Math.hypot(center.x-50-outer[0],center.y-50-outer[1])<.001)
      if(flat){
        await p.waitForFunction(()=>corners['wuyan-ally.png']?.size===4&&corners['wuyan-enemy.png']?.size===4)
        await parts.continue()
      }
      await p.waitForFunction(name=>world.getObjectsByProperty('name',name).filter(m=>m.visible).length===2,charge.name)
      await p.waitForFunction(name=>world.getObjectByName(name+'_E')?.visible,rim.name)
      assert.deepEqual(await p.evaluate(name=>[name,name+'_E'].map(k=>{
        const m=world.getObjectByName(k)
        return [m.visible,m.material.map.image.src.split('/').pop(),m.material.opacity]
      }),rim.name),[[true,'wuyan-ally.png',.91804],[true,'wuyan-enemy.png',.528]])
      const weapons=await p.evaluate(name=>{
        window.heads=world.getObjectsByProperty('name',name)
        return heads.map(mesh=>[mesh.visible,mesh.parent.name,mesh.position.toArray(),
          mesh.parent.getObjectByName('glow_1')?.visible])
      },charge.name)
      assert.deepEqual(weapons,Array(2).fill([true,'Bip001 Prop1',charge.center,true]))
      assert.ok(await p.evaluate(()=>heads[0].parent!==heads[1].parent))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/wuyan-zones-'+width+'.jpg'})
      await p.evaluate(()=>{window.released=true;window.freeze=false})
      await p.waitForFunction(()=>!game.warnings.length)
      await p.waitForFunction(name=>[name,name+'_E'].every(k=>!world.getObjectByName(k).visible)
        &&heads.every(m=>!m.visible&&!m.parent.getObjectByName('glow_1').visible),rim.name)
      assert.deepEqual(errors,[])
      console.log(width,height,'Wuyan aim, simultaneous warnings and impact OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
