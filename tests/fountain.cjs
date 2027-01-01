const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch,quality] of [[1280,720,false,'high'],[740,320,true,'eco'],[320,568,true,'standard'],[844,390,true,null]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      await p.addInitScript(quality=>localStorage.setItem('hok.preferences',JSON.stringify({quality})),quality||'standard')
      await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',`
          flat.actors.paint(ctx,models,screen,s,t)
          window.drawn=new Set(flat.actors.drawn)`)
        await route.fulfill({response,body})
      })
      if(!quality){
        for(const file of ['terrain/battlefield.webp','166-stun.json','base0.bin','base1.bin'])
          await p.route('**/assets/'+file,r=>r.abort())
      }
      const downloaded=[]
      p.on('response',r=>{if(r.url().includes('/terrain/'))downloaded.push(r.url().split('/').pop())})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const {platforms}=await import('./assets/terrain/platforms.js')
        const canvas=CanvasRenderingContext2D.prototype
        const {drawImage,fillText}=canvas
        window.visibleArt=new Set()
        window.warnings=new Set()
        canvas.drawImage=function(img,x,y,...args){
          if(img.src){
            const corner=platforms.some(b=>img.src.endsWith('/'+b.key+'.webp'))
            if(this.canvas.id==='overlay'&&img.src.includes('/terrain/battlefield')){
              const [w,h]=args
              if(x<=0&&y<=0&&x+w>innerWidth&&y+h>innerHeight)visibleArt.add('platform')
            }
            const [w,h]=args
            const center=this.getTransform().transformPoint({x:x+w/2,y:y+h/2})
            if(center.x>0&&center.x<this.canvas.width&&center.y>0&&center.y<this.canvas.height)
              visibleArt.add(corner?'platform':img.src.split('/').pop())
          }
          return drawImage.call(this,img,x,y,...args)
        }
        canvas.fillText=function(text,...args){
          if(String(text).includes('ountain'))warnings.add(text)
          return fillText.call(this,text,...args)
        }
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          this.time=2
          window.step=n=>{for(let i=0;i<n;i++)tick.call(game,1/60)}
        }
      })
      const failures=quality?[]:['166-stun.json','base0.bin'].map(file=>
        p.waitForEvent('requestfailed',r=>r.url().endsWith('/'+file)))
      await Promise.all([press('.confirm button'),...failures])
      if(!quality)await p.evaluate(()=>visibleArt.clear())
      await p.waitForFunction(quality=>window.game&&window.drawn&&visibleArt.has('platform')&&
        (quality?drawn.has(game.bases[0]):visibleArt.has('notify-crystal-blue.png')),quality)
      if(!quality)await p.waitForFunction(()=>drawn.has(game.player)||visibleArt.has('166.png'))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/fountain-blue-'+width+'.jpg'})
      await p.evaluate(()=>{
        visibleArt.clear()
        Object.assign(game.player,{x:94,y:6})
      })
      await p.waitForFunction(()=>warnings.has('Enemy fountain')&&
        (drawn.has(game.bases[1])||visibleArt.has('notify-crystal-red.png')))
      await p.evaluate(()=>{
        visibleArt.clear()
        Object.assign(game.player,game.heroes[5].spawn)
        step(3)
      })
      await p.waitForFunction(()=>warnings.has('Fountain shot incoming')&&visibleArt.has('platform'))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/fountain-red-'+width+'.jpg'})
      assert.equal(await p.evaluate(()=>{
        const guard=game.springs[1],v=game.player
        const ticks=Math.ceil(Math.hypot(guard.x-v.x,guard.y-v.y)*60/12-1e-8)
        step(ticks-3)
        if(!v.hp)throw Error('Fountain hit before the expected flight ended')
        step(1)
        return game.lastRecap.hits.at(-1).source
      }),'Fountain')
      if(quality)assert.deepEqual(downloaded.filter(f=>/\.(webp|bin)$/.test(f)).sort(),
        quality==='eco'?['battlefield-low.webp']:['battlefield.webp','heights.bin'])
      else assert.ok(downloaded.includes('ground.webp'))
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,height,'Canvas platforms, crystals, danger zone and incoming fire OK')
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
