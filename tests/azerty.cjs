const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const p=await browser.newPage({viewport:{width:1152,height:648}})
    p.setDefaultTimeout(8000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.click('#settings')
    await p.selectOption('[name=keyboard]','azerty')
    await p.click('form.settings .gold')
    await p.reload()
    await p.click('.help')
    assert.match(await p.textContent('dialog[open]'),/Move with ZQSD.*W targets.*Hold A, E, R or G/)
    await p.click('dialog[open] .gold')
    await p.click('#play')
    await p.keyboard.press('ArrowRight')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      Match.prototype.tick=function(dt){
        window.game=this
        this.bot=()=>{}
        tick.call(this,dt)
      }
    })
    await p.keyboard.press('Enter')
    await p.waitForSelector('#score b')
    const labels=async(move,first,minion)=>{
      assert.equal(await p.textContent('#keys > b'),move)
      assert.equal(await p.textContent('.spell.s0 small'),first)
      assert.equal(await p.getAttribute('.spell.s0','aria-keyshortcuts'),first)
      assert.equal(await p.getAttribute('#lastHit','data-key'),minion)
    }
    await labels('ZQSD','A','W')
    await p.keyboard.down('z')
    await p.keyboard.down('q')
    await p.waitForFunction(()=>game.input.move.x<0&&game.input.move.y<0&&!game.input.attack&&!game.input.preview)
    await p.keyboard.up('z')
    await p.keyboard.up('q')
    await p.keyboard.down('w')
    await p.waitForFunction(()=>game.input.attackMode==='minion')
    await p.keyboard.up('w')
    const digit=type=>p.evaluate(type=>window.dispatchEvent(new KeyboardEvent(type,{key:'è',code:'Digit7'})),type)
    await digit('keydown')
    await p.waitForFunction(()=>game.input.camera?.hero)
    await digit('keyup')
    await p.waitForFunction(()=>!game.input.camera)
    await p.mouse.move(755,285)
    await p.keyboard.down('a')
    await p.waitForFunction(()=>game.input.preview?.x>0)
    await p.keyboard.up('a')
    await p.waitForFunction(()=>!game.input.preview&&game.player.cd[0]>game.time)
    await p.click('#pause')
    await p.click('.pauseMenu nav button:nth-child(3)')
    assert.match(await p.textContent('.keyList'),/A \/ E \/ R/)
    await p.selectOption('.liveSettings [name=keyboard]','qwerty')
    assert.match(await p.textContent('.keyList'),/Q \/ E \/ R/)
    await p.click('#resume')
    await labels('WASD','Q','Z')
    await p.keyboard.down('w')
    await p.waitForFunction(()=>game.input.move.y<0&&!game.input.attack)
    await p.keyboard.up('w')
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage['hok.preferences']).keyboard),'qwerty')
    assert.deepEqual(errors,[])
    console.log('AZERTY movement, attacks, number row, casting and live layout switching passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
