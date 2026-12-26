"""Turns the files written by export.js into realistic frames with Blender (Cycles).

  pip install bpy
  python tools/films/render.py <export folder> <out folder> <film> [first] [last] [step]
"""
import base64, json, math, os, sys, time
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector

SRC, OUT, FILM = sys.argv[1:4]
# 'hall' renders the empty factory as a 360 degree picture, for reflections in the live scene
D = json.load(open(f'{SRC}/{FILM}.json')) if FILM != 'hall' else {'frames': 1, 'cam': [0, 2.2, 0, 0, 2.2, -1], 'geos': [], 'objs': [], 'images': []}
N = D['frames']
first, last, step = (int(a) for a in (sys.argv[4:7] + ['0', str(N - 1), '1'][len(sys.argv[4:7]):]))
W, SPP = int(os.environ.get('W', 1120)), int(os.environ.get('SPP', 16))
arr = lambda s, t: np.frombuffer(base64.b64decode(s), dtype=t)
# three.js has y up, Blender has z up
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
Cn = np.array(C)[:3, :3]
P = lambda x, y, z: Vector((x, -z, y))

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
add = lambda o: (S.collection.objects.link(o), o)[1]

# ── Materials ─────────────────────────────────────────────────────────
MATS = {}
def principled(name, color, metal=0.0, rough=0.5, vary=0.0, scale=6.0, stretch=(1, 1, 1), bump=0.0, bump_scale=None, tint=0.0, coat=0.0, emit=None, power=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    t = m.node_tree; b = t.nodes['Principled BSDF']; link = t.links.new
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = coat
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = power
    def noise(sc, detail=5):
        co = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch
        n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = detail
        link(co.outputs['Object'], mp.inputs['Vector']); link(mp.outputs[0], n.inputs['Vector']); return n
    if vary or tint:
        n = noise(scale); r = t.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value = 0.3, 0.7
        r.inputs[3].default_value, r.inputs[4].default_value = max(0.03, rough - vary), min(1, rough + vary); link(n.outputs[0], r.inputs[0]); link(r.outputs[0], b.inputs['Roughness'])
        if tint:
            x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.inputs[6].default_value = (*[c * (1 - tint) for c in color], 1); x.inputs[7].default_value = (*[min(1, c * (1 + tint)) for c in color], 1)
            link(n.outputs[0], x.inputs[0]); link(x.outputs[2], b.inputs['Base Color'])
    if bump:
        n = noise(bump_scale or scale * 8, 3); k = t.nodes.new('ShaderNodeBump'); k.inputs['Strength'].default_value = bump; k.inputs['Distance'].default_value = 0.01
        link(n.outputs[0], k.inputs['Height']); link(k.outputs[0], b.inputs['Normal'])
    MATS[name] = m; return m

def emission(name, color, power, attr=False, clear=False, heat=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); link = t.links.new
    o = t.nodes.new('ShaderNodeOutputMaterial'); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*color, 1); e.inputs[1].default_value = power
    if attr: a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; link(a.outputs[0], e.inputs[0])
    end = e.outputs[0]
    if clear: s = t.nodes.new('ShaderNodeAddShader'); c = t.nodes.new('ShaderNodeBsdfTransparent'); link(end, s.inputs[0]); link(c.outputs[0], s.inputs[1]); end = s.outputs[0]
    if heat:  # weld bead: glows while it is orange, plain metal once it is grey
        sp = t.nodes.new('ShaderNodeSeparateColor'); link(a.outputs[0], sp.inputs[0]); d = t.nodes.new('ShaderNodeMath'); d.operation = 'SUBTRACT'; link(sp.outputs[0], d.inputs[0]); link(sp.outputs[2], d.inputs[1])
        k = t.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.use_clamp = False; k.inputs[1].default_value = power; link(d.outputs[0], k.inputs[0]); link(k.outputs[0], e.inputs[1])
        g = t.nodes.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = 0.35; g.inputs[0].default_value = (0.32, 0.33, 0.36, 1); s = t.nodes.new('ShaderNodeAddShader'); link(e.outputs[0], s.inputs[0]); link(g.outputs[0], s.inputs[1]); end = s.outputs[0]
    link(end, o.inputs[0]); m['node'] = e.name; MATS[name] = m; return m

