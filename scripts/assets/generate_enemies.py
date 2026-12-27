"""Deterministic 8-direction spritesheet generator for forest monsters.

Generates:
  public/assets/enemies/sprout-sentinel/{idle,walk,attack,hurt,death}.png + meta.json
  public/assets/enemies/moss-hound/{idle,walk,attack,hurt,death}.png + meta.json

Cell: 96x96 RGBA PNG, pivot: (48, 76), rows: S, SW, W, NW, N, NE, E, SE
Frames: idle 4, walk 6, attack 6 (contactFrameIndex=3), hurt 2, death 4
"""

from __future__ import annotations

import json
import math
import os
from typing import Callable, List, Tuple

from pixel_lib import (
    Canvas,
    DIR_ANGLES,
    DIRECTIONS_8,
    RGBA,
    build_spritesheet,
    hash2d,
    hex_rgba,
    mix_color,
    scale_color,
    top_left_shade,
)

CELL_W = 96
CELL_H = 96
PIVOT_X = 48
PIVOT_Y = 76

ACTION_COUNTS = {
    "idle": 4,
    "walk": 6,
    "attack": 6,
    "hurt": 2,
    "death": 4,
}


def rot3d(x: float, y: float, z: float, angle: float) -> Tuple[float, float, float]:
    """Rotate local coords (x=forward, y=right, z=up) to screen (sx, sy_depth, z).

    angle=pi/2 (S): local forward (+x) points toward +sy (viewer).
    angle=0 (E): local forward (+x) points toward +sx (right).
    """
    ca = math.cos(angle)
    sa = math.sin(angle)
    sx = x * ca - y * sa
    sy = x * sa + y * ca
    return sx, sy, z


def project(x: float, y: float, z: float, angle: float, ox: float = PIVOT_X, oy: float = PIVOT_Y) -> Tuple[float, float, float]:
    """3/4 top-down projection. Returns (screen_x, screen_y, depth)."""
    sx, sy, sz = rot3d(x, y, z, angle)
    return ox + sx, oy + sy * 0.56 - sz, sy


def draw_shadow(c: Canvas, cx: float, cy: float, rx: float, ry: float, alpha: int = 78) -> None:
    c.ellipse(cx, cy, rx, ry, (18, 28, 22, alpha))


def draw_sprout_leaf(
    c: Canvas,
    bx: float,
    by: float,
    ang: float,
    length: float,
    width: float,
    base: RGBA,
    light: RGBA,
    shadow: RGBA,
) -> None:
    ca = math.cos(ang)
    sa = math.sin(ang)
    px, py = -sa, ca
    pts = [
        (bx, by),
        (bx + ca * length * 0.35 + px * width, by + sa * length * 0.35 + py * width),
        (bx + ca * length * 0.78 + px * width * 0.55, by + sa * length * 0.78 + py * width * 0.55),
        (bx + ca * length, by + sa * length),
        (bx + ca * length * 0.78 - px * width * 0.55, by + sa * length * 0.78 - py * width * 0.55),
        (bx + ca * length * 0.35 - px * width, by + sa * length * 0.35 - py * width),
    ]

    def shade(xx: int, yy: int, col: RGBA) -> RGBA:
        t = ((xx - bx) * ca + (yy - by) * sa) / max(1.0, length)
        if t > 0.62 and (yy - by) < 1.5:
            return light
        if t < 0.25 or ((xx - bx) * px + (yy - by) * py) > width * 0.35:
            return shadow
        return col

    c.polygon(pts, base, shade_fn=shade)
    # central vein highlight
    vx = int(round(bx + ca * length * 0.72))
    vy = int(round(by + sa * length * 0.72))
    c.line(int(round(bx + ca * 2)), int(round(by + sa * 2)), vx, vy, mix_color(light, (255, 255, 230, 255), 0.18))


