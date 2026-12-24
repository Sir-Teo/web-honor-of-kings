const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{restore}=await import('./kits.js')
        const {glyphs}=await (await fetch('assets/float-text.json')).json()
        const symbols=new Map(['#',';','(','<','*','{'].map(c=>{
          const [,,w,h]=glyphs[c]
          return [(w+8)+'x'+(h+8),c]
        }))
        const {drawImage}=CanvasRenderingContext2D.prototype
        window.drawn=0
        CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
          if(this.canvas.id==='overlay'&&img instanceof HTMLCanvasElement&&img.width===512&&args.length===8){
            window.drawn++
            if(window.sampling){
              window.glyphs.push(args.slice(4))
              window.bounds.push(args.slice(4))
            }
          }else if(this.canvas.id==='overlay'&&img instanceof HTMLCanvasElement&&args.length===4){
            const type=symbols.get(img.width+'x'+img.height)
            if(type&&window.sampling){
              window.icons.push(type)
              window.bounds.push(args)
            }
          }
          return drawImage.call(this,img,...args)
        }
        Match.prototype.tick=function(){
          if(this.time)return
          window.game=this
          const p=this.player,v=this.heroes[5]
          this.time=10
          Object.assign(p,{x:50,y:50,hp:p.max-321})
          Object.assign(v,{x:56,y:50})
          this.hurt(p,v,456,false,false,false,'Basic attack',true)
          this.hurt(p,v,123,true)
          this.hurt(p,v,233,false,true)
          restore(this,p,321)
          this.effect('gold',p,p,'',1.2,1,'+72g')
          this.time+=.21
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.drawn>0)
      const count=()=>p.evaluate(async()=>{
        const frame=()=>new Promise(r=>requestAnimationFrame(r))
        await frame()
        window.drawn=0
        // Record exactly one paint. Another animation frame can run
        // between returning the count and checking the captured glyphs.
        window.icons=[];window.bounds=[];window.glyphs=[]
        window.sampling=true
        await frame()
        window.sampling=false
        return window.drawn
      })
      const all=await count()
      assert.ok(all>=17,all)
      const verify=async(expected,extra='')=>{
        const [icons,overlap]=await p.evaluate(extra=>{
          const hud=[...document.querySelectorAll('#mini,#score,#portraits,#allies,#directSignals,#shareSkill,#pause'+extra)]
            .map(b=>b.getBoundingClientRect()).filter(b=>b.width&&b.height)
          return [window.icons,window.bounds.filter(([x,y,w,h])=>hud.some(b=>
            x+w>b.left&&x<b.right&&y+h>b.top&&y<b.bottom))]
        },extra)
        assert.deepEqual(icons,expected)
        assert.deepEqual(overlap,[])
      }
      await verify([';','#'])
      if(process.env.CAPTURE)await p.screenshot({path:'.work/combat'+width+'.jpg'})
      await p.evaluate(()=>game.settings.numbers=false)
      assert.equal(await count(),4)
      await verify([';'])
      await p.evaluate(()=>{
        game.settings.numbers=true
        game.fx=[]
        const tower=game.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
        Object.assign(game.player,{x:tower.x-5,y:tower.y+3,immune:20})
        tower.shield=110
        game.hurt(game.player,tower,1000)
        game.hurt(tower,game.player,400)
        game.time+=.2
      })
      await p.waitForSelector('#buffs [data-effect="towerPenalty"]')
      assert.equal(await count(),12)
      await verify(['(','<'])
      if(process.env.CAPTURE)await p.screenshot({path:'.work/plate'+width+'.jpg'})
      await p.evaluate(()=>{
        game.fx=[]
        const p=game.player,v=game.heroes[5]
        Object.assign(p,{x:50,y:50,immune:0})
        Object.assign(v,{x:55,y:50})
        game.hurt(v,p,321)
        game.hurt(v,p,234,true)
        game.hurt(p,v,1234,false,true)
        game.time+=.21
      })
      assert.equal(await count(),10)
      const glyphs=await p.evaluate(()=>window.glyphs)
      // Newest first. Four large digits above the opponent, followed by
      // the two three-digit hits below our own hero.
      const foot=await p.evaluate(async()=>{
        const {groundAspect}=await import('./terrain.js')
        const {y,halfWidth}=game.audioView
        return innerHeight/2+(game.player.y-y)*groundAspect*innerWidth/(2*halfWidth)
      })
      assert.ok(glyphs.slice(0,4).every(([,y,,h])=>y+h<foot&&h>21))
      assert.ok(glyphs.slice(4).every(([,y,,h])=>y>foot&&h>=10))
      assert.ok(glyphs[7][1]>glyphs[4][1]+glyphs[4][3])
      if(process.env.CAPTURE)await p.screenshot({path:'.work/incoming'+width+'.jpg'})
      // Two incoming hits compete for the same space as the live notice.
      // A team report can remain wider while the first line changes.
      if(hasTouch){
        // Test centered hits and hits left behind as the player moves.
        const long='Defend Mid Lane high ground tower'
        for(const [message,offset] of [[long,0],['Push Mid',3.5],[long,3.5],['',3.5]]){
          await p.evaluate(([message,offset])=>{
            for(const f of game.fx)if(f.curve?.startsWith('incoming'))f.p.x=game.player.x+offset
            game.message=message
            game.until=message?90:0
            game.scoreMessage={text:'Keep fighting! We can turn this around.',image:'assets/signal-gather.png',until:100}
          },[message,offset])
          await p.waitForFunction(message=>document.querySelector('#status>span').textContent===message&&
            !document.querySelector('#scoreMessage').hidden,message)
          assert.equal(await count(),10,'both incoming hits and the outgoing hit remain visible')
          await verify([],',#status>span,#scoreMessage')
        }
        await p.evaluate(()=>game.scoreMessage=null)
        await p.waitForSelector('#scoreMessage',{state:'hidden'})
      }
      // A shielded exchange can include two separate shield labels and
      // ordinary HP loss. The numbers switch applies to both.
      await p.evaluate(()=>{
        game.fx=[]
        const p=game.player,v=game.heroes[5]
        Object.assign(p,{x:50,y:50,shield:250})
        Object.assign(v,{x:55,y:50,shield:150})
        game.hurt(p,v,480,false,true)
        game.hurt(v,p,250,false,true)
        game.time+=.2
      })
      assert.equal(await count(),9)
      await verify(['<','<'])
      if(process.env.CAPTURE)await p.screenshot({path:'.work/absorb'+width+'.jpg'})
      await p.evaluate(()=>game.settings.numbers=false)
      assert.equal(await count(),0)
      await verify([])
      await p.evaluate(()=>game.settings.numbers=true)
      for(const [curve,icon] of [['sharedGold',''],['roamGold',';'],['roamLastHit',';'],['kill','*'],['assist','{']]){
        await p.evaluate(curve=>{
          game.fx=[]
          game.effect('gold',game.player,game.player,'',1.7,1,'+120g').curve=curve
          game.time+=.25
        },curve)
        assert.equal(await count(),5)
        await verify(icon?[icon]:[])
      }
      // Exercise the actual lane payment paths, including a support.
      for(const roam of [false,true]){
        await p.evaluate(async roam=>{
          const {rewardMinion}=await import('./farming.js')
          game.fx=[]
          const u=game.player,gear=u.roam
          u.roam=roam?{tier:1}:undefined
          rewardMinion(game,u,{x:u.x,y:u.y,kind:'minion',reward:{gold:42,xp:65}})
          u.roam=gear
          game.time+=.25
        },roam)
        assert.ok(await count()>2)
        await verify(['*'])
        if(process.env.CAPTURE&&!roam)await p.screenshot({path:'.work/last-sword'+width+'.jpg'})
      }
      // A visible reward outside the camera stays on the corresponding
      // screen edge. Losing vision must not identify the hidden location.
      for(const sign of [1,-1]){
        await p.evaluate(sign=>{
          game.fx=[]
          game.settings.numbers=false
          Object.assign(game.player,{x:50,y:50})
          game.units=[game.player]
          const far={x:50+sign*47,y:50}
          game.scout(game.player,far,5,3)
          game.effect('gold',far,far,'',1.7,1,'+125g').curve='sharedGold'
          game.time+=.25
        },sign)
        assert.equal(await count(),5)
        await verify([])
        const positions=await p.evaluate(()=>window.bounds)
        assert.ok(positions.every(([x,y,w,h])=>x>=0&&y>=0&&x+w<=width&&y+h<=height&&
          sign*(x+w/2-width/2)>width*.22),JSON.stringify(positions))
        if(process.env.CAPTURE&&sign===1)await p.screenshot({path:'.work/gold-side'+width+'.jpg'})
        await p.evaluate(()=>game.scouts=[])
        assert.equal(await count(),5)
        const center=await p.evaluate(()=>window.bounds.map(([x,,w])=>(x+w/2)/innerWidth))
        assert.ok(center.every(x=>Math.abs(x-.5)<.28),JSON.stringify(center))
      }
      assert.deepEqual(errors,[])
      console.log(width,'combat labels and gold-only mode OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
