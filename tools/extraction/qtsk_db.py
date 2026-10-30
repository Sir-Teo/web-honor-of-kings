#!/usr/bin/env python3
"""Read-only QtskDB v2 B-tree and segmented raw-LZ4 resource reconstruction.

Format facts are inferred from the packaged bytes and checked against native
static instructions. Every offset/length/hash/tree edge is validated. The 128-bit
index fingerprint is preserved as opaque; it is not asserted to be file MD5.
"""
from dataclasses import dataclass
from pathlib import Path
import argparse, collections, hashlib, json, mmap, struct
import lz4.block

U32_MAX = 0xffffffff
@dataclass
class Record:
    database: 'Database'
    offset: int
    allocation: int
    value_length: int
    key: bytes
    hash_low: int
    hash_high: int
    @property
    def value(self):
        return memoryview(self.database.bytes)[self.offset+28:self.offset+28+self.value_length]

class Database:
    def __init__(self,path):
        self.path=Path(path);self.file=self.path.open('rb');self.bytes=mmap.mmap(self.file.fileno(),0,access=mmap.ACCESS_READ)
        if self.bytes[:8]!=bytes.fromhex('0100000201020304'):raise ValueError('Unsupported QtskDB header')
        self.mapping={};off,size=self.u32(48),self.u32(52);self.check(off,size)
        capacity=self.u32(off);self.expected_nodes=self.u32(off+4)
        if not 0<capacity<=65536 or size!=24+capacity*24:raise ValueError('Unsupported page-map allocation')
        for i in range(capacity):
            logical,current,backup,flags,previous,next_=struct.unpack_from('<6I',self.bytes,off+24+i*24)
            # Persisted page maps can clear the high bit on the final live row.
            # Admit current pages only when their own footer proves identity.
            if logical not in [0,U32_MAX] and current+4096<=len(self.bytes) and self.u32(current+0xff0)==logical:
                self.mapping[logical]=current
        self.nodes=set();self.record_offsets=set()
    def check(self,offset,length):
        if offset<0 or length<0 or offset+length>len(self.bytes):raise ValueError(f'Out-of-bounds {offset:#x}+{length:#x}')
    def u32(self,offset):
        self.check(offset,4);return struct.unpack_from('<I',self.bytes,offset)[0]
    def records(self):
        def node(logical):
            if logical in self.nodes:raise ValueError('Repeated/cyclic B-tree node')
            self.nodes.add(logical);physical=self.mapping.get(logical,logical);self.check(physical,4096)
            identity=self.u32(physical+0xff0)
            if identity!=logical:raise ValueError('Node identity mismatch')
            count,flags=struct.unpack_from('<HH',self.bytes,physical+0xffc)
            if count>509 or not flags&2:raise ValueError('Invalid node count/used flag')
            keys=struct.unpack_from(f'<{count}I',self.bytes,physical)
            if list(keys)!=sorted(keys):raise ValueError('Unsorted node keys')
            for i,key_hash in enumerate(keys):
                ptr=self.u32(physical+0x7f8+i*4)
                if not flags&1:
                    yield from node(ptr);continue
                while ptr!=U32_MAX:
                    if ptr in self.record_offsets:raise ValueError('Repeated/cyclic record')
                    self.record_offsets.add(ptr);self.check(ptr,28)
                    identity,next_,allocation,hash_low,hash_high,key_length,value_length=struct.unpack_from('<7I',self.bytes,ptr)
                    self.check(ptr,allocation);key_offset=ptr+28+((value_length+3)&~3)
                    if identity!=ptr or hash_low!=key_hash or key_length not in [8,16]or key_offset+key_length>ptr+allocation:raise ValueError('Invalid record identity/hash/extent')
                    key=self.bytes[key_offset:key_offset+key_length]
                    yield Record(self,ptr,allocation,value_length,key,hash_low,hash_high)
                    ptr=next_
        yield from node(self.u32(16))
        if len(self.nodes)!=self.expected_nodes:raise ValueError(f'B-tree node coverage differs: {len(self.nodes)} != {self.expected_nodes}')


def classify(data):
    if len(data)>=48 and data[8:12]==b'\0\0\0\x16':return 'unity-serialized-v22'
    if data.startswith(b'\xef\xbb\xbf<?xml')or data.startswith(b'<?xml'):return 'xml'
    if data.startswith(b'\x89PNG\r\n\x1a\n'):return 'png'
    if data.startswith(b'RIFF'):return 'riff'
    if data.startswith(b'BKHD'):return 'wwise-bank'
    if data.startswith(b'stdr'):return 'tdr'
    if data.startswith((b'{',b'[')):return 'possible-json'
    return 'opaque'


