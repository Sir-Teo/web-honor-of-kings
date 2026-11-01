import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {assertImplementationSupersessions} from './integration-history.mjs';
import {RECALL_STAGE} from './recall-stage.mjs';
const proofPath='public/reference/native-entities/jungle-source-camp-integration.json',proofSha256='ade74d16fd2ce98659d00afebc27fb96b7a89b372f2b9c6bb6de079a6a154237';
const bytes=await readFile(proofPath);assert.equal(createHash('sha256').update(bytes).digest('hex'),proofSha256);
const source=JSON.parse(bytes).implementation.find(r=>r.role==='main');
export async function assertRecallMainSuccessor(historical){
 assert.deepEqual(historical,source);
 return assertImplementationSupersessions({proofPath,proofSha256,collection:'implementation',row:source,stages:[RECALL_STAGE]});
}
