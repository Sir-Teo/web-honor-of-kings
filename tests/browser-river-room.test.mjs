import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {WebSocket} from 'ws';
import {installRiverRooms} from '../scripts/river-room.mjs';

test('co-op relay pairs one guest with its host, drops repeated commands, and cleans up', {timeout:8000}, async()=>{
  const httpServer=createServer();
  installRiverRooms({httpServer});
  httpServer.listen(0,'127.0.0.1');await once(httpServer,'listening');
  const address='127.0.0.1:'+httpServer.address().port,clients=[];
  async function connect(){
    const client=new WebSocket('ws://'+address+'/river-room',{origin:'http://'+address});
    clients.push(client);await once(client,'open');return client;
  }
  const send=(client,value)=>client.send(JSON.stringify(value));
  const receive=async client=>JSON.parse((await once(client,'message'))[0].toString());
  try{
    const host=await connect();
    send(host,{type:'create'});
    const {key}=await receive(host);assert.match(key,/^[0-9a-f]{32}$/);
    const join=async()=>{
      const guest=await connect(),messages=Promise.all([receive(host),receive(guest)]);
      send(guest,{type:'join',key});assert.deepEqual(await messages,[{type:'joined'},{type:'joined'}]);
      return guest;
    };
    const guest=await join();
    const extra=await connect();send(extra,{type:'join',key});
    assert.equal((await once(extra,'close'))[0],1008);
    send(host,{type:'state',sequence:0,data:{score:[1,2]}});
    assert.deepEqual((await receive(guest)).data.score,[1,2]);
    send(guest,{type:'command',sequence:3,command:{kind:'stop'}});
    assert.equal((await receive(host)).sequence,3);
    send(guest,{type:'command',sequence:3,command:{kind:'stop'}});
    send(guest,{type:'command',sequence:4,command:{kind:'cast',slot:1}});
    assert.equal((await receive(host)).sequence,4);
    guest.close();assert.equal((await receive(host)).type,'left');
    const replacement=await join();host.close();
    assert.equal((await once(replacement,'close'))[0],1000);
    const late=await connect();send(late,{type:'join',key});
    assert.equal((await once(late,'close'))[0],1008);
  } finally {
    for(const ws of clients)ws.terminate();
    httpServer.close();
  }
});
