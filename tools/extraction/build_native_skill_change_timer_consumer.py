"""Bounded original IL2CPP timer decoder and linker consumer; no target calls."""
from pathlib import Path
import hashlib,json,sqlite3,struct,sys
from elftools.elf.elffile import ELFFile
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2]
REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/basic-input-route'))
from core_il2cpp import data,dis,p
sha=lambda b:hashlib.sha256(b).hexdigest()
with p.open('rb') as f:
 rel={r['r_offset']:r['r_addend'] for s in ELFFile(f).iter_sections() if s['sh_type']=='SHT_RELA' for r in s.iter_relocations()}
regions=[(0x5da6c08,0x1a0),(0x6297630,0x1ec),(0x5b9d24c,0x54),(0x6b969cc,8),(0x56a34d0,0x10)]
slots=[0xe9f5880,0xecfa120,0xe9cfef8,0xecd9d98,0xe9d1070,0xea23f88,0xe9aea90,0xecf9f58,0xe9d6270]
A=0x2000000;STOP=0x3000000
def machine():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set()
 def put(a,b):
  for q in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if q not in mapped:u.mem_map(q,4096);mapped.add(q)
  u.mem_write(a,b)
 def w(a,v,fmt='<Q'):put(a,struct.pack(fmt,v))
 put(A,bytes(0x20000));put(STOP,bytes(0x100))
 for a,n in regions:put(a,data(a,n))
 for a in [0xf719d10,0xf7199a8]:w(a,1,'<B')
 u.reg_write(UC_ARM64_REG_SP,A+0x1f000);u.reg_write(UC_ARM64_REG_LR,STOP)
 return u,put,w

def decoder(actor,slot,left,total):
 u,put,w=machine();packet=struct.pack('<IIII',1219,actor,left,total)+bytes([slot,170,170,170])
 put(A,packet);w(A+0x100,A+4);w(0xe9f5880,STOP+4);calls=[]
 def hook(u,a,n,_):
  if a==STOP:u.emu_stop()
  elif a==STOP+4:
   calls.append([u.reg_read(r) for r in [UC_ARM64_REG_W0,UC_ARM64_REG_W1,UC_ARM64_REG_W2,UC_ARM64_REG_W3]])
   u.emu_stop()
 u.hook_add(UC_HOOK_CODE,hook)
 u.reg_write(UC_ARM64_REG_X0,A+0x100);u.reg_write(UC_ARM64_REG_W1,1);u.reg_write(UC_ARM64_REG_W2,0)
 u.emu_start(0x5da6c08,STOP+0x100,count=1000)
 assert calls==[[actor,slot,left,total]]
 advance=struct.unpack('<Q',bytes(u.mem_read(A+0x100,8)))[0]-(A+4);assert advance==16
 return dict(packetHex=packet.hex(),typedArguments=calls[0],readerAdvancedBytes=advance,flatFormat=1)