def render_sprout_frame(direction: str, action: str, frame: int) -> Canvas:
    """Render one 96x96 frame of sprout-sentinel."""
    angle = DIR_ANGLES[direction]
    c = Canvas(CELL_W, CELL_H)
    sprite = Canvas(CELL_W, CELL_H)

    bark = hex_rgba("#79533D")
    bark_hi = scale_color(bark, 1.24)
    bark_sh = scale_color(bark, 0.66)
    moss = hex_rgba("#6C8149")
    leaf_lt = hex_rgba("#A0B66A")
    shadow_col = hex_rgba("#344C36")
    eye_col = hex_rgba("#E3BC69")
    eye_core = (255, 244, 198, 255)
    cavity = (38, 24, 18, 255)

    # Animation parameters
    bob = 0.0
    lean_fwd = 0.0
    left_foot_fwd = 0.0
    right_foot_fwd = 0.0
    left_foot_lift = 0.0
    right_foot_lift = 0.0
    left_arm_raise = 0.0
    right_arm_raise = 0.0
    left_arm_fwd = 2.0
    right_arm_fwd = 2.0
    leaf_sway = 0.0
    slash_alpha = 0
    slash_arc = 0.0
    hit_flash = 0.0
    death_t = 0.0
    body_sink = 0.0
    squash_x = 1.0
    squash_y = 1.0

    if action == "idle":
        ph = (frame / 4.0) * math.tau
        bob = math.sin(ph) * 1.1
        leaf_sway = math.sin(ph + 0.6) * 0.16
        squash_x = 1.0 + math.sin(ph) * 0.03
        squash_y = 1.0 - math.sin(ph) * 0.03
    elif action == "walk":
        ph = (frame / 6.0) * math.tau
        s = math.sin(ph)
        bob = abs(s) * 2.2
        left_foot_fwd = s * 5.2
        right_foot_fwd = -s * 5.2
        left_foot_lift = max(0.0, math.cos(ph)) * 3.0
        right_foot_lift = max(0.0, -math.cos(ph)) * 3.0
        left_arm_fwd = -s * 3.5 + 1.5
        right_arm_fwd = s * 3.5 + 1.5
        lean_fwd = 1.4
        leaf_sway = s * 0.22
    elif action == "attack":
        # 0: start coil, 1: deep windup, 2: raised telegraph, 3: CONTACT strike, 4: follow-through, 5: recover
        if frame == 0:
            lean_fwd = -1.5
            right_arm_raise = 5.0
            left_arm_raise = 2.0
            squash_y = 0.94
            squash_x = 1.06
            leaf_sway = -0.18
        elif frame == 1:
            lean_fwd = -3.8
            right_arm_raise = 11.0
            right_arm_fwd = -3.0
            left_arm_raise = 4.0
            squash_y = 0.90
            squash_x = 1.10
            leaf_sway = -0.32
        elif frame == 2:
            lean_fwd = -4.5
            right_arm_raise = 15.0
            right_arm_fwd = -4.5
            left_arm_raise = 6.0
            bob = 1.5
            leaf_sway = -0.40
        elif frame == 3:
            # Contact frame index 3
            lean_fwd = 6.2
            right_arm_raise = -3.0
            right_arm_fwd = 14.5
            left_arm_fwd = 5.0
            squash_y = 1.08
            squash_x = 0.94
            slash_alpha = 230
            slash_arc = 1.0
            leaf_sway = 0.45
        elif frame == 4:
            lean_fwd = 4.0
            right_arm_raise = -4.5
            right_arm_fwd = 11.0
            left_arm_fwd = 3.0
            slash_alpha = 110
            slash_arc = 0.55
            leaf_sway = 0.28
        else:
            lean_fwd = 1.0
            right_arm_raise = 1.0
            right_arm_fwd = 4.5
            leaf_sway = 0.08
    elif action == "hurt":
        if frame == 0:
            lean_fwd = -4.5
            squash_x = 1.12
            squash_y = 0.88
            left_arm_raise = 6.0
            right_arm_raise = 6.0
            hit_flash = 0.55
            leaf_sway = -0.35
        else:
            lean_fwd = -2.0
            squash_x = 1.04
            squash_y = 0.96
            left_arm_raise = 2.0
            right_arm_raise = 2.0
            hit_flash = 0.20
            leaf_sway = -0.15
    elif action == "death":
        death_t = frame / 3.0
        body_sink = death_t * 7.5
        lean_fwd = -death_t * 3.5
        squash_x = 1.0 + death_t * 0.22
        squash_y = 1.0 - death_t * 0.34
        left_arm_raise = -death_t * 5.0
        right_arm_raise = -death_t * 5.0

    # Ground shadow stays anchored on pivot (48, 76)
    sh_rx = 12.5 * (1.0 - death_t * 0.15)
    sh_ry = 5.5 * (1.0 - death_t * 0.10)
    draw_shadow(c, PIVOT_X, PIVOT_Y + 1, sh_rx, sh_ry, alpha=int(82 * (1.0 - death_t * 0.55)))

    draw_ops: List[Tuple[float, Callable[[], None]]] = []

    # Root feet
    for side, fwd, lift in ((-1.0, left_foot_fwd, left_foot_lift), (1.0, right_foot_fwd, right_foot_lift)):
        fx, fy, fd = project(fwd * 0.9, side * 5.8, 1.5 + lift - body_sink * 0.6, angle)
        toe_x, toe_y, _ = project(fwd * 0.9 + 3.6, side * 5.8, 0.2 + lift * 0.4 - body_sink * 0.6, angle)

        def draw_foot(fx=fx, fy=fy, tx=toe_x, ty=toe_y):
            sprite.capsule(fx, fy, tx, ty, 2.7, bark_sh, shade_fn=lambda x, y, dx, dy, col: top_left_shade(x, y, dx, dy, bark, bark_hi, bark_sh))
            sprite.ellipse(tx, ty + 0.5, 2.2, 1.4, bark_sh)

        draw_ops.append((fd - 0.5, draw_foot))

    # Branch arms
    for side, arm_fwd, arm_raise in ((-1.0, left_arm_fwd, left_arm_raise), (1.0, right_arm_fwd, right_arm_raise)):
        sx0, sy0, sd0 = project(lean_fwd * 0.5, side * 9.8, 13.0 + bob - body_sink, angle)
        sx1, sy1, sd1 = project(lean_fwd * 0.9 + arm_fwd, side * 12.2, 8.8 + bob + arm_raise - body_sink, angle)
        is_right = side > 0

        def draw_arm(x0=sx0, y0=sy0, x1=sx1, y1=sy1, is_r=is_right):
            sprite.capsule(x0, y0, x1, y1, 2.4, bark, shade_fn=lambda x, y, dx, dy, col: top_left_shade(x, y, dx, dy, bark, bark_hi, bark_sh))
            # Small twig knuckle / claw leaf on tip
            sprite.ellipse(x1, y1, 2.5, 2.1, bark_hi if is_r else bark)
            if is_r and action == "attack" and frame in (2, 3):
                sprite.ellipse(x1, y1, 2.1, 2.1, leaf_lt)

        draw_ops.append(((sd0 + sd1) * 0.5, draw_arm))

    # Main rounded bark body
    bx, by, bd = project(lean_fwd * 0.65, 0.0, 14.5 + bob - body_sink, angle)
    rx = 11.4 * squash_x
    ry = 12.6 * squash_y

    def draw_body():
        def bark_shade(xx: int, yy: int, dx: float, dy: float, base: RGBA) -> RGBA:
            # Vertical bark grain striations
            grain = math.sin((xx + int(angle * 3)) * 1.15) * 0.14
            ndotl = -(dx * 0.55 + dy * 0.68) + grain + (hash2d(xx, yy, 31) - 0.5) * 0.12
            if ndotl > 0.34:
                return bark_hi
            if ndotl < -0.22:
                return bark_sh
            return base

        sprite.ellipse(bx, by, rx, ry, bark, shade_fn=bark_shade)
        # Crown rim ring
        sprite.ellipse(bx, by - ry * 0.62, rx * 0.72, ry * 0.30, shadow_col)
        sprite.ellipse(bx, by - ry * 0.66, rx * 0.62, ry * 0.24, moss)
        # Small bark knots on bottom rim
        sprite.ellipse(bx - rx * 0.42, by + ry * 0.68, 2.6, 1.8, bark_sh)
        sprite.ellipse(bx + rx * 0.42, by + ry * 0.68, 2.4, 1.7, bark_sh)

    draw_ops.append((bd, draw_body))

    # Mossy mantle on the back (visible strongly on N/NW/NE and peeking on E/W/SW/SE)
    mx, my, md = project(lean_fwd * 0.5 - 6.2, 0.0, 17.0 + bob - body_sink, angle)

    def draw_moss_back():
        sprite.ellipse(mx, my, 9.2 * squash_x, 7.2 * squash_y, moss, shade_fn=lambda x, y, dx, dy, col: top_left_shade(x, y, dx, dy, moss, leaf_lt, shadow_col))
        sprite.ellipse(mx - 3.0, my - 2.0, 4.0, 3.0, leaf_lt)
        sprite.ellipse(mx + 3.2, my + 2.5, 4.2, 3.1, shadow_col)

    draw_ops.append((md, draw_moss_back))

    # Eyes in carved cavities (front face)
    if death_t < 0.7:
        for side in (-1.0, 1.0):
            ex, ey, ed = project(lean_fwd * 0.8 + 8.6, side * 4.1, 15.2 + bob - body_sink, angle)
            # Only draw if eye is on the camera-facing hemisphere
            if ed > -1.2:
                def draw_eye(ex=ex, ey=ey):
                    sprite.ellipse(ex, ey, 2.5, 2.8, cavity)
                    sprite.ellipse(ex, ey, 1.7, 1.9, eye_col)
                    sprite.set(int(round(ex)), int(round(ey - 0.5)), eye_core)

                draw_ops.append((ed + 4.0, draw_eye))

    # Four asymmetric crown leaves (detach during death!)
    leaf_specs = [
        # (local_x, local_y, local_z, screen_angle, length, width)
        (1.0, -4.8, 25.5, -2.55, 11.5, 4.3),
        (-1.2, 5.0, 26.0, -0.56, 11.0, 4.0),
        (-3.2, -1.6, 27.0, -1.92, 9.2, 3.5),
        (2.4, 2.0, 25.4, -1.18, 8.2, 3.1),
    ]
    for idx, (lx, ly, lz, base_ang, length, width) in enumerate(leaf_specs):
        drift_x = death_t * (idx - 1.5) * 9.5
        drift_y = death_t * (3.5 + (idx % 2) * 3.0)
        px, py, pd = project(lean_fwd * 0.7 + lx, ly, lz + bob - body_sink * 0.4, angle)
        px += drift_x
        py += drift_y
        la = base_ang + leaf_sway * (1.0 if idx % 2 == 0 else -0.8) + death_t * (idx - 1.5) * 0.9

        def draw_leaf(px=px, py=py, la=la, length=length, width=width, idx=idx):
            bcol = moss if idx == 2 else mix_color(moss, leaf_lt, 0.35 + (idx % 2) * 0.2)
            draw_sprout_leaf(sprite, px, py, la, length, width, bcol, leaf_lt, shadow_col)

        draw_ops.append((pd + (6.0 if death_t > 0.1 else 0.2), draw_leaf))

    # Depth-sort and execute
    draw_ops.sort(key=lambda item: item[0])
    for _, fn in draw_ops:
        fn()

    # Crisp selective dark outline
    sprite.add_outline(selective_darken=0.38)

    # Hurt flash
    if hit_flash > 0.0:
        sprite.tint((255, 240, 210, 255), hit_flash)

    # Death particles & soft fade
    if action == "death":
        if frame >= 1:
            sprite.multiply_alpha(max(0.28, 1.0 - death_t * 0.68))
        # Floating green-gold spore particles
        for i in range(6):
            ang = i * 1.05 + frame * 0.5
            r = 7.0 + frame * 5.2 + (i % 2) * 3.0
            px = int(round(PIVOT_X + math.cos(ang) * r))
            py = int(round(PIVOT_Y - 12 - frame * 2.5 + math.sin(ang) * r * 0.45))
            col = leaf_lt if i % 2 == 0 else eye_col
            col = (col[0], col[1], col[2], max(40, 220 - frame * 48))
            sprite.rect(px, py, 2, 2, col)

    # Attack slash arc at contact frame (3) and follow-through (4)
    if slash_alpha > 0:
        cx_s, cy_s, _ = project(13.5, 0.0, 12.0, angle)
        for step in range(-8, 9):
            t = step / 8.0
            a = angle + t * 0.95 * slash_arc
            rad = 11.0 + math.cos(t * 1.3) * 3.0
            sx = int(round(PIVOT_X + math.cos(a) * rad))
            sy = int(round(PIVOT_Y - 12 + math.sin(a) * rad * 0.62))
            col = mix_color(leaf_lt, eye_core, 0.45 if abs(t) < 0.35 else 0.15)
            sprite.rect(sx - 1, sy - 1, 3, 2, (col[0], col[1], col[2], slash_alpha))

    c.blit(sprite, 0, 0, blend=True)
    return c


