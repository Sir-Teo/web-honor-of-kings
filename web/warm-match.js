import {groundTexture,materialKeys,terrainAccept,terrainFolder} from './terrain-data.js'
import {motionAccept} from './motion-data.js'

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
// the browser cache instead of starting everything on Confirm: the code and
// the map, then the files shared by every match, then the heroes last passed
// to warm(). tools/match-files.cjs records which files those are.
// Fetch the scripts as plain files. A failed import would stay in the
// module map and block the match even after the connection returns.
export function warmMatch(quality,webgl){
  const job=new AbortController(),{signal}=job
  job.warm=job.finish=()=>{}
  if(navigator.connection?.saveData)return job
  const queue=[],seen=new Set()
  let heroes={},lineup=[],active=0,limit=0,finished=false
  // Read each body to the end, otherwise the browser drops the entry.
  async function get(url,headers){
    const response=await fetch(url,{signal,headers,priority:'low'})
    const bytes=await response.arrayBuffer()
    return response.ok?bytes:null
  }
  const json=url=>get(url).then(bytes=>bytes&&JSON.parse(new TextDecoder().decode(bytes))).catch(()=>null)
  // Repeat each loader's Accept header so that it finds the same entry.
  const assets=({files,clips=[]})=>[
    ...files.map(name=>['./assets/'+name,name==='terrain/scene.bin'?{Accept:terrainAccept}:undefined]),
    ...clips.map(name=>['./assets/'+name,{Accept:motionAccept}])
  ]
  function next(){
    // Look up the heroes last. A player trying several only pays for
    // the lineup on screen once everything else has arrived.
    if(!queue.length)for(const id of lineup)if(heroes[id])queue.push(...assets(heroes[id]))
    while(queue.length){
      const entry=queue.shift()
      if(seen.has(entry[0]))continue
      seen.add(entry[0])
      return entry
    }
  }
  async function work(entry){
    active++
    for(;entry&&!signal.aborted;entry=next())await get(...entry).catch(()=>{})
    active--
  }
  function fill(){
    for(let entry;active<limit&&!signal.aborted&&(entry=next());)work(entry)
  }
  async function start(){
    // Only the static build lists its scripts in the page.
    const scripts=JSON.parse(document.querySelector('#matchScripts')?.textContent||'[]')
    queue.push(...scripts.map(url=>[url]))
    if(webgl){
      const [layout,listing]=await Promise.all([json(terrainFolder+'scene.json'),json('./assets/match-files-'+quality+'.json')])
      if(layout)queue.push(...assets({files:terrainFiles(layout,quality).map(name=>'terrain/'+name)}))
      if(listing){
        queue.push(...assets(listing.shared))
        heroes=listing.heroes
      }
    }
    // Leave connections free so a new hero preview never waits for the map.
    // HTTP/2 shares one connection, where pausing between hundreds of small
    // files would cost more than sending them.
    if(finished)return
    limit=multiplexed()?12:3
    fill()
  }
  job.warm=ids=>{lineup=ids;fill()}
  // The match asks for everything it still needs in its own order. Let it
  // join the transfers in progress and leave it the rest of the connection.
  job.finish=()=>{finished=true;limit=0;heroes={};queue.length=0}
  start()
  return job
}

function multiplexed(){
  const entry=globalThis.performance?.getEntriesByType?.('navigation')[0]
  return /^h[23]/.test(entry?.nextHopProtocol)
}
