import assert from 'node:assert/strict';
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,rmSync,statSync,symlinkSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';

/** Run source-bound profile generators without rewriting live src files while
 * other test workers/esbuild/Vite read them. Generator bytes remain unchanged. */
export function assertProfileRegeneration(generator,output){
  const before=readFileSync(output),modified=statSync(output,{bigint:true}).mtimeNs;
  const root=mkdtempSync(join(tmpdir(),'hok-profile-regeneration-'));
  try{
    for(const folder of ['public','docs','test-fixtures'])symlinkSync(resolve(folder),join(root,folder),'dir');
    mkdirSync(join(root,dirname(generator)),{recursive:true});mkdirSync(join(root,'src'));
    copyFileSync(generator,join(root,generator));
    const run=spawnSync('python3',[join(root,generator)],{encoding:'utf8',cwd:root});
    assert.equal(run.status,0,run.stderr);assert.deepEqual(readFileSync(join(root,output)),before);
    assert.equal(statSync(output,{bigint:true}).mtimeNs,modified,'Regeneration must leave the live profile untouched');
  }finally{rmSync(root,{recursive:true,force:true});}
}