def render_moss_hound_frame(direction: str, action: str, frame: int) -> Canvas:
    """Render one 96x96 frame of moss-hound."""
    angle = DIR_ANGLES[direction]
    c = Canvas(CELL_W, CELL_H)
    sprite = Canvas(CELL_W, CELL_H)

    stone = hex_rgba("#68776F")
    stone_hi = hex_rgba("#A0B2A0")
    stone_sh = hex_rgba("#374C45")
    moss = hex_rgba("#5D7654")
    moss_hi = mix_color(moss, stone_hi, 0.35)
    eye_col = hex_rgba("#9CD2C5")
    eye_core = (232, 255, 250, 255)
    wood_tail = hex_rgba("#59493D")

    bob = 0.0
    body_fwd = 0.0
    head_drop = 0.0
    body_pitch = 0.0
    fl_fwd = fr_fwd = bl_fwd = br_fwd = 0.0
    fl_lift = fr_lift = bl_lift = br_lift = 0.0
    tail_wag = 0.0
    slash_alpha = 0
    hit_flash = 0.0
    death_t = 0.0
    sink = 0.0

    if action == "idle":
        ph = (frame / 4.0) * math.tau
        bob = math.sin(ph) * 0.9
        head_drop = math.sin(ph + 0.5) * 1.2
        tail_wag = math.sin(ph) * 2.2
    elif action == "walk":
        ph = (frame / 6.0) * math.tau
        s = math.sin(ph)
        bob = abs(s) * 1.8
        # Quadruped diagonal trot gait
        fl_fwd = s * 6.0
        br_fwd = s * 6.0
        fr_fwd = -s * 6.0
        bl_fwd = -s * 6.0
        fl_lift = max(0.0, math.cos(ph)) * 3.0
        br_lift = max(0.0, math.cos(ph)) * 3.0
        fr_lift = max(0.0, -math.cos(ph)) * 3.0
        bl_lift = max(0.0, -math.cos(ph)) * 3.0
        tail_wag = s * 3.2
        head_drop = 0.8 + abs(s) * 0.8
    elif action == "attack":
        if frame == 0:
            body_fwd = -2.0
            head_drop = 2.0
            bob = -1.2
        elif frame == 1:
            body_fwd = -4.5
            head_drop = 3.8
            bob = -2.6
            fl_fwd = fr_fwd = 2.0
            bl_fwd = br_fwd = -3.0
            tail_wag = -3.0
        elif frame == 2:
            body_fwd = -5.5
            head_drop = 4.6
            bob = -3.2
            fl_fwd = fr_fwd = 3.0
            bl_fwd = br_fwd = -4.0
        elif frame == 3:
            # Contact lunge frame index 3
            body_fwd = 8.5
            head_drop = 0.5
            bob = 2.5
            fl_fwd = fr_fwd = 7.5
            fl_lift = fr_lift = 4.0
            bl_fwd = br_fwd = -4.5
            slash_alpha = 235
            tail_wag = 3.5
        elif frame == 4:
            body_fwd = 5.5
            head_drop = 1.5
            bob = 0.5
            fl_fwd = fr_fwd = 4.0
            slash_alpha = 115
        else:
            body_fwd = 1.5
            head_drop = 1.0
    elif action == "hurt":
        if frame == 0:
            body_fwd = -5.0
            bob = 1.5
            head_drop = -2.0
            hit_flash = 0.55
            fl_lift = fr_lift = 2.5
        else:
            body_fwd = -2.0
            hit_flash = 0.22
    elif action == "death":
        death_t = frame / 3.0
        sink = death_t * 7.8
        head_drop = death_t * 5.0
        body_fwd = -death_t * 2.5

    # Ground shadow stays anchored on pivot (48, 76)
    draw_shadow(c, PIVOT_X, PIVOT_Y + 1, 16.5 - death_t * 2.0, 6.5 - death_t * 0.5, alpha=int(86 * (1.0 - death_t * 0.55)))

    draw_ops: List[Tuple[float, Callable[[], None]]] = []

    def stone_shade(xx: int, yy: int, dx: float, dy: float, base: RGBA) -> RGBA:
        return top_left_shade(xx, yy, dx, dy, base, stone_hi, stone_sh)

    # Four sturdy stone legs with moss cuffs
    legs = [
        (8.0, -5.8, fl_fwd, fl_lift),
        (8.0, 5.8, fr_fwd, fr_lift),
        (-9.0, -5.5, bl_fwd, bl_lift),
        (-9.0, 5.5, br_fwd, br_lift),
    ]
    for lx, ly, fwd, lift in legs:
        x0, y0, d0 = project(body_fwd + lx, ly, 10.5 + bob - sink, angle)
        x1, y1, d1 = project(body_fwd + lx + fwd, ly, 1.4 + lift - sink * 0.7, angle)

        def draw_leg(x0=x0, y0=y0, x1=x1, y1=y1):
            sprite.capsule(x0, y0, x1, y1, 2.7, stone, shade_fn=stone_shade)
            sprite.ellipse(x0, y0, 3.0, 2.2, moss)
            sprite.ellipse(x1, y1 + 0.5, 2.6, 1.6, stone_sh)

        draw_ops.append(((d0 + d1) * 0.5 - 0.8, draw_leg))

    # Branch tail
    tx0, ty0, td0 = project(body_fwd - 11.5, 0.0, 12.8 + bob - sink, angle)
    tx1, ty1, td1 = project(body_fwd - 19.5, tail_wag, 17.5 + bob - sink * 0.8, angle)

    def draw_tail(x0=tx0, y0=ty0, x1=tx1, y1=ty1):
        sprite.capsule(x0, y0, x1, y1, 1.8, wood_tail)
        sprite.ellipse(x1, y1, 2.6, 2.0, moss)
        sprite.set(int(round(x1)), int(round(y1 - 1)), moss_hi)

    draw_ops.append(((td0 + td1) * 0.5 - 1.2, draw_tail))

    # Rear torso / rump
    rx0, ry0, rd0 = project(body_fwd - 6.8, 0.0, 12.2 + bob - sink, angle)

    def draw_rump():
        sprite.ellipse(rx0, ry0, 9.6, 7.6, stone, shade_fn=stone_shade)
        # Mossy ridge
        sprite.ellipse(rx0, ry0 - 3.6, 7.6, 4.0, moss, shade_fn=lambda x, y, dx, dy, col: top_left_shade(x, y, dx, dy, moss, moss_hi, stone_sh))

    draw_ops.append((rd0, draw_rump))

    # Front torso / broad shoulders
    fx0, fy0, fd0 = project(body_fwd + 4.8, 0.0, 13.0 + bob - sink, angle)

    def draw_chest():
        sprite.ellipse(fx0, fy0, 10.6, 8.2, stone, shade_fn=stone_shade)
        # Moss mantle over shoulders
        sprite.ellipse(fx0, fy0 - 3.8, 8.8, 4.8, moss, shade_fn=lambda x, y, dx, dy, col: top_left_shade(x, y, dx, dy, moss, moss_hi, stone_sh))
        # Subtle stone plate highlight
        sprite.ellipse(fx0 - 2.0, fy0 + 2.5, 4.2, 2.4, stone_sh)

    draw_ops.append((fd0, draw_chest))

    # Head + snout + ears + eyes
    hx, hy, hd = project(body_fwd + 13.5, 0.0, 15.6 + bob - head_drop - sink, angle)
    snx, sny, snd = project(body_fwd + 18.8, 0.0, 13.8 + bob - head_drop - sink, angle)

    def draw_head():
        sprite.ellipse(hx, hy, 7.6, 6.4, stone, shade_fn=stone_shade)
        # Moss brow tuft
        sprite.ellipse(hx, hy - 4.0, 5.2, 2.6, moss)
        # Ears (rounded triangular stone)
        for side in (-1.0, 1.0):
            ex, ey, _ = project(body_fwd + 11.8, side * 5.2, 21.8 + bob - head_drop - sink, angle)
            bx1, by1, _ = project(body_fwd + 12.8, side * 2.5, 17.5 + bob - head_drop - sink, angle)
            bx2, by2, _ = project(body_fwd + 10.5, side * 6.5, 17.2 + bob - head_drop - sink, angle)
            sprite.polygon([(ex, ey), (bx1, by1), (bx2, by2)], stone, shade_fn=lambda x, y, col: stone_hi if y < ey + 3 else stone)
        # Snout
        sprite.ellipse(snx, sny, 4.6, 3.5, stone, shade_fn=stone_shade)
        sprite.ellipse(snx, sny + 1.0, 2.2, 1.5, stone_sh)
        # Turquoise eyes
        if death_t < 0.72:
            for side in (-1.0, 1.0):
                ex, ey, ed = project(body_fwd + 16.2, side * 3.4, 16.0 + bob - head_drop - sink, angle)
                if ed > -1.0:
                    sprite.ellipse(ex, ey, 2.0, 1.6, stone_sh)
                    sprite.rect(int(round(ex)) - 1, int(round(ey)) - 1, 2, 2, eye_col)
                    sprite.set(int(round(ex)), int(round(ey)), eye_core)

    draw_ops.append((max(hd, snd) + 0.8, draw_head))

    # Depth sort and draw
    draw_ops.sort(key=lambda item: item[0])
    for _, fn in draw_ops:
        fn()

    sprite.add_outline(selective_darken=0.38)

    if hit_flash > 0.0:
        sprite.tint((225, 252, 246, 255), hit_flash)

    # Death dissolve into leaves & turquoise shimmer
    if action == "death":
        if frame >= 1:
            sprite.multiply_alpha(max(0.24, 1.0 - death_t * 0.72))
        for i in range(8):
            ang = i * 0.785 + frame * 0.45
            r = 8.0 + frame * 5.6 + (i % 3) * 2.5
            px = int(round(PIVOT_X + math.cos(ang) * r))
            py = int(round(PIVOT_Y - 10 - frame * 2.8 + math.sin(ang) * r * 0.45))
            col = eye_col if i % 2 == 0 else moss_hi
            col = (col[0], col[1], col[2], max(45, 230 - frame * 48))
            sprite.rect(px, py, 2, 2, col)

    # Attack swipe/lunge gleam
    if slash_alpha > 0:
        for step in range(-7, 8):
            t = step / 7.0
            a = angle + t * 0.85
            rad = 18.0 + math.cos(t * 1.4) * 3.5
            sx = int(round(PIVOT_X + math.cos(a) * rad))
            sy = int(round(PIVOT_Y - 12 + math.sin(a) * rad * 0.58))
            col = mix_color(eye_col, eye_core, 0.5 if abs(t) < 0.35 else 0.1)
            sprite.rect(sx - 1, sy - 1, 3, 2, (col[0], col[1], col[2], slash_alpha))

    c.blit(sprite, 0, 0, blend=True)
    return c


