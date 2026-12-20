const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[320,568],[740,320]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:width<1000})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {scoreboard}=await import('./match-ui.js')
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const dialog=document.createElement('dialog')
        document.body.appendChild(dialog)
        const game=new Match(heroes[0])
        window.openReport=type=>{
          game.winner=type==='live'?null:0
          scoreboard(dialog,game,{reveal:type==='results',back:type==='history'?()=>{}:null})
          const root=dialog.querySelector('.results')
          const all=root.getAnimations({subtree:true})
          for(const a of all)a.pause()
          window.seek=f=>{for(const a of all)a.currentTime=f*1000/60}
          return all.length
        }
      })
      const open=type=>p.evaluate(t=>openReport(t),type)
      assert.equal(await open('live'),0)
      assert.equal(await open('skip'),0)
      for(const type of ['results','history']){
        assert.equal(await open(type),27)
        const report=await p.evaluate(frame=>{
          seek(frame)
          const op=s=>[...document.querySelectorAll(s)].map(el=>Number(getComputedStyle(el).opacity))
          const header=document.querySelector('.results>header')
          const badge=document.querySelector('.board .mvp')
          return {rows:op('.board [data-player]'),title:getComputedStyle(header).opacity,
            size:new DOMMatrix(getComputedStyle(badge).transform).a}
        },type==='results'?28:22)
        assert.deepEqual(report.rows.slice(0,5),report.rows.slice(5))
        assert.ok(report.rows[0]>report.rows[1]&&report.rows[1]>report.rows[2]&&report.rows[4]===0)
        assert.ok(Number(report.title)>.9)
        if(type==='results')assert.ok(Math.abs(report.size-.5)<.02)
        else assert.equal(report.size,1)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/report-'+type+width+'.jpg'})
        if(width<1000)await p.tap('[data-panel="1"]')
        else await p.keyboard.press('2')
        assert.ok(await p.isVisible('.metric-tabs'))
        assert.equal(await p.evaluate(()=>document.querySelector('.results').getAnimations({subtree:true}).length),0)
      }
      await p.emulateMedia({reducedMotion:'reduce'})
      assert.equal(await open('results'),0)
      assert.equal(await open('history'),0)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,'paired reveals, MVP, immediate input, live and reduced motion passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
