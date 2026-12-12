// Only the host runs the simulation. Room keys are random invite capabilities,
// held in memory and sent in the initial message rather than an HTTP query.
import {randomBytes} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';

export function installRiverRooms(server) {
  if (!server.httpServer) return;
  const rooms = new Map();
  const sockets = new WebSocketServer({noServer:true,maxPayload:65536,perMessageDeflate:false});
  const send=(ws,data)=>{
    if(ws?.readyState===WebSocket.OPEN && ws.bufferedAmount<131072)ws.send(JSON.stringify(data));
  };
  server.httpServer.on('upgrade',(request,socket,head)=>{
    if(request.url!=='/river-room')return;
    const origin=request.headers.origin;
    if(!origin || ![request.headers.host,request.headers['x-forwarded-host']].some(host=>
        origin==='https://'+host || origin==='http://'+host) || sockets.clients.size>=64){
      socket.destroy();return;
    }
    sockets.handleUpgrade(request,socket,head,ws=>sockets.emit('connection',ws));
  });
  sockets.on('connection',ws=>{
    let room, lastSequence=-1, budget=30, tick=Date.now();
    const timer=setTimeout(()=>{if(!room)ws.close(1008,'Join timeout');},5000);
    ws.on('error',()=>ws.terminate());
    ws.on('message',(bytes,binary)=>{
      if(binary)return ws.close(1003);
      const now=Date.now();
      if(now-tick>=1000){tick=now;budget=30;}
      if(--budget<0)return ws.close(1008,'Too many updates');
      let m;
      try {m=JSON.parse(bytes.toString());}catch{return ws.close(1007);}
      if(!room){
        if(m?.type==='create'){
          const key=randomBytes(16).toString('hex');
          room={key,host:ws};rooms.set(key,room);send(ws,{type:'created',key});
        }else if(m?.type==='join'){
          const candidate=rooms.get(m.key);
          if(!candidate || candidate.guest)return ws.close(1008,'Invite expired or seat taken');
          room=candidate;room.guest=ws;
          send(room.host,{type:'joined'});send(ws,{type:'joined'});
        }else ws.close(1008);
        return;
      }
      if(!Number.isSafeInteger(m?.sequence) || m.sequence<=lastSequence)return;
      lastSequence=m.sequence;
      if(ws===room.host && m.type==='state') send(room.guest,m);
      if(ws===room.guest && m.type==='command' && bytes.length<512)send(room.host,m);
    });
    ws.on('close',()=>{
      clearTimeout(timer);
      if(!room)return;
      if(room.host===ws){rooms.delete(room.key);room.guest?.close(1000,'Host left');}
      else if(room.guest===ws){room.guest=undefined;send(room.host,{type:'left'});}
    });
  });
  // A silent network loss must hand control back to the bot.
  const waiting=new WeakSet();
  sockets.on('connection',ws=>ws.on('pong',()=>waiting.delete(ws)));
  const heartbeat=setInterval(()=>{
    for(const ws of sockets.clients){
      if(waiting.has(ws))ws.terminate();
      else if(ws.readyState===WebSocket.OPEN){waiting.add(ws);ws.ping();}
    }
  },5000);
  heartbeat.unref();
  server.httpServer.once('close',()=>{clearInterval(heartbeat);sockets.close();});
}