principled('steel', (0.56, 0.57, 0.59), 1, 0.27, 0.09, 5, (1, 1, 3), 0.03, 60, 0.04)
if FILM == 'mark': principled('steel', (0.58, 0.60, 0.63), 1, 0.23, 0.05, 1.2, (1, 1, 1), 0.012, 90, 0.02)   # seen close up
principled('brushed', (0.47, 0.48, 0.50), 1, 0.38, 0.1, 4, (1, 1, 14), 0.12, 70, 0.07)
principled('alu', (0.74, 0.75, 0.77), 1, 0.33, 0.06, 5, (1, 1, 3), 0.03, 60, 0.03)
principled('dark', (0.022, 0.025, 0.031), 0, 0.46, 0.12, 5, (1, 1, 1), 0.06, 160, 0.2)
principled('body', (0.055, 0.062, 0.074), 0.1, 0.5, 0.14, 3, (1, 1, 1), 0.05, 140, 0.18)
principled('paint', (0.052, 0.045, 0.40), 0, 0.33, 0.07, 4, (1, 1, 1), 0.035, 220, 0.1, coat=0.35)
principled('white', (0.60, 0.62, 0.63), 0, 0.4, 0.1, 3, (1, 1, 1), 0.03, 200, 0.06, coat=0.15)
principled('yellow', (0.72, 0.40, 0.015), 0, 0.45, 0.14, 5, (1, 1, 1), 0.05, 120, 0.14)
principled('rubber', (0.011, 0.012, 0.013), 0, 0.72, 0.1, 8)
principled('raw', (0.13, 0.092, 0.07), 0.35, 0.74, 0.14, 5, (1, 1, 1), 0.7, 26, 0.35)
principled('carton', (0.46, 0.285, 0.145), 0, 0.88, 0.06, 7, (1, 8, 1), 0.12, 55, 0.1)
principled('wood', (0.42, 0.27, 0.14), 0, 0.8, 0.1, 5, (0.7, 9, 9), 0.4, 14, 0.32)
principled('tape', (0.40, 0.25, 0.11), 0, 0.16, 0.05, 9)
principled('label', (0.82, 0.83, 0.84), 0, 0.45)
principled('chips', (0.80, 0.66, 0.42), 1, 0.2, 0.1, 30)
principled('wet', (0.80, 0.88, 0.95), 0, 0.05, coat=1); MATS['wet'].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0.55
principled('door', (0.26, 0.28, 0.31), 0.2, 0.5, 0.1, 3, (1, 1, 1), 0.05, 60, 0.1)
emission('indigo', (0.20, 0.21, 1.0), 3.2); emission('cyan', (0.05, 0.72, 0.95), 5); emission('red', (1, 0.07, 0.12), 6); emission('ring', (0.03, 0.85, 0.36), 3.5)
emission('sparks', (1, 0.42, 0.10), 34); emission('bead', (1, 1, 1), 16, attr=True, heat=True); emission('dots', (1, 1, 1), 2.6, attr=True, clear=True); emission('laser', (0.03, 0.62, 0.8), 0.5, clear=True)

# ── Shapes from the export ────────────────────────────────────────────
GEO = []
for g in D['geos']:
    v = arr(g['pos'], np.float32).reshape(-1, 3) @ Cn.T
    i = arr(g['idx'], np.uint32).reshape(-1, 3) if g['idx'] else np.arange(len(v)).reshape(-1, 3)
    GEO.append((g['type'], v.astype(np.float64), i.astype(int), arr(g['uv'], np.float32).reshape(-1, 2) if g['uv'] else None))

