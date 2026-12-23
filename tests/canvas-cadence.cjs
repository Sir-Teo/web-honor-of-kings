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
      for(const scale of [1,.8,2/3]){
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
        let t
        const peak=[0,0]
        const previous=[],gaps=new Set(),earlyHit=[],earlyArrow=[],missed=[]
        for(let n=0;n<72;n++){
          if(n===12)counts.fill(0)
          const before=counts.slice()
          t=(start+Math.floor(n/2))/30
          // The real movement clock interpolates the last completed tick.
          actors.beginFrame((start-1)/30+n/60,units[0])
          for(const [u,m] of models)animate(m,u.hero?run:bow,t)
          // Hero 4 and archer 16 are due on slot 7 at reduced detail.
          // A contact one slot early must serve that update as well.
          if(scale<1&&n===6){
            units[4].swingMotion={fired:t}
            units[16].windup=null
          }
          paint(t)
          paint(t)
          if(n>=6&&n<=11){
            earlyHit.push(counts[4]-before[4])
            earlyArrow.push(counts[16]-before[16])
          }
          if(n>=12){
            const builds=counts.slice(1).reduce((sum,c,i)=>sum+c-before[i+1],0)
            peak[n%2]=Math.max(peak[n%2],builds)
            for(let i=1;i<=12;i++)if(counts[i]!==before[i]){
              if(previous[i]!=null)gaps.add(n-previous[i])
              previous[i]=n
            }
          }
        }
        const held=counts.slice()
        // At 30 Hz every other display slot is missing. Keep the same
        // pose rates and share each build across both cameras.
        let slow
        for(let n=0;n<36;n++){
          if(n===6)slow=counts.slice()
          t=(start+36+n)/30
          actors.beginFrame(t-1/30,units[0])
          // One hero hits just before the deferred frame is dropped.
          // A missing second half must not count as a painted frame.
          const other=scale===.8?5:2,hit=scale===.8?8:10
          const a=counts[other],b=counts[hit]
          if(scale<1&&n===0)units[hit].swingMotion={fired:t}
          paint(t)
          paint(t)
          if(n<2)missed.push([counts[other]-a,counts[hit]-b])
        }
        const skipped=counts.map((c,i)=>c-slow[i])
        let firstHalf
        if(scale===1){
          // Restore 60 Hz before checking the two halves separately.
          actors.beginFrame(t-1/60,units[0])
          paint(t)
          const prior=counts.slice()
          t=(start+72)/30
          actors.beginFrame(t-1/30,units[0])
          paint(t)
          firstHalf=counts.map((c,i)=>c-prior[i])
        }
        // These two are in the deferred group. A hit or fired arrow
        // must still paint immediately and only once across both views.
        const prior=counts.slice()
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
        const forced=counts.map((c,i)=>c-prior[i])
        actors.setResolution(1)
        const before=counts.slice()
        for(let n=0;n<4;n++){
          // Skip the second half and continue at 30 Hz. Every pose is
          // now due on the simulation frame, including delayed units.
          t+=1/30
          actors.beginFrame(t-1/30,units[0])
          paint(t)
        }
        const resumed=counts.map((c,i)=>c-before[i])
        const transition=[]
        if(scale===1){
          // Switch from two frames per tick to one. Preserve the
          // alternating groups, even if the first draw arrives late.
          for(let i=0;i<2;i++){
            actors.beginFrame(t-1/60,units[0])
            paint(t)
            t+=1/30
            actors.beginFrame(t-1/30,units[0])
            paint(t)
          }
          // Allow 50 ms between draws, then continue at 30 Hz.
          actors.setResolution(2/3)
          const startTime=t
          for(let n=0;n<10;n++){
            const prior=counts.slice()
            const slot=3+n*2
            t=startTime+Math.floor(slot/2)/30
            actors.beginFrame(startTime-1/30+slot/60,units[0])
            if(n===0){
              units[1].swingMotion={fired:t}
              models.get(units[2]).hurt=[1,1,1,1]
              units[13].windup={}
            }
            paint(t)
            paint(t)
            transition.push(counts.map((c,i)=>c-prior[i]))
          }
        }
        // At 15 display frames per second all 16 remotes used to come
        // due together, including on the very first resolution change.
        // First draw everyone together, as after a pause.
        const crowded=[]
        actors.setResolution(scale)
        function late(ticks,busy,contact=false){
          const before=counts.slice()
          t+=ticks/30
          actors.beginFrame(t-1/30,units[0],busy)
          if(contact){
            units[1].swingMotion={fired:t}
            models.get(units[3]).hurt=[1,1,1,1]
            units[13].windup=units[13].windup?null:{}
          }
          paint(t)
          paint(t)
          return counts.map((count,i)=>count-before[i])
        }
        late(6,false)
        for(let i=0;i<6;i++)crowded.push(late(2,true,i===3))
        const idle=late(2,false),afterPause=late(6,true)
        rows.push({scale,held,skipped,peak,firstHalf,forced,gaps:[...gaps].sort(),earlyHit,earlyArrow,missed,
          resumed,transition,crowded,idle,afterPause})
      }
      return rows
    })
    for(const {scale,held,skipped,peak,firstHalf,forced,gaps,earlyHit,earlyArrow,missed,resumed,transition,crowded,idle,afterPause} of rows){
      const work=crowded.map(row=>row.slice(1).reduce((a,b)=>a+b))
      assert.deepEqual(work,[8,8,8,11,8,8])
      for(const index of [1,3,13])assert.equal(crowded[3][index],1)
      for(const [i,row] of crowded.entries()){
        assert.equal(row[0],1)
        assert.ok(row.every(n=>n<=1))
        if(i)assert.ok(row.every((n,k)=>n||crowded[i-1][k]),'Deferred twice at '+i)
      }
      assert.deepEqual(idle,Array(17).fill(1))
      assert.deepEqual(afterPause,idle)
      console.log(scale,'remote pose builds under load',work.join(' '))
      const rate=scale===1?30:scale===.8?20:15
      assert.equal(held[0],30)
      assert.deepEqual(held.slice(1,13),Array(12).fill(rate))
      assert.deepEqual(held.slice(13),Array(4).fill(scale===1?30:15))
      assert.deepEqual(skipped,held)
      // The first frame also runs simulation, player animation and HUD.
      assert.deepEqual(peak,rate===30?[5,11]:rate===20?[2,9]:[1,7])
      assert.deepEqual(gaps,rate===30?[2]:rate===20?[2,3,4]:[4])
      if(scale<1)assert.deepEqual(earlyArrow,[1,0,0,0,0,1])
      if(rate===15){
        assert.deepEqual(earlyHit,[1,0,0,0,0,1])
        assert.deepEqual(missed,[[0,1],[1,1]])
      }
      if(rate===20){
        assert.deepEqual(earlyHit.slice(0,3),[1,0,0])
        assert.deepEqual(missed,[[0,1],[1,0]])
      }
      if(scale===1){
        const initial=transition[0]
        // The hero, a melee hit, a new hit flash and a changed arrow
        // must draw immediately. Neither camera should redraw a pose.
        for(const index of [0,1,2,13])assert.equal(initial[index],1)
        for(const row of transition){
          assert.equal(row[0],1)
          assert.ok(row.every(n=>n<=1))
          assert.ok(row.slice(1).reduce((a,b)=>a+b)<=11,'Remote redraw burst '+row)
        }
        // Each remote rig must update in every two-frame window,
        // including when the original timing groups take over again.
        for(let i=1;i<transition.length;i++){
          assert.ok(transition[i].every((count,k)=>count||transition[i-1][k]),'Stale pose at '+i)
        }
        for(const row of transition.slice(-4))assert.equal(row.slice(1).reduce((a,b)=>a+b),8)
        console.log('Remote pose builds after slowdown',transition.map(row=>row.slice(1).reduce((a,b)=>a+b)).join(' '))
        assert.equal(firstHalf[0],1)
        assert.equal(firstHalf[1],0)
        assert.equal(firstHalf[13],0)
        assert.equal(firstHalf.reduce((a,b)=>a+b),6)
      }
      assert.equal(forced[1],4)
      assert.equal(forced[13],1)
      assert.equal(forced.reduce((a,b)=>a+b),5)
      assert.deepEqual(resumed,Array(17).fill(4))
      console.log(scale,held[0],'player poses,',rate,'remote,',peak,'peak remote by half, 30 Hz, contacts and recovery passed')
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
