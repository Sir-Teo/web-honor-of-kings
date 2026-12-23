import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {heroes} from '../web/heroes.js'

const files=['README.md',...readdirSync('docs').filter(name=>name.endsWith('.md')).map(name=>'docs/'+name)]
const guides=new Map(files.map(path=>[resolve(path),readFileSync(path,'utf8')]))
const slug=title=>title.toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu,'').replaceAll(' ','-')

test('guide links and referenced project files resolve locally',()=>{
  const headings=new Map()
  for(const [file,body] of guides){
    const sections=new Set()
    for(const [,heading] of body.matchAll(/^#{1,6} (.+)$/gm)){
      const id=slug(heading)
      assert.ok(!sections.has(id),file+' has a duplicate heading link #'+id)
      sections.add(id)
    }
    headings.set(file,sections)
  }
  for(const [file,body] of guides){
    for(const [,link] of body.matchAll(/\]\(([^ )]+)\)/g)){
      if(/^(?:\w+:|\/\/)/.test(link))continue
      const [path,section]=link.split('#')
      const target=path?resolve(dirname(file),decodeURIComponent(path)):file
      assert.ok(existsSync(target),file+' → '+link)
      if(section&&target.endsWith('.md')){
        assert.ok(headings.get(target)?.has(decodeURIComponent(section)),file+' → '+link)
      }
    }
    for(const [script] of body.matchAll(/\b(?:tests|tools|web)\/[\w./-]+\.(?:[cm]?js|py|css|json)\b/g)){
      assert.ok(existsSync(script),file+' → '+script)
    }
  }
})

test('the guide index reaches every topic and the test index lists each script once',()=>{
  const index=guides.get(resolve('docs/README.md'))
  const links=new Set(Array.from(index.matchAll(/\]\(([^)#]+\.md)/g),m=>resolve('docs',m[1])))
  for(const file of guides.keys()){
    if(file!==resolve('docs/README.md'))assert.ok(links.has(file),'Missing guide link to '+file)
  }
  const checks=guides.get(resolve('docs/checks.md'))
  const listed=new Set()
  for(const [,path] of checks.matchAll(/\]\(\.\.\/tests\/([^)]+)\)/g)){
    assert.ok(!listed.has(path),'Duplicate test listing for '+path)
    listed.add(path)
  }
  const scripts=readdirSync('tests',{withFileTypes:true})
    .filter(entry=>entry.isFile()&&/\.(?:[cm]?js|py)$/.test(entry.name))
    .map(entry=>entry.name)
  for(const script of scripts)assert.ok(listed.has(script),'Missing test listing for '+script)
  assert.equal(listed.size,scripts.length)
})

test('each playable hero has a direct link to their own section',()=>{
  const guide=guides.get(resolve('docs/heroes.md'))
  const checks=guides.get(resolve('docs/checks.md'))
  for(const {name} of heroes){
    assert.ok(checks.includes('['+name+'](heroes.md#'+slug(name)+')'),name)
    assert.ok(guide.includes('['+name+'](#'+slug(name)+')'),name)
    assert.equal(guide.split('\n## '+name+'\n').length,2,name)
  }
})
