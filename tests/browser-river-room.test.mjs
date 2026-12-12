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

test('5v5 room assigns nine independent seats, routes team-only frames, reuses a vacant seat and closes both invites', {timeout:10000},async()=>{
  const httpServer=createServer();installRiverRooms({httpServer});
  httpServer.listen(0,'127.0.0.1');await once(httpServer,'listening');
  const address='127.0.0.1:'+httpServer.address().port,clients=[];
  async function open(){
    const ws=new WebSocket('ws://'+address+'/river-room',{origin:'http://'+address});
    clients.push(ws);await once(ws,'open');return ws;
  }
  const read=async ws=>JSON.parse((await once(ws,'message'))[0].toString());
  const send=(ws,msg)=>ws.send(JSON.stringify(msg));
  try{
    const host=await open();
    send(host,{type:'create',match:true});
    const {key,redKey}=await read(host);
    assert.match(redKey,/^[0-9a-f]{32}$/);assert.notEqual(key,redKey);
    const seats=[];
    async function take(slot){
      const guest=await open(),join=Promise.all([read(host),read(guest)]);
      send(guest,{type:'join',key:slot<5?key:redKey,slot:1});
      for(const message of await join)assert.deepEqual(message,{type:'joined',slot});
      seats[slot]=guest;
    }
    for(let i=1;i<=9;i++)await take(i);
    for(const k of [key,redKey]){
      const extra=await open();send(extra,{type:'join',key:k});assert.equal((await once(extra,'close'))[0],1008);
    }
    const packets=seats.slice(1).map(read);
    send(host,{type:'state',team:'blue',sequence:0,data:'blue vision'});
    send(host,{type:'state',team:'red',sequence:1,data:'red vision'});
    for(const [i,packet] of (await Promise.all(packets)).entries())assert.equal(packet.data,i<4?'blue vision':'red vision');
    for(let slot=1;slot<=9;slot++){
      send(seats[slot],{type:'command',slot:1,sequence:0,command:{kind:'stop'}});
      assert.equal((await read(host)).slot,slot);
    }
    seats[8].close();
    assert.deepEqual(await read(host),{type:'left',slot:8});
    await take(8);
    const closed=seats.slice(1).map(ws=>once(ws,'close'));host.close();await Promise.all(closed);
    for(const k of [key,redKey]){
      const late=await open();send(late,{type:'join',key:k});assert.equal((await once(late,'close'))[0],1008);
    }
  } finally {for(const ws of clients)ws.terminate();httpServer.close();}
});
