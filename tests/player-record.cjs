const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[320,568],[568,320],[390,844],[740,320],[960,540]]){
      const touch=width!==1280,reduced=width===320||width===740
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
        reducedMotion:reduced?'reduce':'no-preference'})
      p.setDefaultTimeout(9500)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?p.tap(s):p.click(s)
      const open=()=>touch?press('.recordOpen'):p.keyboard.press('i')
      const close=()=>touch?press('.recordClose'):p.keyboard.press('Escape')
      const check=async state=>{
        await p.waitForSelector('dialog[open] .playerRecord')
        await p.evaluate(async()=>{
          const d=document.querySelector('dialog')
          await Promise.all([...d.querySelectorAll('img')].map(i=>i.decode()))
          await Promise.all(d.getAnimations().map(a=>a.finished))
        })
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+state+width+'.jpg'})
        const bad=await p.evaluate(()=>[...document.querySelectorAll('dialog,.playerRecord,.recordData,.recordProfile,.playerRecord button,.recordLane,.recordSummary,.recordBest,#recordView')]
          .filter(b=>b.clientWidth+1<b.scrollWidth||b.clientHeight+1<b.scrollHeight||
            b.getBoundingClientRect().right>innerWidth+1||b.getBoundingClientRect().bottom>innerHeight+1)
          .map(b=>[b.id||b.className,b.clientWidth,b.scrollWidth,b.clientHeight,b.scrollHeight]))
        assert.deepEqual(bad,[],JSON.stringify({width,state,bad}))
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const {snapshot}=await import('./history.js')
        const now=new Date().getFullYear()
        const data=[166,142,166,167,169,166].map((id,i)=>{
          const g=new Match(heroes.find(h=>h.id===id))
          g.time=300
          g.winner=i===2?1:0
          g.player.kills=i+1
          g.player.assists=9-i
          g.player.damage=18679+i
          if(i===2)g.heroes[1].kills=24
          const entry=snapshot(g,new Date(now-(i>4?1:0),0,6-i).getTime())
          if(i===2)entry.heroes[0].lane='Roaming'
          return entry
        })
        localStorage.setItem('hok.history.v1',JSON.stringify(data))
        window.recordFrames=[]
        const animate=Element.prototype.animate
        Element.prototype.animate=function(frames,...args){
          if(this.tagName==='DIALOG'&&this.querySelector('.playerRecord'))window.recordFrames.push(frames.length)
          return animate.call(this,frames,...args)
        }
      })
      await press('#play')
      await open()
      await check('record')
      assert.deepEqual(await p.evaluate(()=>recordFrames),reduced?[]:[22])
      const stats=()=>p.locator('.recordSummary b').allTextContents()
      assert.deepEqual(await stats(),['3','67%','2'])
      assert.deepEqual(await p.locator('.playerRecord tbody tr:first-child td').allTextContents(),['1','2'])
      if(touch)await press('#recordTab1')
      else await p.keyboard.press('ArrowRight')
      await check('best')
      assert.match(await p.innerText('.recordBest'),/6 \/ 0 \/ 4/)
      if(touch)await press('#recordTab2')
      else await p.keyboard.press('ArrowRight')
      assert.deepEqual(await stats(),['2','50%','1'])
      await check('year')
      if(touch)await press('.recordLane button')
      else await p.keyboard.press('l')
      await p.waitForSelector('.lanePicker')
      await p.keyboard.press('2')
      await press('#applyLane')
      await open()
      assert.match(await p.innerText('.recordLane'),/Jungle/)
      await close()
      await press('.roster button:has-text("Gao Changgong")')
      await open()
      assert.match(await p.textContent('.recordProfile h2'),/Gao Changgong/)
      await press('#recordTab1')
      await check('empty')
      assert.match(await p.textContent('.recordEmpty'),/No saved matches/)
      await close()
      await press('.draft .back')
      await press('#heroes')
      await open()
      await p.waitForSelector('dialog[open] .playerRecord')
      assert.equal(await p.locator('.recordLane button').count(),0)
      await close()
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,'record, highlights, year, lane changes and hero library passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