def consumer(slot,left,total,manager=True,valid=True,component=True,present=True):
 u,put,w=machine();actor=A+0x1000;sc=A+0x2000;arr=A+0x3000;link=A+0x4000;timer=A+0x5000
 w(actor+0x48,sc if component else 0);w(sc+0x28,arr);w(arr+0x10,16,'<I')
 for i in range(16):w(arr+0x18+8*i,link if present and i==slot else 0)
 w(link+0x108,timer);put(timer+0x28,bytes([0xaa])*8)
 endpoints={0xecfa120:STOP+4,0xe9cfef8:STOP+8,0xecd9d98:STOP+12,0xecf9f58:STOP+16,0xe9d6270:STOP+20}
 for cell,target in endpoints.items():w(cell,target)
 for cell in [0xe9d1070,0xea23f88,0xe9aea90]:w(cell,rel[cell])
 for cell in [0xf200408,0xf200e08,0xf1fa830,0xf21c4e0]:w(cell,A+0x6000)
 trace=[]
 def hook(u,a,n,_):
  if a==STOP:u.emu_stop();return
  if a not in [STOP+4,STOP+8,STOP+12,STOP+16,STOP+20]:return
  if a==STOP+4:
   trace.append(dict(kind='actor-manager-singleton-boundary'));u.reg_write(UC_ARM64_REG_X0,A+0x7000 if manager else 0)
   if not manager:u.emu_stop();return
  elif a==STOP+8:
   trace.append(dict(kind='actor-lookup-boundary',actorID=u.reg_read(UC_ARM64_REG_W1),argument2=u.reg_read(UC_ARM64_REG_W2)))
   u.reg_write(UC_ARM64_REG_X0,actor);u.reg_write(UC_ARM64_REG_X1,actor)
  elif a==STOP+12:
   trace.append(dict(kind='pool-validity-boundary',result=valid));u.reg_write(UC_ARM64_REG_W0,int(valid))
  elif a==STOP+16:
   trace.append(dict(kind='event-router-singleton-boundary'));u.reg_write(UC_ARM64_REG_X0,A+0x8000)
  else:
   address=u.reg_read(UC_ARM64_REG_X2);payload=bytes(u.mem_read(address,20))
   trace.append(dict(kind='event-dispatch-boundary',eventID=u.reg_read(UC_ARM64_REG_W1),payloadHex=payload.hex()))
  u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_W0,0x12345678),(UC_ARM64_REG_W1,slot),(UC_ARM64_REG_W2,left),(UC_ARM64_REG_W3,total)]:u.reg_write(r,v)
 u.emu_start(0x6297630,STOP+0x100,count=2000)
 reached=manager and valid and component and present and slot<=15
 values=bytes(u.mem_read(timer+0x28,8))
 assert values==(struct.pack('<II',left,total) if reached else bytes([0xaa])*8)
 events=[t for t in trace if t['kind']=='event-dispatch-boundary'];assert len(events)==int(reached)
 if reached:
  assert events[0]['eventID']==54
  assert bytes.fromhex(events[0]['payloadHex'])==struct.pack('<QIII',actor,slot,left,total)
 return dict(input=dict(actorID=0x12345678,slot=slot,left=left,total=total,actorManagerAvailable=manager,poolReferenceValid=valid,componentAvailable=component,slotPresent=present),reachedTimer=reached,timerFieldsHex=values.hex(),trace=trace)

packets=[decoder(*x) for x in [(0,0,0,0),(0x12345678,3,3300,3750),(0xffffffff,255,0x80000000,0xffffffff)]]
fixtures=[consumer(*x) for x in [(3,3300,3750),(3,0,3300),(3,0xffffffff,0x80000000),(15,1,2),(16,1,2),(255,1,2),(3,1,2,False),(3,1,2,True,False),(3,1,2,True,True,False),(3,1,2,True,True,True,False)]]
dependency='public/reference/native-combat/event507-forwarding.json'
metadataPath=REF/'recovered/global-metadata-o0.dat';metadata=metadataPath.read_bytes()
methodOffset=struct.unpack_from('<I',metadata,48)[0]
stringOffset=struct.unpack_from('<I',metadata,24)[0];typeOffset=struct.unpack_from('<I',metadata,160)[0]
def metadataString(index):
 start=stringOffset+index;raw=metadata[start:metadata.index(0,start)+1]
 return dict(offset=start,bytesHex=raw.hex(),sha256=sha(raw),text=raw[:-1].decode())
