#!/usr/bin/env python3
"""Recover focused reports from a delayed, task-owned REA Hopper bridge.

Use only after its normal provider startup timed out and Hopper has started the
retained bootstrap. This uses the installed bridge's closed analysis operations;
it neither injects application code nor changes Hopper's demo restrictions.
"""
import argparse
import ast
import hashlib
import json
from pathlib import Path
import socket

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--runtime', required=True, type=Path)
parser.add_argument('--expected-target', required=True, type=Path)
parser.add_argument('--procedure', action='append', required=True)
parser.add_argument('--output', required=True, type=Path)
args = parser.parse_args()
if args.output.exists():
    parser.error('Output already exists; choose a new retained report')
values = {}
for node in ast.parse((args.runtime / 'bootstrap.py').read_text()).body:
    if isinstance(node, ast.Assign) and isinstance(node.value, ast.Constant):
        for name in node.targets:
            if isinstance(name, ast.Name):
                values[name.id] = node.value.value
target = Path(values['REA_TARGET_PATH']).resolve()
if target != args.expected_target.resolve():
    parser.error('Retained bridge target does not match the selected target')
records = []
connection = socket.socket(socket.AF_UNIX)
connection.settimeout(45)
connection.connect(values['REA_SOCKET'])
stream = connection.makefile('rwb')

def call(request_id, method, params):
    request = {'id': request_id, 'token': values['REA_TOKEN'], 'method': method, 'params': params}
    stream.write((json.dumps(request) + '\n').encode())
    stream.flush()
    while True:
        line = stream.readline()
        if not line:
            raise ConnectionError('REA bridge closed before its response')
        message = json.loads(line)
        if message.get('id') == request_id and ('result' in message or 'error' in message):
            return message

authenticated = False
try:
    response = call(1, 'health', {})
    if response.get('result', {}).get('run_id') != values['REA_RUN_ID']:
        raise RuntimeError('Unexpected REA bridge owner')
    authenticated = True
    records.append({'method': 'health', 'response': response})
    for request_id, procedure in enumerate(args.procedure, 2):
        response = call(request_id, 'analyze_function', {'procedure': procedure})
        records.append({'method': 'analyze_function', 'procedure': procedure, 'response': response})
finally:
    if authenticated:
        try:
            response = call(len(args.procedure) + 2, 'shutdown', {})
            records.append({'method': 'shutdown', 'response': response})
        except Exception as error:
            records.append({'method': 'shutdown', 'errorType': type(error).__name__})
    stream.close()
    connection.close()
    report = {
        'authority': 'Installed REA Hopper bridge closed operations after provider startup timeout',
        'target': str(target), 'targetSha256': hashlib.sha256(target.read_bytes()).hexdigest(),
        'records': records,
        'limits': ['Raw bridge output, not a new MCP Evidence envelope',
                   'Background cancellation can limit discovery; use returned coverage limitations',
                   'Source file bytes may differ from runtime-rewritten native pages',
                   'Normal shutdown retains the macOS analysis document'],
    }
    args.output.write_text(json.dumps(report, indent=2) + '\n')
print(args.output)
