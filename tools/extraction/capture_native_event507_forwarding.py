#!/usr/bin/env python3
"""Extend the guarded event507 collector with a bounded identified forwarding chain.

Definitions are reused from the preserved collector; all addresses, PID, maps,
root and first delegate are resolved afresh. No target/UI/launch/write actions.
"""
from pathlib import Path
import hashlib

base=Path(__file__).with_name('capture_native_event507_observers.py')
source=base.read_text()
assert hashlib.sha256(base.read_bytes()).hexdigest()=='69502ec26efbc88e80f892b6c1266e0a92b267f278a254b63c33d225335e8bf3'
needle=' changed=[]\n'
assert source.count(needle)==1
extension=r'''
 # Follow only the source-identified member function forwarding to another507 manager.
 forwarding=[];seen_managers={manager};pending=[(manager,lists)];max_depth=4
 for depth in range(max_depth):
  if not pending:break
  current,current_lists=pending.pop(0)
  for current_list in current_lists:
   if current_list['kind']!='main':continue
   for listener in current_list['listeners']:
    if listener.get('invoke',{}).get('nativeRva')!='0x3b3bfac':continue
    prefix=f'forward-{depth}-{len(forwarding)}'
    delegate_addr=int(listener['delegatePointer'],16)
    delegate_bytes=read(prefix+'-delegate-packet',delegate_addr,0x68)
    function=q(delegate_bytes,0x50);adjustment=struct.unpack_from('<q',delegate_bytes,0x58)[0]
    if function!=B+0x3dca334 or adjustment!=0:continue
    receiver=q(delegate_bytes,0x20)
    receiver_bytes=read(prefix+'-receiver',receiver,0x40)
    second=q(receiver_bytes,0x38)
    node=dict(depth=depth,fromManager=hex(current),receiver=hex(receiver),memberFunction=hex(function),adjustment=adjustment,toManager=hex(second),source='3b3bfac invokes3dca334->4bb7180->3dca308; reads receiver38 and emits507 into that manager.')
    forwarding.append(node)
    source(prefix+'-source-thunk',0x3dca334,0xc)
    source(prefix+'-source-forwarder',0x3dca308,0x2c)
    pointer=q(read(prefix+'-callback-GOT4bb7180',B+0x4bb7180,8));assert pointer==B+0x3dca308
    if not second:node['stopped']='null second manager';continue
    if second in seen_managers:node['stopped']='identified forwarding cycle';continue
    seen_managers.add(second)
    second_vptr=q(read(prefix+'-manager-vptr',second,8))
    second_vtable=read(prefix+'-manager-vtable',second_vptr,0x28)
    second_first=q(second_vtable);node['vptr']=hex(second_vptr);node['firstTarget']=target(prefix+'-manager-first',second_first)
    second_header=read(prefix+'-manager-header28',second+0x28,28)
    second_array=q(second_header);second_count=u(second_header,0x18)
    node.update(array28=hex(second_array),count40=second_count,arrayEqualsThis48=second_array==second+0x48)
    if not(0<second_count<=65536 and EVENT_ID<second_count and second_array):node['stopped']='second manager storage count/pointer not admitted';continue
    second_record_addr=second_array+EVENT_ID*0x48
    second_record=read(prefix+'-event507-record',second_record_addr,0x48)
    node.update(recordAddress=hex(second_record_addr),recordRawHex=second_record.hex(),depth40=h(second_record,0x40),pendingMain42=second_record[0x42],pendingOnce43=second_record[0x43])
    second_lists=[]
    for label,base_off,stride,count_off,cap_off,enabled_off,mask_off,invoke_off in[
     ('main',0,0x88,0x1c,0x18,0x85,0x86,0x10),('once',0x20,0x38,0x3c,0x38,0x31,0x32,0x18)]:
     ptr=q(second_record,base_off);num=u(second_record,count_off);cap=u(second_record,cap_off)
     assert num<=cap<=65536 and(num==0 or ptr)
     listing=dict(kind=label,pointer=hex(ptr),count=num,capacity=cap,stride=stride,truncated=num>args.max_listeners,listeners=[])
     for index in range(min(num,args.max_listeners)):
      eprefix=prefix+f'-{label}-{index}';addr=ptr+index*stride;entry=read(eprefix+'-entry',addr,stride)
      item=dict(index=index,address=hex(addr),enabled=bool(entry[enabled_off]),depthMask=h(entry,mask_off),scopePacketHex=entry[:24].hex())
      if label=='main':dp=addr+0x18;db=entry[0x18:0x80]
      else:
       dp=q(entry,0x18);db=read(eprefix+'-delegate',dp,0x20)if dp and mapping(dp,0x20)else b''
      item.update(delegatePointer=hex(dp),delegateStorage='inline'if label=='main'else'pointer',delegateReadable=bool(db))
      if db:
       dv=q(db);dvt=read(eprefix+'-delegate-vtable',dv,0x20)
       item.update(delegateVptr=hex(dv),invokeVirtualOffset=hex(invoke_off),invoke=target(eprefix+'-invoke',q(dvt,invoke_off)))
       candidates=[]
       for off in range(8,len(db)-7,8):
        value=q(db,off)
        if value and mapping(value,1,'x'):candidates.append(dict(delegateByteOffset=off,target=target(eprefix+'-candidate-'+str(off),value)))
       item['executablePointerCandidates']=candidates
      listing['listeners'].append(item)
     second_lists.append(listing)
    node['lists']=second_lists
    pending.append((second,second_lists))
 if pending:
  forwarding.append(dict(stopped='bounded identified forwarding depth',maxDepth=max_depth,pendingManagers=[hex(m)for m,_ in pending]))
'''
# The base main has a nested source() helper. Avoid shadowing it in this module's
# globals by keeping the source text name separate once definitions are executed.
source=source.replace(needle,extension+needle)
source=source.replace("sourceRegions=source_regions,dispatch=dispatch,", "sourceRegions=source_regions,dispatch=dispatch,forwarding=forwarding,")
source=source.replace("inventoryCompleteWithinDeclaredBounds=not any(l['truncated']for l in lists)","inventoryCompleteWithinDeclaredBounds=not any(l['truncated']for l in lists) and not pending and not any(l['truncated']for node in forwarding for l in node.get('lists',[]))")
compiled=compile(source,str(Path(__file__)), 'exec')
exec(compiled,globals())
