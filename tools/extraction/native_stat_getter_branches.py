"""Narrow source-backed active callback + unrelated conversion-key branch.
Reads are supplied by root-owned collector; this module never invokes target code.
"""
import hashlib,struct
BASE=0x72faec6000;MASK=0x00ffffffffffffff
u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&MASK
s32=lambda n:n-(1<<32)if n&(1<<31)else n
wrap=lambda n:s32(n&0xffffffff)
def dec(b,o):
 n=u(b,o);return s32(((n>>13)|(n<<19))&0xffffffff)
def trunc(a,b):return(abs(a)//abs(b))*(-1 if(a<0)!=(b<0)else 1)
def clamp(value,prop):
 upper=dec(prop,0x6c);lower=dec(prop,0x70)
 if upper>=1:value=min(value,wrap(upper+dec(prop,0x74)))
 if lower:value=max(value,lower)
 return value

def active_dynamic_zero_value(prop,level):
 """2fcf014 total -> inner clamp -> outer finalratio/negativepolicy/clamp."""
 assert u(prop,0x84)in[2,4]and dec(prop,0x78)==0 and level>=1
 growth=trunc(wrap(dec(prop,0x4c)*wrap(level-1)),10000)
 extra=trunc(wrap(dec(prop,0x54)*dec(prop,0x60)),10000)
 subtotal=wrap(growth+dec(prop,0x48));subtotal=wrap(subtotal+dec(prop,0x58));subtotal=wrap(subtotal+extra);subtotal=wrap(subtotal-dec(prop,0x50))
 value=wrap(dec(prop,0x5c)+trunc(wrap(10000+dec(prop,0x64))*subtotal,10000))
 value=clamp(value,prop) # callback total performs its own native clamp before outer final ratio.
 value=wrap(trunc(wrap(10000+dec(prop,0x68))*value,10000))
 if not dec(prop,0x70)and not prop[0x96]:value=max(value,0) # property2/4 are outside negative-preserving bitset.
 return clamp(value,prop)

def inspect_active_dynamic_zero(read,name,prop,wrapper,parent_valid,proof,context):
 """Capture only the exact active function1, dynamicCfg0, sole conversionkey18 miss route."""
 guards=context.setdefault('guards',{})
 def tracked(label,address,length):
  b=read(name+'-'+label,address,length);key=(address,length)
  if key in guards:assert guards[key]['hex']==b.hex(),'Used stat branch changed during collection'
  else:guards[key]={'name':name+'-'+label,'address':hex(address),'length':length,'hex':b.hex()}
  return b
 if not context.get('codeValidated'):
  for c in proof['code']:
   b=tracked('source-'+c['name'].replace(' ','-'),BASE+int(c['rva'],16),c['length']);assert hashlib.sha256(b).hexdigest()==c['sha256'],'Runtime stat branch code differs'
  for address,rva in proof['pointerSlots'].items():
   b=tracked('slot-'+address.removeprefix('0x'),BASE+int(address,16),8);assert q(b)==BASE+int(rva,16),'Runtime stat dispatch slot differs'
  context['codeValidated']=True
 blocked=[]
 if u(prop,0x84)not in[2,4]:blocked.append('Only AP2/MDEF4 supported')
 if prop[0x140]or dec(prop,0x8c):blocked.append('Disabled/explicit override uses separate existing getter exit')
 if parent_valid:blocked.append('Inherited property contribution not admitted')
 if u(wrapper,0xb04)or u(prop,0x90):blocked.append('Context override or post-baseline transform active')
 if dec(prop,0x78)!=0:blocked.append('Nonzero dynamicCfg78 excluded; no timer/manager row assumed')
 callback=q(prop,0xb8);cb=None
 if not callback:blocked.append('Exact active function1 callback required')
 else:
  cb=tracked('callback',callback,0x6c)
  if not cb[0x68]:blocked.append('Inactive callback is a separate branch')
  if q(cb,0x20)!=BASE+0x2fcf6dc:blocked.append('Different stored callback function20')
  vt=q(cb);virtual=tracked('callback-virtual10',vt+0x10,8)
  if q(virtual)!=BASE+0x3b07d08:blocked.append('Different actual callback virtual10; no guessed functor layout')
 map_pointer=q(prop,0xd0);map_header=None;map_key=None
 if not map_pointer:blocked.append('Missing conversion map')
 else:
  map_header=tracked('conversion-map',map_pointer,0x20);count=u(map_header,0x1c)
  if count!=1:blocked.append('Only exact sole-key18 conversion-map branch supported')
  else:
   entry=tracked('conversion-entry',q(map_header),0x28);map_key=struct.unpack_from('<i',entry)[0]
   if map_key!=18:blocked.append('Other or matching conversion key excluded')
 level_pointer=q(wrapper,0x78);level=None;level_valid=False
 if level_pointer:
  lb=tracked('level-reference',level_pointer,0x30);level_valid=u(lb,0xc)==u(wrapper,0x80)
  if level_valid:level=dec(lb,0x28)
 else:level=1 # exact2fceff4 fallback, but admission below requires explicit valid positive level.
 if not level_valid or level is None or level<1:blocked.append('Positive generation-valid level-reference required')
 admitted=not blocked
 return {'effectiveValueAdmitted':admitted,'value':active_dynamic_zero_value(prop,level)if admitted else None,'path':'exact activefunction1/dynamicCfg0/soleconversionkey18 missesAP2MDEF4','blockedReasons':blocked,'callbackPointer':hex(callback)if callback else None,'active68':cb[0x68]if cb else None,'storedFunction20':hex(q(cb,0x20))if cb else None,'dynamicCfg78':dec(prop,0x78),'conversionSoleKey':map_key,'levelReference':hex(level_pointer)if level_pointer else None,'levelReferenceValid':level_valid,'decodedLevel28':level,'scope':'Current sequential getter value only; no damage-attribution claim.'}

def revalidate_stat_branches(read,context):
 changed=[];guards=context.get('guards',{})
 for g in guards.values():
  if read(g['name'],int(g['address'],16),g['length']).hex()!=g['hex']:changed.append(g['name'])
 return {'stable':not changed,'changed':changed,'checkedReadCount':len(guards),'limits':'Sequential equality cannot exclude intermediate or ABA changes.'}
