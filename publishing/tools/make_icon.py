"""生成投稿用的 180x180 位图图标（无第三方依赖，直接写 PNG 字节）。"""
import struct
import zlib
from pathlib import Path

W = H = 180
S = 4  # 超采样倍率


def dist_seg(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    if dx == 0 and dy == 0:
        return ((px - ax) ** 2 + (py - ay) ** 2) ** 0.5
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return ((px - (ax + t * dx)) ** 2 + (py - (ay + t * dy)) ** 2) ** 0.5


def inside_round_rect(x, y, r=40):
    if x < r and y < r:
        return (x - r) ** 2 + (y - r) ** 2 <= r * r
    if x > W - r and y < r:
        return (x - (W - r)) ** 2 + (y - r) ** 2 <= r * r
    if x < r and y > H - r:
        return (x - r) ** 2 + (y - (H - r)) ** 2 <= r * r
    if x > W - r and y > H - r:
        return (x - (W - r)) ** 2 + (y - (H - r)) ** 2 <= r * r
    return True


SHIELD = [(18, 4), (28, 8), (28, 16), (28, 23), (18, 32), (8, 23), (8, 16), (8, 8)]
SHIELD = [(x * 5, y * 5) for x, y in SHIELD]
CHECK = [(13, 18), (17, 22), (24, 14)]
CHECK = [(x * 5, y * 5) for x, y in CHECK]


def sample(x, y):
    if not inside_round_rect(x, y):
        return (0, 0, 0, 0)
    bg = (15, 23, 42)
    shield_half = 5.0
    for i in range(len(SHIELD)):
        ax, ay = SHIELD[i]
        bx, by = SHIELD[(i + 1) % len(SHIELD)]
        if dist_seg(x, y, ax, ay, bx, by) <= shield_half:
            return (56, 189, 248, 255)
    check_half = 6.25
    for i in range(len(CHECK) - 1):
        ax, ay = CHECK[i]
        bx, by = CHECK[i + 1]
        if dist_seg(x, y, ax, ay, bx, by) <= check_half:
            return (52, 211, 153, 255)
    cx, cy, cr = 90, 65, 10
    if (x - cx) ** 2 + (y - cy) ** 2 <= cr * cr:
        return (248, 113, 113, 255)
    return bg + (255,)


def chunk(tag, data):
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def main():
    raw = bytearray()
    for py in range(H):
        raw.append(0)
        for px in range(W):
            acc = [0, 0, 0, 0]
            for sy in range(S):
                for sx in range(S):
                    c = sample(px + (sx + 0.5) / S, py + (sy + 0.5) / S)
                    for i in range(4):
                        acc[i] += c[i]
            n = S * S
            raw.extend(bytes(v // n for v in acc))
    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", W, H, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(bytes(raw), 9))
    png += chunk(b"IEND", b"")
    out = Path(__file__).resolve().parents[2] / "assets" / "icon-180.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(png)
    print(f"wrote {out} ({len(png)} bytes)")


if __name__ == "__main__":
    main()
