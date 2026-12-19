const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,team,reduced] of [[1280,720,1],[844,390,0],[390,844,1],[320,568,0,true]]){
      const touch=width!==1280
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:reduced?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      const press=sel=>touch?p.tap(sel):p.click(sel)
      for(const key of ['battle','field'])await p.route('**/'+key+'.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text())
          .replace('const age=(now-endingAt)/1000','const age=window.phase??0')
          .replace('    poseActors(t,visible)',`    poseActors(t,visible)
            window.models=models;window.crystal=props['crystal'+(1-game.winner)]
            window.rendered=ending;window.blast=scene.getObjectByName('jidibaozha')`)
        await route.fulfill({response,body})
      })
      await p.addInitScript(()=>{
        const proto=AudioBufferSourceNode.prototype,play=proto.start
        proto.start=function(...args){
          if(args[1]>=4.05)window.breakOffset=args[1]
          return play.apply(this,args)
        }
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const quality=touch?reduced?'eco':'standard':'high'
      await press('#settings')
      await p.selectOption('[name=quality]',quality)
      await press('.settings .gold')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          window.game=this
          this.bot=this.defend=()=>{}
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.models&&window.game?.time>.1)
      await p.evaluate(team=>{
        window.attacker=game.heroes.find(u=>u.team!==team)
        window.tower=game.defenses.find(d=>d.team===team&&d.lane===1&&d.tier===3)
        game.input.camera={x:tower.x,y:tower.y}
      },team)
      await p.waitForFunction(()=>models.get(tower)?.visible)
      assert.deepEqual(await p.evaluate(()=>models.get(tower).children.map(m=>{
        const image=m.material.map.image
        return [m.visible,new URL(image.src).pathname,image.naturalWidth]
      })),[[true,'/assets/tower'+team+'.png',256],quality==='high'?[false,'/assets/ruin-hd.png',512]:[false,'/assets/ruin.png',256]])
      if(process.env.CAPTURE)await p.screenshot({path:'.work/tower'+width+'.jpg'})
      await p.evaluate(()=>game.hurt(attacker,tower,1e6))
      await p.waitForFunction(()=>!models.get(tower).children[0].visible&&models.get(tower).children[1].visible)
      assert.equal(await p.evaluate(()=>game.canFocus(tower)),false)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/ruin'+width+'.jpg'})
      await p.evaluate(team=>{
        for(const d of game.defenses.filter(d=>d.team===team&&d.lane===1).reverse())game.hurt(attacker,d,1e6)
        game.hurt(attacker,game.bases[team],1e6)
      },team)
      if(!reduced){
        await p.waitForSelector('#skipEnding')
        await p.waitForFunction(()=>window.breakOffset>=4.05&&window.breakOffset<6.7)
        const at=await p.evaluate(()=>game.time)
        assert.equal(await p.evaluate(()=>crystal.name),'crystal'+team)
        for(const phase of [.72,1.02,1.32,1.5,2.32]){
          await p.evaluate(t=>window.phase=t,phase)
          await p.waitForFunction(t=>rendered===t&&crystal.visible,phase)
          const snapshot=await p.evaluate(()=>{
            const parts=blast.children.filter(m=>m.visible)
            const active=name=>parts.find(m=>m.name===name)
            const texture=name=>active(name)?.material.map.image.src.split('/').pop()
            return {
              visible:blast.visible,position:blast.position.toArray(),x:crystal.position.x,z:crystal.position.z,
              pieces:parts.filter(m=>m.name==='Suipian_a_0002').length,
              ring:texture('raylang_plane_x3'),beam:texture('huozhu_van_02b'),
              size:active('raylang_jidi_m28')?.scale.x,
              color:active('raylang_jidi_m28')?.material.color.toArray(),
              flash:!!active('glow_CPdr_lqy_004')
            }
          })
          assert.ok(snapshot.visible)
          assert.deepEqual(snapshot.position,[snapshot.x,0,snapshot.z])
          assert.equal(snapshot.beam,phase<1.15?'crystal-beam'+team+'.png':undefined)
          assert.equal(snapshot.flash,phase<1.55)
          assert.equal(snapshot.pieces,phase<.95?0:4)
          assert.equal(snapshot.ring,phase<.95?undefined:'crystal-ring'+team+'.png')
          if(phase===1.32){
            assert.ok(snapshot.size>137&&snapshot.size<143)
            const [r,,b]=snapshot.color
            assert.ok(team?r>b:b>r)
          }
          if(phase<=1.32)assert.equal(await p.isVisible('#endBanner'),false)
          else{
            await p.waitForSelector('#endBanner:not([hidden])')
            const images=p.locator('#endBanner img')
            assert.deepEqual(await images.evaluateAll(list=>list.map(img=>img.naturalWidth)),[512,512,256])
            const title=images.last()
            assert.equal(await title.getAttribute('alt'),team?'Victory':'Defeat')
            const opacity=await title.evaluate(img=>Number(img.style.opacity))
            if(phase===1.5)assert.ok(opacity>0&&opacity<1)
            else assert.equal(opacity,1)
            const box=await title.boundingBox()
            assert.ok(Math.abs(box.x+box.width/2-width/2)<.02*width)
            assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height)
          }
          if(process.env.CAPTURE)await p.screenshot({path:'.work/end'+width+'-'+phase+'.jpg'})
        }
        assert.equal(await p.evaluate(()=>game.time),at)
        if(touch)await press('#skipEnding')
        else await p.keyboard.press('Escape')
      }
      await p.waitForSelector('#lobby')
      assert.equal(await p.locator('#endBanner').count(),0)
      assert.equal(await p.locator('#skipEnding').count(),0)
      if(reduced)assert.equal(await p.evaluate(()=>window.breakOffset),undefined)
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('hok.history.v1')).length),1)
      assert.deepEqual(errors,[])
      console.log(width,height,'Tower ruin, crystal and results OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
