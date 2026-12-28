"""Deterministic generator for seamless 32x32 tilesets and 3/4 top-down props.

Outputs:
  public/assets/tilesets/wood.png (32x32 RGBA seamless)
  public/assets/props/{rock,herb,table,bed,inn,gate}.png
"""

from __future__ import annotations

import math
import os

from pixel_lib import (
    Canvas,
    RGBA,
    hash2d,
    hex_rgba,
    mix_color,
    scale_color,
    top_left_shade,
)


def p_noise(x: int, y: int, period: int, seed: int) -> float:
    return hash2d(x % period, y % period, seed)


def generate_wood_tile() -> Canvas:
    c = Canvas(32, 32)
    base = hex_rgba("#8B6442")
    alt = hex_rgba("#7F5A3B")
    hi = hex_rgba("#A67D56")
    sh = hex_rgba("#583C25")
    nail = hex_rgba("#3B3F42")

    plank_h = 8
    # Horizontal joints offset per plank
    joints = [12, 26, 6, 20]
    for y in range(32):
        row_idx = y // plank_h
        ly = y % plank_h
        plank_base = base if row_idx % 2 == 0 else alt
        for x in range(32):
            if ly == 0:
                c.set(x, y, sh, blend=False)
                continue
            if ly == 1:
                col = hi if p_noise(x, y, 32, 41) > 0.25 else plank_base
                c.set(x, y, col, blend=False)
                continue
            if x == joints[row_idx]:
                c.set(x, y, sh, blend=False)
                continue
            if x == (joints[row_idx] + 1) % 32:
                c.set(x, y, mix_color(plank_base, hi, 0.35), blend=False)
                continue
            # Wood grain wave
            g = math.sin((x + row_idx * 9) * 0.45 + ly * 0.8) * 0.5 + (p_noise(x, y, 32, 47) - 0.5)
            if g > 0.42:
                c.set(x, y, mix_color(plank_base, hi, 0.45), blend=False)
            elif g < -0.42:
                c.set(x, y, mix_color(plank_base, sh, 0.32), blend=False)
            else:
                c.set(x, y, plank_base, blend=False)
        # Nails near plank joints
        jx = joints[row_idx]
        for ny in (row_idx * plank_h + 2, row_idx * plank_h + 6):
            c.set(jx - 2, ny, nail, wrap=True)
            c.set(jx + 2, ny, nail, wrap=True)

    return c


def generate_rock_prop() -> Canvas:
    """64x48 mossy blue-grey boulder cluster, base center (32, 40)."""
    c = Canvas(64, 48)
    s = Canvas(64, 48)
    stone = hex_rgba("#6E7B82")
    hi = hex_rgba("#A2AEB3")
    sh = hex_rgba("#404B52")
    moss = hex_rgba("#5E7A4B")
    moss_hi = hex_rgba("#8DA963")

    c.ellipse(32, 39, 24, 7, (16, 24, 22, 80))

    def rshade(xx: int, yy: int, dx: float, dy: float, base: RGBA) -> RGBA:
        return top_left_shade(xx, yy, dx, dy, stone, hi, sh)

    s.ellipse(20, 31, 10, 9, stone, shade_fn=rshade)
    s.ellipse(45, 32, 11, 8, stone, shade_fn=rshade)
    s.ellipse(32, 24, 16, 15, stone, shade_fn=rshade)
    # Bevel highlights & cracks
    s.line(23, 21, 31, 16, hi)
    s.line(31, 16, 39, 19, hi)
    s.line(30, 26, 35, 32, sh)
    # Moss cap
    s.ellipse(27, 15, 7, 3.8, moss)
    s.ellipse(26, 14, 4, 2.2, moss_hi)
    s.ellipse(43, 26, 4.5, 2.5, moss)

    s.add_outline(selective_darken=0.38)
    c.blit(s, 0, 0, blend=True)
    return c


