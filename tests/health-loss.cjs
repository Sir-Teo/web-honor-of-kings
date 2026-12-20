const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(8000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('    poseActors(t,visible)',`
          poseActors(t,visible)
          window.victim=models.get(game.heroes[5])
        `)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const atlas=await (await fetch('./assets/bars.json')).json()
        const keys=['Battle_bgHp_Value2','Battle_redHp_deductionHigh','Battle_greenHp_deduction','Battle_bgHp_Select2','Battle_redHp_deduction']
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        proto.drawImage=function(img,...args){
          if(img.src?.endsWith('/bars.png')){
            for(const key of keys)if(atlas[key].every((n,i)=>args[i]===n))window.sprites[key]=args[6]
          }
          return draw.call(this,img,...args)
        }
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=40
          this.settings.numbers=false
          window.sprites={}
          const a=this.player,b=this.heroes[5]
          Object.assign(a,{x:50,y:50,shield:0})
          Object.assign(b,{x:54,y:50,shield:0})
          this.hurt(a,b,b.max*.32,false,true)
          this.hurt(b,a,a.max*.18,false,true)
          this.lockTarget(b)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.sprites?.Battle_bgHp_Select2&&sprites.Battle_redHp_deductionHigh&&sprites.Battle_greenHp_deduction)
      assert.deepEqual(await p.evaluate(()=>Array.from(victim.hurtColor.value)),[1,1,1,1.5])
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>victim.hurtColor.value[0]===0)
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.waitForFunction(()=>victim.hurtColor.value[0]===1)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/loss-'+width+'.jpg'})
      const high=await p.evaluate(()=>sprites.Battle_redHp_deductionHigh)
      await p.evaluate(()=>{game.time+=.4;window.sprites={}})
      await p.waitForFunction(()=>sprites.Battle_redHp_deduction)
      assert.equal(await p.evaluate(()=>victim.hurtColor.value[0]),0)
      assert.ok(Math.abs(await p.evaluate(()=>sprites.Battle_redHp_deduction)/high-.3)<.01)
      await p.evaluate(()=>{game.time+=.2;window.sprites={}})
      await p.waitForFunction(()=>sprites.Battle_bgHp_Select2)
      assert.deepEqual(await p.evaluate(()=>Object.keys(sprites).sort()),['Battle_bgHp_Select2','Battle_bgHp_Value2'])
      await p.evaluate(()=>{
        game.hurt(game.player,game.heroes[5],30,false,true)
        game.heroes[5].hiddenUntil=game.time+5
        game.heroes[5].revealed=0
        window.sprites={}
      })
      await p.waitForFunction(()=>!game.input.lock&&!victim.visible)
      assert.deepEqual(await p.evaluate(()=>Object.keys(sprites)),[])
      assert.deepEqual(errors,[])
      console.log(width,height,'post-shield damage sprites, decay and lock passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
