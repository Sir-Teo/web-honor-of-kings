// Asset cache for the static Pages build. GitHub Pages expires every file
// after ten minutes, so a returning player otherwise revalidates over a
// thousand files. manifest.json maps each path to the hash of its contents.
// An entry is only stored if its bytes match and only served while the
// manifest still lists that hash. Without a manifest the network is used.
const store='hok-assets-v1'
const scope=new URL('./',self.location).href
const index=scope+'index.html',listing=scope+'manifest.json'
let manifest

self.addEventListener('install',()=>self.skipWaiting())
// The first page opened before this worker existed. Fetch its manifest and
// entry page here so that the same session already fills the cache.
self.addEventListener('activate',e=>{
  manifest=readManifest(true)
  e.waitUntil(Promise.all([manifest,self.clients.claim(),
    fetch(index,{cache:'no-cache'}).then(response=>response.ok&&put(index,response)).catch(()=>{})]))
})

const keyFor=(path,hash)=>scope+path+'?v='+hash
async function digest(bytes){
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
  return Array.from(hash.subarray(0,8),b=>b.toString(16).padStart(2,'0')).join('')
}
// Private windows and full disks reject writes. Play on from the network.
async function put(key,response){
  try{await (await caches.open(store)).put(key,response)}catch{}
}

async function prune(files){
  const live=new Set([index,listing])
  for(const [path,hash] of Object.entries(files))live.add(keyFor(path,hash))
  const cache=await caches.open(store)
  for(const {url} of await cache.keys())if(!live.has(url))await cache.delete(url)
}
async function saved(url){
  try{return await (await caches.open(store)).match(url)}catch{}
}
async function readManifest(refresh){
  if(refresh)try{
    const response=await fetch(listing,{cache:'no-cache'})
    if(response.ok){
      const files=await response.clone().json()
      await put(listing,response)
      prune(files).catch(()=>{})
      return files
    }
    return (await saved(listing))?.json().catch(()=>null)
  }catch{
    const cached=await (await saved(listing))?.json().catch(()=>null)
    if(!cached)manifest=null
    return cached
  }
  return (await saved(listing))?.json().catch(()=>null)
}

async function page(e){
  try{
    const response=await fetch(e.request.url,{cache:'no-cache'})
    if(response.ok)e.waitUntil(put(index,response.clone()))
    return response
  }catch(error){
    const copy=await saved(index)
    if(copy)return copy
    throw error
  }
}

async function keep(path,hash,response){
  const type=response.headers.get('Content-Type')
  const bytes=await response.arrayBuffer()
  // Around a new deployment the browser can still hold an older file.
  if(await digest(bytes)!==hash)return
  await put(keyFor(path,hash),new Response(bytes,{headers:type?{'Content-Type':type}:{}}))
}
async function asset(e,path){
  const files=await (manifest===undefined?manifest=readManifest(false):manifest===null?manifest=readManifest(true):manifest)
  const hash=files?.[path]
  if(!hash)return fetch(e.request)
  const copy=await saved(keyFor(path,hash))
  if(copy)return copy
  const response=await fetch(e.request)
  if(response.status===200)e.waitUntil(keep(path,hash,response.clone()).catch(()=>{}))
  return response
}

self.addEventListener('fetch',e=>{
  const {request}=e
  if(request.method!=='GET'||!request.url.startsWith(scope)||request.headers.has('Range'))return
  const path=request.url.slice(scope.length).split('#')[0]
  if(request.mode==='navigate'){
    if(path.split('?')[0]&&path.split('?')[0]!=='index.html')return
    manifest=readManifest(true)
    e.respondWith(page(e))
  }else if(path&&!path.includes('?')&&path!=='manifest.json')e.respondWith(asset(e,path))
})
