const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,touch,reduced,flat] of [[1280,720,false],[844,390,true],[390,844,true,true],[568,320,true,false,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:reduced?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      await p.route('**/heroes.js',async route=>{
        const response=await route.fetch()
        // Put Ying in the allied jungle and Gao in the opposing jungle.
        const body=(await response.text()).replace('  return pool\n}',`
          const order=[538,153]
          return order.map(id=>pool.find(h=>h.id===id)).concat(pool.filter(h=>!order.includes(h.id)))
        }`)
        await route.fulfill({response,body})
      })
      await p.addInitScript(flat=>{
        if(flat){
          const ctx=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.includes('webgl')?null:ctx.call(this,type,...args)
          }
        }
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        proto.drawImage=function(image,...args){
          if(image.src?.includes('/shadow-warning-'))image.dataset.layer=image.src.split('shadow-warning-')[1].split('.')[0]
          if(image.dataset?.layer){
            if(this.canvas.id==='overlay'){
              if(image.dataset.layer==='fill')window.fill=args
              if(image.dataset.layer==='outline')window.outlined=true
            }else this.canvas.dataset.layer=image.dataset.layer
          }
          return draw.call(this,image,...args)
        }
      },flat)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const press=s=>touch?p.tap(s):p.click(s)
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=2
          Object.assign(this.player,{x:50,y:50})
          window.enemy=this.heroes.find(h=>h.hero.id===153&&h.team===1)
          Object.assign(enemy,{x:59,y:50,hiddenUntil:32})
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.fill&&document.querySelector('#buffs .danger')?.textContent==='Shadow nearby')
      assert.equal(await p.evaluate(()=>fill[1]),37)
      for(const [d,row,label] of [[5,26,'Shadow close'],[2,14,'Shadow very close']]){
        await p.evaluate(d=>{window.outlined=false;window.fill=null;enemy.x=50+d;game.time+=.3},d)
        await p.waitForFunction(label=>window.fill&&document.querySelector('#buffs .danger')?.textContent===label,label)
        const [crop,flash,hidden,lock]=await p.evaluate(()=>[fill[1],outlined,game.concealed(enemy,0),game.lockable(enemy)])
        assert.equal(crop,row)
        assert.equal(flash,!reduced)
        assert.ok(hidden&&!lock)
        assert.ok(await p.evaluate(()=>{
          const text=document.querySelector('#status').getBoundingClientRect()
          const [,,,,x,y,w,h]=fill
          return x>=0&&y>=0&&x+w<=innerWidth&&y+h<=innerHeight&&
            (text.bottom<=y||text.top>=y+h||text.left>=x+w||text.right<=x)
        }),'HUD covers Shadow warning at '+width)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/stealth-'+width+'-'+d+'.jpg'})
        await p.evaluate(()=>{window.outlined=false;window.fill=null;game.time+=.11})
        await p.waitForFunction(()=>window.fill)
        assert.equal(await p.evaluate(()=>outlined),false)
      }
      await p.evaluate(()=>{window.fill=null;enemy.revealed=game.time+2})
      await p.waitForFunction(()=>!document.querySelector('#buffs .danger'))
      assert.deepEqual(await p.evaluate(()=>[fill,game.concealed(enemy,0)]),[null,false])
      assert.deepEqual(errors,[])
      console.log(width,height,'Gao proximity, concealment, outline and reveal OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
