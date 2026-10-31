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
  for(const name of await readdir('src'))if(name!=='game.ts')await symlink(join(process.cwd(),'src',name),join(root,'src',name));
  await writeFile(join(root,'src/game.ts'),sourceBytes);
  return await run(root);
 }finally{await rm(root,{recursive:true,force:true});}
}