def generate_herb_prop() -> Canvas:
    """32x32 glowing medicinal forest herb cluster, base center (16, 26)."""
    c = Canvas(32, 32)
    s = Canvas(32, 32)
    stem = hex_rgba("#385838")
    leaf = hex_rgba("#64914D")
    leaf_hi = hex_rgba("#9DC468")
    bud = hex_rgba("#E8BE62")
    bud_core = hex_rgba("#FFF2B8")

    c.ellipse(16, 26, 8, 3, (14, 22, 16, 72))

    # Leaves fanning from base center (16, 26)
    s.polygon([(16, 25), (8, 17), (12, 14), (16, 22)], leaf)
    s.polygon([(16, 25), (24, 17), (20, 14), (16, 22)], leaf)
    s.polygon([(16, 25), (10, 24), (13, 19), (16, 23)], leaf_hi)
    s.polygon([(16, 25), (22, 24), (19, 19), (16, 23)], stem)
    # Center stalk & golden buds
    s.line(16, 25, 16, 10, stem, thickness=2)
    s.line(16, 18, 11, 12, stem)
    s.line(16, 18, 21, 12, stem)
    for bx, by in [(16, 9), (11, 11), (21, 11)]:
        s.ellipse(bx, by, 2.4, 2.6, bud)
        s.set(bx, by - 1, bud_core)

    s.add_outline(selective_darken=0.38)
    c.blit(s, 0, 0, blend=True)
    return c


def generate_table_prop() -> Canvas:
    """64x48 aged wooden table, base center (32, 40)."""
    c = Canvas(64, 48)
    s = Canvas(64, 48)
    wood = hex_rgba("#8E643E")
    hi = hex_rgba("#B2875A")
    sh = hex_rgba("#523620")
    paper = hex_rgba("#DFD0B2")
    glass = hex_rgba("#64B8A8")

    c.ellipse(32, 40, 26, 6, (16, 20, 18, 72))

    # Legs
    for lx in (11, 49):
        s.rect(lx, 24, 4, 15, sh)
        s.rect(lx, 24, 2, 15, wood)

    # Tabletop (3/4 view)
    s.rect(8, 12, 48, 14, wood)
    s.rect(8, 12, 48, 3, hi)
    s.rect(8, 24, 48, 4, sh)
    # Plank seams
    s.line(8, 17, 55, 17, sh)
    s.line(8, 21, 55, 21, sh)
    # Small parchment & potion bottle props on corner
    s.rect(14, 15, 11, 7, paper)
    s.line(16, 17, 22, 17, sh)
    s.line(16, 19, 21, 19, sh)
    s.rect(44, 14, 4, 6, glass)
    s.rect(45, 12, 2, 2, hi)

    s.add_outline(selective_darken=0.38)
    c.blit(s, 0, 0, blend=True)
    return c


def generate_bed_prop() -> Canvas:
    """64x64 wooden bed with pillow and teal-amber quilt, base center (32, 54)."""
    c = Canvas(64, 64)
    s = Canvas(64, 64)
    wood = hex_rgba("#7C5434")
    wood_hi = hex_rgba("#A2754D")
    wood_sh = hex_rgba("#4A2F1B")
    sheet = hex_rgba("#E4DAC4")
    quilt = hex_rgba("#3B6A74")
    quilt_hi = hex_rgba("#598D96")
    quilt_trim = hex_rgba("#D19A4B")

    c.rect(12, 51, 40, 6, (16, 20, 18, 70))

    # Headboard
    s.rect(12, 8, 40, 12, wood)
    s.rect(12, 8, 40, 3, wood_hi)
    s.rect(16, 12, 32, 6, wood_sh)

    # Frame & mattress
    s.rect(12, 18, 40, 34, wood_sh)
    s.rect(14, 18, 36, 30, sheet)
    # Pillow
    s.ellipse(32, 23, 12, 4.5, sheet)
    s.line(23, 25, 41, 25, mix_color(sheet, wood_sh, 0.25))
    # Folded teal quilt with amber border
    s.rect(14, 29, 36, 20, quilt)
    s.rect(14, 29, 36, 3, quilt_trim)
    s.rect(14, 32, 36, 2, quilt_hi)
    s.line(14, 41, 49, 41, mix_color(quilt, (20, 36, 40, 255), 0.4))
    # Footboard
    s.rect(12, 48, 40, 6, wood)
    s.rect(12, 48, 40, 2, wood_hi)

    s.add_outline(selective_darken=0.38)
    c.blit(s, 0, 0, blend=True)
    return c