def reconstruct(index_path,payload_path,output):
    output=Path(output)
    if output.exists():raise ValueError('Output directory must not exist')
    output.mkdir(parents=True)
    index=Database(index_path);payload=Database(payload_path)
    index_records=list(index.records());groups=collections.defaultdict(dict)
    for record in payload.records():
        file_key=record.key[:8];segment,chunk=struct.unpack_from('<II',record.key,8)
        if (segment,chunk)in groups[file_key]:raise ValueError('Duplicate chunk key')
        groups[file_key][segment,chunk]=record
    manifest=[];errors=[];kinds=collections.Counter();used_keys=set()
    for record in index_records:
        value=record.value
        try:
            if len(value)<48:raise ValueError('Special index record without standard file metadata')
            namespace,file_id,total_size=struct.unpack_from('<QQQ',value)
            segment_count=struct.unpack_from('<I',value,40)[0]
            if file_id.to_bytes(8,'little')!=record.key or not 0<segment_count<=64 or total_size>256*1024*1024:raise ValueError('Special/unsupported file metadata')
            descriptors=[];cursor=48;remaining=total_size;pieces=[];spans=[]
            for segment in range(segment_count):
                if cursor+8>len(value):raise ValueError('Truncated segment descriptor')
                flags,codec,chunk_size=struct.unpack_from('<HHI',value,cursor);cursor+=8
                if segment<segment_count-1:segment_size=struct.unpack_from('<I',value,cursor)[0];cursor+=4
                else:segment_size=remaining
                remaining-=segment_size
                if remaining<0 or not chunk_size or codec!=5:raise ValueError(f'Unsupported segment encoding {flags}/{codec}/{chunk_size}')
                descriptors.append({'segment':segment,'flags':flags,'codec':codec,'chunk_size':chunk_size,'length':segment_size})
                count=(segment_size+chunk_size-1)//chunk_size
                for chunk in range(count):
                    item=groups[record.key].get((segment,chunk))
                    if not item:raise ValueError(f'Missing segment {segment} chunk {chunk}')
                    compressed=item.value;expected=min(chunk_size,segment_size-chunk*chunk_size)
                    size=struct.unpack_from('<I',compressed)[0]
                    if size!=expected:raise ValueError(f'Chunk output extent differs {size}!={expected}')
                    data=lz4.block.decompress(compressed[4:],uncompressed_size=size)
                    if len(data)!=size:raise ValueError('Decoded chunk length mismatch')
                    pieces.append(data);spans.append({'segment':segment,'chunk':chunk,'record_offset':item.offset,'stored_bytes':len(compressed),'decoded_bytes':size})
                used_keys.add(record.key)
            if remaining or cursor!=len(value):raise ValueError('Segment descriptor coverage differs')
            data=b''.join(pieces)
            if len(data)!=total_size:raise ValueError('Reconstructed file length mismatch')
            kind=classify(data)
            if kind=='unity-serialized-v22'and struct.unpack_from('>Q',data,24)[0]!=len(data):raise ValueError('Unity embedded file length mismatch')
            name=record.key.hex()+'.bin';(output/name).write_bytes(data);kinds[kind]+=1
            manifest.append({'key':record.key.hex(),'file':name,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'kind':kind,'index_record_offset':record.offset,'opaque_fingerprint':bytes(value[24:40]).hex(),'segments':descriptors,'payload_records':spans})
        except Exception as error:errors.append({'key':record.key.hex(),'index_record_offset':record.offset,'error':str(error)})
    report={'schema':1,'index':str(Path(index_path).resolve()),'index_sha256':hashlib.file_digest(index.file,'sha256').hexdigest(),'payload':str(Path(payload_path).resolve()),'payload_sha256':hashlib.file_digest(payload.file,'sha256').hexdigest(),'index_records':len(index_records),'payload_records':len(payload.record_offsets),'index_nodes':len(index.nodes),'payload_nodes':len(payload.nodes),'reconstructed':len(manifest),'kinds':dict(kinds),'unmatched_payload_file_keys':[key.hex()for key in groups if key not in used_keys],'errors':errors,'files':manifest,'limitations':['The 128-bit index fingerprint has unknown semantics; it is preserved, not asserted to be file MD5.','Names are opaque file keys until a resource-volume path map is independently resolved.','Only codec 5 raw-LZ4 segments are admitted.']}
    (output/'manifest.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({k:v for k,v in report.items()if k not in ['files','errors']}));print('errors',errors[:10])

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('index');p.add_argument('payload');p.add_argument('output');a=p.parse_args();reconstruct(a.index,a.payload,a.output)
