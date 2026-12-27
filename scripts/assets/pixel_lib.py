"""Pure-Python deterministic pixel-art toolkit (stdlib only, no external deps).

Provides an RGBA Canvas with crisp 3/4 top-down drawing primitives, automatic
selective dark outlining, seamless 32x32 tiling helpers, spritesheet assembly,
and true RGBA PNG encoding via zlib + struct.
"""

from __future__ import annotations

import math
import struct
import zlib
from typing import Iterable, Sequence, Tuple

RGBA = Tuple[int, int, int, int]
DIRECTIONS_8 = ["S", "SW", "W", "NW", "N", "NE", "E", "SE"]
# Angles in radians where S = +pi/2 (facing +y / toward viewer), E = 0 (+x)
DIR_ANGLES = {
    "E": 0.0,
    "SE": math.pi * 0.25,
    "S": math.pi * 0.5,
    "SW": math.pi * 0.75,
    "W": math.pi,
    "NW": -math.pi * 0.75,
    "N": -math.pi * 0.5,
    "NE": -math.pi * 0.25,
}


def hex_rgba(value: str, alpha: int = 255) -> RGBA:
    v = value.lstrip("#")
    return (int(v[0:2], 16), int(v[2:4], 16), int(v[4:6], 16), alpha)


def mix_color(a: RGBA, b: RGBA, t: float) -> RGBA:
    t = max(0.0, min(1.0, t))
    return (
        int(round(a[0] + (b[0] - a[0]) * t)),
        int(round(a[1] + (b[1] - a[1]) * t)),
        int(round(a[2] + (b[2] - a[2]) * t)),
        int(round(a[3] + (b[3] - a[3]) * t)),
    )


def scale_color(c: RGBA, factor: float, alpha: int | None = None) -> RGBA:
    return (
        max(0, min(255, int(round(c[0] * factor)))),
        max(0, min(255, int(round(c[1] * factor)))),
        max(0, min(255, int(round(c[2] * factor)))),
        c[3] if alpha is None else max(0, min(255, alpha)),
    )


def blend_over(dst: RGBA, src: RGBA) -> RGBA:
    sa = src[3] / 255.0
    if sa <= 0.0:
        return dst
    if sa >= 1.0 or dst[3] == 0:
        return src
    da = dst[3] / 255.0
    out_a = sa + da * (1.0 - sa)
    r = (src[0] * sa + dst[0] * da * (1.0 - sa)) / out_a
    g = (src[1] * sa + dst[1] * da * (1.0 - sa)) / out_a
    b = (src[2] * sa + dst[2] * da * (1.0 - sa)) / out_a
    return (
        max(0, min(255, int(round(r)))),
        max(0, min(255, int(round(g)))),
        max(0, min(255, int(round(b)))),
        max(0, min(255, int(round(out_a * 255.0)))),
    )


