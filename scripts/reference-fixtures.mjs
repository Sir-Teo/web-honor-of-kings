/** Read-only portability bridge for immutable historical capture paths. */
import fs from 'node:fs';import promises from 'node:fs/promises';import{syncBuiltinESMExports}from'node:module';
import{fileURLToPath}from'node:url';import{resolve}from'node:path';import{gunzipSync}from'node:zlib';import{createHash}from'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url)),fixtureRoot=new URL('../test-fixtures/native-reference/',import.meta.url);
const originalSync=fs.readFileSync,originalRead=fs.readFile,originalPromise=promises.readFile;
const manifest=JSON.parse(originalSync(new URL('manifest.json',fixtureRoot),'utf8')),cache=new Map();
function pathName(value){return value instanceof URL?fileURLToPath(value):Buffer.isBuffer(value)?value.toString():typeof value==='string'?value:null;}
function repositoryPath(value){const name=pathName(value);return name?.startsWith(manifest.originalRepositoryRoot)?resolve(root,name.slice(manifest.originalRepositoryRoot.length)):value;}
function fixture(value,options){
 const name=pathName(value);if(!name?.startsWith(manifest.originalRoot))return null;
 const key=name.slice(manifest.originalRoot.length),entry=manifest.files[key];
 if(!entry){const error=new Error('Unpackaged reference input: '+key);error.code='ENOENT';throw error;}
 let data=cache.get(entry.sha256);
 if(!data){data=gunzipSync(originalSync(new URL('blobs/'+entry.sha256+'.gz',fixtureRoot)));
  if(data.length!==entry.bytes||createHash('sha256').update(data).digest('hex')!==entry.sha256)throw new Error('Reference fixture integrity failure: '+key);
  cache.set(entry.sha256,data);
 }
 const encoding=typeof options==='string'?options:options?.encoding;
 return{value:encoding?data.toString(encoding):Buffer.from(data)};
}
fs.readFileSync=function(path,options){const archived=fixture(path,options);return archived?archived.value:originalSync.call(this,repositoryPath(path),options);};
fs.readFile=function(path,options,callback){
 if(typeof options==='function'){callback=options;options=undefined;}
 try{const archived=fixture(path,options);if(archived){queueMicrotask(()=>callback(null,archived.value));return;}}
 catch(error){queueMicrotask(()=>callback(error));return;}
 return originalRead.call(this,repositoryPath(path),options,callback);
};
promises.readFile=async function(path,options){const archived=fixture(path,options);return archived?archived.value:originalPromise.call(this,repositoryPath(path),options);};
syncBuiltinESMExports();
