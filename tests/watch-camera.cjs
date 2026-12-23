const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,reduced] of [[1280,720,false],[740,320,false],[320,568,true],[450,320,false],[390,320,true]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
        reducedMotion:reduced?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?p.tap(s):p.click(s)
      p.setDefaultTimeout(9000)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const animate=Element.prototype.animate
        window.clips=[]
        Element.prototype.animate=function(frames,options){
          if(this.id==='watchStrip'||this.parentNode?.id==='watchNext')
            window.clips.push([frames.length,options,frames[0].opacity,frames.at(-1).opacity])
          return animate.call(this,frames,options)
        }
        const tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.bot=this.defend=()=>{}
            this.wave=Infinity
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.time>0)
      const next=p.locator('#watchNext')
      assert.ok(await next.isHidden())
      await p.evaluate(()=>{
        game.hurt(game.heroes[5],game.player,1e6)
        game.player.deadUntil=game.time+60
        Object.assign(game.heroes[2],{hp:0,deadUntil:game.time+60})
      })
      await next.waitFor()
      await p.waitForTimeout(320)
      const history=()=>p.evaluate(()=>window.clips)
      const frames=reduced?[]:[[16,250,0,1],[16,250,0,1]]
      assert.deepEqual(await history(),frames)
      const fit=async()=>{
        const blocked=await next.evaluate(el=>{
          const r=el.getBoundingClientRect(),blocked=[]
          for(const b of document.querySelectorAll('#mini,#expandMap,#score,#pause,#directSignals button,#allies button[data-state],#buffs [data-effect]')){
            const a=b.getBoundingClientRect()
            if(a.width&&r.left<a.right&&r.right>a.left&&r.bottom>a.top&&r.top<a.bottom)blocked.push(b.id||b.title||b.tagName)
          }
          if(!document.querySelector('main').classList.contains('desktop')){
            const status=document.querySelector('#status').getBoundingClientRect()
            for(const b of document.querySelectorAll('#recall,#common,#recovery,#attack')){
              const a=b.getBoundingClientRect()
              if(a.width&&status.left<a.right&&status.right>a.left&&status.bottom>a.top&&status.top<a.bottom)blocked.push(b.id)
            }
          }
          if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))blocked.push('missed')
          return blocked
        })
        assert.deepEqual(blocked,[],width+' camera layout')
      }
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'camera-'+width+'.jpg'})
      await fit()
      const watching=i=>p.waitForFunction(i=>game.input.spectator===game.heroes[i]&&
        document.querySelectorAll('#allies button')[i-1].getAttribute('aria-pressed')==='true',i)
      await press('#watchNext')
      await watching(1)
      await press('#watchNext')
      await watching(3)
      await press('#allies button:nth-child(4)')
      await watching(4)
      if(touch){
        await p.setViewportSize({width:height,height:width})
        await fit()
      }
      await press('#watchNext')
      await watching(1)
      assert.deepEqual(await history(),frames)
      await press('#spectate')
      await press('#spectate')
      await p.waitForSelector('#spectate[data-mode=auto]')
      await press('#watchNext')
      await p.waitForSelector('#spectate[data-mode=manual]')
      const targets=()=>p.locator('#allies button[data-state],#score,#pause').evaluateAll(list=>list.map(el=>{
        const {x,y,width,height}=el.getBoundingClientRect()
        return [x,y,width,height]
      }))
      const positions=await targets()
      await p.evaluate(()=>{
        for(const u of game.heroes.slice(1,5))Object.assign(u,{hp:0,deadUntil:game.time+60})
      })
      await next.waitFor({state:'detached'})
      assert.deepEqual(await targets(),positions,width+' shifted on team wipe')
      await p.evaluate(()=>game.heroes[3].deadUntil=game.time)
      await next.waitFor()
      await press('#watchNext')
      await watching(3)
      await p.evaluate(()=>game.player.deadUntil=game.time)
      await next.waitFor({state:'detached'})
      assert.deepEqual(await targets(),positions,width+' shifted on respawn')
      assert.ok(await p.evaluate(()=>game.player.hp>0&&!game.input.spectator))
      assert.deepEqual(errors,[])
      console.log(width,height,'camera, cycling, automatic view, wipe, revival and rotation passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
