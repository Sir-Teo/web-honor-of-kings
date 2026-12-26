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
  const response=fetch(index,{cache:'no-cache'})
  e.waitUntil(Promise.all([refresh(response),self.clients.claim()]))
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

async function prune(previous,files){
  // Other deployments on this origin can use the same cache, including
  // installations nested under this scope. Remove only our own old keys.
  const cache=await caches.open(store)
  for(const [path,hash] of Object.entries(previous)){
    if(files[path]!==hash)await cache.delete(keyFor(path,hash))
  }
}
async function saved(url){
  try{return await (await caches.open(store)).match(url)}catch{}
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
async function cachedManifest(){
  return parseManifest(await saved(listing))
}

// The entry page and manifest can reach a CDN edge at different times.
// Keep the last working pair until the new page names this exact listing.
function refresh(page){
  const previous=cachedManifest()
  const update=Promise.all([page.then(r=>r.clone()),fetch(listing,{cache:'no-cache'})])
    .then(async([entry,response])=>{
      if(!entry.ok||!response.ok)return previous
      const files=await parseManifest(response.clone())
      if(!files)return previous
      const hash=await digest(await response.clone().arrayBuffer())
      // Older pages lack the revision tag. They can still fill the asset
      // cache, but cannot replace a verified page and listing.
      if(!(await entry.clone().text()).includes('data-manifest="'+hash+'"'))return await previous??files
      if(manifest!==update)return files
      await Promise.all([put(index,entry),put(listing,response)])
      const old=await previous
      if(old&&manifest===update)prune(old,files).catch(()=>{})
      return files
    }).catch(async()=>{
      const files=await previous
      // Retry after a transient failure during a first installation.
      if(!files&&manifest===update)manifest=null
      return files
    })
  manifest=update
  return update
}

async function page(e){
  const request=fetch(e.request.url,{cache:'no-cache'})
  e.waitUntil(refresh(request))
  try{return await request}
  catch(error){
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
function currentManifest(){
  if(manifest===null)return refresh(fetch(index,{cache:'no-cache'}))
  return manifest??=cachedManifest()
}
// Only copy resources actually loaded before activation, using the same
// byte check as a normal fetch. Leave draft and battle downloads lazy.
self.addEventListener('message',e=>{
  if(!Array.isArray(e.data?.lobby))return
  e.waitUntil(currentManifest().then(files=>{
    if(!files)return
    const paths=new Set(e.data.lobby)
    return Promise.allSettled(Object.entries(files).filter(([path])=>paths.has(scope+path)).map(async([path,hash])=>{
      if(await saved(keyFor(path,hash)))return
      const response=await fetch(scope+path,{cache:'force-cache',mode:'same-origin'})
      if(response.status===200)await keep(path,hash,response)
    }))
  }))
})
async function asset(e,path){
  const files=await currentManifest()
  const hash=files&&Object.hasOwn(files,path)&&files[path]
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
    e.respondWith(page(e))
  }else if(path&&!path.includes('?')&&path!=='manifest.json')e.respondWith(asset(e,path))
})
