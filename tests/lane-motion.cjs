const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height] of [[1280,720],[844,390],[320,568]]){
      const touch=width!==1280,p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'window.models=models;window.frameAt=game.time;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        window.step=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.wave=Infinity
          this.bot=this.defend=()=>{}
          Object.assign(this.player,{x:50,y:50})
          window.addSoldier=(skin,x,y)=>Object.assign(this.add(1,'minion',{x,y},500,60,3),{skin})
          window.cannon=addSoldier('cannon1',53,50)
          window.soldier=addSoldier('warrior1',51,48)
          window.unseen=addSoldier('archer1',95,6)
          window.dragon=Object.assign(addSoldier('tempest',46,52),{vanguard:true,spawnedAt:0})
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.models?.get(window.cannon)?.visible)
      const at=async(time,label)=>{
        await p.evaluate(t=>game.time=t,time)
        await p.waitForFunction(t=>frameAt===t,time)
        if(label&&process.env.CAPTURE)await p.screenshot({path:'.work/lane-'+label+width+'.jpg'})
      }
      await at(.35,'born')
      assert.equal(await p.evaluate(()=>models.get(dragon).last),'Born')
      await p.evaluate(()=>{
        game.attack(soldier,game.player)
        cannon.stun=1.5
      })
      await at(.7)
      assert.deepEqual(await p.evaluate(()=>[models.get(soldier).last,models.get(cannon).last]),['Atk1','Stun'])
      await at(1.6)
      await p.evaluate(()=>game.attack(soldier,game.player))
      await at(1.9,'attack')
      assert.equal(await p.evaluate(()=>models.get(soldier).last),'Atk2')
      await p.evaluate(()=>{
        window.original=models.get(cannon)
        window.balance=game.player.gold
        for(const m of [soldier,cannon,dragon,unseen])game.hurt(game.player,m,10000)
        step.call(game,.01)
      })
      await at(2.6,'dead')
      assert.ok(await p.evaluate(()=>!game.units.includes(cannon)&&!game.canFocus(cannon)&&
        game.player.gold>balance&&!models.has(unseen)&&!unseen.defeat.visible&&
        [soldier,cannon,dragon].every(m=>models.get(m)?.visible&&models.get(m).last==='Dead')))
      await at(3.5)
      assert.ok(await p.evaluate(()=>!models.has(soldier)&&models.has(cannon)))
      await at(5.5)
      assert.ok(await p.evaluate(()=>!models.has(cannon)&&!models.has(dragon)&&!original.visible))
      await p.evaluate(()=>window.nextCannon=addSoldier('cannon1',53,50))
      await at(6,'reuse')
      assert.ok(await p.evaluate(()=>models.get(nextCannon)===original&&original.visible&&
        original.last==='Idle'&&original.getObjectByName('Bone009').position.length()<.001))
      assert.deepEqual(errors,[])
      console.log(width,height,'Vanguard entrance, attacks, stun, defeat and cannon reuse OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
