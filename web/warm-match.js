import {groundTexture,materialKeys,terrainAccept,terrainFolder} from './terrain-data.js'

// Every match uses the same map. List the files that terrainAssets()
// requests for this quality on Confirm.
export function terrainFiles(batches,quality){
  const files=['scene.bin',groundTexture(quality)+'.webp','sky.webp']
  if(quality!=='eco')files.push('grass.bin','water-normal.webp')
  if(quality==='high')files.push('canopy.json','canopy.bin')
  for(const key of materialKeys(batches,quality))files.push(key+'.webp')
  return files
}

// Choosing a hero takes longer than most downloads. Spend that time filling
// the browser cache instead of starting the map and code on Confirm.
// Fetch the scripts as plain files. A failed import would stay in the
// module map and block the match even after the connection returns.
export function warmMatch(quality,webgl){
  const job=new AbortController(),{signal}=job
  if(navigator.connection?.saveData)return job
  // Read each body to the end, otherwise the browser drops the entry.
  async function get(url,headers){
    const response=await fetch(url,{signal,headers,priority:'low'})
    const bytes=await response.arrayBuffer()
    return response.ok?bytes:null
  }
  async function start(){
    // Only the static build lists its scripts in the page.
    const files=JSON.parse(document.querySelector('#matchScripts')?.textContent||'[]')
    if(webgl){
      const layout=await get(terrainFolder+'scene.json').catch(()=>null)
      if(layout)files.push(...terrainFiles(JSON.parse(new TextDecoder().decode(layout)),quality).map(name=>terrainFolder+name))
    }
    // Leave connections free so a new hero preview never waits for the map.
    async function next(){
      while(files.length&&!signal.aborted){
        const url=files.shift()
        await get(url,url.endsWith('/scene.bin')?{Accept:terrainAccept}:undefined).catch(()=>{})
      }
    }
    await Promise.all([next(),next(),next()])
  }
  start()
  return job
}
