// Compare the same draft in fresh Chrome contexts. No speed threshold on shared hosts.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

const terrain=process.env.TERRAIN==='1'
const plain=terrain?'application/octet-stream':'application/json'

async function measure(browser,packed,format){
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
  try{
    const session=await page.context().newCDPSession(page)
    await session.send('Network.enable')
    await session.send('Network.emulateNetworkConditions',{
      offline:false,latency:4,downloadThroughput:5000000,uploadThroughput:1500000
    })
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(({packed,format,plain})=>{
      performance.setResourceTimingBufferSize(6000)
      // Data Saver keeps map downloads out of hero selection.
      Object.defineProperty(navigator,'connection',{value:{saveData:true}})
      let seed=63
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
      const original=window.fetch.bind(window)
      window.transfers=new Map()
      window.fetch=async(input,options)=>{
        if(!options?.headers?.Accept?.includes(format))return original(input,options)
        if(!packed)options={...options,headers:{...options.headers,Accept:plain}}
        const response=await original(input,options)
        window.transfers.set(response.url,response.headers.get('content-type'))
        return response
      }
    },{packed,format,plain})
    await page.goto(url)
    await page.tap('#play')
    await page.waitForSelector('.confirm button')
    const from=await page.evaluate(()=>performance.now())
    await page.tap('.confirm button')
    await page.waitForFunction(()=>document.querySelector('#score time')?.textContent,null,{polling:'raf'})
    const sample=await page.evaluate(from=>{
      const ms=Math.round(performance.now()-from)
      const resources=performance.getEntriesByType('resource').filter(entry=>window.transfers.has(entry.name))
      const bytes=resources.reduce((n,entry)=>n+entry.encodedBodySize,0)
      return {ms,bytes,types:[...new Set(window.transfers.values())],paths:resources.map(entry=>entry.name).sort()}
    },from)
    assert.deepEqual(errors,[])
    assert.deepEqual(sample.types,[packed?format:plain])
    assert.ok(sample.bytes>0)
    console.log(packed?'Packed':'Original',sample.ms+' ms',sample.paths.length+(sample.paths.length===1?' file':' files'),sample.bytes+' bytes')
    return sample
  }finally{await page.close()}
}

async function run(){
  const format=terrain?(await import('../web/terrain-data.js')).terrainType:
    (await import('../web/motion-data.js')).motionType
  const browser=await launch()
  const results=[[],[]]
  try{
    for(const mode of [0,1,1,0,0,1]){
      const sample=await measure(browser,!!mode,format)
      if(results[0].length)assert.deepEqual(sample.paths,results[0][0].paths)
      results[mode].push(sample)
    }
    const medians=key=>results.map(group=>group.map(v=>v[key]).sort((a,b)=>a-b)[1])
    const [original,packed]=medians('bytes')
    assert.ok(packed<original)
    console.log('Median original and packed load times in ms',...medians('ms'))
    console.log(terrain?'Terrain':'Motion','transfer reduced by',((1-packed/original)*100).toFixed(1)+'%')
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
