// Local iteration on the same files as node --test tests/*.test.js.
// Node still schedules parallel processes and reports failures directly.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {availableParallelism} from 'node:os'
import {basename,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'

const root=fileURLToPath(new URL('../',import.meta.url))
const fullMatch=new Set(['arcana','jungle','map-recording','match'])
const suite=file=>basename(file,'.test.js')

export function selectTests(files,filters){
  if(!filters.length)return files
  const selected=new Set()
  for(const filter of filters){
    const name=basename(filter).toLowerCase()
    const matches=files.filter(file=>name.endsWith('.test.js')?basename(file).toLowerCase()===name:suite(file).toLowerCase().includes(name))
    if(!matches.length)throw Error('No test files match '+filter)
    for(const file of matches)selected.add(file)
  }
  return files.filter(file=>selected.has(file))
}

// Full simulations get their own CPU. Mocks, globals and networking
// fixtures get a fresh module graph. The rest can share imports.
export function groups(files,parallelism,source){
  const count=Math.min(12,Math.max(2,parallelism))
  if(files.length<=count)return files.map(file=>[file])
  const batches=Array.from({length:count},()=>[]),separate=[]
  let index=0
  for(const file of files){
    if(fullMatch.has(suite(file))||/\b(?:globalThis|global\.|process\.env|mock\.|createServer\(|fetch\()/.test(source(file))){
      separate.push([file])
    }else batches[index++%count].push(file)
  }
  return [...separate,...batches.filter(group=>group.length)]
}

async function main(){
  const {values,positionals}=parseArgs({allowPositionals:true,options:{
    watch:{type:'boolean',short:'w'},isolated:{type:'boolean'},help:{type:'boolean',short:'h'}
  }})
  if(values.help){
    console.log('node tools/test.mjs [--watch] [--isolated] [name or tests/file.test.js ...]')
    return
  }
  const files=selectTests(readdirSync(join(root,'tests')).filter(n=>n.endsWith('.test.js')).sort(),positionals)
  if(!files.length)throw Error('No test files found')
  const path=file=>join(root,'tests',file)
  const batches=values.isolated?files.map(file=>[file]):groups(files,availableParallelism(),file=>readFileSync(path(file),'utf8'))
  let dir
  try{
    const entries=batches.map((batch,i)=>{
      if(batch.length===1)return path(batch[0])
      if(!dir){
        mkdirSync(join(root,'.work'),{recursive:true})
        dir=mkdtempSync(join(root,'.work','tests-'))
      }
      const entry=join(dir,i+'.mjs')
      writeFileSync(entry,batch.map(file=>'import '+JSON.stringify(pathToFileURL(path(file)).href)).join('\n'))
      return entry
    })
    const args=['--test','--test-reporter=spec']
    if(values.watch)args.push('--watch')
    const child=spawn(process.execPath,[...args,...entries],{cwd:root,stdio:'inherit'})
    const interrupt=()=>child.kill('SIGINT')
    const terminate=()=>child.kill('SIGTERM')
    process.once('SIGINT',interrupt)
    process.once('SIGTERM',terminate)
    const [code,signal]=await once(child,'exit')
    process.exitCode=code??(signal==='SIGINT'?130:1)
  }finally{
    if(dir)rmSync(dir,{recursive:true,force:true})
  }
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  main().catch(error=>{console.error(error.message);process.exitCode=1})
}
