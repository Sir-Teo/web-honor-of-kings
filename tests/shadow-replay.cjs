const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const flat of [false,true]){
      const p=await browser.newPage({viewport:flat?{width:844,height:390}:{width:1280,height:720},
        hasTouch:true,reducedMotion:flat?'reduce':'no-preference'})
      p.setDefaultTimeout(15000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await p.addInitScript(flat=>{
        if(flat){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        }
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        window.calls=[]
        proto.drawImage=function(image,...args){
          const type=image.src?.match(/shadow-warning-(\w+)\.png$/)?.[1]||image.dataset?.warning
          if(type){
            if(this.canvas.dataset.layer==='overlay')calls.push(type==='fill'?args[1]:type)
            else this.canvas.dataset.warning=type
          }
          return draw.call(this,image,...args)
        }
      },flat)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const {beginRecording,captureFrame}=await import('./map-recording.js')
        const {recordMatch}=await import('./history.js')
        const order=[538,153]
        const pool=order.map(id=>heroes.find(h=>h.id===id)).concat(heroes.filter(h=>!order.includes(h.id)))
        const g=new Match(pool[0],{},null,pool),enemy=g.heroes.find(u=>u.hero.id===153)
        Object.assign(g.player,{x:50,y:50})
        Object.assign(enemy,{x:59,y:50})
        beginRecording(g)
        for(let i=1;i<=180;i++){
          g.time=i/30
          if(i===30)enemy.hiddenUntil=31
          if(i===48)enemy.x=58
          if(i===60)enemy.x=55
          if(i===90)enemy.x=52
          if(i===120)enemy.revealed=4.5
          if(i===150)g.reveal(enemy)
          captureFrame(g)
        }
        g.winner=0
        recordMatch(g)
      })
      await p.waitForTimeout(250)
      await p.reload()
      await p.tap('#history')
      await p.tap('.matchRow')
      await p.tap('[data-panel="5"]')
      const slider=p.locator('.trackTools input')
      const seek=t=>slider.evaluate((el,t)=>{
        window.calls=[]
        el.value=t
        el.dispatchEvent(new Event('input'))
        return calls
      },t)
      await seek(2.5)
      await p.tap('.trackView')
      await p.waitForSelector('.trackView[aria-pressed=true]')
      await p.waitForFunction(()=>calls.includes(29)&&calls.includes('base'))
      for(const [time,row,flash] of [[3.5,20],[3.04,20,true],[4.1],[4.51,20,true],[5.1],[1.62,38],[1.5,40],[2.5,29],[.8]]){
        const expected=row?['base',row]:[]
        if(flash&&!flat)expected.push('outline')
        assert.deepEqual(await seek(time),expected,'seek '+time)
        if(time===3.04&&process.env.BOW_CAPTURE)
          await p.screenshot({path:process.env.BOW_CAPTURE+'replay-shadow'+Number(flat)+'.jpg'})
      }
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