def clean(me, angle=0.7):
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4)
    bmesh.ops.dissolve_degenerate(b, edges=b.edges, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces)
    if len(b.faces) < 40000: bmesh.ops.dissolve_limit(b, angle_limit=0.01, verts=b.verts, edges=b.edges)
    b.to_mesh(me); b.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=angle)

def bevel(o, dims, most=0.028):
    k = min(d for d in dims if d > 1e-6) if any(d > 1e-6 for d in dims) else 0
    w = min(most, k * 0.16)
    if w < 0.0012: return
    b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = 3; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40); b.harden_normals = True

def mesh(name, v, f, mat, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f.tolist()); me.materials.append(MATS.get(mat, MATS['body'])); return me

def poses(o, frames):
    """Matrix for every frame from a list of changes."""
    out, k = [], 0; w = o['world']
    for i in range(frames):
        while k + 1 < len(w) and w[k + 1][0] <= i: k += 1
        out.append(C @ Matrix(np.array(w[k][1]).reshape(4, 4).T.tolist()) @ C.inverted())
    return out

moving, clouds, signs, beams, lamps, hidden = [], [], [], [], [], []
OCTA = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], float), np.array([[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]])
for n, o in enumerate(D['objs']):
    if o['kind'] == 'light':
        l = bpy.data.lights.new('arc', 'POINT'); l.color = (0.62, 0.76, 1); l.shadow_soft_size = 0.05; lo = add(bpy.data.objects.new('arc', l))
        core = mesh('arc', OCTA[0] * 0.05, OCTA[1], 'arc'); core.materials[0] = MATS.get('arc') or emission('arc', (0.75, 0.86, 1), 260); co = add(bpy.data.objects.new('arcball', core)); lamps.append((lo, co, o['data'])); continue
    typ, v, f, uv = GEO[o['geo']]; M = poses(o, N)
    if o['kind'] == 'mesh':
        me = mesh(f"{o['mat']}{n}", v, f, o['mat'])
        if o['mat'] == 'sign':
            l = me.uv_layers.new(); l.data.foreach_set('uv', uv[f.reshape(-1)].reshape(-1))
        ob = add(bpy.data.objects.new(me.name, me))
        if o['mat'] == 'sign':
            m = bpy.data.materials.new('sign'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); im = t.nodes.new('ShaderNodeTexImage'); e = t.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value = 1.15; tr = t.nodes.new('ShaderNodeBsdfTransparent'); mx = t.nodes.new('ShaderNodeMixShader'); ma = t.nodes.new('ShaderNodeMath'); ma.operation = 'MULTIPLY'; out = t.nodes.new('ShaderNodeOutputMaterial')
            for a, b in ((im.outputs[0], e.inputs[0]), (im.outputs[1], ma.inputs[0]), (ma.outputs[0], mx.inputs[0]), (tr.outputs[0], mx.inputs[1]), (e.outputs[0], mx.inputs[2]), (mx.outputs[0], out.inputs[0])): t.links.new(a, b)
            me.materials[0] = m; signs.append((im, ma, o)); ob.visible_shadow = False
        elif o['mat'] == 'laser': beams.append((MATS['laser'].node_tree.nodes[MATS['laser']['node']], o)); ob.visible_shadow = False
        else:
            clean(me); bevel(ob, ob.dimensions, 0.05 if o['mat'] == 'paint' and FILM == 'weld' else 0.028)
        ob.matrix_world = M[0]
        if len(o['world']) > 1: moving.append((ob, M))
        if not all(o['show']): hidden.append((ob, o['show']))
    else:                                                    # many small things: one mesh, moved in numpy
        if o['kind'] == 'points': pts = v; count = len(pts); base, tri = OCTA[0] * 0.0085, OCTA[1]
        else: count = len(arr(o['inst'][0][1], np.float32)) // 16; base, tri = v, f
        cache = {}
        def verts(i, o=o, base=base, M=M, count=count, pts=v if o['kind'] == 'points' else None):
            if pts is not None: loc = (pts[:, None, :] + base[None]).reshape(-1, 3)
            else:
                k = max((c for c in o['inst'] if c[0] <= i), key=lambda c: c[0]); m = arr(k[1], np.float32).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float)
                Ci = np.array(C); m = Ci @ m @ np.linalg.inv(Ci); loc = (np.einsum('nij,vj->nvi', m[:, :3, :3], base) + m[:, None, :3, 3]).reshape(-1, 3)
            w = np.array(M[i]); return loc @ w[:3, :3].T + w[:3, 3]
        faces = (tri[None] + (np.arange(count) * len(base))[:, None, None]).reshape(-1, 3)
        me = mesh(f"{o['mat']}{n}", verts(0), faces, o['mat']); ob = add(bpy.data.objects.new(me.name, me))
        still = len(o['inst']) <= 1 and len(o['world']) == 1 and o['kind'] == 'inst'
        if still and not o['col']: clean(me); 
        else:
            me.shade_smooth()
            if o['col']: me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
            clouds.append((me, verts, o, count, len(base)))
        if o['mat'] in ('sparks', 'dots', 'bead'): ob.visible_shadow = False
        if not all(o['show']): hidden.append((ob, o['show']))

