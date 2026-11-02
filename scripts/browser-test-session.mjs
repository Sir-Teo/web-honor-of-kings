import {spawn} from 'node:child_process';
import {access,mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

class Protocol {
  pending=new Map();sequence=0;errors=[];requests=[];
  constructor(socket){
    this.socket=socket;
    socket.addEventListener('message',event=>{
      const message=JSON.parse(event.data),pending=this.pending.get(message.id);
      if(pending){
        this.pending.delete(message.id);clearTimeout(pending.timer);
        if(message.error)pending.reject(new Error(`${pending.method}: ${message.error.message}`));
        else pending.resolve(message.result);
      }else if(message.method==='Runtime.exceptionThrown')this.errors.push(message.params.exceptionDetails);
      else if(message.method==='Log.entryAdded'&&message.params.entry.level==='error')this.errors.push(message.params.entry);
      else if(message.method==='Network.requestWillBeSent')this.requests.push(message.params.request.url);
    });
    socket.addEventListener('close',()=>{
      for(const pending of this.pending.values()){clearTimeout(pending.timer);pending.reject(new Error(`${pending.method}: browser connection closed`));}
      this.pending.clear();
    });
  }
  static async connect(url){
    const socket=new WebSocket(url);
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{socket.close();reject(new Error('Browser connection timed out'));},5000);
      socket.addEventListener('open',()=>{clearTimeout(timer);resolve();},{once:true});
      socket.addEventListener('error',()=>{clearTimeout(timer);reject(new Error('Browser connection failed'));},{once:true});
    });
    return new Protocol(socket);
  }
  call(method,params={},timeoutMs=5000){
    return new Promise((resolve,reject)=>{
      if(this.socket.readyState!==WebSocket.OPEN){reject(new Error(`${method}: browser connection unavailable`));return;}
      const id=++this.sequence,timer=setTimeout(()=>{
        this.pending.delete(id);reject(new Error(`${method}: response timed out after ${timeoutMs}ms`));
      },timeoutMs);
      this.pending.set(id,{method,resolve,reject,timer});
      this.socket.send(JSON.stringify({id,method,params}));
    });
  }
  close(){this.socket.close();}
}

class TestPage {
  constructor(protocol,close){this.protocol=protocol;this.close=close;}
  get errors(){return this.protocol.errors;}
  get requests(){return this.protocol.requests;}
  call(...args){return this.protocol.call(...args);}
  /** Self-contained function plus JSON arguments; no nested source-string quoting. */
  async evaluate(fn,...args){
    if(typeof fn!=='function')throw new TypeError('Pass a self-contained browser function');
    const result=await this.call('Runtime.evaluate',{
      expression:`(${fn.toString()})(...${JSON.stringify(args)})`,returnByValue:true,awaitPromise:true,
    });
    if(result.exceptionDetails)throw new Error(`Browser evaluation: ${result.exceptionDetails.exception?.description??result.exceptionDetails.text}`);
    return result.result.value;
  }
  async waitFor(label,fn,...args){
    const deadline=performance.now()+5000;
    do{if(await this.evaluate(fn,...args))return;await delay(25);}while(performance.now()<deadline);
    throw new Error(`Browser condition timed out: ${label}`);
  }
  touch(type,points=[]){
    if((type==='touchEnd'||type==='touchCancel')&&points.length)throw new Error('CDP ends all fingers; end/cancel requires an empty point list');
    return this.call('Input.dispatchTouchEvent',{type,touchPoints:points});
  }
}

async function findChrome(){
  const candidates=process.platform==='darwin'?['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']:
    process.platform==='win32'?[join(process.env.PROGRAMFILES??'C:/Program Files','Google/Chrome/Application/chrome.exe')]:
    ['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'];
  for(const path of candidates){try{await access(path);return path;}catch{}}
  throw new Error('Chrome/Chromium not found; pass --chrome /absolute/path or set HOK_CHROME_BIN');
}

