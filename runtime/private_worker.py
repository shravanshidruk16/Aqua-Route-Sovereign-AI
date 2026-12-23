#!/usr/bin/env python3
"""Provision an approved GGUF and inspect the isolated AquaRoute worker (Linux)."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time
from urllib.request import urlopen

NAME = 'aquaroute-private-model'
FLAGS = ['--host', '/run/aquaroute/inference.sock', '--model', '/model.gguf',
         '--alias', 'company-model', '--ctx-size', '4096', '--parallel', '1',
         '--offline', '--no-agent', '--no-webui', '--no-slots', '--no-cache-prompt',
         '--log-disable']


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest() if hasattr(hashlib, 'file_digest') else slow_digest(stream)


def slow_digest(stream):
    value = hashlib.sha256()
    for chunk in iter(lambda: stream.read(1024 * 1024), b''):
        value.update(chunk)
    return value.hexdigest()


def verify_model(path, expected):
    if not re.fullmatch(r'[0-9a-f]{64}', expected):
        raise ValueError('An independently approved SHA-256 digest is required')
    with path.open('rb') as stream:
        if stream.read(4) != b'GGUF':
            raise ValueError('Model must be a GGUF artifact')
    if digest(path) != expected:
        raise ValueError('Model SHA-256 mismatch')


def fetch_model(url, path, expected):
    if not re.fullmatch(r'https://huggingface\.co/[\w.-]+/[\w.-]+/resolve/[0-9a-f]{40}/[\w.-]+\.gguf', url):
        raise ValueError('Use a Hugging Face GGUF URL pinned to a full commit SHA')
    if path.exists():
        verify_model(path, expected)
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as output:
            temporary = Path(output.name)
            with urlopen(url, timeout=60) as response:
                if not response.url.startswith('https://'):
                    raise ValueError('Download redirected to an insecure protocol')
                total = 0
                for chunk in iter(lambda: response.read(1024 * 1024), b''):
                    total += len(chunk)
                    if total > 32 * 1024**3:
                        raise ValueError('Model exceeds 32 GiB acquisition limit')
                    output.write(chunk)
        verify_model(temporary, expected)
        temporary.chmod(0o444)
        os.replace(temporary, path)
    finally:
        if temporary is not None and temporary.exists():
            temporary.unlink()


def docker(*args):
    return subprocess.check_output(['docker', *args], text=True, timeout=30)


def start(args):
    if os.name != 'posix' or os.getuid() == 0:
        raise ValueError('Run as an unprivileged Linux service user')
    if not re.fullmatch(r'ghcr\.io/ggml-org/llama\.cpp@sha256:[0-9a-f]{64}', args.image):
        raise ValueError('Use an approved llama.cpp image pinned by digest')
    model = args.model.resolve(strict=True)
    verify_model(model, args.sha256)
    directory = args.socket_dir.resolve()
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    if directory.stat().st_uid != os.getuid() or directory.stat().st_mode & 0o077:
        raise ValueError('Socket directory must be owned by the service user with mode 0700')
    if any(directory.iterdir()):
        raise ValueError('Socket directory must be empty before starting the worker')
    subprocess.run(['docker', 'run', '--detach', '--name', NAME, '--network', 'none',
                    '--read-only', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges:true',
                    '--user', f'{os.getuid()}:{os.getgid()}', '--pids-limit', '128',
                    '--memory', args.memory, '--cpus', str(args.cpus), '--log-driver', 'none',
                    '--tmpfs', '/tmp:rw,noexec,nosuid,nodev,size=64m',
                    '--mount', f'type=bind,src={model},dst=/model.gguf,readonly',
                    '--mount', f'type=bind,src={directory},dst=/run/aquaroute',
                    args.image, *FLAGS], check=True)


def inspect_checks(container, model, socket_dir):
    host = container['HostConfig']
    config = container['Config']
    mounts = {mount['Destination']: mount for mount in container['Mounts']}
    return {
        'running': container['State']['Running'] is True,
        'network_none': host['NetworkMode'] == 'none' and not host.get('PortBindings'),
        'read_only_root': host['ReadonlyRootfs'] is True,
        'capabilities_dropped': 'ALL' in (host.get('CapDrop') or []) and not host.get('CapAdd'),
        'no_new_privileges': 'no-new-privileges:true' in (host.get('SecurityOpt') or []),
        'nonroot': bool(re.fullmatch(r'[1-9]\d*:\d+', config.get('User', ''))),
        'not_privileged': not host['Privileged'] and not host.get('Devices') and not host.get('DeviceRequests'),
        'private_namespaces': host.get('PidMode') != 'host' and host.get('IpcMode') != 'host',
        'limited_resources': host['Memory'] > 0 and host['NanoCpus'] > 0 and host['PidsLimit'] > 0,
        'no_logs': host['LogConfig']['Type'] == 'none',
        'approved_image': bool(re.fullmatch(r'ghcr\.io/ggml-org/llama\.cpp@sha256:[0-9a-f]{64}', config['Image'])),
        'only_expected_mounts': set(mounts) == {'/model.gguf', '/run/aquaroute'} and mounts['/model.gguf']['Source'] == str(model) and not mounts['/model.gguf']['RW'] and mounts['/run/aquaroute']['Source'] == str(socket_dir),
        'restricted_command': config['Cmd'] == FLAGS,
    }


def evidence(args):
    model = args.model.resolve(strict=True)
    directory = args.socket_dir.resolve(strict=True)
    verify_model(model, args.sha256)
    container = json.loads(docker('inspect', NAME))[0]
    checks = inspect_checks(container, model, directory)
    checks['approved_image'] = checks['approved_image'] and container['Config']['Image'] == args.image
    # Inspect the actual network namespace, rather than infer connectivity from a model reply.
    interfaces = docker('exec', NAME, 'cat', '/proc/net/dev')
    names = {line.split(':', 1)[0].strip() for line in interfaces.splitlines() if ':' in line}
    checks['loopback_only'] = names == {'lo'}
    checks['model_sha256_verified'] = True
    sock = directory / 'inference.sock'
    checks['private_socket'] = sock.is_socket() and directory.stat().st_mode & 0o077 == 0
    if not all(checks.values()):
        print(json.dumps(checks, indent=2))
        raise ValueError('Worker inspection did not pass; no evidence issued')
    report = {'schema': 1, 'observedAt': int(time.time()), 'containerId': container['Id'],
              'imageId': container['Image'], 'modelSha256': args.sha256, 'checks': checks,
              'socketInode': str(sock.stat().st_ino), 'socketDevice': str(sock.stat().st_dev)}
    destination = args.report.resolve()
    with tempfile.NamedTemporaryFile(mode='w', dir=destination.parent, delete=False) as output:
        json.dump(report, output, indent=2)
        temporary = Path(output.name)
    temporary.chmod(0o600)
    os.replace(temporary, destination)
    print(json.dumps(report, indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['download', 'start', 'evidence'])
    parser.add_argument('--model', type=Path, required=True)
    parser.add_argument('--sha256', required=True)
    parser.add_argument('--url')
    parser.add_argument('--image')
    parser.add_argument('--socket-dir', type=Path, default=Path('/tmp/aquaroute-private'))
    parser.add_argument('--report', type=Path, default=Path('/tmp/aquaroute-evidence.json'))
    parser.add_argument('--memory', default='8g')
    parser.add_argument('--cpus', type=int, default=4)
    args = parser.parse_args()
    if args.action == 'download':
        fetch_model(args.url or '', args.model, args.sha256)
    elif args.action == 'start':
        start(args)
    else:
        evidence(args)


if __name__ == '__main__':
    main()
