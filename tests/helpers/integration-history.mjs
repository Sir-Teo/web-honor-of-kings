import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {assertSourceBinding} from './source-history.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
/** Authenticate each declared historical stage and its explicit archived terminal source. */
export async function assertImplementationSupersessions({proofPath,proofSha256,collection,row,stages}){
 const initialRaw=await readFile(proofPath);assert.equal(sha(initialRaw),proofSha256);
 const initial=JSON.parse(initialRaw),initialRows=initial[collection].filter(r=>r.path===row.path);
 assert.equal(initialRows.length,1);assert.deepEqual(initialRows[0],row);
 let terminal=row,previous={proofPath,proofSha256,collection,role:row.role,sha256:row.sha256};
 const seen=new Set([proofPath]);
 for(const stage of stages){
  assert.ok(!seen.has(stage.proofPath),'Integration proof cycle');seen.add(stage.proofPath);
  const nextRaw=await readFile(stage.proofPath);assert.equal(sha(nextRaw),stage.proofSha256);
  const next=JSON.parse(nextRaw),chains=next.supersessions.filter(c=>c.path===row.path);
  assert.equal(chains.length,1,'Exactly one declared supersession for this implementation');
  const chain=chains[0],history=Array.isArray(chain.historical)?chain.historical:[chain.historical];
  const matches=history.filter(h=>h.proofPath===previous.proofPath&&h.collection===previous.collection);
  assert.equal(matches.length,1,'Exact predecessor collection is required');assert.deepEqual(matches[0],previous);
  const nextRows=next.implementation.filter(r=>r.path===row.path);assert.equal(nextRows.length,1);assert.deepEqual(chain.current,nextRows[0]);
  assert.equal(chain.current.role,row.role);assert.notEqual(chain.current.sha256,terminal.sha256,'A supersession must change the implementation digest');
  terminal=chain.current;previous={proofPath:stage.proofPath,proofSha256:stage.proofSha256,collection:'implementation',role:terminal.role,sha256:terminal.sha256};
 }
 await assertSourceBinding(terminal);
 return terminal;
}
