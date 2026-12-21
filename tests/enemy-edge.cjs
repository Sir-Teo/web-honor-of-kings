const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const reduced=width===320
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:reduced?'reduce':'no-preference'})
      if(width===740)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(name,...args){
          return name.startsWith('webgl')?null:get.call(this,name,...args)
        }
      })
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(8000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async portrait=>{
        const {Match}=await import('./game.js')
        const atlas=await (await fetch('./assets/bars.json')).json()
        const keys=['Enemy_Icon_Arrow','Enemy_Icon_HeadBg','Enemy_Icon_Hp']
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,clear=proto.clearRect
        proto.clearRect=function(...args){
          if(this.canvas.id==='overlay'){window.counts=[0,0,0];window.framesDrawn=[]}
          return clear.apply(this,args)
        }
        proto.drawImage=function(img,...args){
          if(img.src?.endsWith('/edge-alert.png')&&this.globalCompositeOperation==='lighter')
            window.framesDrawn.push((args[0]+args[1]*6)/128)
          if(img.src?.endsWith('/bars.png'))keys.forEach((key,j)=>{
            if(atlas[key].every((n,i)=>args[i]===n))window.counts[j]++
          })
          return draw.call(this,img,...args)
        }
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=40
          Object.assign(this.player,{x:50,y:50})
          for(const [i,u] of this.heroes.slice(5).entries()){
            const d=i<3?20:-20
            Object.assign(u,{x:50+(portrait?d:i),y:50+(portrait?i:d),revealed:60,hp:u.max*(i+1)/5})
          }
        }
      },width<height)
      await press('.confirm button')
      const check=n=>p.waitForFunction(n=>window.counts?.every(v=>v===n),n)
      if(width===1280){
        // With perspective, 20 units north is still on screen. Verify the
        // two far-side heroes get no alerts until they cross the near edge.
        await check(3)
        await p.evaluate(()=>{
          for(const [i,u] of game.heroes.slice(8).entries())Object.assign(u,{x:47-i,y:70})
        })
      }
      await check(5)
      const frames=expected=>p.waitForFunction(a=>JSON.stringify(window.framesDrawn)===JSON.stringify(a),expected)
      await frames(reduced?[]:[0,0,0,0,0])
      await p.evaluate(()=>game.time=40.2)
      await frames(reduced?[]:[12,12,12,12,12])
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'edges-'+width+'.jpg'})
      await p.evaluate(()=>{
        Object.assign(game.heroes[5],{x:50,y:50})
        Object.assign(game.heroes[6],{revealed:0,hiddenUntil:80})
        game.heroes[7].hp=0
      })
      await check(2)
      await frames(reduced?[]:[12,12])
      await p.evaluate(()=>game.time=40.4)
      await frames([])
      await p.evaluate(()=>Object.assign(game.heroes[6],{hiddenUntil:0,revealed:60}))
      await check(3)
      await frames(reduced?[]:[0])
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(3)')
      await press('[name=edgeAlerts]')
      await press('#resume')
      await check(0)
      await frames([])
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')).edgeAlerts),false)
      assert.deepEqual(errors,[])
      console.log(width,height,'Offscreen alerts, visibility and live toggle OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
