#!/usr/bin/env python3
"""Retain source-bound static plugin-registration/vtable observations, no execution."""
import argparse, hashlib, json
from pathlib import Path
from elftools.elf.elffile import ELFFile
from capstone import Cs, CS_ARCH_ARM64, CS_MODE_ARM

p = argparse.ArgumentParser()
p.add_argument('library', type=Path)
p.add_argument('output', type=Path)
p.add_argument('--engine', type=Path, required=True)
a = p.parse_args()
raw = a.library.read_bytes()
with a.library.open('rb') as stream:
    elf = ELFFile(stream)
    md = Cs(CS_ARCH_ARM64, CS_MODE_ARM)
    def read(address, count):
        section = next(s for s in elf.iter_sections() if s['sh_type'] != 'SHT_NOBITS'
                       and s['sh_addr'] <= address and address + count <= s['sh_addr'] + s['sh_size'])
        return section.data()[address-section['sh_addr']:address-section['sh_addr']+count]
    def instructions(address, count):
        return [{'address': hex(i.address), 'bytes': i.bytes.hex(),
                 'mnemonic': i.mnemonic, 'operands': i.op_str}
                for i in md.disasm(read(address, count), address)]
    # These observed RVAs belong only to the exact recovered source digest.
    expected = '23310c465eee9191c212178191d1069dce338808d859faba4aad4216a9de36e2'
    if hashlib.sha256(raw).hexdigest() != expected:
        raise SystemExit('Unsupported plugin artifact; do not reuse RVAs across versions')
    relocations = {r['r_offset']: r['r_addend'] for r in elf.get_section_by_name('.rela.dyn').iter_relocations()
                   if r['r_info_type'] == 1027}
    slots = [{'slot': i, 'relocationAddress': hex(0x236e8+i*8),
              'target': hex(relocations[0x236e8+i*8])} for i in range(10)]
    assert read(0x4e24, 4).hex() == 'c0035fd6'
    report = {'schemaVersion': 1, 'library': str(a.library.resolve()), 'sha256': expected,
        'targetExecuted': False, 'authority': 'Static ELF instructions and RELA entries',
        'registration': {'address': '0x4aec', 'observedType': 3, 'observedCompany': 250,
                         'observedPluginId': 1000, 'encodedBankPluginId': '0x03E80FA3',
                         'instructions': instructions(0x4aec, 48)},
        'effectFactory': instructions(0x4bc8, 60), 'effectConstructor': instructions(0x4c7c, 52),
        'effectVtable': slots, 'pluginInfo': instructions(0x4e04, 32),
        'execute': instructions(0x4e24, 4),
        'parameterBlockReader': instructions(0x5054, 172),
        'parameterObservation': 'Reader consumes four LE float32 fields then two bytes. Field names are not recovered.',
        'sdkInterfaceReference': 'https://raw.githubusercontent.com/audiokinetic/WwiseIncludes/master/SDK/include/AK/SoundEngine/Common/IAkPlugin.h',
        'limits': ['The public reference SDK is older; the exact shipped engine dispatch below corroborates the observed slot without depending on that version alone.',
                   'Company250 plugin2000 remains unidentified; compressor, limiter, active HDR, attenuation, state and RTPC behavior remain unresolved.']}
engine_raw = a.engine.read_bytes()
engine_sha = hashlib.sha256(engine_raw).hexdigest()
if engine_sha != '8ef37e8089c2bdc6374dcb9dd75b8837395aa76795151496b13e161f4b79c5d1':
    raise SystemExit('Unsupported engine artifact; do not reuse RVAs across versions')
with a.engine.open('rb') as stream:
    engine = ELFFile(stream)
    def engine_instructions(address, count):
        section = next(s for s in engine.iter_sections() if s['sh_addr'] <= address
                       and address + count <= s['sh_addr'] + s['sh_size'])
        data = section.data()[address-section['sh_addr']:address-section['sh_addr']+count]
        return [{'address': hex(i.address), 'bytes': i.bytes.hex(),
                 'mnemonic': i.mnemonic, 'operands': i.op_str} for i in md.disasm(data, address)]
    call = engine_instructions(0x1f54ac, 16)
    assert [(i['mnemonic'], i['operands']) for i in call] == [
        ('ldr','x2, [x0]'),('mov','x1, x22'),('ldr','x2, [x2, #0x40]'),('blr','x2')]
    report['engineCorroboration'] = {'library': str(a.engine.resolve()), 'sha256': engine_sha,
        'inPlaceDispatch': call, 'effectChainLoop': engine_instructions(0x1f5404, 192),
        'observation': 'Four effect slots advance by 0x80; in-place path passes input buffer x1 to effect vtable slot +0x40. The out-of-place path passes input/output buffers to the same slot; bypass transition calls Reset at +0x18.',
        'derivedConclusion': 'For this exact AkDelayWG factory and exact engine ABI, Execute is the one-instruction ret at 0x4e24 and writes no samples.'}
a.output.write_text(json.dumps(report, indent=2)+'\n')
print(json.dumps({'output': str(a.output), 'sha256': expected, 'execute': report['execute']}))
