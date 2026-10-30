"""Retained IL2CPP artifact access, no target access."""
from pathlib import Path
from elftools.elf.elffile import ELFFile
P=Path('/Users/teodev/Developer/hok-reference/recovered/libil2cpp-valid.so');F=P.open('rb');E=ELFFile(F)
SEGMENTS=[s for s in E.iter_segments()if s['p_type']=='PT_LOAD']
def read(a,n):
 s=next(s for s in SEGMENTS if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_memsz']);available=max(0,min(n,s['p_vaddr']+s['p_filesz']-a))
 F.seek(s['p_offset']+a-s['p_vaddr']);return F.read(available)+bytes(n-available)
RELOCATIONS={r['r_offset']:r['r_addend']for s in E.iter_sections()if s['sh_type']=='SHT_RELA'for r in s.iter_relocations()}
