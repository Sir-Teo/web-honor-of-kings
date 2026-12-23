const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

// Count actual pose builds, including the shadow pass and a second camera.
// The player and the remote units share the same rig and animation.
async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage()
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const rows=await page.evaluate(async()=>{
      const {canvasActors}=await import('./canvas-actors.js')
      const {bodyFactory,animate,motion}=await import('./models.js')
      const {battleShadow}=await import('./battle-shadow.js')
      const [hero,archer,run,bow]=await Promise.all([
        bodyFactory(166),bodyFactory('archer1'),motion(166,'Run'),motion('archer1','Atk1')
      ])
      const ctx=document.createElement('canvas').getContext('2d')
      const screen=u=>[150+(u.x-50)*20,75+(u.y-50)*14]
      const rows=[]
      for(const scale of [.8,2/3]){
        const actors=canvasActors('standard',null,battleShadow(null))
        const units=Array.from({length:17},(_,i)=>i<13?{hero:{id:166}}:{skin:'archer1',windup:{}})
        const counts=new Array(units.length).fill(0)
        const models=new Map(units.map((unit,i)=>{
          const body=unit.hero?hero():archer()
          body.position.set(50,.08,50)
          body.last=unit.hero?'Run':'Atk1'
          body.traverse(m=>{if(m.isMesh)m.castShadow=true})
          const update=body.updateMatrixWorld
          body.updateMatrixWorld=function(force){counts[i]++;return update.call(this,force)}
          return [unit,body]
        }))
        function paint(t){
          actors.shade(ctx,models,screen,20,t,300,150)
          actors.paint(ctx,models,screen,20,t)
        }
        actors.setResolution(scale)
        // At 16 seconds, adding 1/30 repeatedly can put a repaint
        // deadline just beyond the next exact match tick.
        const start=16*30
        let t,peak=0
        for(let n=0;n<72;n++){
          if(n===12)counts.fill(0)
          const before=counts.slice()
          t=(start+Math.floor(n/2))/30
          actors.beginFrame(start/30+n/60,units[0])
          for(const [u,m] of models)animate(m,u.hero?run:bow,t)
          paint(t)
          paint(t)
          if(n>=12)peak=Math.max(peak,counts.slice(1).reduce((sum,c,i)=>sum+c-before[i+1],0))
        }
        const held=counts.slice()
        const target=units[1],body=models.get(target)
        target.swingMotion={fired:t}
        units[13].windup=null
        paint(t)
        paint(t)
        body.hurt=[1,1,1,1]
        paint(t)
        body.hurt=null
        paint(t)
        body.last='Stun'
        paint(t)
        const forced=counts.map((c,i)=>c-held[i])
        actors.setResolution(1)
        const before=counts.slice()
        for(let n=0;n<4;n++){
          t=(start+36+n)/30
          actors.beginFrame(t,units[0])
          paint(t)
        }
        rows.push({scale,held,peak,forced,resumed:counts.map((c,i)=>c-before[i])})
      }
      return rows
    })
    for(const {scale,held,peak,forced,resumed} of rows){
      const rate=scale===.8?20:15
      assert.equal(held[0],30)
      assert.deepEqual(held.slice(1,13),Array(12).fill(rate))
      assert.deepEqual(held.slice(13),Array(4).fill(15))
      assert.equal(peak,rate===20?5:4)
      assert.equal(forced[1],4)
      assert.equal(forced[13],1)
      assert.equal(forced.reduce((a,b)=>a+b),5)
      assert.deepEqual(resumed,Array(17).fill(4))
      console.log(scale,held[0],'player poses,',rate,'remote,',peak,'peak remote, contacts and recovery passed')
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