def draw_shingled_roof(s: Canvas, x0: int, y0: int, x1: int, y1: int, peak_y: int, roof: RGBA, hi: RGBA, sh: RGBA) -> None:
    mid_x = (x0 + x1) // 2
    s.polygon([(x0, y1), (x0 + 18, peak_y), (x1 - 18, peak_y), (x1, y1)], roof)
    # Shingle rows
    for ry in range(peak_y + 6, y1, 7):
        t = (ry - peak_y) / max(1, (y1 - peak_y))
        lx = int(round((x0 + 18) * (1 - t) + x0 * t))
        rx = int(round((x1 - 18) * (1 - t) + x1 * t))
        s.line(lx, ry, rx, ry, sh)
        for sx in range(lx + (6 if (ry // 7) % 2 else 0), rx, 10):
            s.line(sx, ry - 6, sx, ry, mix_color(roof, sh, 0.5))
    # Ridge highlight
    s.rect(x0 + 18, peak_y, (x1 - 18) - (x0 + 18), 4, hi)
    # Subtle gable apex trim
    s.line(x0, y1, x0 + 18, peak_y, hi)
    s.line(x1, y1, x1 - 18, peak_y, sh)
    # Bottom eaves shadow
    s.rect(x0, y1, x1 - x0 + 1, 5, sh)
    _ = mid_x


def draw_window(s: Canvas, x: int, y: int, w: int, h: int, frame: RGBA, glow: RGBA, glow_hi: RGBA) -> None:
    s.rect(x, y, w, h, frame)
    s.rect(x + 2, y + 2, w - 4, h - 4, glow)
    s.rect(x + 3, y + 3, (w - 6) // 2, (h - 6) // 2, glow_hi)
    s.line(x + w // 2, y + 2, x + w // 2, y + h - 3, frame)
    s.line(x + 2, y + h // 2, x + w - 3, y + h // 2, frame)


def generate_inn_house() -> Canvas:
    """192x160 village inn, central door & base center at x=96, y=152."""
    c = Canvas(192, 160)
    s = Canvas(192, 160)

    wall = hex_rgba("#CEBFA0")
    wall_sh = hex_rgba("#9B8A6D")
    timber = hex_rgba("#61402A")
    timber_sh = hex_rgba("#3D2719")
    stone = hex_rgba("#6C767D")
    stone_sh = hex_rgba("#434C52")
    roof = hex_rgba("#485B6E")
    roof_hi = hex_rgba("#6B8296")
    roof_sh = hex_rgba("#2B3845")
    door = hex_rgba("#6B4226")
    door_hi = hex_rgba("#92603C")
    glow = hex_rgba("#EAB95A")
    glow_hi = hex_rgba("#FFF2BA")
    amber = hex_rgba("#B87E36")

    c.rect(12, 146, 168, 12, (16, 22, 18, 84))

    # Stone foundation
    s.rect(16, 134, 160, 16, stone)
    for sx in range(16, 176, 16):
        s.line(sx, 134, sx, 150, stone_sh)
    s.line(16, 142, 176, 142, stone_sh)

    # Two-story plaster front
    s.rect(16, 70, 160, 64, wall)
    s.rect(16, 70, 160, 6, wall_sh)
    # Timber framing beams
    for tx in (16, 56, 130, 170):
        s.rect(tx, 70, 6, 64, timber)
    s.rect(16, 98, 160, 5, timber)
    s.rect(16, 130, 160, 4, timber_sh)

    # Upper windows
    draw_window(s, 30, 78, 20, 18, timber_sh, glow, glow_hi)
    draw_window(s, 86, 78, 20, 18, timber_sh, glow, glow_hi)
    draw_window(s, 142, 78, 20, 18, timber_sh, glow, glow_hi)

    # Lower windows
    draw_window(s, 28, 108, 22, 20, timber_sh, glow, glow_hi)
    draw_window(s, 142, 108, 22, 20, timber_sh, glow, glow_hi)

    # Central double door at x=96
    s.rect(76, 104, 40, 44, timber_sh)
    s.rect(79, 107, 34, 39, door)
    s.rect(79, 107, 34, 3, door_hi)
    s.line(96, 107, 96, 146, timber_sh)
    s.rect(92, 126, 2, 3, glow)
    s.rect(98, 126, 2, 3, glow)
    # Porch step
    s.rect(70, 146, 52, 6, stone_sh)
    s.rect(72, 146, 48, 2, stone)

    # Hanging blank wooden signboard (no text) & warm lantern beside door
    s.line(120, 106, 132, 106, timber_sh)
    s.rect(121, 108, 12, 10, timber_sh)
    s.rect(122, 109, 10, 8, amber)
    s.rect(68, 110, 5, 7, timber_sh)
    s.rect(69, 112, 3, 4, glow_hi)

    # Wide chimney
    s.rect(134, 14, 20, 32, stone)
    s.rect(132, 12, 24, 5, stone_sh)

    # Steep blue-grey shingled roof
    draw_shingled_roof(s, 8, 24, 184, 70, 22, roof, roof_hi, roof_sh)

    s.add_outline(selective_darken=0.38)
    c.blit(s, 0, 0, blend=True)
    return c


def generate_gate_prop() -> Canvas:
    """128x128 village-to-forest stone & timber archway gate, base center (64, 116)."""
    c = Canvas(128, 128)
    s = Canvas(128, 128)

    stone = hex_rgba("#6E7980")
    stone_hi = hex_rgba("#A0ACB2")
    stone_sh = hex_rgba("#404A50")
    wood = hex_rgba("#765033")
    wood_hi = hex_rgba("#9A6B46")
    wood_sh = hex_rgba("#472F1D")
    moss = hex_rgba("#5C7847")
    moss_hi = hex_rgba("#8DA860")
    glow = hex_rgba("#EAB95A")
    glow_hi = hex_rgba("#FFF2B8")

    # Pillar contact shadows
    c.ellipse(26, 116, 18, 6, (16, 22, 18, 84))
    c.ellipse(102, 116, 18, 6, (16, 22, 18, 84))

    # Left and right stone pillars (leaving center open walkable passage!)
    for px in (12, 88):
        s.rect(px, 44, 28, 72, stone)
        s.rect(px, 44, 5, 72, stone_hi)
        s.rect(px + 22, 44, 6, 72, stone_sh)
        for sy in range(56, 116, 14):
            s.line(px, sy, px + 27, sy, stone_sh)
        # Pillar cap
        s.rect(px - 3, 38, 34, 8, stone_hi)
        s.rect(px - 3, 44, 34, 3, stone_sh)
        # Moss tufts on pillars
        s.ellipse(px + 10, 40, 7, 3, moss)
        s.ellipse(px + 8, 39, 4, 2, moss_hi)

    # Heavy timber archway crossbeam
    s.rect(6, 22, 116, 18, wood)
    s.rect(6, 22, 116, 4, wood_hi)
    s.rect(6, 37, 116, 4, wood_sh)
    # Angled corner braces
    s.polygon([(38, 40), (50, 40), (38, 56)], wood_sh)
    s.polygon([(90, 40), (78, 40), (90, 56)], wood_sh)
    # Central iron-banded crest plate
    s.rect(56, 18, 16, 24, stone_sh)
    s.rect(58, 20, 12, 20, stone)
    s.ellipse(64, 30, 4, 4, moss_hi)

    # Warm hanging lanterns flanking passage
    for lx in (42, 86):
        s.line(lx, 40, lx, 50, wood_sh)
        s.rect(lx - 3, 50, 6, 9, wood_sh)
        s.rect(lx - 2, 52, 4, 5, glow)
        s.set(lx, 53, glow_hi)

    s.add_outline(selective_darken=0.38)
    c.blit(s, 0, 0, blend=True)
    return c


def generate_all_environment(out_root: str) -> None:
    tiles_dir = os.path.join(out_root, "tilesets")
    props_dir = os.path.join(out_root, "props")
    os.makedirs(tiles_dir, exist_ok=True)
    os.makedirs(props_dir, exist_ok=True)

    tiles = {
        "wood.png": generate_wood_tile,
    }
    for fname, fn in tiles.items():
        tile = fn()
        tile.save_png(os.path.join(tiles_dir, fname))
        print(f"[tile] wrote tilesets/{fname} ({tile.width}x{tile.height})")

    props = {
        "rock.png": generate_rock_prop,
        "herb.png": generate_herb_prop,
        "table.png": generate_table_prop,
        "bed.png": generate_bed_prop,
        "inn.png": generate_inn_house,
        "gate.png": generate_gate_prop,
    }
    for fname, fn in props.items():
        prop = fn()
        prop.save_png(os.path.join(props_dir, fname))
        print(f"[prop] wrote props/{fname} ({prop.width}x{prop.height})")


if __name__ == "__main__":
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "assets"))
    generate_all_environment(root)
