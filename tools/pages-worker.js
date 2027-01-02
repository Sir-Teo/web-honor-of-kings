// Asset cache for the static Pages build. GitHub Pages expires every file
// after ten minutes, so a returning player otherwise revalidates over a
// thousand files. manifest.json maps each path to the hash of its contents.
// An entry is only stored if its bytes match and only served while the
// manifest still lists that hash. Without a manifest the network is used.
const store='hok-assets-v1'
const scope=new URL('./',self.location).href
const index=scope+'index.html',listing=scope+'manifest.json'
let manifest
// A stalled entry fetch can hold up every tab waiting for the lobby.
const updateOptions=()=>({cache:'no-cache',signal:self.AbortSignal?.timeout?.(10000)})

self.addEventListener('install',()=>self.skipWaiting())
// The first page opened before this worker existed. Fetch its manifest and
// entry page here so that the same session already fills the cache.
self.addEventListener('activate',e=>{
  const response=fetch(index,updateOptions())
  e.waitUntil(Promise.all([refresh(response),self.clients.claim()]))
})

const keyFor=(path,hash)=>scope+path+'?v='+hash
async function digest(bytes){
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
  return Array.from(hash.subarray(0,8),b=>b.toString(16).padStart(2,'0')).join('')
}
// Private windows and full disks reject writes. Play on from the network.
async function put(key,response){
  try{await (await caches.open(store)).put(key,response);return true}catch{return false}
}

async function prune(previous,files){
  // Other deployments on this origin can use the same cache, including
  // installations nested under this scope. Remove only our own old keys.
  const cache=await caches.open(store)
  await cache.delete(previous.key)
  for(const [path,hash] of Object.entries(previous.files)){
    if(files[path]!==hash)await cache.delete(keyFor(path,hash))
  }
}
// The manifest only covers bytes. A browser can still reject matching
// scripts and styles, or display the lobby as raw text. Check older copies too.
function usable(path,response){
  const type=(response.headers.get('Content-Type')||'').split(';',1)[0].trim().toLowerCase()
  if(path==='index.html')return type==='text/html'
  if(path.endsWith('.css'))return type==='text/css'
  if(path.endsWith('.js')||path.endsWith('.mjs'))
    return /^(?:(?:application|text)\/(?:x-)?(?:java|ecma)script|text\/(?:javascript1\.[0-5]|jscript|livescript))$/.test(type)
  return true
}
async function saved(url){
  try{
    const copy=await (await caches.open(store)).match(url)
    if(copy&&usable(url.slice(scope.length).split('?',1)[0],copy))return copy
  }catch{}
}
async function parseManifest(response){
  if(!response?.ok)return
  const files=await response.json().catch(()=>null)
  // A host error can return JSON with status 200. Don't let an empty or
  // invalid listing wipe a working version of the game.
  if(!files||typeof files!=='object'||Array.isArray(files))return
  const hashes=Object.values(files)
  if(hashes.length&&hashes.every(hash=>typeof hash==='string'&&/^[0-9a-f]{16}$/.test(hash)))return files
}
const revision=html=>/data-manifest="([0-9a-f]{16})"/.exec(html)?.[1]
function startupFiles(html){
  const list=/data-startup="([^"]+)"/.exec(html)?.[1]
  if(list)return list.split(' ')
  // A rollback can serve a build from before data-startup. Those builds
  // emitted the same module, preload and stylesheet tags. Skip draft prefetches.
  const entry=/<script type="module" src="([^"]+)"/.exec(html)?.[1]
  if(!entry)return
  const links=/<link rel="(?:stylesheet|modulepreload)" href="([^"]+)"/g
  return [entry,...Array.from(html.matchAll(links),link=>link[1])]
}
async function cachedVersion(){
  const page=await saved(index)
  const html=page&&await page.clone().text().catch(()=>'')
  const hash=revision(html)
  const key=hash&&keyFor('manifest.json',hash)
  const copy=key&&await saved(key)
  // Earlier workers kept a single unversioned listing.
  return {page,html,key:copy?key:listing,files:await parseManifest(copy||await saved(listing))}
}
async function playable({html,files}){
  const startup=startupFiles(html)
  if(!startup||!files)return false
  const copies=await Promise.all(startup.map(path=>Object.hasOwn(files,path)&&saved(keyFor(path,files[path]))))
  return copies.every(Boolean)
}