con=sqlite3.connect('file:'+str(REF/'recovered/native-method-map-expanded.sqlite')+'?mode=ro',uri=True)
methodRows=[]
for rva,_ in regions:
 row=con.execute('select module,type_name,name,method_index,rva from methods where rva=?',(rva,)).fetchone();assert row
 module,typeName,name,index,rva=row;raw=metadata[methodOffset+32*index:methodOffset+32*(index+1)]
 nameIndex,typeIndex=struct.unpack_from('<II',raw);typeRow=metadata[typeOffset+88*typeIndex:typeOffset+88*(typeIndex+1)]
 strings=[metadataString(nameIndex),metadataString(struct.unpack_from('<I',typeRow)[0])]
 assert [s['text'] for s in strings]==[name,typeName]
 methodRows.append(dict(module=module,typeName=typeName,name=name,index=index,rva=hex(rva),metadataOffset=methodOffset+32*index,bytesHex=raw.hex(),sha256=sha(raw),strings=strings,typeRow=dict(index=typeIndex,offset=typeOffset+88*typeIndex,bytesHex=typeRow.hex(),sha256=sha(typeRow))))
proof=dict(schemaVersion=1,scope='Original flat timer decoder and typed managed consumer through linker fields and event54 dispatch endpoint',generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),dependency=dict(path=dependency,sha256=sha((ROOT/dependency).read_bytes())),source=dict(path=str(p),sha256=sha(p.read_bytes())),code=[dict(rva=hex(a),bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n)) for a,n in regions],relocations=[dict(slot=hex(a),target=hex(rel[a])) for a in slots],packetFixtures=packets,consumerFixtures=fixtures,contract=['Named packet reader OnSkillChangeLeftTimeChanged5da6c08 flat bit0 branch advances16 bytes past the already-consumed opcode and calls typed6297630 with actor,slot byte,left,total. Message1219 dispatch registration is outside this proof until separately joined.', 'Typed6297630 obtains actor and validates pooled reference through declared endpoints, reads actor+48 linker component, and executes original TryGetSkillSlot5b9d24c: slots0..15 with a present link only.', 'Original SkillChangeEvent.SetLeftTime6b969cc stores left and total at object28/2c only. Typed body then executes original parameter constructor56a34d0 and emits managed event54 with actor pointer, slot, left and total.', 'The exact consumer body contains no native command invocation or ActionStop. Managed event dispatch is an explicit potentially effectful endpoint, not assumed nonmutating.'],limits=['Original ARM64 instructions run offline in Unicorn, not in the target. Actor lookup, pooled-reference validity, singleton providers and event dispatch are declared endpoints.', 'Class initialization is prepared complete; unavailable ActorManager fixture stops at the source null/error branch before invoking the runtime exception helper.', 'Only flat packet format is executed; compressed-mask format retained in code but not covered by fixtures.', 'This does not prove which consumer is registered for native1219, nor completeness or effects of managed event54 subscribers. No live Angela cast/listener set is inferred.'])
proof['metadata']=dict(path=str(metadataPath),sha256=sha(metadata),methods=methodRows)
registryPath='public/reference/native-combat/skill-timer-method-registry.json'
registry=json.loads((ROOT/registryPath).read_bytes());capture=registry['capture']['summary']
assert all(capture[k] for k in ['stableUsedBytes','pidEqual','usedMappingsEqual'])
for a in slots:
 observed=next(g['target'] for g in capture['gots'] if int(g['slotRva'],16)==a)
 assert int(observed['rva'],16)==rel[a] and observed['retainedSourceEqual'] is True
proof['runtimeRegistry']=dict(path=registryPath,sha256=sha((ROOT/registryPath).read_bytes()))
proof['contract'][0]='Named packet reader OnSkillChangeLeftTimeChanged5da6c08 flat bit0 branch advances16 bytes past the already-consumed opcode and calls typed6297630 with actor,slot byte,left,total. The separate guarded registry proof positively binds managed message1219 to this reader and verifies all nine consumer GOT targets used here.'
proof['limits'][-1]='The separate registry proof binds message1219 to the reader; queue delivery and timing remain outside these fixtures. Completeness and effects of managed event54 subscribers are a separate boundary. No live Angela cast/listener set is inferred.'
out=ROOT/'public/reference/native-combat/skill-change-timer-consumer.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out),sha256=sha(out.read_bytes()),packets=len(packets),consumers=len(fixtures))))
