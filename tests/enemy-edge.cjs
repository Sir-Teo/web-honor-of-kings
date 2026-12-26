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
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('drawEdges(edgeSlots,t)',`
          $&
          window.zoomEdge=zoomBy
          window.slots=edgeSlots.map(({u,x,y,r,locked})=>({index:game.heroes.indexOf(u),x,y,r,locked}))
        `)
        await route.fulfill({response,body})
      })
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
          this.settings.targetInfo=true
          Object.assign(this.player,{x:50,y:50})
          for(const [i,u] of this.heroes.slice(5).entries()){
            const d=i<3?20:-20
            Object.assign(u,{x:50+(portrait?d:i),y:50+(portrait?i:d),revealed:60,hp:u.max*(i+1)/5})
          }
        }
      },width<height)
      await press('.confirm button')
      await p.waitForFunction(()=>window.game&&window.zoomEdge)
      const check=n=>p.waitForFunction(n=>window.counts?.every(v=>v===n),n)
      if(width===1280){
        // The far pair are in view with perspective. Canvas shows the
        // near trio just above the bottom edge at this resolution.
        const perspective=await p.locator('canvas[data-layer="ground"]').count()
        await check(perspective?3:2)
        await p.evaluate(perspective=>{
          if(perspective){
            for(const [i,u] of game.heroes.slice(8).entries())Object.assign(u,{x:47-i,y:70})
          }else for(const u of game.heroes.slice(5,8))u.y=71
        },perspective)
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
      if(hasTouch){
        // Crowd the edge with the farthest hero locked. Leave the
        // ordinary portrait controls off to check the independent cue.
        assert.ok(await p.evaluate(()=>{
          game.settings.portraits=false
          for(const [i,u] of game.heroes.slice(5).entries()){
            const d=13+.62*i,portrait=innerWidth<innerHeight
            Object.assign(u,{x:50+(portrait?d:i-2),y:50+(portrait?i-2:d),revealed:60,hp:u.max*(i+1)/5})
          }
          zoomEdge(-400)
          const style=document.documentElement.style
          style.setProperty('--safe-insets','12px 28px 22px 12px')
          style.setProperty('--safe-width','calc(100vw - 40px)')
          style.setProperty('--safe-height','calc(100dvh - 34px)')
          return game.lockTarget(game.heroes[9])
        }))
        await p.waitForSelector('#targetInfo')
        await p.waitForFunction(()=>slots.length===5&&slots[0].index===9&&slots[0].locked)
        const issues=await p.evaluate(()=>{
          const safe=document.querySelector('#battleControls').getBoundingClientRect()
          const buttons=document.querySelectorAll('#combat button,#stick,#shop,#score,#allies,#mini,#pause,#targetInfo,#directSignals button')
          const issues=[]
          for(const {index,x,y,r,locked} of slots){
            if(locked!==(index===9))issues.push('wrong lock')
            if(x-r<safe.left||y-r<safe.top||x+r>safe.right||y+r>safe.bottom)issues.push('cutout')
            for(const el of buttons){
              const b=el.getBoundingClientRect()
              if(b.width&&b.height&&x-r<b.right&&x+r>b.left&&y-r<b.bottom&&y+r>b.top)issues.push(el.id||el.className)
            }
          }
          return issues
        })
        assert.deepEqual(issues,[],width+' offscreen placement')
        if(process.env.CAPTURE)await p.screenshot({path:'.work/lock-edge-'+width+'.png'})
        await p.evaluate(()=>Object.assign(game.heroes[9],{revealed:0,hiddenUntil:80}))
        await check(4)
        assert.ok(await p.evaluate(()=>!game.input.lock&&slots.every(s=>!s.locked&&s.index!==9)))
      }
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
