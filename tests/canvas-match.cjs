const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,quality,mode] of [[1280,720,'standard'],[740,320,'eco'],[390,844,'high'],
      [844,390,'standard','off'],[667,375,'standard','truncated']]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      p.setDefaultTimeout(15000)
      const press=selector=>touch?p.tap(selector):p.click(selector)
      const errors=[]
      let requests=0,attempts=0,release
      if(width===740){
        const pending=new Promise(resolve=>release=resolve)
        await p.route('**/assets/warrior1-run.json',async route=>{
          if(++attempts===1)return route.abort()
          await pending
          return route.continue()
        })
      }
      p.on('request',r=>{if(r.url().endsWith('/terrain/heights.bin'))requests++})
      if(mode==='truncated')await p.route('**/terrain/heights.bin',r=>r.fulfill({body:Buffer.alloc(13)}))
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await p.addInitScript(({quality,mode})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality,shadows:mode!=='off'}))
        const draw=CanvasRenderingContext2D.prototype.drawImage
        window.shadowDraws=0
        CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
          if(this.canvas.id==='overlay'&&image?.src?.endsWith('/notify-soldier-red.png'))window.redSoldier=true
          if(image?.dataset?.actor==='shadows'&&this.globalCompositeOperation==='multiply')window.shadowDraws++
          return draw.call(this,image,...args)
        }
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      },{quality,mode})
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',`
          flat.actors.paint(ctx,models,screen,s,t)
          window.painted=new Set(flat.actors.drawn)
          window.models=models
          window.paintedAt=t`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=32
          this.wave=Infinity
          this.input.camera={x:50,y:50}
          Object.assign(this.player,{x:48,y:50})
          window.enemy=this.heroes[5]
          Object.assign(enemy,{x:54,y:49,revealed:0})
          window.wave=[0,1].flatMap(team=>['warrior','archer'].map((type,i)=>{
            const m=this.add(team,'minion',{x:48+team*4+i,y:52+i},2000,0,0)
            Object.assign(m,{skin:type+team,spawnedAt:20})
            return m
          }))
          window.camp=this.units.find(u=>u.buff==='azure')
          camp.deadUntil=30
          this.golem(camp,0)
          Object.assign(camp,{x:49,y:45})
        }
      })
      await press('.confirm button')
      if(release){
        try{
          await p.waitForFunction(()=>window.redSoldier&&!painted.has(wave[2]))
        }finally{release()}
      }
      await p.waitForFunction(()=>window.game&&window.painted?.has(game.player)&&painted.has(enemy)&&painted.has(camp)&&wave.every(m=>painted.has(m)))
      if(release)assert.equal(attempts,2,'one visible retry after the failed lane clip')
      const enabled=quality!=='eco'&&mode!=='off'
      assert.equal(requests,enabled?1:0)
      assert.equal(await p.evaluate(()=>shadowDraws>0),enabled)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/canvas-match-'+width+'.jpg'})
      await p.evaluate(()=>{
        enemy.hiddenUntil=40
        game.time=33
        game.player.moving=true
        wave[0].hp=0
        wave[0].defeat={at:game.time,visible:true}
        game.units=game.units.filter(u=>u!==wave[0])
      })
      await p.waitForFunction(()=>paintedAt===33)
      assert.deepEqual(await p.evaluate(()=>[painted.has(enemy),models.get(game.player).last,
        models.get(wave[0]).last,painted.has(wave[0])]),[false,'Run','Dead',true])
      await p.evaluate(()=>{game.time=41;game.player.moving=false})
      await p.waitForFunction(()=>paintedAt===41)
      assert.deepEqual(await p.evaluate(()=>[painted.has(enemy),models.has(wave[0]),painted.has(wave[0])]),[true,false,false])
      await p.evaluate(()=>{
        window.tower=game.defenses.find(d=>d.kind==='tower'&&d.team===0&&d.lane===1&&d.tier===3)
        game.input.camera={x:tower.x,y:tower.y}
      })
      await p.waitForFunction(()=>painted.has(tower))
      await p.evaluate(()=>{tower.hp=0;tower.destroyedAt=41;game.time=41.2})
      await p.waitForFunction(()=>paintedAt===41.2)
      assert.ok(await p.evaluate(()=>{
        const piece=models.get(tower).children[0]
        const rest=piece.intact.attributes.position.array
        return piece.visible&&piece.geometry.attributes.position.array.some((v,i)=>Math.abs(v-rest[i])>.1)
      }))
      await p.evaluate(()=>game.time=42)
      await p.waitForFunction(()=>paintedAt===42&&painted.has(tower))
      assert.deepEqual(await p.evaluate(()=>models.get(tower).children.map(m=>m.visible)),[false,true])
      await p.evaluate(()=>game.input.camera={x:game.bases[0].x,y:game.bases[0].y})
      await p.waitForFunction(()=>painted.has(game.bases[0]))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/canvas-base-'+width+'.jpg'})
      assert.deepEqual(errors,[])
      console.log(width,height,quality,'heroes, lane units, jungle, fog, defeat, tower ruins and base OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
