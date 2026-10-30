#!/usr/bin/env python3
"""Fetch exactly one publisher Qts package pair using its cached release manifest.

Only HTTPS on the observed publisher CDN is admitted. Source manifest/index
MD5, per-file NIFS name hashes, HTTP ranges, decoded sizes and per-file MD5 are
checked. Large full archives are never fetched. Existing outputs are hash-
verified and reused, never overwritten. Optional QtskDB reconstruction uses the
separately validated local qtsk_db module and its codec boundary.
"""
import argparse,hashlib,json,urllib.parse,urllib.request
from pathlib import Path
from nifs_index import NifsIndex,fetch

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--full-manifest',type=Path,required=True);p.add_argument('--package',type=int,required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--index',type=Path);p.add_argument('--max-file-bytes',type=int,default=128*1024*1024);p.add_argument('--reconstruct',action='store_true');a=p.parse_args()
    if a.package<0:raise ValueError('package ID must be nonnegative')
    raw=a.full_manifest.read_bytes();manifest=json.loads(raw)['full'];base='https://download.sgameglobal.com/dolphin/'
    def url(path):
        if path.startswith('/')or'..'in path.split('/'):raise ValueError('unsafe manifest path')
        result=urllib.parse.urljoin(base,path);u=urllib.parse.urlparse(result)
        if u.scheme!='https'or u.netloc!='download.sgameglobal.com':raise ValueError('unapproved manifest host')
        return result
    a.output.mkdir(parents=True,exist_ok=True)
    if a.index:
        data=a.index.read_bytes();index_path=a.index
    else:
        index_path=a.output/'release.iemeta'
        if index_path.exists():data=index_path.read_bytes()
        else:
            if manifest['emeta_filesize']>8*1024*1024:raise ValueError('index size exceeds bound')
            with urllib.request.urlopen(url(manifest['emeta_url']))as response:data=response.read(manifest['emeta_filesize']+1)
            if len(data)!=manifest['emeta_filesize']or hashlib.md5(data).hexdigest()!=manifest['emeta_md5']:raise ValueError('index native MD5/size mismatch')
            index_path.write_bytes(data)
    if len(data)!=manifest['emeta_filesize']or hashlib.md5(data).hexdigest()!=manifest['emeta_md5']:raise ValueError('index native MD5/size mismatch')
    index=NifsIndex(data);archive_url=url(manifest['url']);outputs=[]
    for suffix in ['.db','_0.db']:
        name=f'{a.package}/{a.package}{suffix}';destination=a.output/f'{a.package}{suffix}';row=index.lookup(name)
        if destination.exists():
            b=destination.read_bytes()
            if len(b)!=row['size']or hashlib.md5(b).hexdigest()!=row['md5']:raise ValueError('existing file differs from native manifest')
            outputs.append({'file':str(destination),'entry':row,'sha256':hashlib.sha256(b).hexdigest(),'reusedVerified':True})
        else:outputs.append(fetch(index,name,archive_url,destination,a.max_file_bytes))
    report={'resourceVersion':manifest['ver'],'manifestSource':str(a.full_manifest.resolve()),'manifestSha256':hashlib.sha256(raw).hexdigest(),'indexSource':str(index_path.resolve()),'index':index.report,'packageId':str(a.package),'files':outputs,'limits':['Publisher asset package version is independent from installed APK/native library version.','Physical package ID/name-hash joins do not establish logical gameplay usage of every contained asset.']}
    (a.output/'acquisition.json').write_text(json.dumps(report,indent=2)+'\n')
    if a.reconstruct:
        from qtsk_db import reconstruct
        target=a.output/'volume'
        if target.exists():raise ValueError('reconstruction output exists; acquisition was hash verified but existing volume left untouched')
        reconstruct(a.output/f'{a.package}.db',a.output/f'{a.package}_0.db',target)
    print(json.dumps({'package':a.package,'version':manifest['ver'],'files':len(outputs),'output':str(a.output)}))
