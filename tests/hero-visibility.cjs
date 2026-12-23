const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch,canvas] of [[1280,720,false,false],[844,390,true,false],[390,844,true,true],[740,320,true,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch,deviceScaleFactor:1.5})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(12000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('for(const b of sorted){',`
          const actor=models.get(watched)
          if(actor?.visible&&(!flat||flat.actors.drawn.has(watched))){
            const rig=actor.transformed?.visible?actor.transformed:actor.base||actor
            const bones=['Bip001 Head','Bip001 Spine1','Bip001 Spine'].map(name=>{
              const b=rig.getObjectByName(name)
              if(!b)return
              const v=b.getWorldPosition(actor.position.clone()).project(camera)
              return [(v.x+1)*w/2,(1-v.y)*h/2]
            }).filter(Boolean)
            const bars=sorted.map(b=>{
              const k=Math.max(.32,b.width/186),x=Math.round(b.x-93*k)
              return {id:game.heroes.indexOf(b.u),left:x-56*k,right:x+(b.casting?197:190)*k,
                top:Math.round(b.y)-17*k,bottom:Math.round(b.y)+43*k,
                timer:b.casting?.track.mode}
            })
            window.layout={bones,bars,s,watched:game.heroes.indexOf(watched),canvas:!!flat,step:window.step,
              ready:sorted.every(b=>models.get(b.u)?.visible&&(!flat||flat.actors.drawn.has(b.u)))}
          }
          for(const b of sorted){`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Wukong")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=42
          Object.assign(this.player,{x:50,y:50,face:{x:1,y:0},ranks:[1,1,1]})
          Object.assign(this.heroes[5],{x:50.6,y:51.9})
          window.step=1
        }
      })
      await press('.confirm button')
      async function check(n,label){
        await p.waitForFunction(n=>window.layout?.step===n&&layout.ready&&layout.bars.length>=2,n)
        const scene=await p.evaluate(()=>layout)
        if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+label+width+'.jpg',scale:'css'})
        const {bones,bars,s}=scene
        assert.equal(scene.canvas,canvas)
        assert.ok(bones.length>=2)
        for(const b of bars){
          // Bars may cross another hero in a crowd, never their own.
          if(b.id!==scene.watched)continue
          const gap=Math.min(...bones.map(([x,y])=>Math.hypot(Math.max(b.left-x,x-b.right,0),Math.max(b.top-y,y-b.bottom,0))))
          assert.ok(gap>s*.24,JSON.stringify({width,label,gap,b,bones}))
        }
        return bars
      }
      const duel=await check(1,'duel')
      if(!hasTouch){
        const enemy=duel.find(b=>b.id===5)
        const x=(enemy.left+enemy.right)/2,y=(enemy.top+enemy.bottom)/2
        await p.mouse.move(x,y)
        await p.waitForFunction(()=>game.input.hover===game.heroes[5])
        await p.mouse.click(x,y,{button:'right'})
        await p.waitForFunction(()=>game.input.order?.target===game.heroes[5])
        await p.keyboard.press('x')
        await p.mouse.move(35,340)
      }
      await p.evaluate(()=>{
        const u=game.player
        u.action='Spell2_2'
        u.leap={x:48,y:50,v:{x:1,y:0},start:game.time-.21,life:u.life}
        Object.assign(game.heroes[5],{x:48.65,y:50})
        window.step++
      })
      await check(2,'air')
      await p.evaluate(()=>{
        const u=game.player
        u.leap=null;u.action='Idle'
        game.settings.heroNames='all'
        for(const [i,x,y] of [[5,50.3,52],[6,48,51.5],[7,53.2,51.7]])
          Object.assign(game.heroes[i],{x,y})
        window.step++
      })
      await check(3,'crowd')
      await p.evaluate(()=>{
        game.player.shroud=game.time+1
        window.saved=game.heroes.map(({x,y})=>({x,y}))
        const spots=[[0,0],[-3,-1.9],[-5,-3],[3,-1.9],[6,-3],[-6,3],[-3,1.9],[0,2.5],[3,1.9],[6,3]]
        spots.forEach(([x,y],i)=>Object.assign(game.heroes[i],{x:50+x,y:50+y}))
        window.step++
      })
      const group=await check(4,'team')
      assert.equal(group.length,10)
      assert.equal(group.find(b=>b.id===0).timer,2)
      await p.evaluate(()=>{
        game.heroes.forEach((u,i)=>Object.assign(u,saved[i]))
        const u=game.heroes[1]
        Object.assign(u,{x:50,y:50,face:{x:0,y:1}})
        Object.assign(game.player,{hp:0,deadUntil:200})
        game.input.spectator=u
        game.settings.heroNames='off'
        for(const i of [6,7])Object.assign(game.heroes[i],{x:80,y:30})
        window.step++
      })
      await check(5,'spectate')
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,height,'duel, airborne, group, ten-hero fight and spectator projections passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
