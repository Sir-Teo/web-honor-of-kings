"""Read the shared ground triangles from the two 5v5 navigation files."""
from collections import Counter
import json
from struct import unpack_from

import numpy as np

from export import out, source


def ground(blob):
    def size(offset):
        return unpack_from('<I', blob, offset)[0]

    assert size(0) == len(blob) and blob[8:12] == b'root'
    offset = 56
    for _ in range(size(52)):
        assert blob[offset+8:offset+12] == b'CHD\0'
        name = blob[offset+36:offset+32+size(offset+32)]
        if name == b'Nav':
            return blob[offset:offset+size(offset)]
        offset += size(offset)
    raise ValueError('Missing main Nav')


def export_walk():
    mesh = ground(source('terrain/walk.js', 'be9aa14d0c4975df'))
    assert mesh == ground(source('terrain/walk-variant', '3ed5c6a58c2d7ace'))
    assert b'NavMesh\0' in mesh

    def array(tag):
        pos = mesh.index(tag)
        start = pos + (len(tag)+3)//4*4 + 8
        length = unpack_from('<I', mesh, start-4)[0] - 4
        assert length % 12 == 0
        return np.frombuffer(mesh, '<i4', length//4, start).reshape(-1,3)

    points = array(b'vertex')
    triangles = array(b'tris')
    assert len(points) == 980 and len(triangles) == 1131
    assert triangles.min() == 0 and triangles.max() < len(points)
    assert set(points[:,1]) == {0, 50}
    xz = points[:,[0,2]]
    assert len(np.unique(xz,axis=0)) == len(points)
    # Ground faces run clockwise in XZ. Every interior edge has one reverse.
    a,b,c = xz[triangles].astype(np.int64).transpose(1,0,2)
    assert np.all((b[:,0]-a[:,0])*(c[:,1]-a[:,1]) < (b[:,1]-a[:,1])*(c[:,0]-a[:,0]))
    edges = Counter((t[i-1],t[i]) for t in triangles.tolist() for i in range(3))
    assert max(edges.values()) == 1
    assert sum((j,i) not in edges for i,j in edges) == 907
    (out/'terrain').mkdir(exist_ok=True)
    (out/'terrain'/'walk.js').write_text(
        'export const vertices='+json.dumps(xz.tolist(),separators=(',',':'))+'\n'
        'export const triangles='+json.dumps(triangles.tolist(),separators=(',',':'))+'\n')
    print(len(points), 'Nav vertices,', len(triangles), 'triangles')
