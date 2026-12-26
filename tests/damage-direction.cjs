const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch,canvas] of [[844,390,true,true],[320,568,true,false],[1280,720,false,false]]){
      const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(30000)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.addInitScript(canvas=>{
        if(canvas){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(name,...args){
            return name.startsWith('webgl')?null:get.call(this,name,...args)
          }
        }
        // Sample the actual map overlay, including the transform used by the renderer.
        window.marks={}
        const ctx=CanvasRenderingContext2D.prototype,fill=ctx.fill
        ctx.fill=function(...args){
          if(this.strokeStyle==='#240e23'&&this.canvas.id==='overlay'){
            const {a,b}=this.getTransform()
            marks[this.fillStyle]={x:a,y:b,alpha:this.globalAlpha}
          }
          return fill.apply(this,args)
        }
      },canvas)
      const sample=()=>p.evaluate(async()=>{
        window.marks={}
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
        return marks
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          const g=window.game=this
          g.time=179
          Object.assign(g.player,{x:50,y:50})
          for(const [i,dx,dy] of [[5,8,0],[6,-5,-5],[7,0,8]]){
            const e=g.heroes[i]
            Object.assign(e,{x:50+dx,y:50+dy,revealed:200})
            g.hurt(e,g.player,480,i===6,i===7)
          }
          g.time+=.3
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.incoming?.length===3)
      const marks=await sample()
      assert.deepEqual(Object.keys(marks).sort(),['#e3f8ff','#ed89ff','#ff9354'])
      assert.ok(marks['#ff9354'].x>0&&Math.abs(marks['#ff9354'].y)<.001)
      assert.ok(marks['#ed89ff'].x<0&&marks['#ed89ff'].y<0)
      assert.ok(marks['#e3f8ff'].y>0&&Math.abs(marks['#e3f8ff'].x)<.001)
      if(process.env.CAPTURE){
        await p.waitForLoadState('networkidle')
        await p.screenshot({path:'.work/direction-'+width+'.png'})
      }
      await p.evaluate(()=>game.time=179.6)
      const faded=await sample()
      assert.ok(Object.values(faded).length===3&&Object.values(faded).every(m=>m.alpha>.4&&m.alpha<.5))
      await p.emulateMedia({reducedMotion:'reduce'})
      assert.deepEqual(await sample(),marks)
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(3)')
      await press('[name=damageDirections]')
      await press('#resume')
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')).damageDirections),false)
      assert.deepEqual(await sample(),{})
      await p.evaluate(()=>game.settings.damageDirections=true)
      assert.deepEqual(await sample(),marks)
      await p.evaluate(()=>game.time=179.75)
      assert.deepEqual(await sample(),{})
      await p.evaluate(()=>game.hurt(game.heroes[5],game.player,1e6))
      await p.waitForSelector('#deathRecap')
      if(touch)await press('#deathRecap')
      else await p.keyboard.press('k')
      const icons=p.locator('.recapHit .hitBearing')
      await icons.last().scrollIntoViewIfNeeded()
      assert.deepEqual(await icons.evaluateAll(nodes=>nodes.map(el=>el.getAttribute('aria-label'))),
        ['east','south','northwest','east'].map(dir=>'Attacker to the '+dir+' at impact'))
      assert.ok(await p.locator('.bearingKey').isVisible())
      assert.ok(await p.locator('.recapHit').evaluateAll(rows=>rows.every(row=>row.scrollWidth<=row.clientWidth+1)))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/direction-recap-'+width+'.png'})
      await press('.hitControls [data-kind=magic]')
      assert.equal(await p.locator('.recapHit:visible .hitBearing').count(),1)
      assert.deepEqual(errors,[])
      console.log(width,height,'directions, fade, reduced motion, preferences, expiry and recap passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