for ob, M in moving:
    ob.rotation_mode = 'QUATERNION'; q0 = None; jumps = []
    for i, m in enumerate(M):
        loc, q, sc = m.decompose()
        if q0 and q0.dot(q) < 0: q.negate()
        if q0 and (loc - l0).length > 0.9: jumps.append(i - 1)
        ob.location, ob.rotation_quaternion, ob.scale = loc, q, sc; q0, l0 = q.copy(), loc.copy()
        for p in ('location', 'rotation_quaternion', 'scale'): ob.keyframe_insert(p, frame=i)
    if jumps:
        for layer in ob.animation_data.action.layers:
            for st in layer.strips:
                for bag in st.channelbags:
                    for fc in bag.fcurves:
                        for j in jumps: fc.keyframe_points[j].interpolation = 'CONSTANT'

# ── The factory hall around the scene ─────────────────────────────────
def block(x, y, z, w, h, d, mat, most=0.028):
    v = np.array([[a, b, c] for a in (-.5, .5) for b in (-.5, .5) for c in (-.5, .5)]) * [w, d, h]
    f = np.array([[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]])
    ob = add(bpy.data.objects.new('hall', mesh('hall', v, f, mat))); ob.location = P(x, y, z); bevel(ob, (w, h, d), most); return ob

principled('badpart', (0.55, 0.03, 0.05), 0.9, 0.3, 0.06, 5)
fl = principled('floor', (0.135, 0.14, 0.15), 0, 0.36, 0.17, 0.55, (1, 1, 1), 0.05, 30, 0.22, coat=0.12)
block(0, -0.25, 0, 70, 0.5, 60, 'floor', 0)
principled('line', (0.62, 0.42, 0.05), 0, 0.5, 0.2, 9, (1, 1, 1), 0.05, 60, 0.25); principled('joint', (0.04, 0.042, 0.046), 0, 0.8)
for z in (-6.3, 5.2 if FILM != 'ship' else 4.4): block(0, 0.002, z, 70, 0.004, 0.1, 'line', 0)
for x in range(-30, 31, 6): block(x, 0.0008, 0, 0.018, 0.0016, 60, 'joint', 0)
for z in range(-24, 25, 6): block(0, 0.0008, z + 1.7, 70, 0.0016, 0.018, 'joint', 0)
principled('wall', (0.20, 0.215, 0.24), 0.15, 0.5, 0.1, 0.8, (1, 1, 1), 0.03, 30, 0.15); principled('beam', (0.10, 0.115, 0.15), 0.1, 0.5, 0.1, 2)
block(0, 5.5, -17, 70, 11, 0.2, 'wall', 0)
v, f = [], []
for i in range(230):                                         # corrugated cladding
    x = -34 + i * 0.3; v += [[x, 0, 0], [x + 0.1, 0, 0.055], [x + 0.2, 0, 0.055], [x + 0.3, 0, 0]]; v += [[a, 11, c] for a, _, c in v[-4:]]; b = i * 8; f += [[b + k, b + k + 1, b + k + 5, b + k + 4] for k in range(3)]
