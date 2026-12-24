const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[844,390,true],[390,844,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.setDefaultTimeout(12000)
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {organizeDefense}=await import('./base-defense.js')
        const {sendSignal}=await import('./signals.js')
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
          if(this.canvas.id==='mini'&&img.src?.endsWith('signal-gather.png'))window.gather=true
          return draw.call(this,img,...args)
        }
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=360
          const [gate,inner,outer]=this.defenses.filter(d=>!d.team&&d.lane===1)
          inner.hp=outer.hp=0
          this.spawnWave()
          const m=this.units.find(u=>u.kind==='minion'&&u.lane===1&&u.team===1)
          Object.assign(m,{x:gate.x+2,y:gate.y})
          Object.assign(this.heroes[1],{x:gate.x,y:gate.y+3})
          const [farm,second,first]=this.defenses.filter(d=>!d.team&&d.lane===2)
          second.hp=first.hp=0
          const troop=this.units.find(u=>u.kind==='minion'&&u.lane===2&&u.team===1)
          Object.assign(troop,{x:farm.x+1,y:farm.y})
          Object.assign(this.heroes[2],{x:farm.x,y:farm.y+1})
          organizeDefense(this)
          window.breach=()=>{
            this.time++
            gate.hp=0;gate.destroyedAt=this.time
            window.gather=false
            organizeDefense(this)
          }
          window.override=()=>sendSignal(this,'retreat',this.player)
        }
      })
      await press('.confirm button')
      const label='Defend Mid Lane high ground tower'
      await p.waitForFunction(name=>window.gather&&document.querySelector('#status span')?.textContent.includes(name),label)
      const bounds=await p.locator('#status span').boundingBox()
      assert.ok(bounds.x>0&&bounds.x+bounds.width<=width-(width<500?40:0))
      const button=p.locator('#allies button[data-signal=gather]').first()
      assert.match(await button.getAttribute('aria-label'),/Assigned to Defend Mid Lane high ground tower/)
      const assigned=p.locator('#allies button[data-signal=gather]')
      assert.equal(await assigned.count(),2)
      assert.match(await assigned.nth(1).getAttribute('aria-label'),/Assigned to Defend Farm Lane high ground tower/)
      assert.equal(await p.evaluate(()=>game.teamMessages.at(-1).text),label)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/base-defense-'+width+'.jpg'})
      await p.evaluate(()=>breach())
      await p.waitForFunction(()=>window.gather&&document.querySelector('#status span')?.textContent.includes('Defend crystal'))
      assert.equal(await p.evaluate(()=>game.teamMessages.length),2)
      assert.equal(await assigned.count(),4)
      for(const defender of await assigned.all())
        assert.match(await defender.getAttribute('aria-label'),/Assigned to Defend crystal/)
      assert.ok(await p.evaluate(()=>override()))
      await p.waitForFunction(()=>!document.querySelector('#status span')?.textContent.includes('Defend crystal'))
      assert.deepEqual(errors,[])
      console.log(width,height,'high ground, crystal, teammate markers and player override passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
