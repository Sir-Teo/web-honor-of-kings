const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720}})
    p.setDefaultTimeout(12000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.click('#play')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      Match.prototype.tick=function(dt){
        if(!window.game){
          window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
          const d=this.dew[1]
          this.time=62
          Object.assign(this.player,{x:d.x-5,y:d.y+3,hp:900})
        }
        if(window.go)tick.call(this,dt)
      }
      const canvas=CanvasRenderingContext2D.prototype
      const {drawImage,fillText}=canvas
      canvas.drawImage=function(image,...args){
        if(image.src?.endsWith('/skills/dew.png')&&args.length===4&&args[2]<36){
          const [x,y,w,h]=args
          window.icon=[x+w/2,y+h/2]
        }
        return drawImage.call(this,image,...args)
      }
      canvas.fillText=function(text,...args){
        if(text==='Right-click to collect')window.prompted=true
        return fillText.call(this,text,...args)
      }
    })
    await p.click('.confirm button')
    await p.waitForFunction(()=>window.icon)
    const point=await p.evaluate(()=>icon)
    const right=()=>p.mouse.click(...point,{button:'right'})
    await p.mouse.move(...point)
    await p.waitForFunction(()=>window.prompted)
    if(process.env.CAPTURE)await p.screenshot({path:'.work/dew-mouse.jpg'})
    await p.keyboard.down('Control')
    await p.waitForFunction(()=>game.input.movePreview&&!game.input.dewHover)
    await right()
    await p.keyboard.up('Control')
    assert.ok(await p.evaluate(()=>game.input.order.attackMove&&Math.abs(game.input.order.goal.y-game.dew[1].y)>1.45))
    await p.keyboard.down('Shift')
    await right()
    await p.keyboard.up('Shift')
    assert.ok(await p.evaluate(()=>game.input.order.queue[0].goal.y===game.dew[1].y))
    await p.keyboard.press('x')
    await right()
    assert.ok(await p.evaluate(()=>{
      const {goal}=game.input.order,d=game.dew[1]
      return goal.x===d.x&&goal.y===d.y
    }))
    await p.evaluate(()=>window.go=true)
    await p.waitForFunction(()=>game.player.dewUntil>game.time&&!game.input.dewHover)
    assert.ok(await p.evaluate(()=>game.player.hp>1100&&game.dew[1].ready>137))
    await p.waitForFunction(()=>!game.input.order)
    assert.deepEqual(errors,[])
    console.log('Hover, attack-move, queued click, stop, walking and collection OK')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