v = np.array(v) * [1, 1, 1]; add(bpy.data.objects.new('clad', mesh('clad', np.stack([v[:, 0], -v[:, 2] + 16.88, v[:, 1]], 1), np.array(f), 'wall')))
for x in range(-28, 29, 7):
    for a in (-0.16, 0.16): block(x + a, 4.5, -11.5, 0.04, 9, 0.34, 'beam')
    block(x, 4.5, -11.5, 0.3, 9, 0.04, 'beam'); block(x, 8.6, 0, 0.3, 0.5, 40, 'beam')
emission('lamp', (0.86, 0.93, 1), 9); emission('window', (0.45, 0.62, 1), 1.6)
for x in range(-28, 29, 7): block(x + 3.5, 8.3, -16.8, 5.6, 1.5, 0.05, 'window', 0)
for x in (-10.5, -3.5, 3.5, 10.5):
    for z in (-13.6, -8.4, -3.2, 2.4): block(x, 7.9, z, 3.0, 0.07, 0.26, 'lamp', 0); block(x, 7.98, z, 3.1, 0.1, 0.36, 'dark')
for x, y, r in ((-20, 7.2, 0.35), (18, 6.8, 0.28)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=r, depth=60, location=P(0, y, -12.6), rotation=(0, math.pi / 2, 0)); bpy.context.object.data.materials.append(MATS['brushed']); bpy.ops.object.shade_smooth_by_angle()
# neighbours, out of focus
rng = np.random.default_rng(4)
for x, w, m in ((-15, 4.2, 'white'), (-8.6, 3.2, 'body'), (7.8, 3.8, 'white'), (14.6, 4.4, 'body')):
    z = -10.2; block(x, 1.35, z, w, 2.7, 2.2, m, 0.08); block(x - w * 0.12, 1.55, z + 1.11, w * 0.5, 1.2, 0.04, 'rubber', 0.02); block(x + w * 0.34, 1.6, z + 1.13, w * 0.2, 0.9, 0.08, 'dark'); block(x + w * 0.34, 1.75, z + 1.18, w * 0.15, 0.34, 0.01, 'cyan', 0); block(x, 0.12, z + 0.1, w + 0.2, 0.24, 2.3, 'dark')
    block(x - w * 0.4, 3.0, z + 0.6, 0.07, 0.6, 0.07, 'dark'); block(x - w * 0.4, 3.38, z + 0.6, 0.11, 0.16, 0.11, 'ring')
for bx in (-1.8, 1.8) if FILM != 'ship' else (-19, 19):
    for x in (-1.6, 1.6): block(bx * 1 + x, 2.1, -13.2, 0.1, 4.2, 0.1, 'paint'); block(bx + x, 2.1, -12.2, 0.1, 4.2, 0.1, 'paint')
    for k in range(3):
        block(bx, 0.35 + k * 1.35, -12.2, 3.3, 0.12, 0.06, 'yellow'); block(bx, 0.36 + k * 1.35, -12.7, 3.2, 0.04, 1.0, 'wood')
        for c in range(3): h = 0.5 + rng.random() * 0.4; block(bx - 1.05 + c * 1.05, 0.38 + k * 1.35 + h / 2, -12.7, 0.86, h, 0.8, 'carton')

