const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const proto=CanvasRenderingContext2D.prototype
        const {fillText,ellipse,drawImage}=proto
        proto.drawImage=function(img,...args){
          if(img.src?.endsWith('/defense-charge-red.png')&&window.impacted&&this.globalAlpha>.7){
            window.charged=true
            window.freeze=true
          }
          if(img.src?.endsWith('/defense-impact-red.png'))window.impacted=true
          return drawImage.call(this,img,...args)
        }
        proto.fillText=function(label,...args){
          if(label==='Tower shot incoming')window.incoming=true
          if(String(label).startsWith('Tower · Next'))window.warning=label
          return fillText.call(this,label,...args)
        }
        proto.ellipse=function(x,y,r,...args){
          if(window.track&&x>innerWidth+100&&x-r<innerWidth)window.edgeRing=true
          return ellipse.call(this,x,y,r,...args)
        }
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.wave=Infinity
            const d=this.defenses.find(x=>x.team&&x.tier===3&&x.lane===1)
            Object.assign(this.player,{x:d.x-6,y:d.y+6,hp:50000,max:50000})
            d.hp=d.max*.5
            this.bases[1].hp-=5000
          }
          if(!window.freeze)tick.call(this,dt)
          if(!window.launched&&this.shots.some(s=>s.v===this.player)){
            window.launched=true
            window.freeze=true
          }
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await p.waitForFunction(()=>game.defenses.some(d=>d.focus===game.player)&&game.shots.some(s=>s.v===game.player))
      await p.waitForFunction(()=>window.incoming&&window.warning)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/siege'+width+'.jpg'})
      await p.evaluate(()=>{
        const d=game.defenses.find(d=>d.focus===game.player)
        window.startX=game.player.x
        game.player.x=d.x-d.range-8
        window.incoming=window.warning=null
      })
      await p.waitForFunction(()=>window.incoming)
      assert.equal(await p.evaluate(()=>window.warning),null)
      await p.evaluate(()=>{game.player.x=window.startX;window.freeze=false})
      await p.waitForFunction(()=>window.warning&&window.charged&&window.impacted)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/charge'+width+'.jpg'})
      await p.evaluate(()=>{
        window.freeze=true
        window.d=game.defenses.find(d=>d.focus===game.player)
        const scale=innerWidth<innerHeight?Math.max(innerWidth/23,innerHeight/46):Math.max(innerWidth/45,innerHeight/27)
        Object.assign(game.player,{x:d.x-10.8,y:d.y})
        game.input.camera={x:d.x-(innerWidth/2+104)/scale,y:d.y}
        d.chain=4
        window.warning=null
        window.track=true
      })
      await p.waitForFunction(()=>window.edgeRing&&window.warning==='Tower · Next ×3.0')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/edgeSiege'+width+'.jpg'})
      await p.evaluate(()=>{
        d.stun=game.time+2
        window.warning=null
        window.edgeRing=false
      })
      await p.waitForFunction(()=>window.edgeRing)
      assert.equal(await p.evaluate(()=>window.warning),null)
      await p.evaluate(()=>{game.input.camera=null;window.freeze=false})
      await press('#score')
      await press('[data-panel="2"]')
      const table=p.locator('.structure-report')
      await table.scrollIntoViewIfNeeded()
      assert.match(await table.innerText(),/50% \/ 100% \/ 100%/)
      assert.match(await table.innerText(),/\+55 HP\/s/)
      assert.ok(await table.evaluate(e=>e.getBoundingClientRect().right<=innerWidth&&e.scrollWidth<=e.clientWidth+1))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/defenses'+width+'.jpg'})
      await press('#resume')
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Defenses passed',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
