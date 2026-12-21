const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[390,844,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(7500)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          const tower=this.defenses.find(u=>!u.team&&u.tier===3)
          const enemy=this.heroes[5],ally=this.player
          this.time=65
          this.portal.open=true
          ally.hp=ally.max/2
          const flags=[{},{siege:true},{super:true},{siege:true,super:true},
            {vanguard:true},{vanguard:true,tempest:true},{vanguard:true,shadowVanguard:true}]
          for(const [i,attrs] of flags.entries()){
            const m=this.add(0,'minion',{x:8+5*i,y:65},600,40,2)
            Object.assign(m,attrs,{skin:['warrior0','cannon0','super0','siege0','vanguard','vanguard','vanguard'][i]})
          }
          this.add(1,'minion',{x:50,y:50},600,40,2).skin='warrior1'
          Object.assign(enemy,{x:50,y:50,hp:enemy.max/5-1})
          this.hurt(enemy,tower,1000)
          this.rockets=[{u:ally,x:65,y:40,dx:1,dy:0},{u:enemy,x:50,y:50,dx:0,dy:1}]
          this.sunArrows=[{u:ally,x:43,y:37,dx:1,dy:0},{u:enemy,x:50,y:50,dx:0,dy:1}]
        }
        const fill=CanvasRenderingContext2D.prototype.fillText
        CanvasRenderingContext2D.prototype.fillText=function(text,...args){
          if(this.canvas.id==='mini')window.clocks?.push(text)
          return fill.call(this,text,...args)
        }
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
          if(this.canvas.id==='mini'){
            if(img.src?.endsWith('/map-support-coin.png'))window.pickup=[this.canvas.width,...args]
            if(!img.src){window.sprites=[];window.clocks=[]}
            else if(this.globalAlpha>.9&&img.src.includes('/map-'))window.sprites?.push(img.src.split('/map-')[1].split('.')[0])
          }
          return draw.call(this,img,...args)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.sprites?.includes('danger')&&sprites.includes('rocket-blue')&&sprites.includes('supply'))
      const drawn=()=>p.evaluate(()=>sprites)
      const friendly=['troop-blue','cannon-blue','super-blue','siege-blue','vanguard','tempest','shadow',
        'portal','ring-green','ring-blue','hp-blue']
      const foe=['troop-red','ring-red','hp-red']
      await p.waitForFunction(keys=>keys.every(k=>sprites.includes(k)),friendly)
      const unseen=await drawn()
      assert.ok(foe.every(k=>!unseen.includes(k)))
      assert.deepEqual(await p.evaluate(()=>clocks),[])
      const before=await drawn()
      assert.equal(before.filter(k=>k.startsWith('tower')).length,18)
      assert.equal(before.filter(k=>k.startsWith('base')).length,2)
      assert.equal(before.filter(k=>k==='supply').length,3)
      assert.equal(before.filter(k=>k==='arrow').length,1)
      assert.ok(!before.includes('rocket-red')&&!before.includes('track-red'))
      assert.ok(!before.includes('low-hp'),'a hidden enemy cannot reveal a warning')
      await p.evaluate(async()=>{
        const {indexOf,purchase}=await import('./equipment.js')
        game.roaming[0].drops.push({x:50,y:50,start:5,gold:21})
        game.roaming[1].drops.push({x:25,y:50,start:5,gold:24})
        game.player.gold=1000
        if(!purchase(game.player,indexOf(1714)))throw Error('Guardian unavailable')
      })
      await p.waitForFunction(()=>sprites.includes('support-coin'))
      const marked=await drawn()
      assert.equal(marked.filter(k=>k==='support-coin').length,1)
      assert.deepEqual(await p.evaluate(()=>pickup),[240,115,115,10,10])
      assert.ok(foe.every(k=>!marked.includes(k)),'the coin cannot grant sight')
      await p.evaluate(()=>game.scout(game.player,{x:50,y:50},5,10))
      await p.waitForFunction(()=>sprites.includes('rocket-red')&&sprites.includes('low-hp'))
      await p.evaluate(()=>{const enemy=game.heroes[5];enemy.hp=enemy.max/5})
      await p.waitForFunction(()=>!sprites.includes('low-hp')&&sprites.includes('hp-red'))
      assert.equal((await drawn()).filter(k=>k==='arrow').length,2)
      if(hasTouch)await press('#expandMap')
      else await p.keyboard.press('m')
      await p.waitForSelector('#signalMap canvas')
      await p.waitForFunction(()=>pickup[0]===480)
      assert.equal((await drawn()).filter(k=>k==='support-coin').length,1)
      await p.evaluate(()=>game.heroes[1].collected=450)
      await p.waitForFunction(()=>!sprites.includes('support-coin'))
      await p.waitForFunction(()=>document.querySelector('#mini').width===480)
      await p.waitForFunction(()=>clocks.filter(t=>t==='2:55').length===2)
      await p.waitForFunction(keys=>keys.every(k=>sprites.includes(k)),[...friendly,...foe])
      await p.waitForFunction(()=>sprites.includes('overlord-down')&&sprites.includes('tyrant-down'))
      assert.ok(!(await drawn()).includes('overlord'))
      // One-fifth health enemy at map center. Sample the top right and
      // bottom left at radius 11.5 on the double-resolution signal map.
      const [lit,empty]=await p.evaluate(()=>{
        const ctx=document.querySelector('#mini').getContext('2d')
        return [16,-16].map(d=>ctx.getImageData(240+d,240-d,1,1).data[0])
      })
      assert.ok(lit>empty+35,`Red health ring ${lit} vs ${empty}`)
      await p.evaluate(()=>{
        for(const u of [game.player,game.heroes[1],game.heroes[5]])u.hp=u.max/5-.1
      })
      await p.waitForFunction(()=>sprites.filter(s=>s==='low-hp').length===3)
      await p.waitForSelector('#allies .low-health[aria-label*="Low HP"]',{state:'attached'})
      assert.equal(await p.locator('#allies .low-health').count(),1)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/radar'+width+'.jpg'})
      await p.evaluate(()=>{
        game.heroes[1].hp=0
        game.player.hp=game.player.max
        game.scouts=[]
        game.time+=3
        game.dew.find(d=>!d.tower.team).tower.hp=0
      })
      await p.waitForFunction(()=>!sprites.includes('danger')&&sprites.filter(k=>k==='supply').length===2)
      assert.ok(!(await drawn()).includes('low-hp'),'defeat, recovery and lost vision clear all warnings')
      await p.waitForSelector('#allies .low-health',{state:'detached'})
      assert.equal((await drawn()).filter(k=>k.startsWith('tower')).length,17)
      const board=await p.locator('#signalMap canvas').boundingBox()
      const point=await p.evaluate(()=>{
        const t=game.defenses.find(d=>!d.team&&d.lane===1&&d.tier===3)
        return {x:t.x,y:t.y}
      })
      const x=board.x+board.width*point.x/100,y=board.y+board.height*point.y/100
      if(hasTouch)await p.touchscreen.tap(x,y)
      else await p.mouse.click(x,y)
      assert.equal(await p.evaluate(()=>game.call?.label),'Defend Mid Lane outer tower')
      await p.waitForFunction(()=>document.querySelector('#mini').width===240)
      await p.evaluate(()=>game.time=229)
      await p.waitForFunction(()=>clocks.filter(t=>t==='11').length===2)
      await press('#expandMap')
      const pit=await p.evaluate(()=>game.bosses[0].spawn)
      const px=board.x+board.width*pit.x/100,py=board.y+board.height*pit.y/100
      if(hasTouch)await p.touchscreen.tap(px,py)
      else await p.mouse.click(px,py)
      await p.waitForFunction(()=>game.call?.spawnAt===240)
      assert.equal(await p.evaluate(()=>game.call.label),'Assemble · Overlord in 11s')
      await p.evaluate(()=>{
        game.time=590
        for(const b of game.bosses)b.deadUntil=610
      })
      await p.waitForFunction(()=>sprites.includes('overlord-dark-down')&&sprites.includes('tyrant-dark-down'))
      await p.evaluate(()=>{
        game.time=1170
        for(const b of game.bosses)Object.assign(b,{hp:b.max,dark:true})
      })
      await p.waitForFunction(()=>sprites.includes('storm-down')&&clocks.includes('30')&&
        sprites.includes('overlord-dark')&&sprites.includes('tyrant-dark'))
      await p.evaluate(()=>{
        const g=game
        g.time=1250
        g.bosses=[g.storm]
        g.storm.deadUntil=g.time+25
        const golem=g.camps[0],wild=g.camps.find(u=>u.kind==='wild')
        for(const u of [golem,wild])Object.assign(u,{x:50,y:50,hp:u.max})
      })
      await p.waitForFunction(()=>sprites.includes('storm-down')&&clocks.includes('25'))
      assert.ok(!(await drawn()).some(k=>k==='wild'||k==='golem'))
      await p.evaluate(()=>game.scout(game.player,{x:50,y:50},2,1))
      await p.waitForFunction(()=>sprites.includes('wild')&&sprites.includes('golem'))
      await p.evaluate(()=>game.time+=2)
      await p.waitForFunction(()=>!sprites.includes('wild')&&!sprites.includes('golem'))
      assert.deepEqual(errors,[])
      console.log(width,height,'Wave markers, health rings, towers, supply and vision OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
