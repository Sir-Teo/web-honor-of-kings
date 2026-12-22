const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const icon=require('../web/assets/bars.json').Battle_EnemyInGrass

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[390,844],[740,320]]){
      const touch=width<1000,p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(9000)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      const toggle='[name=visionRange]'
      assert.equal(await p.isChecked(toggle),false)
      await press(toggle)
      await press('.settings .gold')
      await press('#play')
      await p.evaluate(async icon=>{
        const {Match}=await import('./game.js')
        const {radius}=await import('./vision.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=90
          Object.assign(this.player,{x:43,y:43})
          Object.assign(this.heroes[5],{x:50,y:50})
        }
        const proto=CanvasRenderingContext2D.prototype,{drawImage,fillText}=proto
        window.fogAlpha={}
        proto.drawImage=function(img,...args){
          const id=this.canvas.dataset.layer==='ground'?'overlay':this.canvas.id
          if(window.game&&img instanceof HTMLCanvasElement&&img.dataset.layer==='fog'&&(id==='overlay'||id==='mini')){
            fogAlpha[id]=Math.round(this.globalAlpha*100)
            if(id==='overlay'){
              window.edge=false
              window.label=''
              const pad=(img.width-240)/2
              window.rim=img.getContext('2d').getImageData(pad+Math.round((game.player.x+radius(game.player)*.86)*2.4),pad+Math.round(game.player.y*2.4),1,1).data[3]
            }
          }
          if(img.src?.endsWith('/bars.png')&&icon.every((n,i)=>n===args[i]))window.edge=true
          return drawImage.call(this,img,...args)
        }
        proto.fillText=function(text,...args){
          if(text==='Hidden'||text==='Visible')window.label=text
          return fillText.call(this,text,...args)
        }
      },icon)
      await press('.confirm button')
      await p.waitForFunction(()=>window.label==='Hidden'&&!edge&&fogAlpha.overlay===59&&fogAlpha.mini===72)
      const sharp=await p.evaluate(()=>rim)
      await p.evaluate(()=>game.player.x=44.25)
      await p.waitForFunction(()=>edge&&label==='Hidden')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/brush-edge'+width+'.jpg'})
      await p.evaluate(()=>{
        const enemy=game.heroes[5]
        Object.assign(enemy,{x:46,y:43})
        game.attack(game.player,enemy)
      })
      await p.waitForFunction(()=>edge&&label==='Visible')
      await p.evaluate(()=>game.time+=1)
      await p.waitForFunction(()=>edge&&label==='Hidden')
      await p.evaluate(()=>game.player.x=44.5)
      await p.waitForFunction(()=>!edge&&!label)
      await p.evaluate(()=>game.player.x=43)
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(3)')
      assert.equal(await p.isChecked(toggle),true)
      const strength=p.locator('[name=visionStrength]')
      await strength.press('Home')
      assert.equal(await strength.inputValue(),'30')
      await press('#resume')
      await p.waitForFunction(()=>fogAlpha.overlay===25&&fogAlpha.mini===31&&label==='Hidden')
      assert.equal(await p.evaluate(()=>rim),sharp)
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(3)')
      assert.equal(await strength.inputValue(),'30')
      await press(toggle)
      await press('#resume')
      await p.waitForFunction(()=>fogAlpha.overlay===45&&fogAlpha.mini===60&&label==='Hidden')
      assert.ok(await p.evaluate(()=>rim)>sharp)
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')).visionRange),false)
      assert.deepEqual(errors,[])
      console.log(width,height,'Brush edge, exposure, shared sight mask and settings passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
