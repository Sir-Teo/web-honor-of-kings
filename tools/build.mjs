// Build the static site for GitHub Pages. Ordinary play and development
// serve web/ directly and never need this step.
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {extname,join,resolve,sep} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {packMotion} from '../server-motion.js'
import {packTerrain} from '../server-terrain.js'
import {packedPrefix} from '../web/terrain-data.js'

const root=fileURLToPath(new URL('../',import.meta.url)),web=join(root,'web')
const marker='deployment.json'
const hash=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,16)

// Static hosts cannot negotiate content types, so replace the files with
// the compact formats that server.js sends. The client detects both.
export function packAssets(out){
  let clips=0
  const folder=join(out,'assets')
  for(const name of readdirSync(folder)){
    if(!name.endsWith('.json'))continue
    const file=join(folder,name),clip=JSON.parse(readFileSync(file))
    const packed=packMotion(clip)
    if(!packed)continue
    writeFileSync(file,packed)
    clips++
  }
  const scene=join(folder,'terrain','scene.bin')
  const layout=JSON.parse(readFileSync(join(folder,'terrain','scene.json')))
  writeFileSync(scene,Buffer.concat([Buffer.from(packedPrefix),packTerrain(readFileSync(scene),layout)]))
  return clips
}

// List everything except the entry page and the worker's own files.
export function fileHashes(out){
  const skip=/^(?:index\.html|manifest\.json|sw\.js|\.nojekyll|deployment\.json|\.git(?:\/.*)?)$/
  return Object.fromEntries(readdirSync(out,{recursive:true,withFileTypes:true})
    .filter(entry=>entry.isFile())
    .map(entry=>join(entry.parentPath,entry.name))
    .map(file=>[file.slice(out.length+1).split(sep).join('/'),file])
    .filter(([path])=>!skip.test(path)).sort(([a],[b])=>a<b?-1:1)
    .map(([path,file])=>[path,hash(readFileSync(file))]))
}

// Everything a chunk imports statically, itself included.
export function chunkGraph(outputs,entry){
  const files=new Set([entry])
  for(const file of files)for(const {path,kind} of outputs[file].imports)
    if(kind==='import-statement')files.add(path)
  return [...files]
}

function esbuild(args){
  const command=process.env.ESBUILD||'npx'
  const prefix=process.env.ESBUILD?[]:['--yes','esbuild@0.28.2']
  const {status,stdout,stderr,error}=spawnSync(command,[...prefix,...args],
    {cwd:web,encoding:'utf8',maxBuffer:64*1024*1024,shell:process.platform==='win32'})
  if(status!==0)throw Error('esbuild failed\n'+(error?.message||stderr))
  return stdout
}

// A split bundle can evaluate a cycle in a different order from the
// source modules. Load the same two entries as a fresh Start Battle.
export function verifyGameEntries(client,battle){
  const check=spawnSync(process.execPath,['--input-type=module','-e',`
    try {
      const {draft}=await import(process.argv[1])
      const {start}=await import(process.argv[2])
      if(typeof draft!=='function'||typeof start!=='function')throw Error('Missing draft or start')
    }catch(error){
      console.error(error)
      process.exitCode=1
    }`,pathToFileURL(client).href,pathToFileURL(battle).href],{encoding:'utf8'})
  if(check.status!==0)throw Error('Cannot initialize built game modules\n'+(check.error?.message||check.stderr))
}

export function build(out){
  // Only ever replace a directory that an earlier build created.
  if(existsSync(out)&&readdirSync(out).some(name=>name!=='.git')&&!existsSync(join(out,marker)))
    throw Error(out+' is not empty and was not created by this tool')
  mkdirSync(out,{recursive:true})
  // Validate the new site before replacing a working build. The output
  // can be a checkout of the Pages branch, so leave its repository alone.
  const old=readdirSync(out).filter(name=>name!=='.git')
  const stage=mkdtempSync(resolve(out,'.build-'))
  try{
    const result=buildSite(stage)
    for(const name of old)rmSync(join(out,name),{recursive:true,force:true})
    for(const name of readdirSync(stage))renameSync(join(stage,name),join(out,name))
    return result
  }finally{rmSync(stage,{recursive:true,force:true})}
}

export function copyAssets(source,target){
  // A local APK ignored by Git must never end up on the static site.
  cpSync(source,target,{recursive:true,filter:file=>!['.js','.apk'].includes(extname(file).toLowerCase())})
}

