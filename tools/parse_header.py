import sys, struct

class BR:
    def __init__(self, data):
        self.data = data
        self.pos = 0
        self.bit_buf = 0
        self.bits_in_buf = 0
        self.overread_bytes = 0

    def remaining(self):
        return len(self.data) - self.pos

    def refill(self):
        if self.remaining() >= 8:
            bits = struct.unpack_from('<Q', self.data, self.pos)[0]
            self.bit_buf |= (bits << self.bits_in_buf) & ((1 << 64) - 1)
            read_bytes = (63 - self.bits_in_buf) >> 3
            self.bits_in_buf |= 56
            self.pos += read_bytes
        else:
            self.refill_slow()

    def refill_slow(self):
        while self.bits_in_buf < 56:
            if self.pos >= len(self.data):
                extra = (63 - self.bits_in_buf) >> 3
                self.overread_bytes += extra
                self.bits_in_buf |= 56
                return
            self.bit_buf |= self.data[self.pos] << self.bits_in_buf
            self.bits_in_buf += 8
            self.pos += 1

    def peek(self, num):
        if self.bits_in_buf < num:
            self.refill()
        return self.bit_buf & ((1 << num) - 1)

    def consume(self, num):
        overread_bits = self.overread_bytes * 8
        if self.bits_in_buf < num + overread_bits:
            raise EOFError("oob")
        self.bit_buf >>= num
        self.bits_in_buf -= num

    def read(self, num):
        r = self.peek(num)
        self.consume(num)
        return r

    def total_bits_read(self):
        return (self.pos + self.overread_bytes) * 8 - self.bits_in_buf

def read_u32_coder(br, kind, bits_=0, off=0, val=0):
    if kind == 0:
        return val
    v = br.read(bits_)
    if kind == 1:
        return v
    return v + off

def V(v): return (0, 0, 0, v)
def B(n): return (1, n, 0, 0)
def BO(n, off): return (2, n, off, 0)

def read_u32_select(br, coders):
    sel = br.read(2)
    return read_u32_coder(br, *coders[sel])

def unpack_signed(u):
    return (u >> 1) if (u & 1) == 0 else -((u >> 1) + 1)

def read_u64(br):
    s = br.read(2)
    if s == 0: return 0
    if s == 1: return 1 + br.read(4)
    if s == 2: return 17 + br.read(8)
    result = br.read(12)
    shift = 12
    while br.read(1) == 1:
        if shift >= 60:
            return result | (br.read(4) << shift)
        result |= br.read(8) << shift
        shift += 8
    return result

def read_enum(br):
    return read_u32_select(br, [V(0),V(1),BO(4,2),BO(6,18)])

def read_f32(br):
    bits = br.read(16)
    return struct.unpack('<e', struct.pack('<H', bits))[0]

def main(path):
    data = open(path, 'rb').read()
    br = BR(data)
    print("sig", hex(br.read(8)), hex(br.read(8)))
    small = br.read(1)
    print("size.small", small)
    if small:
        ysize = (br.read(5) + 1) * 8
    else:
        ysize = 1 + read_u32_select(br, [B(9),B(13),B(18),B(30)])
    ratio = br.read(3)
    print("size.ysize", ysize, "ratio", ratio)
    if ratio == 0:
        if small:
            xsize = (br.read(5) + 1) * 8
        else:
            xsize = 1 + read_u32_select(br, [B(9),B(13),B(18),B(30)])
    else:
        tbl = {1:1, 2:12/10, 3:4/3, 4:3/2, 5:16/9, 6:5/4, 7:2}
        xsize = int(ysize * tbl[ratio])
    print("size.xsize", xsize)
    # ImageMetadata
    all_default = br.read(1)
    print("meta.all_default", all_default)
    assert all_default == 0
    extra_fields = br.read(1)
    print("meta.extra_fields", extra_fields)
    orientation = 1
    if extra_fields:
        orientation = br.read(3) + 1
    print("orientation", orientation)
    # bit depth
    fp = br.read(1)
    if fp:
        bps = read_u32_select(br, [V(32),V(16),V(24),BO(6,1)])
    else:
        bps = read_u32_select(br, [V(8),V(10),V(12),BO(6,1)])
    exp = br.read(4)+1 if fp else 0
    print("bit_depth", fp, bps, exp)
    print("modular_16bit_sufficient", br.read(1))
    n_ec = read_u32_select(br, [V(0),V(1),BO(4,2),BO(12,1)])
    print("num_extra_channels", n_ec)
    for i in range(n_ec):
        ec_ad = br.read(1)
        print("ec ad", ec_ad)
        if ec_ad == 0:
            ec_type = read_enum(br)
            print("ec_type", ec_type)
            # bit_depth
            fp2 = br.read(1)
            if fp2:
                bps2 = read_u32_select(br, [V(32),V(16),V(24),BO(6,1)])
            else:
                bps2 = read_u32_select(br, [V(8),V(10),V(12),BO(6,1)])
            exp2 = br.read(4)+1 if fp2 else 0
            print("ec bit_depth", fp2, bps2, exp2)
            dim_shift = read_u32_select(br, [V(0),V(3),V(4),BO(3,1)])
            print("dim_shift", dim_shift)
            # name length
            nlen = read_u32_select(br, [V(0),B(4),BO(5,16),BO(10,48)])
            print("name len", nlen)
            name = bytes(br.read(8) for _ in range(nlen))
            print("name", name)
            if ec_type == 0:
                print("alpha_associated", br.read(1))
            if ec_type == 2:
                print("spot", [read_f32(br) for _ in range(4)])
            if ec_type == 5:
                print("cfa", read_u32_select(br, [V(1),B(2),BO(4,3),BO(8,19)]))
    xyb = br.read(1)
    print("xyb_encoded", xyb)
    # color encoding
    ce_ad = br.read(1)
    print("color_encoding.all_default", ce_ad)
    if ce_ad == 0:
        want_icc = br.read(1)
        color_space = read_enum(br)
        print("want_icc", want_icc, "color_space", color_space)
        if not want_icc and color_space != 2:
            wp = read_enum(br)
            print("white_point", wp)
            if wp == 2:
                print("white", read_u32_select(br, [B(19),BO(19,524288),BO(20,1048576),BO(21,2097152)]), read_u32_select(br, [B(19),BO(19,524288),BO(20,1048576),BO(21,2097152)]))
            if color_space != 1:
                prim = read_enum(br)
                print("primaries", prim)
                if prim == 2:
                    for _ in range(3):
                        print("cp", read_u32_select(br, [B(19),BO(19,524288),BO(20,1048576),BO(21,2097152)]), read_u32_select(br, [B(19),BO(19,524288),BO(20,1048576),BO(21,2097152)]))
        if not want_icc:
            have_gamma = br.read(1) if color_space != 2 else 0
            print("have_gamma", have_gamma)
            if have_gamma:
                print("gamma", br.read(24))
            elif color_space != 2:
                print("transfer_function", read_enum(br))
            print("rendering_intent", read_enum(br))
    print("bits read after header", br.total_bits_read(), "of", len(data)*8)

main(sys.argv[1])
