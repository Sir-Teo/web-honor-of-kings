const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function check(browser,width,height,quality,canvas,reduced){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:reduced?'reduce':'no-preference'})
  const errors=[],loads=new Set()
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{
    if(r.status()>=400)errors.push(r.url())
    loads.add(r.url().split('/').pop())
  })
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=label=>process.env.BOW_CAPTURE&&p.screenshot({path:process.env.BOW_CAPTURE+'winter-'+label+width+'.jpg'})
  p.setDefaultTimeout(10000)
  await p.addInitScript(({quality,canvas})=>{
    localStorage.setItem('hok.preferences',JSON.stringify({quality}))
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(kind,...args){
        return kind.startsWith('webgl')?null:get.call(this,kind,...args)
      }
    }
    window.sample=0
  },{quality,canvas})
  await p.route('**/client.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('let t=(now-played)/1000','let t=window.sample')
      .replace('renderer.render(scene,camera)',`renderer.render(scene,camera)
        if(pick.id===152&&model.showSkill)window.ice={model,t,slot:skillSlot}`)
    await route.fulfill({response,body})
  })
  await p.goto('http://127.0.0.1:4180/')
  await press('#play')
  await press('.roster button:has-text("Wang Zhaojun")')
  await p.waitForFunction(()=>window.ice)
  const skill=async name=>{
    await p.evaluate(()=>window.sample=0)
    await press('.skills button[title="'+name+'"]')
  }
  async function frame(slot,t){
    await p.evaluate(t=>window.sample=t,t)
    await p.waitForFunction(slot=>ice.slot===slot&&ice.t===sample,slot)
    return p.evaluate(()=>{
      const meshes=name=>ice.model.children.filter(m=>m.name===name&&m.visible)
      const mist=meshes('Hanqi_CPxs_zl_004')[0]
      return {floor:meshes('Ice_bo_02').length,flash:meshes('Glow_CPxs_kx_035').length,
        mist:!!mist,u:mist?.material.map.offset.x,cracks:meshes('magic_CPxs_kx_018').length,
        blast:meshes('baodian_CPxs_kx_001').length,wall:meshes('Hanqi_CPxs_kx_001').length,
        ice:meshes('Bingzhui_CPxs_kx_001').length,wind:meshes('Feng_CPxs_kx_001').length,
        sheet:meshes('Hanqi_CPxs_zl_002').length,ring:meshes('xuanzeyuanhuan_van_01').length}
    })
  }
  const standard=quality!=='eco'
  assert.equal(loads.has('winter-flash.png'),standard)
  await skill('Shattered Ice')
  assert.equal((await frame(0,.29)).floor,0)
  const peak=await frame(0,.4)
  assert.equal(peak.flash,Number(standard&&!reduced))
  assert.equal(peak.mist,!reduced)
  assert.equal(peak.floor,1)
  await capture('impact')
  const late=await frame(0,.77)
  assert.equal(late.mist,standard&&!reduced)
  if(late.mist)assert.ok(late.u>peak.u)
  assert.equal((await frame(0,1.31)).floor,1)
  assert.equal((await frame(0,1.81)).floor,0)
  await skill('Frigid Prison')
  assert.equal((await frame(1,1.19)).cracks,0)
  const hit=await frame(1,1.32)
  assert.equal(hit.wall,1)
  assert.equal(hit.blast,Number(!reduced))
  assert.equal(hit.cracks,1)
  await capture('prison')
  const end=await frame(1,2.35)
  assert.deepEqual([end.wall,end.cracks,end.ice],[0,1,5])
  assert.equal((await frame(1,2.95)).cracks,0)
  await skill('Winter Is Here')
  assert.equal((await frame(2,.18)).ring,0)
  const early=await frame(2,.55)
  assert.deepEqual([early.wind,early.ice,early.ring],[0,1,1])
  const storm=await frame(2,1.6)
  assert.deepEqual([storm.wind,storm.sheet,storm.ring],[reduced?0:5,1,1])
  await capture('wind')
  const expired=await frame(2,5.71)
  assert.deepEqual([expired.wind,expired.sheet,expired.ring],[0,0,0])
  assert.deepEqual(errors,[])
  await p.close()
  console.log(width,quality,canvas?'Canvas':'WebGL',reduced?'reduced':'full','ice previews passed')
}

async function run(){
  const browser=await launch()
  try{
    await check(browser,1280,720,'high',false,false)
    await check(browser,740,320,'eco',false,false)
    await check(browser,390,844,'standard',true,false)
    await check(browser,320,568,'standard',true,true)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
