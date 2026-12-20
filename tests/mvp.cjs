const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch,flat,reduced] of [
      [1280,720,false,false,false],[740,320,true,false,false],
      [320,568,true,true,true],[390,844,true,true,false],[1024,768,false,false,true]
    ]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:reduced?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(11500)
      const press=s=>touch?p.tap(s):p.click(s)
      const capture=async label=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/mvp-'+label+width+'.jpg',quality:92})
      }
      if(flat)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(kind,...args){
          return kind.startsWith('webgl')?null:get.call(this,kind,...args)
        }
      })
      const missing=width===390
      if(missing){
        await p.route('**/assets/mvp-crest.json',r=>r.abort(),{times:1})
        await p.route('**/assets/169.json',r=>r.abort(),{times:1})
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const {showMvp}=await import('./mvp.js')
        const game=new Match(heroes.find(h=>h.id===169))
        game.winner=0
        game.score=[23,15]
        const ally=game.player,enemy=game.heroes[5]
        Object.assign(ally,{kills:11,assists:8,deaths:2,damage:85700,gold:15646})
        Object.assign(game.heroes[1],{damage:65744})
        Object.assign(enemy,{kills:8,assists:7,deaths:3,damage:43000,gold:9318})
        enemy.hero=heroes.find(h=>h.id===537)
        window.preview=id=>{
          ally.hero=heroes.find(h=>h.id===id)
          showMvp(game,0)
        }
        window.allHeroes=heroes.map(h=>h.id)
        preview(169)
      })
      const ready=()=>p.waitForFunction(()=>document.querySelector('.mvpScene canvas')&&document.querySelector('.mvpCrest canvas'))
      if(missing){
        await p.waitForFunction(()=>['.mvpScene img','.mvpCrest img'].every(s=>document.querySelector(s)?.naturalWidth))
        await press('.mvpNext')
        await p.evaluate(()=>preview(169))
      }
      const fits=async()=>assert.ok(await p.evaluate(()=>{
        const view=document.querySelector('.mvpView')
        const footer=view.querySelector('footer').getBoundingClientRect()
        const blocks=[...view.querySelectorAll('footer,button,h2,dl,.mvpKda,.mvpCrest')].map(el=>el.getBoundingClientRect())
        return blocks.every(b=>b.left>=0&&b.right<=innerWidth+1&&b.top>=0&&b.bottom<=innerHeight+1)
          &&view.querySelector('dl').getBoundingClientRect().bottom<=footer.top+1
          &&view.querySelector('h2').scrollWidth<=view.querySelector('h2').clientWidth+1
      }),'MVP and controls fit '+width)
      await ready()
      await p.waitForTimeout(reduced?20:1430)
      await capture('first')
      await fits()
      assert.equal(await p.textContent('.mvpIdentity h2'),'Hou Yi')
      assert.match(await p.innerText('.mvpSummary'),/82.6%/)
      const crest=()=>p.evaluate(()=>document.querySelector('.mvpCrest canvas').toDataURL())
      const before=await crest()
      await p.waitForTimeout(210)
      assert.equal(before===await crest(),reduced)
      if(touch)await press('.swapMvp')
      else await p.keyboard.press('ArrowRight')
      await ready()
      await p.waitForTimeout(reduced?10:1070)
      await capture('second')
      assert.equal(await p.textContent('.mvpIdentity h2'),'Devara')
      await fits()
      if(touch){
        await p.setViewportSize({width:height,height:width})
        await p.waitForTimeout(120)
        await fits()
        const resized=await p.evaluate(()=>{
          const canvas=document.querySelector('.mvpScene canvas')
          return Math.abs(canvas.width/canvas.height-canvas.clientWidth/canvas.clientHeight)<.02
        })
        assert.ok(resized,'MVP camera resized on rotation')
        await p.setViewportSize({width,height})
      }
      if(touch)await press('.mvpNext')
      else await p.keyboard.press('Escape')
      assert.equal(await p.locator('.mvpView').count(),0)
      if(width===320||width===1280){
        for(const id of await p.evaluate(()=>allHeroes)){
          await p.evaluate(id=>preview(id),id)
          await ready()
          await fits()
          if(process.env.CAPTURE&&width===320)await capture('hero'+id+'-')
          await press('.mvpNext')
        }
      }
      assert.deepEqual(errors,[])
      console.log(width,flat?'Canvas':'WebGL',reduced?'still':'animated','switching, fit and close passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