function buildSite(out){
  copyAssets(join(web,'assets'),join(out,'assets'))
  const clips=packAssets(out)

  const meta=join(out,'meta.json')
  esbuild(['main.js','--bundle','--splitting','--format=esm','--target=es2022','--minify',
    '--entry-names=app-[hash]','--chunk-names=chunk-[hash]','--outdir='+out,'--metafile='+meta,'--log-level=error'])
  const outputs=Object.fromEntries(Object.entries(JSON.parse(readFileSync(meta)).outputs)
    .map(([file,info])=>[resolve(web,file),{...info,imports:info.imports.map(i=>({...i,path:resolve(web,i.path)}))}]))
  rmSync(meta)
  const find=name=>Object.keys(outputs).find(file=>outputs[file].entryPoint===name)
  verifyGameEntries(find('client.js'),find('battle.js'))
  const entry=find('main.js'),startup=chunkGraph(outputs,entry)
  const draft=chunkGraph(outputs,find('client.js')).filter(file=>!startup.includes(file))
  const match=chunkGraph(outputs,find('battle.js')).filter(file=>!startup.includes(file)&&!draft.includes(file))
  const url=file=>file.slice(out.length+1).split(sep).join('/')

  let html=readFileSync(join(web,'index.html'),'utf8')
  const sheets=[...html.matchAll(/<link rel="stylesheet" href="([^"]+)">\n/g)]
  // Large stdin writes through the esbuild CLI wrapper can stall spawnSync on macOS.
  const source=resolve(out,'styles-source.css')
  writeFileSync(source,sheets.map(([,file])=>readFileSync(join(web,file),'utf8')).join('\n'))
  let css
  try{css=esbuild([source,'--minify','--log-level=error'])}
  finally{rmSync(source,{force:true})}
  const style='style-'+hash(css)+'.css'
  writeFileSync(join(out,style),css)
  // The guide is bundled in the lobby, but its icons are only requested
  // when the player opens it. Include those small files in offline startup.
  const guideIcons=[...readFileSync(join(web,'main.js'),'utf8').matchAll(/<img src="(assets\/[^"]+\.png)"/g)]
    .map(([,file])=>file)
  const head=[`<link rel="stylesheet" href="${style}">`,
    ...startup.filter(file=>file!==entry).map(file=>`<link rel="modulepreload" href="${url(file)}">`)]
  html=html.replace(sheets[0][0],head.join('\n')+'\n')
  for(const [tag] of sheets.slice(1))html=html.replace(tag,'')
  html=html.replace('<script type="module" src="main.js"></script>',`<script type="module" src="${url(entry)}"></script>
<script type="application/json" id="matchScripts">${JSON.stringify(match.map(url))}</script>
<script>
// Fetch hero selection once the lobby is complete, without running it.
addEventListener('load',()=>{
  // The first visit loaded the lobby before a worker could intercept it.
  const worker=navigator.serviceWorker
  const lobby=worker&&!worker.controller?performance.getEntriesByType('resource').map(r=>r.name):[]
  if(navigator.onLine){
    const guide=${JSON.stringify([...guideIcons,'assets/select-down.png'])}
    lobby.push(...guide.map(path=>new URL(path,document.baseURI).href))
    if(!navigator.connection?.saveData){
      const icon=document.querySelector('link[rel=icon]')
      if(icon)lobby.push(icon.href)
      lobby.push(new URL('assets/audio/button.wav',document.baseURI).href)
      for(const href of ${JSON.stringify(draft.map(url))})
        document.head.append(Object.assign(document.createElement('link'),{rel:'prefetch',as:'script',href}))
    }
  }
  worker?.register('sw.js').then(async()=>{
    if(lobby.length)(await worker.ready).active?.postMessage({lobby})
  }).catch(()=>{})
})
</script>`)
  if(html.includes('main.js')||!html.includes(url(entry)))throw Error('index.html no longer matches the build')
  const manifest=JSON.stringify(fileHashes(out))
  const required=[style,...startup.map(url)].join(' ')
  html=html.replace('<head>',`<head data-manifest="${hash(manifest)}" data-startup="${required}">`)
  writeFileSync(join(out,'index.html'),html)
  writeFileSync(join(out,'.nojekyll'),'')
  cpSync(join(root,'tools/pages-worker.js'),join(out,'sw.js'))
  writeFileSync(join(out,'manifest.json'),manifest)
  const commit=spawnSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).stdout?.trim()
  writeFileSync(join(out,marker),JSON.stringify({sourceCommit:commit||null,build:'node tools/build.mjs',entry:url(entry)},null,2)+'\n')
  const kb=files=>Math.round(files.reduce((sum,file)=>sum+outputs[file].bytes,0)/1000)
  return {entry:url(entry),clips,'lobby KB':kb(startup),'draft KB':kb(draft),'match KB':kb(match),
    'all scripts KB':kb(Object.keys(outputs))}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const out=resolve(process.argv[2]||join(root,'dist'))
  console.log('Built '+out,build(out))
}