def hash2d(x: int, y: int, seed: int = 0) -> float:
    """Deterministic float in [0, 1)."""
    n = (x * 374761393 + y * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    n = n ^ (n >> 16)
    return (n & 0xFFFFFF) / float(0x1000000)


class Canvas:
    """Integer-coordinate RGBA pixel buffer."""

    def __init__(self, width: int, height: int, fill: RGBA = (0, 0, 0, 0)) -> None:
        self.width = width
        self.height = height
        self.buf = bytearray(fill * (width * height))

    def copy(self) -> "Canvas":
        c = Canvas(self.width, self.height)
        c.buf[:] = self.buf
        return c

    def _idx(self, x: int, y: int) -> int:
        return (y * self.width + x) * 4

    def get(self, x: int, y: int) -> RGBA:
        if 0 <= x < self.width and 0 <= y < self.height:
            i = self._idx(x, y)
            return (self.buf[i], self.buf[i + 1], self.buf[i + 2], self.buf[i + 3])
        return (0, 0, 0, 0)

    def set(self, x: int, y: int, color: RGBA, blend: bool = True, wrap: bool = False) -> None:
        if wrap:
            x %= self.width
            y %= self.height
        elif not (0 <= x < self.width and 0 <= y < self.height):
            return
        i = self._idx(x, y)
        if blend and color[3] < 255:
            dst = (self.buf[i], self.buf[i + 1], self.buf[i + 2], self.buf[i + 3])
            out = blend_over(dst, color)
        elif color[3] == 0:
            if blend:
                return
            out = (0, 0, 0, 0)
        else:
            out = color
        self.buf[i] = out[0]
        self.buf[i + 1] = out[1]
        self.buf[i + 2] = out[2]
        self.buf[i + 3] = out[3]

    def rect(self, x: int, y: int, w: int, h: int, color: RGBA, wrap: bool = False) -> None:
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                self.set(xx, yy, color, wrap=wrap)

    def ellipse(
        self,
        cx: float,
        cy: float,
        rx: float,
        ry: float,
        color: RGBA,
        wrap: bool = False,
        shade_fn=None,
    ) -> None:
        if rx <= 0 or ry <= 0:
            return
        x0 = int(math.floor(cx - rx - 1))
        x1 = int(math.ceil(cx + rx + 1))
        y0 = int(math.floor(cy - ry - 1))
        y1 = int(math.ceil(cy + ry + 1))
        for yy in range(y0, y1 + 1):
            for xx in range(x0, x1 + 1):
                dx = (xx + 0.5 - cx) / rx
                dy = (yy + 0.5 - cy) / ry
                d2 = dx * dx + dy * dy
                if d2 <= 1.0:
                    c = shade_fn(xx, yy, dx, dy, color) if shade_fn else color
                    self.set(xx, yy, c, wrap=wrap)

    def line(self, x0: float, y0: float, x1: float, y1: float, color: RGBA, thickness: int = 1, wrap: bool = False) -> None:
        x0_i, y0_i = int(round(x0)), int(round(y0))
        x1_i, y1_i = int(round(x1)), int(round(y1))
        dx = abs(x1_i - x0_i)
        dy = abs(y1_i - y0_i)
        sx = 1 if x0_i < x1_i else -1
        sy = 1 if y0_i < y1_i else -1
        err = dx - dy
        x, y = x0_i, y0_i
        r = max(0, thickness - 1)
        while True:
            if thickness <= 1:
                self.set(x, y, color, wrap=wrap)
            else:
                self.rect(x - r // 2, y - r // 2, thickness, thickness, color, wrap=wrap)
            if x == x1_i and y == y1_i:
                break
            e2 = 2 * err
            if e2 > -dy:
                err -= dy
                x += sx
            if e2 < dx:
                err += dx
                y += sy

    def polygon(self, points: Sequence[Tuple[float, float]], color: RGBA, wrap: bool = False, shade_fn=None) -> None:
        if len(points) < 3:
            return
        min_x = int(math.floor(min(p[0] for p in points)))
        max_x = int(math.ceil(max(p[0] for p in points)))
        min_y = int(math.floor(min(p[1] for p in points)))
        max_y = int(math.ceil(max(p[1] for p in points)))
        n = len(points)
        for yy in range(min_y, max_y + 1):
            py = yy + 0.5
            for xx in range(min_x, max_x + 1):
                px = xx + 0.5
                inside = False
                j = n - 1
                for i in range(n):
                    xi, yi = points[i]
                    xj, yj = points[j]
                    if ((yi > py) != (yj > py)) and (
                        px < (xj - xi) * (py - yi) / ((yj - yi) or 1e-9) + xi
                    ):
                        inside = not inside
                    j = i
                if inside:
                    c = shade_fn(xx, yy, color) if shade_fn else color
                    self.set(xx, yy, c, wrap=wrap)

    def capsule(self, x0: float, y0: float, x1: float, y1: float, radius: float, color: RGBA, shade_fn=None) -> None:
        min_x = int(math.floor(min(x0, x1) - radius - 1))
        max_x = int(math.ceil(max(x0, x1) + radius + 1))
        min_y = int(math.floor(min(y0, y1) - radius - 1))
        max_y = int(math.ceil(max(y0, y1) + radius + 1))
        vx = x1 - x0
        vy = y1 - y0
        vv = vx * vx + vy * vy
        for yy in range(min_y, max_y + 1):
            py = yy + 0.5
            for xx in range(min_x, max_x + 1):
                px = xx + 0.5
                if vv <= 1e-6:
                    t = 0.0
                else:
                    t = max(0.0, min(1.0, ((px - x0) * vx + (py - y0) * vy) / vv))
                cx = x0 + t * vx
                cy = y0 + t * vy
                dist = math.hypot(px - cx, py - cy)
                if dist <= radius:
                    c = shade_fn(xx, yy, (px - cx) / (radius or 1), (py - cy) / (radius or 1), color) if shade_fn else color
                    self.set(xx, yy, c)

    def add_outline(self, color: RGBA = (28, 30, 26, 255), selective_darken: float = 0.42, use_fixed: bool = False) -> None:
        """Add a crisp 1px outer outline around opaque/semi-opaque pixels."""
        src = self.copy()
        w, h = self.width, self.height
        for y in range(h):
            for x in range(w):
                if src.get(x, y)[3] > 20:
                    continue
                neighbors = []
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < w and 0 <= ny < h:
                        nc = src.get(nx, ny)
                        if nc[3] > 140:
                            neighbors.append(nc)
                if neighbors:
                    if use_fixed:
                        self.set(x, y, color, blend=False)
                    else:
                        avg_r = sum(c[0] for c in neighbors) / len(neighbors)
                        avg_g = sum(c[1] for c in neighbors) / len(neighbors)
                        avg_b = sum(c[2] for c in neighbors) / len(neighbors)
                        out = (
                            max(12, int(round(avg_r * selective_darken))),
                            max(14, int(round(avg_g * selective_darken))),
                            max(12, int(round(avg_b * selective_darken))),
                            255,
                        )
                        self.set(x, y, out, blend=False)

    def blit(self, other: "Canvas", dx: int, dy: int, blend: bool = True) -> None:
        for y in range(other.height):
            ty = dy + y
            if not (0 <= ty < self.height):
                continue
            for x in range(other.width):
                tx = dx + x
                if not (0 <= tx < self.width):
                    continue
                c = other.get(x, y)
                if c[3] > 0:
                    self.set(tx, ty, c, blend=blend)

    def multiply_alpha(self, factor: float) -> None:
        factor = max(0.0, min(1.0, factor))
        for i in range(3, len(self.buf), 4):
            self.buf[i] = int(round(self.buf[i] * factor))

    def tint(self, color: RGBA, strength: float) -> None:
        strength = max(0.0, min(1.0, strength))
        for i in range(0, len(self.buf), 4):
            a = self.buf[i + 3]
            if a > 0:
                self.buf[i] = int(round(self.buf[i] + (color[0] - self.buf[i]) * strength))
                self.buf[i + 1] = int(round(self.buf[i + 1] + (color[1] - self.buf[i + 1]) * strength))
                self.buf[i + 2] = int(round(self.buf[i + 2] + (color[2] - self.buf[i + 2]) * strength))

    def scale_nearest(self, factor: int) -> "Canvas":
        out = Canvas(self.width * factor, self.height * factor)
        for y in range(self.height):
            for x in range(self.width):
                c = self.get(x, y)
                if c[3] == 0:
                    continue
                for sy in range(factor):
                    for sx in range(factor):
                        out.set(x * factor + sx, y * factor + sy, c, blend=False)
        return out

    def save_png(self, path: str) -> None:
        raw_rows = bytearray()
        stride = self.width * 4
        for y in range(self.height):
            raw_rows.append(0)  # filter type 0 (None)
            start = y * stride
            raw_rows.extend(self.buf[start : start + stride])

        def chunk(ctype: bytes, data: bytes) -> bytes:
            return struct.pack(">I", len(data)) + ctype + data + struct.pack(">I", zlib.crc32(ctype + data) & 0xFFFFFFFF)

        ihdr = struct.pack(">IIBBBBB", self.width, self.height, 8, 6, 0, 0, 0)
        idat = zlib.compress(bytes(raw_rows), level=9)
        png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
        with open(path, "wb") as f:
            f.write(png)


def top_left_shade(xx: int, yy: int, dx: float, dy: float, base: RGBA, highlight: RGBA | None = None, shadow: RGBA | None = None) -> RGBA:
    """Consistent 3/4 top-left directional cel shading with subtle pixel texture."""
    # Light direction from top-left (-0.55, -0.75)
    ndotl = -(dx * 0.55 + dy * 0.75)
    n = (hash2d(xx, yy, 17) - 0.5) * 0.14
    v = ndotl + n
    if v > 0.34:
        return highlight if highlight else scale_color(base, 1.24)
    if v < -0.22:
        return shadow if shadow else scale_color(base, 0.72)
    return base


def build_spritesheet(rows: Sequence[Sequence[Canvas]], cell_w: int, cell_h: int) -> Canvas:
    num_rows = len(rows)
    num_cols = max(len(r) for r in rows)
    sheet = Canvas(num_cols * cell_w, num_rows * cell_h)
    for ry, row in enumerate(rows):
        for cx, frame in enumerate(row):
            sheet.blit(frame, cx * cell_w, ry * cell_h, blend=False)
    return sheet


def read_png_rgba(path: str) -> Tuple[int, int, bytes]:
    """Minimal PNG RGBA reader for automated verification."""
    with open(path, "rb") as f:
        data = f.read()
    assert data[:8] == b"\x89PNG\r\n\x1a\n", f"Invalid PNG signature: {path}"
    pos = 8
    idat_parts = []
    width = height = bit_depth = color_type = 0
    while pos < len(data):
        length = struct.unpack(">I", data[pos : pos + 4])[0]
        ctype = data[pos + 4 : pos + 8]
        chunk_data = data[pos + 8 : pos + 8 + length]
        pos += 12 + length
        if ctype == b"IHDR":
            width, height, bit_depth, color_type = struct.unpack(">IIBB", chunk_data[:10])
        elif ctype == b"IDAT":
            idat_parts.append(chunk_data)
        elif ctype == b"IEND":
            break
    assert bit_depth == 8 and color_type == 6, f"Expected 8-bit RGBA PNG, got depth={bit_depth} type={color_type}"
    raw = zlib.decompress(b"".join(idat_parts))
    stride = width * 4
    out = bytearray(width * height * 4)
    src_pos = 0
    for y in range(height):
        ftype = raw[src_pos]
        src_pos += 1
        row = bytearray(raw[src_pos : src_pos + stride])
        src_pos += stride
        if ftype == 1:  # Sub
            for i in range(4, stride):
                row[i] = (row[i] + row[i - 4]) & 0xFF
        elif ftype == 2:  # Up
            if y > 0:
                prev = out[(y - 1) * stride : y * stride]
                for i in range(stride):
                    row[i] = (row[i] + prev[i]) & 0xFF
        elif ftype != 0:
            raise ValueError(f"Unsupported PNG filter {ftype} in {path}")
        out[y * stride : (y + 1) * stride] = row
    return width, height, bytes(out)