w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.045, 0.06, 0.11, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.5
def area(x, y, z, tx, ty, tz, size, size_y, watt, color):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y, l.energy, l.color = size, size_y, watt, color
    o = add(bpy.data.objects.new('l', l)); o.location = P(x, y, z); o.rotation_euler = (P(tx, ty, tz) - P(x, y, z)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False
night = 0.5 if FILM == 'weld' else 1.0                       # the arc needs a darker room to shine
for x in (-4.5, 0, 4.5): area(x, 7.6, 1.2, x, 0, 0.6, 3.0, 0.5, 260 * night, (0.90, 0.95, 1))
area(5.5, 5.0, 7.5, 0, 1.4, 0, 3.2, 2.2, 520 * night, (1, 0.94, 0.86))
area(-7, 3.6, -3.5, 0, 1.5, 0, 1.0, 3.6, 420 * night, (0.45, 0.50, 1))
if FILM != 'ship': area(0, 7.5, -9, 0, 1, -10, 16, 1.0, 700 * night, (0.85, 0.92, 1))

# ── Camera and render settings ────────────────────────────────────────
cx, cy, cz, ax, ay, az = D['cam']
cam = bpy.data.cameras.new('c'); co = add(bpy.data.objects.new('c', cam)); co.location = P(cx, cy, cz); co.rotation_euler = (P(ax, ay, az) - P(cx, cy, cz)).to_track_quat('-Z', 'Y').to_euler()
cam.sensor_fit = 'VERTICAL'; cam.angle = math.radians(35); cam.dof.use_dof = True; cam.dof.focus_distance = (P(ax, ay, az) - P(cx, cy, cz)).length - 0.4; cam.dof.aperture_fstop = float(os.environ.get('FSTOP', 0.42))
S.camera = co
if FILM == 'hall': cam.type = 'PANO'; cam.panorama_type = 'EQUIRECTANGULAR'; cam.dof.use_dof = False
r = S.render; r.engine = 'CYCLES'; r.resolution_x = W; r.resolution_y = round(W * (1 / 2 if FILM == 'hall' else 9 / 16) / 2) * 2; r.use_persistent_data = True; r.use_motion_blur = True; r.motion_blur_shutter = 0.45
r.image_settings.file_format = 'PNG'; r.image_settings.compression = 20
c = S.cycles; c.samples = SPP; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.04; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'FAST'
c.max_bounces = 5; c.diffuse_bounces = 2; c.glossy_bounces = 3; c.transmission_bounces = 2; c.transparent_max_bounces = 6; c.sample_clamp_indirect = 4; c.caustics_reflective = c.caustics_refractive = False; c.seed = 3; c.denoising_quality = 'BALANCED'
if os.environ.get('THREADS'): r.threads_mode = 'FIXED'; r.threads = int(os.environ['THREADS'])
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = float(os.environ.get('EV', 0.35))

pics = []
for k, u in enumerate(D['images']):
    p = f'{SRC}/{FILM}-sign{k}.png'; open(p, 'wb').write(base64.b64decode(u.split(',')[1])); pics.append(bpy.data.images.load(p))

os.makedirs(OUT, exist_ok=True)
for i in range(first, last + 1, step):
    path = f'{OUT}/{FILM}-{i:04d}.png'
    if os.path.exists(path): continue
    t0 = time.time(); S.frame_set(i)
    for ob, show in hidden: ob.hide_render = not show[i]
    for im, ma, o in signs: im.image = pics[o['img'][i]]; ma.inputs[1].default_value = o['alpha'][i] if o['alpha'] else 1
    for node, o in beams: node.inputs[1].default_value = o['alpha'][i] * 1.7
    for me, verts, o, count, k in clouds:
        if len(o['inst']) > 1 or len(o['world']) > 1: me.vertices.foreach_set('co', verts(i).reshape(-1))
        if o['col']:
            q = max((c for c in o['col'] if c[0] <= i), key=lambda c: c[0], default=o['col'][0]); rgb = arr(q[1], np.float32).reshape(-1, 3); me.color_attributes['Col'].data.foreach_set('color', np.repeat(np.c_[rgb, np.ones(len(rgb))], k, 0).reshape(-1).astype(np.float32))
        me.update()
    for l, core, data in lamps:
        x, y, z, k = data[i]; l.location = P(x, y - 0.33, z); core.location = P(x, y - 0.36, z); l.data.energy = k * 90; core.hide_render = l.hide_render = k <= 0
    r.filepath = path; bpy.ops.render.render(write_still=True)
    print('FRAME', FILM, i, round(time.time() - t0, 1), flush=True)
