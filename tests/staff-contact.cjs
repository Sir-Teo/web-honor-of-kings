const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,flat] of [[1280,720,false],[740,320,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:flat})
      const errors=[]
      const downloads=[]
      page.on('request',r=>{
        if(r.url().includes('/assets/167-atk4_'))downloads.push(r.url().split('/').pop())
      })
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(10000)
      if(flat)await page.addInitScript(()=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality:'eco'}))
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      const patch=(file,edit)=>page.route('**/'+file,async route=>{
        const response=await route.fetch()
        await route.fulfill({response,body:edit(await response.text())})
      })
      await patch('canvas-actors.js',s=>s.replace('f.ready=pose(body,f)',
        'f.ready=pose(body,f);if(f.ready)body.userData.painted=t'))
      await patch('field.js',s=>s.replace('radar.draw(ctx,left,top',
        'window.actor=models.get(player);window.drawTime=game.time;radar.draw(ctx,left,top'))
      const press=selector=>flat?page.tap(selector):page.click(selector)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Wukong")')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const advance=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          const u=this.player,v=this.heroes[5]
          Object.assign(v,{x:56,y:50,hp:50000,max:50000,shield:0})
          window.attack=distance=>{
            this.time+=1.1
            Object.assign(u,{x:50,y:50,empowered:this.time+1})
            v.x=u.x+distance
            window.before=v.hp
            this.attack(u,v)
            for(let i=0;i<8;i++)advance.call(this,1/30)
          }
          window.step=()=>advance.call(this,1/30)
          window.check=()=>{
            const clip=actor.clips[u.action],row=clip.rows[11]
            let offset=0,error=0
            for(const [key,prop] of clip.tracks){
              const value=actor.bones[key][prop],expected=value.clone().fromArray(row,offset)
              const rotation=prop==='quaternion'
              const delta=rotation?value.angleTo(expected.normalize()):value.distanceTo(expected)
              error=Math.max(error,delta)
              offset+=rotation?4:3
            }
            return {error,offset,expected:row.length,delta:before-v.hp,clip:actor.last,
              painted:actor.userData.painted===game.time,dashed:u.x>50}
          }
        }
      })
      await press('.confirm button')
      await page.waitForFunction(()=>window.actor&&window.game)
      for(const distance of [5,.5])for(let i=0;i<3;i++){
        await page.evaluate(d=>attack(d),distance)
        await page.waitForFunction(()=>drawTime===game.time)
        assert.equal(await page.evaluate(()=>check().delta),0)
        await page.evaluate(()=>step())
        await page.waitForFunction(()=>drawTime===game.time)
        const hit=await page.evaluate(()=>check())
        assert.equal(hit.clip,'Atk4_'+(i+2))
        assert.ok(hit.delta>0)
        assert.equal(hit.dashed,distance===5)
        assert.equal(hit.offset,hit.expected)
        assert.ok(hit.error<.0001,JSON.stringify(hit))
        if(flat)assert.ok(hit.painted)
        await page.evaluate(()=>step())
        await page.waitForFunction(()=>drawTime===game.time)
        assert.ok(await page.evaluate(()=>check().error>.001))
      }
      assert.deepEqual(errors,[])
      assert.deepEqual(downloads,['167-atk4_2.json'])
      console.log(width,flat?'Low Canvas':'WebGL','all three empowered staff poses on the damage tick, from a dash and in place, passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
