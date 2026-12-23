// Keep a single notice on screen through a moving wave and a crossing
// enemy. Inspect the actual painted hit boxes, including after rotation.
const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(canvas){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2,isMobile:true,hasTouch:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(canvas=>{
      let seed=83
      Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
      if(canvas){
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      }
    },canvas)
    await p.route('**/health.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text())
        .replace('function clearBars(){','$& window.boxes=targets')
        .replace('function drawHealth(ctx,b,smiteAim){','$& if(b.u===game.heroes[5])window.tracked=b')
      await route.fulfill({response,body})
    })
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.tap('.roster button:has-text("Arthur")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      Match.prototype.tick=function(){
        if(window.g)return
        const g=window.g=this
        g.time=45
        g.message='Defend Mid Lane high ground tower'
        g.until=90
        Object.assign(g.player,{x:50,y:50})
        Object.assign(g.heroes[5],{x:51,y:50,revealed:100})
        window.wave=Array.from({length:4},(_,i)=>
          Object.assign(g.add(1,'minion',{x:50+i*.3,y:53},1000,0,1),{skin:'warrior1'}))
      }
    })
    await p.tap('.confirm button')
    await p.waitForFunction(()=>window.g&&window.boxes?.some(b=>b.u===g.heroes[5])&&
      document.querySelector('#status span')?.textContent===g.message)
    for(const [width,height] of [[844,390],[740,320],[390,844],[320,568]]){
      await p.setViewportSize({width,height})
      await p.waitForFunction(w=>document.querySelector('#overlay').clientWidth===w,width)
      const stats=await p.evaluate(async()=>{
        const me=g.player,enemy=g.heroes[5],notice=document.querySelector('#status'),effects=document.querySelector('#buffs')
        const tower=g.defenses.find(d=>!d.team&&d.tier===3)
        const alert=()=>document.querySelector('#announcement .teamAlert')
        const frame=()=>new Promise(requestAnimationFrame)
        const tops=new Set(),rows=new Set(),counts=new Set()
        let last,playerJump=0,enemyJump=0,offset=0
        const pos=u=>{
          const b=boxes.find(b=>b.u===u)
          if(!b)throw Error('Missing hero bar')
          return [(b.left+b.right)/2,b.top]
        }
        const jump=([x,y],[a,b])=>Math.hypot(x-a,y-b)
        enemy.y=50
        await frame()
        await frame()
        for(let i=0;i<100;i++){
          enemy.y=50-Math.sin(i*Math.PI/25)*(i<50?5:7)
          const warn=i>=18&&i<68
          tower.underAttackUntil=warn?g.time+3:0
          me.azure=i>=10&&i<80?88:0
          me.crimson=i>=32&&i<60?85:0
          for(const u of wave)u.y=50+Math.cos(i*Math.PI/25)*4
          g.time+=1/30
          await frame()
          // DOM effects refresh at 10 Hz, independently of the GPU.
          const expected=Number(!!me.azure)+Number(!!me.crimson)
          const deadline=performance.now()+1000
          while((effects.childElementCount!==expected||!!alert()!==warn)&&performance.now()<deadline)await frame()
          if(!!alert()!==warn)throw Error('Missing tower alert change')
          if(effects.childElementCount!==expected)throw Error('Missing effect change')
          const rect=notice.getBoundingClientRect()
          if(!rect.height||rect.top<0||rect.bottom>innerHeight)throw Error('Notice lost')
          if(warn&&alert().getBoundingClientRect().bottom>rect.top)throw Error('Alert overlaps notice')
          tops.add(Math.round(rect.top))
          counts.add(effects.childElementCount)
          if(effects.childElementCount){
            const row=effects.getBoundingClientRect()
            if(rect.top<row.bottom)throw Error('Effects overlap notice')
            rows.add(Math.round(row.top))
          }
          const next=[pos(me),pos(enemy)]
          const {x,y,layout,width}=tracked
          offset=Math.max(offset,Math.hypot(x-layout.anchorX,y-layout.anchorY)/width)
          if(last){
            playerJump=Math.max(playerJump,jump(next[0],last[0]))
            enemyJump=Math.max(enemyJump,jump(next[1],last[1]))
          }
          last=next
        }
        return {tops:[...tops],rows:[...rows],counts:[...counts],playerJump,enemyJump,offset}
      })
      console.log(width,height,canvas?'Canvas':'WebGL',stats)
      assert.equal(stats.tops.length,1)
      assert.equal(stats.rows.length,1)
      assert.ok(stats.counts.length>=3)
      assert.ok(stats.playerJump<=2)
      assert.ok(stats.enemyJump<=16)
      assert.ok(stats.offset<=1.5)
      assert.deepEqual(errors,[])
    }
  }finally{await browser.close()}
}
run(false).then(()=>run(true)).catch(e=>{console.error(e);process.exitCode=1})
