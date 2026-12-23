import hashlib
import importlib.util
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('private_worker', Path(__file__).resolve().parents[1] / 'runtime/private_worker.py')
worker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(worker)

class WorkerTests(unittest.TestCase):
    def test_digest_and_format(self):
        with tempfile.TemporaryDirectory() as temp:
            model = Path(temp) / 'model.gguf'
            payload = b'GGUFtest'
            model.write_bytes(payload)
            sha = hashlib.sha256(payload).hexdigest()
            worker.verify_model(model, sha)
            model.write_bytes(b'GGUFchanged')
            with self.assertRaises(ValueError):
                worker.verify_model(model, sha)
            model.write_bytes(b'bad-format')
            with self.assertRaises(ValueError):
                worker.verify_model(model, hashlib.sha256(b'bad-format').hexdigest())
    def test_refuses_unpinned_download(self):
        with self.assertRaises(ValueError):
            worker.fetch_model('https://huggingface.co/org/model/resolve/main/model.gguf', Path('unused.gguf'), 'a'*64)
    def test_inspection_rejects_host_network_and_extra_mount(self):
        model, socket = Path('/model.gguf'), Path('/private')
        c = {'HostConfig': {'NetworkMode':'host', 'ReadonlyRootfs':True, 'CapDrop':['ALL'], 'SecurityOpt':['no-new-privileges:true'], 'Privileged':False, 'Memory':1, 'NanoCpus':1, 'PidsLimit':1, 'LogConfig':{'Type':'none'}}, 'Config':{'User':'1000:1000', 'Image':'ghcr.io/ggml-org/llama.cpp@sha256:'+'a'*64, 'Cmd':worker.FLAGS}, 'State':{'Running':True}, 'Mounts':[{'Destination':'/model.gguf','Source':str(model),'RW':False},{'Destination':'/run/aquaroute','Source':str(socket),'RW':True},{'Destination':'/host','Source':'/','RW':True}]}
        checks = worker.inspect_checks(c, model, socket)
        self.assertFalse(checks['network_none'])
        self.assertFalse(checks['only_expected_mounts'])
        c['HostConfig']['NetworkMode'] = 'none'
        c['Mounts'].pop()
        self.assertTrue(all(worker.inspect_checks(c, model, socket).values()))

if __name__ == '__main__':
    unittest.main()
