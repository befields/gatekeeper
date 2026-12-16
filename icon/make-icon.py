# Gatekeeper app icon: a pixel robot guard inside a shield, under a scanner arch, on a night-blue tile.
import sys
N = 32
g = [[None] * N for _ in range(N)]
def put(x, y, c):
    if 0 <= x < N and 0 <= y < N: g[y][x] = c
# stars
for x, y in [(3,4),(27,3),(5,22),(28,19),(25,27),(4,13)]: put(x, y, '#c8d6ff')
# scanner arch (gate)
for y in range(5, 29): put(2, y, '#2e3f66'); put(3, y, '#1c2742'); put(28, y, '#1c2742'); put(29, y, '#2e3f66')
for x in range(2, 30): put(x, 3, '#ee0000'); put(x, 4, '#a30000')
for x in range(5, 27): put(x, 5, '#37c4c4')
put(15, 2, '#ff5a5a'); put(16, 2, '#ff5a5a')
# shield
cx = 15.5
def inside(x, y):
    if y < 7 or y > 29: return False
    half = 10.5 if y <= 18 else 10.5 - (y - 18) * 10.5 / 11.5
    return abs(x + .5 - (cx + .5)) <= half
for y in range(N):
    for x in range(N):
        if inside(x, y):
            e1 = any(not inside(x + dx, y + dy) for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)))
            e2 = any(not inside(x + dx, y + dy) for dx in (-1,0,1) for dy in (-1,0,1))
            put(x, y, '#9ff0f0' if e1 else '#37c4c4' if e2 else '#12304f')
# robot head
K, L, M = '#05070f', '#c8d3ea', '#6b7a99'
for y in range(10, 21):
    for x in range(9, 23):
        corner = (x in (9, 22)) and (y in (10, 20))
        if corner: continue
        border = x in (9, 22) or y in (10, 20) or ((x in (10, 21)) and (y in (10, 20)))
        put(x, y, K if border else L)
for x in range(10, 22): put(x, 19, M)
# visor
for y in range(13, 17):
    for x in range(11, 21): put(x, y, K if y in (13, 16) or x in (11, 20) else '#37c4c4')
for x in range(12, 20): put(x, 14, '#9ff0f0')
put(16, 14, '#ffffff'); put(16, 15, '#ffffff'); put(17, 14, '#ffffff'); put(17, 15, '#ffffff')
# antenna
put(15, 9, K); put(16, 9, K); put(15, 8, M); put(16, 8, M); put(15, 7, '#ee0000'); put(16, 7, '#ee0000')
# body with check badge
for y in range(21, 26):
    for x in range(11, 21): put(x, y, K if x in (11, 20) or y == 25 else '#3d78c8')
for x, y in [(13,23),(14,24),(15,23),(16,22),(17,21)]: put(x, y, '#5fd39a')
rects = ''.join(f'<rect x="{x}" y="{y}" width="1" height="1" fill="{c}"/>' for y in range(N) for x in range(N) if (c := g[y][x]))
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 36 36" width="512" height="512" shape-rendering="crispEdges">
<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f1a36"/><stop offset="1" stop-color="#060a18"/></linearGradient></defs>
<rect x="-2" y="-2" width="36" height="36" rx="7" fill="url(#bg)"/>
{rects}
</svg>'''
open(sys.argv[1], 'w').write(svg)