def build_enemy_meta(enemy_id: str, display_name: str, palette: dict, fps_map: dict) -> dict:
    actions = {}
    for action, count in ACTION_COUNTS.items():
        info = {
            "file": f"{action}.png",
            "frameCount": count,
            "fps": fps_map[action],
            "loop": action in ("idle", "walk"),
        }
        if action == "attack":
            info["contactFrameIndex"] = 3
            info["damageWindow"] = {"startFrame": 3, "endFrame": 4}
        actions[action] = info
    return {
        "schemaVersion": 1,
        "id": enemy_id,
        "name": display_name,
        "frameWidth": CELL_W,
        "frameHeight": CELL_H,
        "pivot": {"x": PIVOT_X, "y": PIVOT_Y},
        "directions": DIRECTIONS_8,
        "directionOrder": "rows",
        "palette": palette,
        "actions": actions,
        "generation": {
            "method": "deterministic-local-script",
            "script": "scripts/assets/generate_enemies.py",
            "externalServicesUsed": False,
        },
    }


def generate_all_enemies(out_root: str) -> None:
    specs = [
        (
            "sprout-sentinel",
            "Sentinela-broto",
            render_sprout_frame,
            {
                "bark": "#79533D",
                "moss": "#6C8149",
                "leafLight": "#A0B66A",
                "shadow": "#344C36",
                "eyes": "#E3BC69",
            },
            {"idle": 5, "walk": 9, "attack": 11, "hurt": 8, "death": 6},
        ),
        (
            "moss-hound",
            "Cão-de-musgo",
            render_moss_hound_frame,
            {
                "stone": "#68776F",
                "moss": "#5D7654",
                "shadow": "#374C45",
                "coolLight": "#A0B2A0",
                "eyes": "#9CD2C5",
            },
            {"idle": 6, "walk": 11, "attack": 12, "hurt": 8, "death": 6},
        ),
    ]

    for enemy_id, name, renderer, palette, fps_map in specs:
        enemy_dir = os.path.join(out_root, "enemies", enemy_id)
        os.makedirs(enemy_dir, exist_ok=True)
        for action, count in ACTION_COUNTS.items():
            rows = []
            for direction in DIRECTIONS_8:
                row = [renderer(direction, action, f) for f in range(count)]
                rows.append(row)
            sheet = build_spritesheet(rows, CELL_W, CELL_H)
            sheet.save_png(os.path.join(enemy_dir, f"{action}.png"))
            print(f"[enemy] wrote {enemy_id}/{action}.png ({sheet.width}x{sheet.height})")

        meta = build_enemy_meta(enemy_id, name, palette, fps_map)
        with open(os.path.join(enemy_dir, "meta.json"), "w", encoding="utf-8") as f:
            json.dump(meta, f, indent=2, ensure_ascii=False)
            f.write("\n")
        print(f"[enemy] wrote {enemy_id}/meta.json")


if __name__ == "__main__":
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "assets"))
    generate_all_enemies(root)
