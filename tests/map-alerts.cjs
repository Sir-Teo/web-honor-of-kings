const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[390,844,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:width===390?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {advanceLuban}=await import('./luban.js')
        const {advanceSun}=await import('./hou-yi.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=90
          const [p,a,b,,,e,hidden,target]=this.heroes
          Object.assign(a,{x:29,y:45})
          Object.assign(b,{x:50,y:23,defenseItems:new Set([1337])})
          Object.assign(hidden,{x:50,y:50})
          if(!this.concealed(hidden,p.team))throw Error("Test requires a concealed enemy")
          this.hurt(p,hidden,50000,false,true)
          this.scout(p,hidden,5,10)
          Object.assign(e,{x:64,y:27,revealed:95})
          this.hurt(p,e,50000,false,true)
          this.hurt(target,a,50000,false,true)
          this.hurt(target,b,50000,false,true)
          a.x=e.x=10
          const tower=this.defenses.find(d=>d.tier===3&&!d.team&&d.lane===1)
          Object.assign(tower,{shield:200,hp:tower.max/4,underAttackUntil:92})
          const base=this.defenses.find(d=>d.kind==='base'&&d.team)
          base.hp=base.max*.15
          Object.assign(target,{x:72,y:58,hiddenUntil:100})
          const shot={u:p,dx:1,dy:0,x:68,y:58,hit:()=>false,travel:0,rank:0}
          this.rockets.push({...shot,kind:'rocket'})
          advanceLuban(this,.1)
          advanceSun(this,{...shot,x:69},.1)
          // Even a visible enemy impact is not an allied confirmation.
          advanceSun(this,{...shot,u:target,x:p.x-3,y:p.y},.1)
          this.time+=5/60
        }
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
          if(this.canvas.id==='mini'){
            if(!img.src)window.layers=[]
            else if(img.src.includes('/map-')){
              const [x,y,w,h]=args.slice(-4)
              const key=img.src.split('/map-')[1].split('.')[0]
              window.layers?.push({key,x:(x+w/2)/2.4,y:(y+h/2)/2.4,w,h,alpha:this.globalAlpha})
            }
          }
          return draw.call(this,img,...args)
        }
      })
      await press('.confirm button')
      const ready=()=>p.waitForFunction(()=>['fallen-red','fallen-blue','struck','shield-blue',
        'outline-shield-blue','dying-shield-blue','outline-base-red','dying-base-red'].every(k=>window.layers?.some(l=>l.key===k)))
      await ready()
      for(const size of [240,480]){
        if(size===480){
          await press('#expandMap')
          await p.waitForFunction(()=>document.querySelector('#mini').width===480)
          await ready()
        }
        const layers=await p.evaluate(()=>window.layers)
        const points=key=>layers.filter(l=>l.key===key).map(l=>[l.x,l.y].map(n=>+n.toFixed(2)))
        assert.deepEqual(points('fallen-blue'),[[29,45]],'skip Sanctuary and hold the original position')
        assert.deepEqual(points('fallen-red'),[[64,27]],'late scout must not reveal the hidden death')
        const cross=layers.find(l=>l.key==='fallen-blue')
        assert.ok(Math.abs(cross.alpha-(width===390?1:.5))<.01)
        assert.ok(Math.abs(cross.w-(width===390?20:25.4804))<.01)
        assert.ok(Math.abs(cross.h-(width===390?16:20.06304))<.01)
        // The target is at x=72. The cannon box reaches 2.5 units
        // ahead of its origin, and the phoenix reaches 1.75.
        assert.deepEqual(points('struck'),[[72-2.5,58],[72-1.75,58]],'only allied impacts at the projectile contact point')
        assert.deepEqual(points('ring-red'),[],'a hit does not grant vision')
        assert.equal(points('shield-blue').length,1)
        assert.equal(points('tower-blue').length,8)
        assert.equal(points('tower-red').length,9)
        if(process.env.CAPTURE)await p.locator(size===480?'#signalMap canvas':'#mini').screenshot({
          path:(process.env.BOW_CAPTURE||'.work/alerts-')+width+'-'+size+'.png'})
      }
      await p.evaluate(()=>{
        game.time+=.55
        const tower=game.defenses.find(d=>d.shield)
        tower.shield=0
        const base=game.defenses.find(d=>d.kind==='base'&&d.team)
        base.hp=base.max*.26
      })
      await p.waitForFunction(()=>layers.some(l=>l.key==='dying-tower-blue')&&
        !layers.some(l=>['struck','dying-base-red','shield-blue'].includes(l.key)))
      await p.evaluate(()=>game.time=92.75)
      await p.waitForFunction(()=>!layers.some(l=>l.key==='danger'))
      const alpha=await p.evaluate(()=>layers.find(l=>l.key==='fallen-red').alpha)
      assert.ok(Math.abs(alpha-(width===390?1:.5))<.01)
      await p.evaluate(()=>game.time=93)
      await p.waitForFunction(()=>!layers.some(l=>l.key.startsWith('fallen')))
      await p.evaluate(async()=>{
        const {beginPortal,beginTeleport}=await import('./portal.js')
        const g=game,u=g.player
        Object.assign(g.portal,{open:true,owner:u})
        Object.assign(u,g.sprite.spawn,{busy:0,stun:0})
        const ally=g.add(0,'minion',{x:48,y:57},400,10,2)
        const enemy=g.add(1,'minion',{x:85,y:23},400,10,2)
        if(!beginPortal(g,u,ally)||!beginTeleport(g,g.heroes[8],enemy,50))throw Error('channel failed')
        g.time+=1
      })
      const exits=()=>p.evaluate(()=>layers.filter(l=>l.key==='exit-lit').map(l=>[l.x,l.y].map(Math.round)))
      await p.waitForFunction(()=>layers.some(l=>l.key==='exit-lit'))
      assert.deepEqual(await exits(),[[48,57]],'hide the enemy destination outside vision')
      await p.evaluate(()=>{
        Object.assign(game.portal.channel.v,{x:55,y:61})
        game.scout(game.player,{x:85,y:23},3,1)
      })
      await p.waitForFunction(()=>layers.filter(l=>l.key==='exit').length===2)
      assert.deepEqual(await exits(),[[55,61],[85,23]],'follow the minion and reveal the scouted destination')
      if(process.env.CAPTURE)await p.locator('#signalMap canvas').screenshot({
        path:(process.env.BOW_CAPTURE||'.work/alerts-')+width+'-exits.png'})
      await p.evaluate(async()=>{
        const {cancelPortal,cancelTeleport}=await import('./portal.js')
        cancelPortal(game,game.player)
        cancelTeleport(game.heroes[8])
      })
      await p.waitForFunction(()=>!layers.some(l=>l.key.startsWith('exit')))
      assert.deepEqual(errors,[])
      console.log(width,height,'Both maps, fog, revive, allied contact, shield break and repair OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
