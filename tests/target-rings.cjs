const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {styles}=require('../web/assets/target-rings.json')
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(7500)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await require('./watch-actor.cjs')(p)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Hou Yi")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.controls){
            this.input.focus=null
            this.playerActions(1/30)
            return
          }
          if(window.game)return
          window.game=this
          this.time=300
          const tower=this.defenses.find(d=>d.team&&d.tier===3&&d.lane===1)
          const creep=Object.assign(this.add(1,'minion',{x:52,y:50},500,10,2),{skin:'warrior1'})
          window.targets={Tower:tower,Character:this.heroes[5],Minion:creep,ShuiJing:this.bases[1],
            Boss:this.bosses[0],Buff:this.camps[0],Orchin:this.camps.find(c=>c.wild)}
          window.rings=()=>world.children.filter(m=>m.visible&&m.name.startsWith('Target '))
          window.choose=(style,mode)=>{
            const target=targets[style]
            target.hp=target.max
            Object.assign(this.player,{x:target.x-4,y:target.y+2})
            this.input.order={target,life:target.life}
            this.input.precision=mode==='precise'?{target,x:4,y:-2}:null
          }
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      for(const style of Object.keys(styles))for(const mode of ['normal','precise']){
        await p.evaluate(([style,mode])=>choose(style,mode),[style,mode])
        await p.waitForFunction(name=>rings().length===1&&rings()[0].name===name,'Target '+mode+' '+style)
        const [scale,src]=await p.evaluate(()=>[rings()[0].scale.x,rings()[0].material.map.image.src])
        assert.equal(scale,styles[style][mode].scale[0]*2)
        assert.ok(src.endsWith('target-'+mode+'.png'))
        if(process.env.CAPTURE&&style==='Tower')await p.screenshot({path:'.work/target-'+mode+width+'.jpg'})
      }
      await p.evaluate(()=>{game.input.camera=targets.Orchin;Object.assign(game.player,game.player.spawn)})
      await p.waitForFunction(()=>!rings().length)
      assert.equal(await p.evaluate(()=>world.children.filter(m=>m.name.startsWith('Target ')).length),2)
      await p.evaluate(()=>{
        const tower=targets.Tower
        Object.assign(game.input,{precision:null,order:null,camera:null})
        Object.assign(game.player,{x:tower.x-6,y:tower.y+1})
        Object.assign(targets.Character,{x:tower.x-10,y:tower.y+6})
        Object.assign(targets.Minion,{x:tower.x-9,y:tower.y-4})
        window.controls=true
      })
      await press('#portraits button:visible')
      await p.waitForFunction(()=>game.lockedHero()===targets.Character)
      for(const [style,button,key] of [['Minion','#lastHit','z'],['Tower','#attackTower','c']]){
        if(hasTouch)await press(button)
        else await p.keyboard.press(key)
        await p.waitForFunction(style=>game.player.lastStrike?.target===targets[style]&&
          rings().length===2&&rings().some(m=>m.name==='Target precise Character')&&
          rings().some(m=>m.name==='Target normal '+style),style)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/dual-'+style+width+'.jpg'})
        await p.evaluate(()=>game.time+=2)
        await p.waitForFunction(()=>rings().length===1&&rings()[0].name==='Target precise Character')
      }
      assert.equal(await p.evaluate(()=>world.children.filter(m=>m.name.startsWith('Target ')).length),2)
      assert.deepEqual(errors,[])
      console.log(width,height,'all 14 styles, simultaneous lock and attack, pooling and fog OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
