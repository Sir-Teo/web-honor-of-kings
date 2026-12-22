const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

module.exports=async function checkShop(category,gold,check){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(10000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async gold=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            this.player.gold=gold
            Object.assign(this.player,{x:50,y:50})
          }
          tick.call(this,dt)
        }
      },gold)
      await press('.confirm button')
      await p.waitForSelector('#score b')
      const shop=async()=>{
        await press('#shop')
        await press('.equipment nav button:has-text("'+category+'")')
      }
      await shop()
      const buy=id=>'.goods button[data-buy]:has(img[src$="/'+id+'.png"])'
      const result=await check({p,press,shop,buy,width,hasTouch})
      assert.deepEqual(errors,[])
      console.log(width,height,result)
      await p.close()
    }
  }finally{await browser.close()}
}
