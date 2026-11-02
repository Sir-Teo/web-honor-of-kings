import {historicalSource} from './source-history.mjs';
import {mkdtemp,realpath,symlink,cp,mkdir,readdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
/** Replay an immutable generator using its actual frozen Game bytes. Inputs
 * stay hash checked by that generator; the live working tree is never edited. */
export async function withHistoricalGame(sourceBytes,run){
 const root=await realpath(await mkdtemp(join(tmpdir(),'hok-source-history-')));
 try{
  for(const name of ['public','docs','tests','test-fixtures'])await symlink(join(process.cwd(),name),join(root,name));
  await cp('tools',join(root,'tools'),{recursive:true});await mkdir(join(root,'src'));
  const frozen=['main','native-battlefield','native-monster-overhead','browser-hero-cooldowns','browser-angela-r-cooldown-lifecycle'];
  const frozenFiles=['game.ts',...frozen.map(name=>name+'.ts')];
  for(const name of await readdir('src'))if(!frozenFiles.includes(name))await symlink(join(process.cwd(),'src',name),join(root,'src',name));
  await writeFile(join(root,'src/game.ts'),sourceBytes);
  for(const name of frozen)await writeFile(join(root,'src',name+'.ts'),await historicalSource('src/'+name+'.ts'));
  return await run(root);
 }finally{await rm(root,{recursive:true,force:true});}
}
