const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      const choose=()=>hasTouch?press('#lanePick'):p.keyboard.press('l')
      await choose()
      await press('[data-position="mid"]')
      await press('.lanePicker header button')
      assert.match(await p.textContent('#lanePick'),/Clash Lane/)
      await choose()
      await press('[data-position="jungle"]')
      await p.waitForFunction(()=>[...document.querySelectorAll('.lanePicker img')].every(i=>i.naturalWidth>0))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/lanes'+width+'.jpg'})
      assert.ok(await p.evaluate(()=>{
        const d=document.querySelector('dialog')
        return d.scrollWidth<=d.clientWidth+1&&d.scrollHeight<=d.clientHeight+1
      }))
      assert.match(await p.textContent('.laneSpell'),/Smite/)
      const lineup=await p.locator('.laneTeam img').evaluateAll(imgs=>imgs.map(img=>img.src))
      await press('#applyLane')
      assert.match(await p.textContent('#commonPick'),/Smite/)
      assert.match(await p.textContent('#lanePick'),/Jungle/)
      assert.deepEqual(await p.locator('.ally img').evaluateAll(imgs=>imgs.map(img=>img.src)),lineup)
      await p.evaluate(async()=>{
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
          if(this.canvas.id==='mini'&&img.src?.endsWith('branch-jungle.png'))window.marked=true
          return draw.call(this,img,...args)
        }
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await p.waitForFunction(()=>window.game&&window.marked)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/guide'+width+'.jpg'})
      assert.equal(await p.evaluate(()=>game.player.hero.lane),'Jungle')
      assert.equal(await p.evaluate(()=>game.player.common),'smite')
      assert.deepEqual(await p.evaluate(()=>game.heroes.slice(0,5).map(u=>u.hero.id)),lineup.map(src=>Number(src.split('/').pop().split('.')[0])))
      await press('#score')
      await p.waitForSelector('.board .you .laneBadge')
      assert.equal(await p.getAttribute('.board .you .laneBadge','aria-label'),'Jungle')
      assert.equal(await p.locator('.board .laneBadge').count(),10)
      assert.deepEqual(errors,[])
      console.log(width,'lane preview, cancel, team, Smite and match OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
