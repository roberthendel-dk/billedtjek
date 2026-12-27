"""Laver signerede testfiler med C2PA-projektets offentlige testcertifikat.

Brug:  python3 test/lav-signerede.py <es256.pub> <es256.pem>
Certifikatet findes i contentauth/c2pa-rs under sdk/tests/fixtures/certs og må kun bruges til test.
Kræver c2pa-python.
"""
import json
import sys
from pathlib import Path

import c2pa

UD = Path(__file__).parent / "filer"
IPTC = "http://cv.iptc.org/newscodes/digitalsourcetype/"
signer = c2pa.Signer.from_info(c2pa.C2paSignerInfo(alg=b"es256", sign_cert=Path(sys.argv[1]).read_bytes(), private_key=Path(sys.argv[2]).read_bytes(), ta_url=None))


def lav(ud, handlinger, ind="uden-metadata.jpg", foraelder=None, program="Testprogram"):
    m = {"claim_generator_info": [{"name": program, "version": "1.0"}], "title": ud, "format": "image/jpeg",
         "assertions": [{"label": "c2pa.actions.v2", "data": {"actions": handlinger}}]}
    b = c2pa.Builder(json.dumps(m))
    if foraelder:
        with open(UD / foraelder, "rb") as f:
            b.add_ingredient(json.dumps({"title": foraelder, "relationship": "parentOf", "instance_id": "forrige"}), "image/jpeg", f)
    with open(UD / ind, "rb") as i, open(UD / ud, "w+b") as o:
        b.sign(signer, "image/jpeg", i, o)


lav("signeret-ai.jpg", [{"action": "c2pa.created", "digitalSourceType": IPTC + "trainedAlgorithmicMedia", "softwareAgent": {"name": "Billedgenerator"}, "when": "2026-12-01T10:00:00Z"}], program="Billedgenerator")
lav("signeret-kamera.jpg", [{"action": "c2pa.created", "digitalSourceType": IPTC + "digitalCapture", "when": "2026-12-01T09:00:00Z"}], ind="exif.jpg", program="Testkamera")
lav("signeret-delvis-ai.jpg", [{"action": "c2pa.opened", "parameters": {"ingredientIds": ["forrige"]}}, {"action": "c2pa.edited", "digitalSourceType": IPTC + "compositeWithTrainedAlgorithmicMedia", "softwareAgent": {"name": "Fotoredigering"}, "when": "2026-12-02T08:30:00Z"}, {"action": "c2pa.cropped"}], foraelder="signeret-kamera.jpg", program="Fotoredigering")