// The entry page and manifest can reach a CDN edge at different times.
// Keep the last working pair until the new page names this exact listing.
function refresh(page,allowRetry=true){
  const previous=cachedVersion()
  let fallback
  const update=Promise.all([page.then(r=>r.clone()),previous])
    .then(async([entry,old])=>{
      if(!entry.ok)return old.files
      // A connection can drop after a successful status but before the
      // HTML body finishes. The original response is then unreadable too.
      const html=await entry.clone().text().catch(()=>null)
      // A proxy can also end a 200 response cleanly after the manifest
      // tag but before the script. The static build closes its HTML root.
      const document=/<html\b/i.test(html)||/<html\b/i.test(old.html)
      const expected=revision(html)
      if(!html?.trim()||(document&&!/<\/html\s*>/i.test(html))||(expected&&!usable('index.html',entry))){
        fallback=old.page
        return old.files
      }
      const key=expected&&keyFor('manifest.json',expected)
      // An unchanged page revision already has a verified local listing.
      // HTML can still change independently of the scripts and assets.
      if(key===old.key&&old.files){
        if(old.html!==html&&manifest===update)await put(index,entry)
        return old.files
      }
      // Bound the extra work for an update on a connection that has stalled.
      const options=updateOptions()
      const response=await fetch(listing,options).catch(()=>null)
      const files=await parseManifest(response?.clone())
      // Older pages lack the revision tag. They can still fill the asset
      // cache, but cannot replace a verified page and listing.
      if(!expected)return old.files??files
      if(!files||expected!==await digest(await response.clone().arrayBuffer())){
        if(await playable(old)&&manifest===update)fallback=old.page
        return old.files
      }
      if(manifest!==update)return files
      // A valid listing alone cannot boot the game. Before retiring an
      // existing lobby, cache the new stylesheet and all its startup modules.
      // On a first visit these are already loading in the uncontrolled tab.
      const startup=startupFiles(html)
      if(old.files&&startup){
        const ready=await Promise.all(startup.map(path=>prepare(files,path,options).catch(()=>undefined)))
        // Missing or stale bytes would leave this visit blank. A write
        // failure alone is different: the online page can still run.
        if(ready.includes(undefined)&&await playable(old)&&manifest===update){
          fallback=old.page
          return old.files
        }
        if(!ready.every(Boolean)||manifest!==update)return files
      }
      // Publish the page only once its immutable listing is available.
      if(!await put(key,response))return files
      if(manifest!==update)return files
      const stored=await put(index,entry)
      if(old.key!==key&&manifest===update){
        if(stored&&old.files)prune(old,files).catch(()=>{})
        if(!stored)await (await caches.open(store)).delete(key)
      }
      return files
    }).catch(async()=>(await previous).files).then(files=>{
      // A host may send a broken response instead of rejecting the fetch.
      // Allow one retry, without re-fetching for every asset during an outage.
      if(!files&&allowRetry&&manifest===update)manifest=null
      return files
    })
  manifest=update
  return update.then(()=>fallback)
}

// The root, index.html and their query variants share one static lobby.
// Concurrent tabs need separate bodies but the same revision decision.
let opening
async function page(url){
  opening??=navigate(url).finally(()=>{opening=null})
  return (await opening).clone()
}
async function navigate(url){
  const request=fetch(url,updateOptions())
  const fallback=await refresh(request)
  if(fallback)return fallback
  try{
    const response=await request
    if(response.status>=500)return await saved(index)||response
    return response
  }catch(error){
    const copy=await saved(index)
    if(copy)return copy
    throw error
  }
}

async function keep(path,hash,response){
  if(!usable(path,response))return
  const type=response.headers.get('Content-Type')
  const bytes=await response.arrayBuffer()
  // Around a new deployment the browser can still hold an older file.
  if(await digest(bytes)!==hash)return
  return put(keyFor(path,hash),new Response(bytes,{headers:type?{'Content-Type':type}:{}}))
}
// True means stored, false means verified but out of storage. An absent
// result means the host did not supply the expected content.
async function prepare(files,path,options={cache:'force-cache'}){
  if(!Object.hasOwn(files,path))return
  const hash=files[path]
  if(await saved(keyFor(path,hash)))return true
  const response=await fetch(scope+path,{...options,mode:'same-origin'})
  if(response.status===200)return keep(path,hash,response)
}
async function currentManifest(){
  // A lobby message can arrive during activation. Wait for that response
  // before deciding whether we need the shared retry.
  const files=await manifest
  if(files)return files
  if(manifest===null)refresh(fetch(index,updateOptions()),false)
  return manifest??=cachedVersion().then(version=>version.files)
}
// Use the normal byte check for pre-activation requests and the bundled
// lobby extras. Leave draft and battle downloads to the page.
self.addEventListener('message',e=>{
  if(!Array.isArray(e.data?.lobby))return
  e.waitUntil(currentManifest().then(files=>{
    if(!files)return
    const paths=new Set(e.data.lobby)
    return Promise.allSettled(Object.keys(files).filter(path=>paths.has(scope+path)).map(path=>prepare(files,path)))
  }))
})
async function asset(e,path){
  const files=await currentManifest()
  const hash=files&&Object.hasOwn(files,path)&&files[path]
  if(!hash)return fetch(e.request)
  const copy=await saved(keyFor(path,hash))
  if(copy)return copy
  // A cold match can request hundreds of small files. Give a dropped
  // connection one more chance without restarting the entire draft.
  const request=e.request
  let response
  try{response=await fetch(request)}
  catch(error){
    if(error.name!=='TypeError'||request.signal?.aborted||self.navigator?.onLine===false)throw error
    await new Promise(resolve=>setTimeout(resolve,200))
    if(request.signal?.aborted)throw error
    response=await fetch(request)
  }
  if(response.status===200)e.waitUntil(keep(path,hash,response.clone()).catch(()=>{}))
  return response
}

self.addEventListener('fetch',e=>{
  const {request}=e
  if(request.method!=='GET'||!request.url.startsWith(scope)||request.headers.has('Range'))return
  const path=request.url.slice(scope.length).split('#')[0]
  if(request.mode==='navigate'){
    if(path.split('?')[0]&&path.split('?')[0]!=='index.html')return
    e.respondWith(page(request.url))
  }else if(path&&!path.includes('?')&&path!=='manifest.json')e.respondWith(asset(e,path))
})
