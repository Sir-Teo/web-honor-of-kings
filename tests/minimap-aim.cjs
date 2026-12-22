// Exercise real multi-touch capture in Chrome. Read both guides as they
// are painted and compare them with the actual shot queued on release.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,name,slot,flat] of [[844,390,'Hou Yi',2],[320,568,'Luban No.7',1],
      [740,320,'Luban No.7',1,true],[390,844,'Hou Yi',2,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true})
      p.setDefaultTimeout(9000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(flat)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.tap('#play')
      await p.tap('.roster button:has-text("'+name+'")')
      await p.evaluate(async slot=>{
        const {Match}=await import('./game.js')
        const {barrageShape}=await import('./luban.js')
        window.passiveReach=slot===1?barrageShape.reach:null
        const tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.g)return
          const g=window.g=this
          g.time=60
          g.bot=g.defend=()=>{}
          g.wave=Infinity
          Object.assign(g.player,{x:80,y:50,level:4,ranks:[1,1,1]})
          window.enemy=Object.assign(g.heroes[5],{x:20,y:50,revealed:99})
          window.reset=mode=>{
            g.settings.minimapAim=mode
            g.settings.followSkills=true
            g.player.shotReady=g.player.cd[slot]=0
            g.player.mana=g.player.maxMana
            g.sunArrows=[];g.rockets=[]
          }
          window.shots=()=>g.sunArrows.concat(g.rockets)
          window.fly=()=>{
            const prior=new Set(g.fx)
            for(let i=0;i<180&&shots().length;i++){
              tick.call(g,1/30)
              const contact=g.fx.find(f=>f.mapHit&&!prior.has(f))
              if(contact)return contact.mapHit
            }
          }
        }
        const proto=CanvasRenderingContext2D.prototype,{drawImage,clearRect}=proto
        proto.clearRect=function(...args){
          if(this.canvas.id==='overlay')window.path={}
          return clearRect.apply(this,args)
        }
        proto.drawImage=function(img,...a){
          if(img.src?.endsWith('/aim-line.png'))path.field=a[3]
          if(this.canvas.id==='mini'&&img.src?.includes('/map-aim-')&&a[0]===12){
            path.hit=img.src.endsWith('red.png')
            path.map=(a[4]+a[6])/2.4
          }
          return drawImage.call(this,img,...a)
        }
      },slot)
      await p.tap('.confirm button')
      await p.waitForFunction(()=>window.g?.audioView)
      const c=await p.context().newCDPSession(p)
      const touch=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
      const map=await p.locator('#mini').boundingBox(),b=await p.locator('.spell.s'+slot).boundingBox()
      const watch={x:map.x+map.width*.2,y:map.y+map.height*.5,id:1}
      const skill={x:b.x+b.width/2,y:b.y+b.height/2,id:2}
      const left={...skill,x:skill.x-54},adjust={...left,y:left.y+2}
      const guide=async hit=>{
        await p.waitForFunction(hit=>path.hit===hit&&Math.abs(path.field-path.map)<.001,hit)
        return p.evaluate(()=>({...path,...g.input.preview}))
      }
      for(const mode of ['stable','direct']){
        const stable=mode==='stable'
        await p.evaluate(mode=>reset(mode),mode)
        // Cover both acquisition orders and both release orders on each hero.
        const mapFirst=stable!==!!flat
        if(mapFirst){
          await touch('touchStart',watch)
          await touch('touchStart',watch,skill)
          await touch('touchMove',watch,left)
        }else{
          await touch('touchStart',skill)
          await touch('touchMove',left)
          await p.waitForFunction(()=>g.input.preview?.x<-.999)
          await touch('touchStart',left,watch)
        }
        await p.waitForFunction(()=>g.audioView.x<24&&g.input.preview?.x<-.999&&g.input.camera&&!g.input.autoAim)
        const first=await guide(true)
        assert.equal(first.field,slot===2?58.25:57.5)
        if(stable&&process.env.CAPTURE)await p.screenshot({path:'.work/minimap-aim-'+width+'.jpg',quality:94})
        await p.evaluate(()=>Object.assign(enemy,{hiddenUntil:90,revealed:0}))
        assert.equal((await guide(false)).field,80)
        await p.evaluate(()=>Object.assign(enemy,{hiddenUntil:0,revealed:99}))
        await guide(true)
        await touch('touchMove',watch,adjust)
        await p.waitForFunction(()=>g.input.preview?.y>.01)
        const preview=await guide(stable)
        assert.ok(stable?preview.y<.022:preview.y>.05)
        const pan={...watch,x:map.x+map.width*.36,y:map.y+map.height*.46}
        await touch('touchMove',pan,adjust)
        await p.waitForFunction(()=>Math.abs(g.audioView.x-36)<.1&&Math.abs(g.audioView.y-46)<.1)
        assert.deepEqual(await guide(stable),preview)
        if(mapFirst){
          await touch('touchEnd',pan)
          await p.waitForFunction(()=>!g.input.camera&&g.input.preview)
          assert.equal(await p.evaluate(()=>shots().length),0)
          assert.equal((await guide(stable)).y,preview.y)
        }else{
          await touch('touchEnd',adjust)
          await p.waitForFunction(()=>g.input.camera&&!g.input.preview&&shots().length===1)
        }
        await touch('touchEnd')
        await p.waitForFunction(()=>!g.input.preview&&!g.input.camera&&!path.map)
        const fired=await p.evaluate(()=>shots().map(s=>[s.dx,s.dy]))
        assert.equal(fired.length,1)
        assert.ok(Math.hypot(fired[0][0]-preview.x,fired[0][1]-preview.y)<1e-7,JSON.stringify(fired))
        const hit=await p.evaluate(()=>fly())
        if(stable){
          assert.ok(hit)
          assert.ok(Math.hypot(hit.x-80-preview.x*preview.field,hit.y-50-preview.y*preview.field)<.0001)
        }else assert.equal(hit,undefined)
      }
      await p.evaluate(()=>reset('stable'))
      await touch('touchStart',watch)
      await touch('touchStart',watch,skill)
      await touch('touchMove',watch,left)
      await guide(true)
      await touch('touchCancel')
      // Luban's previous cast readied Suppressive Fire. Its short
      // attack lane can reappear when the long-range guide clears.
      await p.waitForFunction(()=>!g.input.camera&&!g.input.preview&&!path.map&&
        (!path.field||path.field===passiveReach))
      assert.equal(await p.evaluate(()=>shots().length),0)
      assert.deepEqual(errors,[])
      console.log(name,width,flat?'Canvas':'WebGL','dual aim, fog, camera, release order and cancellation passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
