// Hold a real response until the browser has rejected fetch. Waiting for
// the tab to disappear alone cannot detect a download that is still running.
const assert=require('node:assert/strict')

module.exports=async function checkTerrainCancel(page,name,open,close){
  const filter='**/terrain/'+name
  await page.evaluate(name=>{
    const original=window.fetch.bind(window)
    window.fetch=(input,options)=>{
      const response=original(input,options)
      if(String(input).endsWith('/terrain/'+name)){
        window.fetch=original
        response.catch(error=>window.terrainError=error.name)
      }
      return response
    }
  },name)
  let release
  const wait=new Promise(resolve=>release=resolve)
  await page.route(filter,async route=>{await wait;await route.continue()},{times:1})
  try{
    const pending=page.waitForRequest(filter)
    await open()
    await pending
    await close()
    await page.waitForFunction(()=>window.terrainError)
    assert.equal(await page.evaluate(()=>window.terrainError),'AbortError')
  }finally{release()}
}