/** Isolated browser/profile/ephemeral port. Never attaches to a user's browser. */
export async function launchTestBrowser({executable,headed=false,signal}={}){
  signal?.throwIfAborted();
  if(typeof WebSocket!=='function')throw new Error('This Node runtime does not provide WebSocket');
  executable??=process.env.HOK_CHROME_BIN??await findChrome();
  const profile=await mkdtemp(join(tmpdir(),'hok-browser-test-'));
  let child;
  try{
    child=spawn(executable,[`--user-data-dir=${profile}`,'--remote-debugging-port=0','--remote-debugging-address=127.0.0.1',
      '--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking',
      ...headed?[]:['--headless=new'],'about:blank'],{stdio:['ignore','ignore','pipe']});
  }catch(error){await rm(profile,{recursive:true,force:true});error.browserCleanup={browserExited:true,profileRemoved:true};throw error;}
  let spawnError,stderr='',protocol,port,closing;
  const pages=new Set();
  const terminal=new Promise(resolve=>{child.once('exit',resolve);child.once('error',error=>{spawnError=error;resolve();});});
  child.stderr.on('data',bytes=>{stderr=(stderr+bytes).slice(-8000);});
  const exited=()=>!!spawnError||child.exitCode!==null||child.signalCode!==null;
  const close=()=>closing??=(async()=>{
    for(const page of [...pages])await page.close().catch(()=>{});
    if(protocol&&!exited())await protocol.call('Browser.close',{},1000).catch(()=>{});
    if(!exited())await Promise.race([terminal,delay(1500,undefined,{ref:false})]);
    if(!exited()){child.kill('SIGTERM');await Promise.race([terminal,delay(1500,undefined,{ref:false})]);}
    if(!exited()){child.kill('SIGKILL');await terminal;}
    protocol?.close();
    await rm(profile,{recursive:true,force:true});
    return{browserExited:exited(),profileRemoved:true,pid:child.pid,port};
  })();
  try{
    const deadline=performance.now()+15000;
    while(performance.now()<deadline){
      signal?.throwIfAborted();
      if(exited())throw new Error(`Chrome failed to start: ${spawnError?.message??stderr}`);
      let active;
      try{active=await readFile(join(profile,'DevToolsActivePort'),'utf8');}catch(error){if(error.code!=='ENOENT')throw error;}
      if(active){
        const lines=active.trim().split('\n');port=Number(lines[0]);
        if(!Number.isInteger(port)||port<1||port>65535||!lines[1]?.startsWith('/devtools/browser/'))throw new Error('Invalid owned Chrome debugging endpoint');
        protocol=await Protocol.connect(`ws://127.0.0.1:${port}${lines[1]}`);break;
      }
      await delay(25);
    }
    if(!protocol)throw new Error('Chrome startup timed out');
    signal?.throwIfAborted();
    return{
      close,
      async page({url,width=390,height=844}={}){
        if(closing)throw new Error('Test browser is closing');
        // A fresh target isolates Chromium touch state across scenarios.
        const {targetId}=await protocol.call('Target.createTarget',{url:'about:blank'});
        let channel,page;
        try{
          const targets=await(await fetch(`http://127.0.0.1:${port}/json/list`,{signal:AbortSignal.timeout(5000)})).json();
          const target=targets.find(target=>target.id===targetId);if(!target)throw new Error('Owned browser target unavailable');
          channel=await Protocol.connect(target.webSocketDebuggerUrl);
          page=new TestPage(channel,async()=>{
            if(!pages.delete(page))return;
            await channel.call('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]},300).catch(()=>{});
            try{await protocol.call('Target.closeTarget',{targetId});}finally{channel.close();}
          });
          pages.add(page);
          for(const method of ['Runtime.enable','Page.enable','Network.enable','Log.enable'])await channel.call(method);
          await channel.call('Page.bringToFront');await channel.call('Emulation.setFocusEmulationEnabled',{enabled:true});
          await channel.call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
          await channel.call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
          if(url){const result=await channel.call('Page.navigate',{url});if(result.errorText)throw new Error(`Browser navigation failed: ${result.errorText}`);}
          return page;
        }catch(error){
          if(page)await page.close().catch(()=>{});
          else{channel?.close();await protocol.call('Target.closeTarget',{targetId}).catch(()=>{});}
          throw error;
        }
      },
    };
  }catch(error){const cleanup=await close();if(error&&typeof error==='object')error.browserCleanup=cleanup;throw error;}
}
