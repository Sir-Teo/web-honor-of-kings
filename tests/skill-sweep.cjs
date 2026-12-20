const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[740,320,true],[320,568,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:width===320?'reduce':'no-preference'})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(12000)
      const press=s=>hasTouch?page.tap(s):page.click(s)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Angela")')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.match)return
          window.match=this
          this.time=10
          Object.assign(this.player,{level:4,ranks:[2,1,1],mana:0,cd:[13,0,25],cdDuration:[4,0,20]})
        }
      })
      await press('.confirm button')
      await page.waitForSelector('.spell.s0.recharging')
      const art=()=>page.locator('.spell').evaluateAll(buttons=>buttons.map(b=>{
        const track=b.querySelector('i')
        const before=getComputedStyle(b,'::before'),after=getComputedStyle(b,'::after')
        const matrix=new DOMMatrix(after.transform==='none'?undefined:after.transform)
        const name=style=>style.backgroundImage.match(/skill-[\w-]+\.png/)?.[0]
        return {track:name(getComputedStyle(track)),mirror:name(getComputedStyle(track,'::before')),
          shade:name(before),pointer:name(after),angle:[matrix.a,matrix.b].map(n=>Math.round(n*100)/100||0),
          label:b.firstChild.textContent,turn:parseFloat(b.style.getPropertyValue('--sweep'))||0,
          key:getComputedStyle(b.querySelector('small')).display}
      }))
      const [one,two,three]=await art()
      assert.deepEqual([one.track,two.track,three.track],['skill-track-6.png','skill-track-6.png','skill-track-3.png'])
      for(const button of [one,two,three])assert.equal(button.mirror,button.track)
      assert.equal(one.shade,'skill-cooldown.png')
      assert.equal(one.pointer,'skill-pointer.png')
      assert.equal(one.key,hasTouch?'none':'block')
      assert.deepEqual(one.angle,[0,-1])
      assert.equal(one.turn,.25)
      assert.equal(one.label,'3')
      assert.equal(two.pointer,'skill-mana.png')
      assert.equal(two.label,'MP')
      assert.equal(three.turn,.25)
      if(process.env.CAPTURE)await page.locator('#dock .s1.spell').screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'mana-'+width+'.png'})
      await page.evaluate(()=>{match.time=11;match.player.silence=11.5})
      await page.waitForSelector('.spell.s0[data-blocked="Silenced"]')
      const blocked=await art()
      assert.ok(blocked.every(b=>b.pointer==='skill-disabled.png'))
      assert.equal(blocked[0].turn,.5)
      await page.evaluate(()=>{match.time=12;match.player.beam=13})
      await page.waitForSelector('.spell.s2.extra:not(.recharging)')
      const [resumed,,stop]=await art()
      assert.deepEqual(resumed.angle,[0,1])
      assert.equal(stop.label,'Stop')
      assert.equal(stop.turn,0)
      await page.evaluate(()=>{match.time=13;match.player.mana=200})
      await page.waitForSelector('.spell.s0:not(.recharging):not(.empty)')
      const [ready,full,expired]=await art()
      assert.equal(ready.pointer,undefined)
      assert.equal(ready.shade,undefined)
      assert.equal(full.pointer,undefined)
      assert.equal(expired.turn,.4)
      assert.deepEqual(errors,[])
      console.log(width,height,'rank tracks, cooldown sweep, mana, silence and recast passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
