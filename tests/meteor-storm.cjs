const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch,canvas,reduced] of [
      [1280,720,false,false,false],[740,320,true,false,false],
      [390,844,true,true,false],[320,568,true,true,true]
    ]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:reduced?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(!r.ok())errors.push(r.url())})
      p.setDefaultTimeout(11000)
      const press=s=>touch?p.tap(s):p.click(s)
      const capture=async label=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/meteor-'+label+width+'.jpg'})
      }
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      for(const file of ['field','client'])await p.route('**/'+file+'.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text())
          .replace('let t=(now-played)/1000','let t=window.previewTime??(now-played)/1000')
          .replace('renderer.render(scene,camera)','window.previewModel=model;renderer.render(scene,camera)')
          .replace('if(renderer||ending==null)skills.draw(hidden,visible,models,reduced.matches,aspect)',`
            skills.draw(hidden,visible,models,reduced.matches,aspect)
            window.battleScene=skillScene
            window.drawn=game.time
            window.readyStorm=fx.qiao?.meteor`)
        await route.fulfill({response,body:file==='field'?body.replace('window.previewModel=model;',''):body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Xiao Qiao")')
      await p.waitForFunction(()=>window.previewModel?.showSkill)
      await p.evaluate(()=>window.previewTime=.15)
      await press('.skills button[title="Meteor Storm"]')
      if(!reduced){
        await p.waitForFunction(()=>previewModel.getObjectByName('tuowei_piaodai (1)')?.visible)
        await capture('preview')
        await p.evaluate(()=>window.previewTime=.4)
        await p.waitForFunction(()=>previewModel.getObjectByName('dimian_baozhaguang_dimian02')?.visible)
      }
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          const [me,,,,,target]=this.heroes
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          this.time=20
          Object.assign(me,{x:50,y:50,level:4,ranks:[2,1,1]})
          Object.assign(target,{x:55,y:50,hp:10000,max:10000})
          window.step=n=>{while(n--)tick.call(this,1/30)}
          window.star=name=>battleScene.children.find(m=>m.name===name&&m.visible)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.readyStorm&&window.game)
      await p.evaluate(()=>{
        window.orbitPetals=0
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
          if(image.src?.endsWith('/assets/petals.png')&&args[2]===32)window.orbitPetals++
          return draw.call(this,image,...args)
        }
        game.cast(game.player,2)
        step(7)
      })
      await p.waitForFunction(()=>drawn===game.time)
      if(!reduced){
        await p.waitForFunction(()=>!!star('tuowei_piaodai (1)'))
        await p.waitForFunction(()=>orbitPetals>=16)
        await capture('flight')
        const result=await p.evaluate(()=>{
          const m=star('tuowei_piaodai (1)')
          return [m.position.x,m.position.z,m.position.y,m.scale.y]
        })
        assert.deepEqual(result.slice(0,2),[55,50])
        assert.ok(result[2]>4&&result[2]<7&&result[3]>5)
        await p.evaluate(()=>{game.heroes[5].x=56;step(1)})
        await p.waitForFunction(()=>star('tuowei_piaodai (1)')?.position.x===56)
        await p.evaluate(()=>{
          const previous=game.concealed.bind(game)
          game.concealed=(u,team)=>u===game.heroes[5]||previous(u,team)
          window.restore=()=>game.concealed=previous
        })
        await p.waitForFunction(()=>!star('tuowei_piaodai (1)'))
        await p.evaluate(()=>{restore();step(5)})
        await p.waitForFunction(()=>star('dimian_baozhaguang_dimian02')?.position.x===56)
        await capture('impact')
      }else{
        assert.ok(await p.evaluate(()=>!star('tuowei_piaodai (1)')&&!star('liuxing_guang')))
        assert.equal(await p.evaluate(()=>orbitPetals),0)
        assert.equal(await p.evaluate(()=>star('huazhen_xjj_02_1').rotation.y),0)
        await p.evaluate(()=>step(7))
        await p.waitForFunction(()=>!!star('dishang_guang'))
        assert.ok(await p.evaluate(()=>!star('dimian_baozhaguang_dimian02')))
      }
      await p.evaluate(()=>step(210))
      await p.waitForFunction(()=>drawn===game.time)
      assert.ok(await p.evaluate(()=>['tuowei_piaodai (1)','liuxing_guang','dishang_guang','dimian_baozhaguang_dimian02'].every(k=>!star(k))))
      // The flower opens before the hit. A hostile telegraph has a red
      // border which survives the first contact, even in reduced motion.
      assert.ok(await p.evaluate(()=>game.cast(game.player,1,{x:1,y:0,distance:4})))
      const state=async n=>{
        await p.evaluate(n=>step(n),n)
        await p.waitForFunction(()=>drawn===game.time)
        return p.evaluate(()=>['yuanhuan_a_0009_1','xuanzeyuanhuan_van_004_01','dishang_fazhen',
          'other_bo_33','dishang_huaban'].map(key=>!!star(key)))
      }
      assert.deepEqual(await state(10),[true,false,false,false,!reduced])
      await capture('wind')
      // Use the same world point to compare opposing team colors.
      await p.evaluate(()=>game.fx.find(f=>f.kind==='whirlwind').team=1-game.player.team)
      assert.deepEqual(await state(5),[true,true,true,false,!reduced])
      await capture('warning')
      assert.deepEqual(await state(8),[false,true,true,true,!reduced])
      await capture('lift')
      assert.deepEqual(await state(30),[false,false,true,false,false])
      assert.deepEqual(await state(20),[false,false,false,false,false])
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL',reduced?'reduced':'normal','Meteor Storm and Honeysweet Breeze passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
