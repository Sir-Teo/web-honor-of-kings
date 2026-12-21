const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const touch of [false,true]){
      const p=await browser.newPage({viewport:touch?{width:740,height:320}:{width:1280,height:720},hasTouch:touch,isMobile:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>touch?p.tap(s):p.click(s)
      const key=k=>p.keyboard.press(k)
      const shot=async name=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+name+Number(touch)+'.jpg'})
      }
      const advance=async()=>{
        await p.evaluate(()=>g.time+=1.2)
        await p.waitForSelector('#shareSkill:not(.cooling)')
      }
      const sent=async text=>{
        await p.waitForFunction(text=>document.querySelector('#scoreMessage b').textContent===text,text)
        assert.equal(await p.evaluate(()=>g.teamMessages.at(-1).text),text)
        assert.equal(await p.isVisible('dialog[open]'),false)
        assert.equal(await p.isVisible('#shareLayer'),false)
        assert.deepEqual(await p.evaluate(()=>[g.player.bag.length,g.player.gold,g.player.preorder]),[1,200.9,1124])
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{purchase,preorder,indexOf}=await import('./equipment.js')
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.time=12
          this.player.gold=500
          purchase(this.player,indexOf(1111))
          this.player.gold=200.9
          preorder(this.player,1124)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b',{timeout:30000})
      if(touch){
        await press('#shareSkill')
        await press('[data-share=b]')
      }else{
        await key('Enter')
        await key('b')
      }
      await sent('Meteor · Need 285 gold')
      await shot('report')
      await advance()
      await press('#shop')
      await press('.equipment nav button:has-text("Physical")')
      await press('.goods article:has(img[src$="/1121.png"]) .gearLook')
      assert.equal(await p.innerText('.gearMsg'),'Need 375 gold')
      await shot('gear')
      if(touch)await press('.gearMsg')
      else await key('y')
      await sent('Storm Sword · Need 375 gold')
      await press('#shop')
      await press('.inventory button')
      assert.equal(await p.isDisabled('.gearMsg'),true)
      await press('#resume')
      await advance()
      if(touch)await p.setViewportSize({width:320,height:568})
      await press('#shop')
      await press('.inventory button')
      await press('#viewOwned')
      assert.equal(await p.innerText('.goods .gearMsg'),'Equipped')
      await shot('owned')
      await press('.gearMsg')
      await sent('Iron Sword · Equipped')
      await advance()
      await press('#shareSkill')
      await press('[data-radio-tab=history]')
      const history=await p.innerText('.radioHistory')
      for(const msg of ['Meteor · Need 285 gold','Storm Sword · Need 375 gold','Iron Sword · Equipped'])assert.ok(history.includes(msg))
      await press('.radioClose')
      if(!touch){
        const center=async s=>{
          const b=await p.locator(s).boundingBox()
          return [b.x+b.width/2,b.y+b.height/2]
        }
        await p.mouse.move(...await center('#shareSkill'))
        await p.mouse.down()
        await p.mouse.move(...await center('#shop'))
        await p.waitForSelector('[data-share=b].selected')
        await p.evaluate(async()=>{
          const {advancePurchase}=await import('./equipment.js')
          const player=g.player
          player.gold=485
          const plan=[1121,1111,1212,1212,1212,1212]
          advancePurchase(player,plan,g.time)
          advancePurchase(player,plan,g.time+5)
        })
        await p.waitForFunction(()=>document.querySelector('.shareHint').textContent.includes('cancel'))
        await p.mouse.up()
        assert.equal(await p.evaluate(()=>g.teamMessages.length),3)
        assert.equal(await p.isVisible('dialog[open]'),false)
      }
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
