"""Read named fields using the 12.1.1.10 APK's detached Unity type trees."""
from functools import lru_cache
from UnityPy.helpers.TypeTreeNode import TypeTreeNode
from UnityPy.streams import EndianBinaryReader
from export import UnityPy, root, source
from unpack import values


@lru_cache(None)
def layouts():
    blob=source('unity/type-trees','7e9a5d098c1ae3fa')
    return {key:bytes(data) for key,data in values(blob)}


@lru_cache(None)
def parse_tree(blob,version):
    reader=EndianBinaryReader(blob,endian='<')
    return TypeTreeNode.parse_blob(reader,version)


def tree(key,version):
    return parse_tree(layouts()[key],version)


def fields(obj,schemas=None):
    """Read the whole record with size checking, even for custom components."""
    blob=(layouts() if schemas is None else schemas)[obj.serialized_type.old_type_hash]
    schema=parse_tree(blob,obj.assets_file.header.version)
    return obj.read_typetree(nodes=schema,check_read=True)


def components(objects,schemas=None):
    """Index component types, owners and hierarchy paths once per prefab."""
    names={}
    transforms={}
    records=[]
    for obj in objects:
        data=fields(obj,schemas)
        kind=obj.type.name
        if kind=='GameObject':
            names[obj.path_id]=data['m_Name']
        if kind in ('Transform','RectTransform'):
            transforms[obj.path_id]=(data['m_GameObject']['m_PathID'],data['m_Father']['m_PathID'])
        records.append((obj,data))

    @lru_cache(None)
    def path(ref):
        owner,parent=transforms[ref]
        return (path(parent)+'/' if parent in transforms else '')+names[owner]

    paths={owner:path(ref) for ref,(owner,_) in transforms.items()}
    for obj,data in records:
        owner=data.get('m_GameObject',{}).get('m_PathID',obj.path_id)
        yield paths.get(owner,names.get(owner,data.get('m_Name',''))),obj,data


if __name__=='__main__':
    from argparse import ArgumentParser
    from collections import Counter
    import json
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('key',nargs='?',help='package 0 file key, omit for layout counts')
    parser.add_argument('--path',default='',help='substring of the GameObject path')
    parser.add_argument('--type',help='Unity component class')
    parser.add_argument('--fields',nargs='+',help='print only records with any of these fields')
    args=parser.parse_args()
    if not args.key:
        counts=Counter(tree(k,22).m_Type for k in layouts())
        print(len(layouts()),'layouts including',counts['MonoBehaviour'],'MonoBehaviour layouts')
    else:
        from string import hexdigits
        if len(args.key)!=16 or any(c not in hexdigits for c in args.key):parser.error('expected 16 hex digits')
        counts=Counter()
        objects=UnityPy.load((root/args.key.lower()).read_bytes()).objects
        for name,obj,data in components(objects):
            if args.path.casefold() not in name.casefold() or args.type and obj.type.name!=args.type:continue
            if args.fields:
                data={k:data[k] for k in args.fields if k in data}
                if not data:continue
            counts[obj.type.name]+=1
            if args.fields or args.path or args.type:
                print(json.dumps(dict(path=name,id=str(obj.path_id),type=obj.type.name,fields=data),
                      ensure_ascii=False,default=lambda v:bytes(v).hex()))
        if not (args.fields or args.path or args.type):print(sum(counts.values()),dict(counts))
