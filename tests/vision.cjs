const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height] of [[844,390],[390,844]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(7000)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.tap('#play')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.bot=()=>{}
            this.wave=Infinity
            this.until=0
            Object.assign(this.player,{x:46,y:46})
            Object.assign(this.heroes[5],{x:43,y:43})
          }
          tick.call(this,dt)
        }
        const draw=CanvasRenderingContext2D.prototype.drawImage
        window.drawn=[]
        CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
          if(this.canvas.id==='mini'&&img.src){
            if(img.src.endsWith('ground.webp'))window.drawn=[]
            else window.drawn.push(img.src.split('/').pop())
          }
          return draw.call(this,img,...args)
        }
      })
      await page.tap('.confirm button')
      await page.waitForSelector('#score b')
      await page.waitForFunction(()=>drawn.includes(game.player.hero.id+'.png'))
      await page.tap('#recall')
      await page.waitForSelector('#recall.channel')
      await page.waitForFunction(()=>drawn.includes('map-recall.png'))
      await page.tap('#recall')
      await page.waitForFunction(()=>!drawn.includes('map-recall.png'))
      const marked=()=>page.evaluate(()=>drawn.includes(game.heroes[5].hero.id+'.png'))
      assert.equal(await marked(),false)
      await page.evaluate(()=>game.scout(game.player,game.heroes[5],3,10))
      await page.waitForFunction(()=>drawn.includes(game.heroes[5].hero.id+'.png'))
      await page.evaluate(()=>game.scouts=[])
      await page.waitForFunction(()=>!drawn.includes(game.heroes[5].hero.id+'.png'))
      const box=await page.locator('#mini').boundingBox()
      const stick=await page.locator('#stick').boundingBox()
      const cdp=await page.context().newCDPSession(page)
      const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const steer={x:stick.x+stick.width/2,y:stick.y+stick.height/2,id:1}
      const map={x:box.width*.8,y:box.height*.2,id:2}
      await touch('touchStart',[steer])
      await touch('touchStart',[steer,map])
      await page.waitForFunction(()=>game.input.camera?.x>75)
      map.x=box.width*.3;steer.y-=30
      await touch('touchMove',[steer,map])
      await page.waitForFunction(()=>game.input.camera?.x<35&&game.input.move.y<0)
      await touch('touchEnd',[])
      await page.waitForFunction(()=>game.input.camera===null&&!game.input.move.y)
      await page.mouse.move(box.width*.7,box.height*.4)
      await page.mouse.down()
      await page.waitForFunction(()=>game.input.camera?.x>65)
      await page.keyboard.press('Escape')
      await page.mouse.up()
      await page.tap('#resume')
      assert.equal(await page.evaluate(()=>game.input.camera),null)
      for(const [time,icons] of [[240,['overlord','tyrant']],[600,['overlord-dark','tyrant-dark']],[1200,['storm']]]){
        await page.evaluate(t=>{game.time=t},time)
        await page.waitForFunction(keys=>keys.every(k=>drawn.includes('map-'+k+'.png')),icons)
        assert.equal(await page.evaluate(()=>drawn.filter(n=>/^map-(overlord|tyrant|storm)/.test(n)).length),icons.length)
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'Brush, scouting, multitouch panning and camera reset OK')
      await page.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
