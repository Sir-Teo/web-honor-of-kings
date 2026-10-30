#!/usr/bin/env python3
"""Preserve exact serialized DSP/slot fields; no engine defaults are supplied."""
import hashlib
from collections import Counter


def dsp_fields(obj, bank_bytes=None):
    def field(element, name):
        found = element.find(f".//field[@name='{name}']")
        if found is None:
            return None
        return {'value': found.get('value'), 'format': found.get('valuefmt'),
                'offset': int(found.get('offset')) if found.get('offset') else None}

    slots = []
    for slot in obj.findall(".//object[@name='FXChunk']"):
        slots.append({'index': field(slot, 'uFXIndex'), 'id': field(slot, 'fxID'),
                      'rendered': field(slot, 'bIsRendered') or field(slot, '_bIsRendered'),
                      'shareSet': field(slot, 'bIsShareSet')})
    controls = ['bitsFXBypass', 'bBypassAll', 'bIsHdrBus', 'ePannerType',
                'bHasListenerRelativeRouting', 'bPositioningInfoOverrideParent',
                'bOverrideUserAuxSends', 'bHasAux', 'bOverrideReflectionsAuxBus',
                'reflectionsAuxBus', 'ulDucks', 'RecoveryTime', 'fMaxDuckVolume']
    result = {'fxSlots': slots, 'processing': {name: field(obj, name) for name in controls
                                             if field(obj, name) is not None}}
    if obj.get('name') in ('CAkFxCustom', 'CAkFxShareSet'):
        base = obj.find("./object[@name='FxBaseInitialValues']")
        parameters = next((child for child in base or [] if child.tag == 'object'
                           and child.get('name', '').startswith('Ak')), None)
        if parameters is not None:
            result['pluginParameterType'] = parameters.get('name')
            counts = Counter(item.get('name') for item in parameters.findall('.//field'))
            result['pluginParameters'] = {item.get('name'): field(parameters, item.get('name'))
                                          for item in parameters.findall('.//field') if counts[item.get('name')] == 1}
            def preserve(element):
                record = dict(element.attrib)
                if len(element):
                    record['children'] = [preserve(child) for child in element]
                return record
            result['pluginParameterTree'] = preserve(parameters)
            gap = parameters.find(".//field[@name='pParamBlock']")
            if gap is not None and bank_bytes is not None:
                offset, length = int(gap.get('offset')), int(gap.get('value'))
                raw = bank_bytes[offset:offset + length]
                if len(raw) != length:
                    raise ValueError('DSP block outside source bank')
                result['opaquePluginBlock'] = {'offset': offset, 'bytes': length,
                    'hex': raw.hex(), 'sha256': hashlib.sha256(raw).hexdigest()}
    return result
