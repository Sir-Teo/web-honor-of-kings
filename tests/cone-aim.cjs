const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [hero,degrees,skills] of [['Liu Shan',null,[[1,1.5]]],['Lu Bu',200,[[0,5.25]]]]){
      for(const canvas of [false,true]){
        const mobile=canvas===(degrees===200)
        const touch=mobile&&browser.browserType().name()==='chromium'
        const width=mobile?740:1280,height=mobile?320:720
        const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
        const errors=[]
        p.on('pageerror',e=>errors.push(e.message))
        p.on('console',m=>{if(m.type()==='error'&&/shader/i.test(m.text()))errors.push(m.text())})
        p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
        p.setDefaultTimeout(12000)
        await require('./watch-cast-areas.cjs')(p)
        await p.addInitScript(canvas=>{
          localStorage.setItem('hok.preferences',JSON.stringify({holdSkillInfo:false}))
          if(!canvas)return
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        },canvas)
        const press=s=>touch?p.tap(s):p.click(s)
        await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
        await press('#heroes')
        await press('.roster button:has-text("'+hero+'")')
        await press('#practice')
        await press('.opponents button[value="142"]')
        await p.evaluate(async()=>{
          const {Match}=await import('./game.js')
          Match.prototype.tick=function(){
            if(window.game)return
            window.game=this
            this.time=30
          }
        })
        await press('.practicePicker .gold')
        await p.waitForFunction(()=>window.game&&window.castLayers)
        const initial=await p.evaluate(()=>[game.player.mana,game.player.cd])
        const cdp=touch&&await p.context().newCDPSession(p)
        for(const [slot,radius] of skills){
          let x,y
          const key='qe'[slot]
          if(touch){
            const box=await p.locator('.spell.s'+slot).boundingBox()
            x=box.x+box.width/2;y=box.y+box.height/2
            await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]})
          }else await p.keyboard.down(key)
          for(const [dx,dy] of [[0,-1],[-1,0]]){
            if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*40,y:y+dy*40,id:1}]})
            else await p.mouse.move(width/2+dx*120,height/2+dy*120)
            await p.waitForFunction(([x,y])=>{
              const [m]=castMarks()
              if(!m)return false
              const angle=m.angle+(m.name==='aim-line.png'?Math.PI/2:0)
              return Math.hypot(Math.cos(angle)-x,Math.sin(angle)-y)<.025
            },[dx,dy])
            const marks=await p.evaluate(()=>castMarks())
            assert.equal(marks.length,1)
            const m=marks[0]
            if(degrees){
              assert.equal(m.name,'aim-sector'+degrees+'.png')
              assert.ok(Math.hypot(m.x,m.y)<.001)
              assert.ok(Math.abs(m.r-radius)<.001)
            }else{
              assert.equal(m.name,'aim-line.png')
              assert.ok(Math.hypot(m.x-2*dx,m.y-2*dy)<.05)
              assert.ok(Math.abs(m.r/1.5-radius)<.001)
              assert.ok(Math.abs(m.halfLength-2.5)<.001)
            }
            assert.equal(m.depth,canvas?undefined:true)
            if(process.env.CAPTURE&&dy)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+(degrees||'claw')+'-'+slot+'-'+width+'.jpg'})
          }
          if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})
          else{await p.keyboard.press('Escape');await p.keyboard.up(key)}
          await p.waitForFunction(()=>!game.input.preview&&!castMarks().length)
          assert.deepEqual(await p.evaluate(()=>[game.player.mana,game.player.cd]),initial)
        }
        assert.deepEqual(errors,[])
        console.log(hero,width,canvas?'Canvas':'WebGL',touch?'touch':'keyboard','rotation, origin, reach and cancel passed')
        await p.close()
      }
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
