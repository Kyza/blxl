#!/usr/bin/env python3
"""Dev harness: compare blxl decode output against djxl (libjxl) output."""
import argparse
import os
import subprocess
import sys
import tempfile


def run(cmd):
    p = subprocess.run(cmd, capture_output=True, text=True)
    return p.returncode, p.stdout, p.stderr


def read_ppm(path):
    with open(path, 'rb') as f:
        data = f.read()
    # parse P6 header
    parts = []
    i = 0
    while len(parts) < 4:
        while i < len(data) and data[i:i+1].isspace():
            i += 1
        if data[i:i+1] == b'#':
            while i < len(data) and data[i:i+1] != b'\n':
                i += 1
            continue
        j = i
        while j < len(data) and not data[j:j+1].isspace():
            j += 1
        parts.append(data[i:j].decode())
        i = j
    i += 1
    return parts, data[i:]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('jxl', help='.jxl input file')
    ap.add_argument('--blxl', default=os.path.expanduser('~/Projects/blxl/bin/blxl'))
    ap.add_argument('--decode-args', default='')
    args = ap.parse_args()

    with tempfile.TemporaryDirectory() as td:
        ref = os.path.join(td, 'ref.ppm')
        out = os.path.join(td, 'out.ppm')
        rc, so, se = run(['djxl', args.jxl, ref])
        if rc != 0:
            print('djxl failed:', se)
            return 2
        cmd = [args.blxl, 'decode', args.jxl, out]
        if args.decode_args:
            cmd += args.decode_args.split()
        rc, so, se = run(cmd)
        print('blxl exit:', rc)
        if so:
            print(so.strip())
        if se:
            print(se.strip())
        if rc != 0:
            return 1
        (h1, d1) = read_ppm(ref)
        (h2, d2) = read_ppm(out)
        print('djxl header:', h1, 'bytes:', len(d1))
        print('blxl header:', h2, 'bytes:', len(d2))
        if h1 != h2 or len(d1) != len(d2):
            print('HEADER/SIZE MISMATCH')
            return 1
        if d1 == d2:
            print('IDENTICAL pixel data')
            return 0
        maxdiff = 0
        ndiff = 0
        for a, b in zip(d1, d2):
            d = abs(a - b)
            if d:
                ndiff += 1
                if d > maxdiff:
                    maxdiff = d
        print(f'DIFF: {ndiff} differing bytes, max abs diff {maxdiff}')
        return 1


if __name__ == '__main__':
    sys.exit(main())
