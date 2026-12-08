"""
SD character v2 - built step by step  -  Blender 4.x / 5.x
=========================================================

Reference: a clean stylised sculpt - big soft rounded-square head, wide cheeks,
round ears, simple face (round embossed eyes, thin brows, tiny mouth).

STEP 1: Head (with ears and neck) and the face.
STEP 2: Hair - broad soft locks melted into one volume.
Next steps add Torso/Arms/Hands, then Pants/Shoes.

Collection "SD_v2", metres, Z up, facing -Y. Re-running rebuilds only it.
"""

import bpy
import bmesh
from math import radians, sin, cos, pi, exp
from mathutils import Vector, Matrix, Euler, Quaternion
from mathutils.bvhtree import BVHTree
from mathutils.geometry import intersect_point_line

SCALE = 1.0
MB_K = 0.565
COLLECTION_NAME = "SD_v2"
COL_CLAY = (0.93, 0.72, 0.60, 1.0)
COL_LINE = (0.22, 0.13, 0.10, 1.0)
WARM_SHEEN = (1.0, 0.95, 0.9, 1.0)


def D(x, y, z):
    return Vector((x, y, z)) * SCALE


def smoothstep(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def set_input(node, name, value):
    s = node.inputs.get(name)
    if s is not None:
        try:
            s.default_value = value
        except (TypeError, ValueError):
            pass


def sock(collection, name):
    """Available socket by name (works in Blender 4.x and 5.x)."""
    for s in collection:
        if s.name == name and getattr(s, "enabled", True):
            return s
    return collection[name]


def fresh_material(name):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.node_tree.nodes.clear()
    return mat


def mix_color(nt, a_socket, b_color, fac_socket=None, fac_value=1.0, loc=(0, 0)):
    """Mix(A=linked colour, B=constant colour) by an optional factor socket."""
    m = nt.nodes.new("ShaderNodeMix")
    m.data_type = "RGBA"
    m.location = loc
    nt.links.new(a_socket, sock(m.inputs, "A"))
    sock(m.inputs, "B").default_value = b_color
    if fac_socket is not None:
        if fac_value != 1.0:
            mul = nt.nodes.new("ShaderNodeMath")
            mul.operation = "MULTIPLY"
            mul.location = (loc[0] - 180, loc[1] - 120)
            mul.inputs[1].default_value = fac_value
            mul.use_clamp = True
            nt.links.new(fac_socket, mul.inputs[0])
            fac_socket = mul.outputs[0]
        nt.links.new(fac_socket, sock(m.inputs, "Factor"))
    else:
        sock(m.inputs, "Factor").default_value = fac_value
    return sock(m.outputs, "Result")


def felt_material(name, color, sheen=0.4, bump=0.12, fiber_scale=1200.0,
                  mottle_scale=35.0, darken=0.85, layers=(), knit=0.0, knit_scale=140.0):
    """Felt: mottled colour, fibre bump, varied roughness, soft warm sheen.
    `layers` = [(attribute_name, colour, strength), ...] painted on top."""
    mat = fresh_material(name)
    nt = mat.node_tree
    n, link = nt.nodes, nt.links.new
    out = n.new("ShaderNodeOutputMaterial"); out.location = (900, 0)
    bsdf = n.new("ShaderNodeBsdfPrincipled"); bsdf.location = (600, 0)
    tc = n.new("ShaderNodeTexCoord"); tc.location = (-1100, 0)

    fine = n.new("ShaderNodeTexNoise"); fine.location = (-850, -300)
    set_input(fine, "Scale", fiber_scale); set_input(fine, "Detail", 8.0)
    set_input(fine, "Roughness", 0.7)
    link(tc.outputs["Object"], fine.inputs["Vector"])
    rough = n.new("ShaderNodeMapRange"); rough.location = (-550, -250)
    set_input(rough, "To Min", 0.8); set_input(rough, "To Max", 1.0)
    link(fine.outputs["Fac"], rough.inputs["Value"])
    link(rough.outputs["Result"], bsdf.inputs["Roughness"])
    bmp = n.new("ShaderNodeBump"); bmp.location = (-550, -500)
    set_input(bmp, "Strength", bump); set_input(bmp, "Distance", 0.0005)
    link(fine.outputs["Fac"], bmp.inputs["Height"])
    if knit > 0:
        # vertical knit ribs: stitched "V" columns (wave bands along X, broken up along Z)
        wv = n.new("ShaderNodeTexWave"); wv.location = (-850, -700)
        wv.wave_type = "BANDS"; wv.bands_direction = "X"; wv.wave_profile = "SIN"
        set_input(wv, "Scale", knit_scale); set_input(wv, "Distortion", 0.0)
        link(tc.outputs["Object"], wv.inputs["Vector"])
        wz = n.new("ShaderNodeTexWave"); wz.location = (-850, -900)
        wz.wave_type = "BANDS"; wz.bands_direction = "Z"; wz.wave_profile = "SIN"
        set_input(wz, "Scale", knit_scale * 1.6); set_input(wz, "Distortion", 0.0)
        link(tc.outputs["Object"], wz.inputs["Vector"])
        mul = n.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.location = (-650, -800)
        link(wv.outputs["Fac"], mul.inputs[0]); link(wz.outputs["Fac"], mul.inputs[1])
        kb = n.new("ShaderNodeBump"); kb.location = (-350, -700)
        set_input(kb, "Strength", knit); set_input(kb, "Distance", 0.0012)
        link(mul.outputs[0], kb.inputs["Height"])
        link(bmp.outputs["Normal"], kb.inputs["Normal"])
        link(kb.outputs["Normal"], bsdf.inputs["Normal"])
    else:
        link(bmp.outputs["Normal"], bsdf.inputs["Normal"])

    mottle = n.new("ShaderNodeTexNoise"); mottle.location = (-850, 200)
    set_input(mottle, "Scale", mottle_scale); set_input(mottle, "Detail", 3.0)
    link(tc.outputs["Object"], mottle.inputs["Vector"])
    ramp = n.new("ShaderNodeValToRGB"); ramp.location = (-550, 200)
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = tuple(c * darken for c in color[:3]) + (1.0,)
    ramp.color_ramp.elements[1].position = 0.70
    ramp.color_ramp.elements[1].color = color
    link(mottle.outputs["Fac"], ramp.inputs["Fac"])

    col = ramp.outputs["Color"]
    for i, (attr, lcol, strength) in enumerate(layers):
        an = n.new("ShaderNodeAttribute"); an.location = (-350 + i * 220, 450)
        an.attribute_name = attr
        col = mix_color(nt, col, lcol, an.outputs["Fac"], strength,
                        loc=(-200 + i * 220, 250))
    link(col, bsdf.inputs["Base Color"])

    set_input(bsdf, "Sheen Weight", sheen)
    set_input(bsdf, "Sheen Roughness", 0.45)
    set_input(bsdf, "Sheen Tint", WARM_SHEEN)
    set_input(bsdf, "Specular IOR Level", 0.12)
    set_input(bsdf, "Subsurface Weight", 0.05)
    set_input(bsdf, "Subsurface Scale", 0.006)
    link(bsdf.outputs["BSDF"], out.inputs["Surface"])
    mat.diffuse_color = color
    return mat


def link(obj, coll, root=None):
    coll.objects.link(obj)
    if root is not None:
        obj.parent = root
    return obj


class Sculptor:
    def __init__(self, bm):
        self.bm = bm
        bm.verts.ensure_lookup_table()
        bm.normal_update()
        self.normals = [v.normal.copy() for v in bm.verts]
        self.layers = {}
        self.refresh()

    def layer(self, name):
        if name not in self.layers:
            self.layers[name] = self.bm.verts.layers.float.get(name) or \
                self.bm.verts.layers.float.new(name)
        return self.layers[name]

    def refresh(self):
        self.bvh = BVHTree.FromBMesh(self.bm)

    def hit(self, origin, direction):
        loc, nor, _, _ = self.bvh.ray_cast(origin, direction.normalized())
        return loc, nor

    def front(self, x, z, y0=-5.0):
        return self.hit(D(x, y0, z), Vector((0, 1, 0)))

    def front_line(self, pts_xz, y0=-5.0):
        out = []
        for x, z in pts_xz:
            loc, _ = self.front(x, z, y0)
            if loc is not None:
                out.append(loc)
        return out

    @staticmethod
    def _dist(p, pts):
        if len(pts) == 1:
            return (p - pts[0]).length
        best = 1e9
        for a, b in zip(pts[:-1], pts[1:]):
            q, t = intersect_point_line(p, a, b)
            if t < 0.0:
                q = a
            elif t > 1.0:
                q = b
            d = (p - q).length
            if d < best:
                best = d
        return best

    def _affected(self, pts, reach):
        lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
        hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
        lo -= Vector((reach,) * 3)
        hi += Vector((reach,) * 3)
        for i, v in enumerate(self.bm.verts):
            c = v.co
            if lo.x <= c.x <= hi.x and lo.y <= c.y <= hi.y and lo.z <= c.z <= hi.z:
                yield i, v

    def carve(self, pts, width, depth, paint=None, offset=None):
        """Push the surface along -normal near a polyline (depth<0 = bulge).
        paint = [(layer, amount, width), ...] painted with a soft falloff."""
        if not pts:
            return
        if offset is not None:
            pts = [p + offset for p in pts]
        w = width * SCALE
        dep = depth * SCALE
        paints = [(self.layer(nm), amt, pw * SCALE) for nm, amt, pw in (paint or [])]
        reach = max([w] + [pw for _, _, pw in paints])
        for i, v in self._affected(pts, reach):
            d = self._dist(v.co, pts)
            if d < w:
                f = (1 - (d / w) ** 2) ** 2
                v.co -= self.normals[i] * dep * f
            for lay, amt, pw in paints:
                if d < pw:
                    val = amt * (1 - (d / pw) ** 2) ** 2
                    if val > v[lay]:
                        v[lay] = val

    def paint_fn(self, name, fn):
        lay = self.layer(name)
        for v in self.bm.verts:
            val = fn(v.co / SCALE)
            if val > v[lay]:
                v[lay] = val



def metaball_mesh(coll, parts, res=0.004, up=2.0):
    """parts: [(centre, half-extents, rot_deg, stiffness)] or capsules
    [("cap", p1, p2, radius, stiffness)] in metres -> a fused smooth mesh."""
    mb = bpy.data.metaballs.new("Avatar_MB")
    mb.resolution = res * up
    mb.render_resolution = res * up
    mb.threshold = 0.6
    for p in parts:
        el = mb.elements.new()
        el.type = "ELLIPSOID"
        if p[0] == "tube":                      # uniform capsule (no pinch at the ends)
            _, p1, p2, r, stiff = p
            p1, p2 = Vector(p1), Vector(p2)
            axis = p2 - p1
            el.type = "CAPSULE"
            el.co = (p1 + p2) / 2 * up
            el.radius = r * up / MB_K
            el.size_x = axis.length / 2 * up
            el.size_y = el.size_z = 1.0
            el.rotation = axis.to_track_quat("X", "Z")
            el.stiffness = stiff
            continue
        if p[0] == "cap":
            _, p1, p2, r, stiff = p
            p1, p2 = Vector(p1), Vector(p2)
            axis = p2 - p1
            q = axis.to_track_quat("Z", "Y")
            ext = (r, r, axis.length / 2 + r * 0.6)
            centre, rot_q = (p1 + p2) / 2, q
        else:
            centre, ext, rot, stiff = p
            centre = Vector(centre)
            rot_q = rot if hasattr(rot, "w") else Euler([radians(a) for a in rot]).to_quaternion()
        m = max(ext)
        el.co = centre * up
        el.radius = m * up / MB_K
        el.size_x, el.size_y, el.size_z = ext[0] / m, ext[1] / m, ext[2] / m
        el.rotation = rot_q
        el.stiffness = stiff
    tmp = bpy.data.objects.new("Avatar_MB_tmp", mb)
    coll.objects.link(tmp)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    bpy.data.objects.remove(tmp, do_unlink=True)
    bpy.data.metaballs.remove(mb)
    me.transform(Matrix.Scale(1.0 / up, 4))
    return me


def join_meshes(name, meshes):
    bm = bmesh.new()
    for me in meshes:
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    out = bpy.data.meshes.new(name)
    bm.to_mesh(out)
    bm.free()
    return out



def finish(name, me, coll, mat, flatten=True):
    if flatten:
        for v in me.vertices:
            if v.co.z < 0.0:
                v.co.z = 0.0
    for p in me.polygons:
        p.use_smooth = True
    me.name = name
    me.materials.clear()
    me.materials.append(mat)
    return link(bpy.data.objects.new(name, me), coll)



def prepare_collection():
    coll = bpy.data.collections.get(COLLECTION_NAME)
    if coll is None:
        coll = bpy.data.collections.new(COLLECTION_NAME)
        bpy.context.scene.collection.children.link(coll)
    coll.hide_viewport = False
    for obj in list(coll.objects):
        data = obj.data
        bpy.data.objects.remove(obj, do_unlink=True)
        if isinstance(data, bpy.types.Mesh) and data.users == 0:
            bpy.data.meshes.remove(data)
    for other in ("SD_Base", "Avatar", "Capybara"):
        c = bpy.data.collections.get(other)
        if c:
            c.hide_viewport = True
    return coll


# --------------------------------------------------------------------------
# STEP 1: head shape (metres). Head is ~0.36 m wide, a soft rounded square.
# --------------------------------------------------------------------------
HEAD_C = Vector((0.0, 0.0, 1.0))
COL_BLUSH = (0.95, 0.52, 0.50, 1.0)
EYE_X, EYE_Z, EYE_R = 0.066, 0.968, 0.033
BROW_Z = 1.028
MOUTH_Z = 0.893
EAR_X, EAR_Z = 0.188, 0.95


def head_parts():
    c = HEAD_C
    parts = [
        (tuple(c + Vector((0, 0.005, 0.03))), (0.17, 0.172, 0.165), (0, 0, 0), 1.8),   # skull, boxy (narrower)
        (tuple(c + Vector((0, -0.015, -0.065))), (0.136, 0.14, 0.088), (0, 0, 0), 2.6), # lower face
        (tuple(c + Vector((0, -0.04, -0.12))), (0.078, 0.08, 0.045), (0, 0, 0), 2.8),   # small chin
        ("cap", (0, 0.01, 0.74), (0, 0.01, 0.86), 0.03, 2.5),                           # thin neck
    ]
    for sx in (-1, 1):
        parts += [
            (tuple(c + Vector((sx * 0.072, -0.055, -0.072))), (0.066, 0.08, 0.066), (0, 0, 0), 2.6),   # cheeks
            ((sx * EAR_X, 0.025, EAR_Z), (0.052, 0.02, 0.055), (0, 0, sx * 22), 4.0),               # ears: discs facing front
        ]
    return parts


def build_head(coll, mat):
    me = metaball_mesh(coll, head_parts(), res=0.0025)
    bm = bmesh.new()
    bm.from_mesh(me)
    bpy.data.meshes.remove(me)
    bm.verts.layers.float.new("groove")
    sc = Sculptor(bm)

    # ears: stick out to the sides like little monkey ears, cupped towards the front
    for sx in (-1, 1):
        loc, _ = sc.hit(Vector((sx * (EAR_X + 0.025), -1.0, EAR_Z)), Vector((0, 1, 0)))
        if loc is not None:
            sc.carve([loc], 0.034, 0.011)

    # face features are a separate part now (build_eyes)

    # soft blush on the cheeks (painted attribute, fades out smoothly)
    bl = bm.verts.layers.float.new("blush")
    for v in bm.verts:
        if v.co.y < 0:
            for sx in (-1, 1):
                dx = v.co.x - sx * 0.092; dz = v.co.z - 0.915
                w = exp(-(dx * dx) / (2 * 0.024 ** 2) - (dz * dz) / (2 * 0.016 ** 2))
                v[bl] = max(v[bl], w)
    out = bpy.data.meshes.new("Head")
    bm.to_mesh(out)
    bm.free()
    head = finish("Head", out, coll, mat, False)
    ls = head.modifiers.new("Soften", "LAPLACIANSMOOTH")      # remove fine metaball ripples
    ls.iterations = 30; ls.lambda_factor = 1.0; ls.lambda_border = 0.0
    ls.use_volume_preserve = True; ls.use_normalized = True
    ss = head.modifiers.new("Subdivision", "SUBSURF"); ss.levels = 1; ss.render_levels = 1
    return head



# --------------------------------------------------------------------------
# STEP 2: hair - one big soft volume made of broad locks melted together
# --------------------------------------------------------------------------
HAIR_C = Vector((0.0, 0.02, 1.0))


HAIR_S_C = Vector((0.0, 0.02, 1.02))       # surface the clumps follow
HAIR_S_R = Vector((0.194, 0.205, 0.185))


def hair_pt(e_deg, a_deg, off=0.0):
    """Point on the hair surface. e = elevation, a = azimuth (0 front, +90 = +X)."""
    e, a = radians(e_deg), radians(a_deg)
    n = Vector((cos(e) * sin(a), -cos(e) * cos(a), sin(e)))
    p = HAIR_S_C + Vector((n.x * HAIR_S_R.x, n.y * HAIR_S_R.y, n.z * HAIR_S_R.z))
    return p + (p - HAIR_S_C).normalized() * off


def clump(parts, pts, width, thick, stiff=3.0):
    """Tapered chunky clump: chain of flattened metaball ellipsoids along pts."""
    n = len(pts)
    for i in range(n - 1):
        t = i / (n - 1)
        p0, p1 = pts[i], pts[i + 1]
        d = (p1 - p0)
        seg = d.length
        d.normalize()
        up = (p0 - HAIR_S_C).normalized()
        up = (up - d * up.dot(d)).normalized()
        side = d.cross(up).normalized()
        q = Matrix((side, up, d)).transposed().to_quaternion()
        k = (1 - t) ** 0.8
        parts.append(((p0 + p1) / 2, (max(width * k, 0.011), max(thick * (0.45 + 0.55 * k), 0.008),
                                       seg * 0.85), q, stiff))


def surf_path(e0, a0, e1, a1, off0, flare, n=8, sag=0.0):
    out = []
    for i in range(n):
        t = i / (n - 1)
        e = e0 + (e1 - e0) * t
        a = a0 + (a1 - a0) * (t ** 0.8) + sag * sin(pi * t)
        out.append(hair_pt(e, a, off0 + flare * t * t))
    return out


# fringe outline: (azimuth, elevation) of the lower edge; tips are low, notches high
FRINGE_KEYS = [(-100, 30), (-80, -22), (-58, 19), (-36, 1), (-16, 27), (14, 0), (46, 19), (76, -22), (100, 30)]


def fringe_edge(a):
    """Lower edge elevation: convex chunks, sharp notches, pointed tips."""
    for (a0, e0), (a1, e1) in zip(FRINGE_KEYS[:-1], FRINGE_KEYS[1:]):
        if a0 <= a <= a1:
            s = (a - a0) / (a1 - a0)
            if e1 < e0:              # notch -> tip
                return e0 + (e1 - e0) * s ** 0.7
            return e1 + (e0 - e1) * (1 - s) ** 0.7   # tip -> notch
    return FRINGE_KEYS[-1][1]


def fringe_chunk(a):
    """0 at notches, 1 at chunk middles (drives thickness)."""
    for (a0, e0), (a1, e1) in zip(FRINGE_KEYS[:-1], FRINGE_KEYS[1:]):
        if a0 <= a <= a1:
            s = (a - a0) / (a1 - a0)
            return sin(pi * s) ** 0.6 if e1 < e0 else sin(pi * (1 - s)) ** 0.6 * 0 + sin(pi * s) ** 0.6
    return 0.0


def build_fringe_mesh():
    bm = bmesh.new()
    head = next((o for o in bpy.data.collections[COLLECTION_NAME].objects if o.name.startswith("Head")), None)
    head_bvh = None
    if head:
        dg = bpy.context.evaluated_depsgraph_get()
        hm = head.evaluated_get(dg).to_mesh()
        hm_w = [head.matrix_world @ v.co for v in hm.vertices]
        head_bvh = BVHTree.FromPolygons(hm_w, [tuple(p.vertices) for p in hm.polygons])
        head.evaluated_get(dg).to_mesh_clear()
    N, M, E_TOP = 90, 26, 72
    a_lo, a_hi = FRINGE_KEYS[0][0], FRINGE_KEYS[-1][0]
    outer, inner = [], []
    for i in range(N + 1):
        a = a_lo + (a_hi - a_lo) * i / N
        e_bot = fringe_edge(a)
        ch = 0.3 + 0.7 * fringe_chunk(a)
        ro, ri = [], []
        for j in range(M + 1):
            v = j / M
            e = E_TOP + (e_bot - E_TOP) * v
            wv = min(max((v - 0.25) / 0.6, 0.0), 1.0)
            wv = wv * wv * (3 - 2 * wv)                     # chunk shape only near the lower edge
            th = (0.016 + 0.026 * ch * wv + 0.012 * (1 - wv)) * max(1 - v ** 6, 0.0) ** 0.35 + 0.004
            # lay the fringe ON the forehead: find the skin under this point
            p_out = hair_pt(e, a, 0.05)
            nd = (HAIR_S_C - p_out).normalized()
            hit = head_bvh.ray_cast(p_out, nd) if head_bvh else (None,)
            if hit[0] is not None:
                base = hit[0]
                n = -nd
                ro.append(bm.verts.new(base + n * (0.0015 + th)))
                ri.append(bm.verts.new(base - n * 0.008))         # buried in the head: no ledge, no gap
            else:
                off = 0.002 + 0.006 * v * v
                ro.append(bm.verts.new(hair_pt(e, a, off + th * 0.5)))
                ri.append(bm.verts.new(hair_pt(e, a, off - th * 0.5 - 0.03)))
        outer.append(ro); inner.append(ri)
    for i in range(N):
        for j in range(M):
            bm.faces.new((outer[i][j], outer[i][j + 1], outer[i + 1][j + 1], outer[i + 1][j]))
            bm.faces.new((inner[i][j], inner[i + 1][j], inner[i + 1][j + 1], inner[i][j + 1]))
        bm.faces.new((outer[i][0], outer[i + 1][0], inner[i + 1][0], inner[i][0]))
        bm.faces.new((outer[i][M], inner[i][M], inner[i + 1][M], outer[i + 1][M]))
    for j in range(M):
        bm.faces.new((outer[0][j], inner[0][j], inner[0][j + 1], outer[0][j + 1]))
        bm.faces.new((outer[N][j], outer[N][j + 1], inner[N][j + 1], inner[N][j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Fringe_tmp")
    bm.to_mesh(me); bm.free()
    return me


def hair_parts():
    P = []
    # clean smooth helmet (back stays plain, like the reference)
    P.append(((0, 0.03, 1.05), (0.182, 0.18, 0.172), (0, 0, 0), 2.0))   # front stays inside the forehead
    P.append(((0, 0.07, 0.97), (0.168, 0.138, 0.13), (0, 0, 0), 2.0))
    P.append(((0, 0.10, 0.915), (0.133, 0.09, 0.06), (0, 0, 0), 2.0))   # nape
    return P


def build_cowlicks_mesh():
    # two small smooth tapered tufts on top (round tubes along a bezier)
    bm = bmesh.new()
    SEG, RING = 28, 20
    for base, ctrl, tip, r0 in [((0.008, 0.055, 1.185), (0.03, 0.045, 1.25), (0.07, 0.025, 1.262), 0.026),
                                ((-0.004, 0.06, 1.185), (-0.012, 0.055, 1.245), (-0.04, 0.04, 1.252), 0.022)]:
        lift = Vector((0, 0, 0.0))
        b, c, e = Vector(base) + lift, Vector(ctrl) + lift, Vector(tip) + lift
        pts = [(1 - u) ** 2 * b + 2 * (1 - u) * u * c + u * u * e for u in [i / SEG for i in range(SEG + 1)]]
        rings = []
        for i, p in enumerate(pts[:-1]):
            tng = (pts[i + 1] - p).normalized()
            x = tng.cross(Vector((0, 0, 1)))
            if x.length < 1e-4:
                x = tng.cross(Vector((1, 0, 0)))
            x.normalize(); y = tng.cross(x).normalized()
            r = r0 * (1 - i / SEG) ** 0.65
            rings.append([bm.verts.new(p + (x * cos(2 * pi * j / RING) + y * sin(2 * pi * j / RING)) * r)
                          for j in range(RING)])
        tipv = bm.verts.new(pts[-1])
        for ra, rb in zip(rings[:-1], rings[1:]):
            for j in range(RING):
                bm.faces.new((ra[j], ra[(j + 1) % RING], rb[(j + 1) % RING], rb[j]))
        for j in range(RING):
            bm.faces.new((rings[-1][j], rings[-1][(j + 1) % RING], tipv))
        bm.faces.new(list(reversed(rings[0])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Cowlicks_tmp")
    bm.to_mesh(me); bm.free()
    return me


def build_hair(coll, mat):
    me = join_meshes("Hair", [metaball_mesh(coll, hair_parts(), res=0.0025, up=2.0), build_fringe_mesh(),
                              build_cowlicks_mesh()])
    hair = finish("Hair", me, coll, mat, False)
    rm = hair.modifiers.new("Fuse", "REMESH")
    rm.mode = "VOXEL"; rm.voxel_size = 0.002; rm.adaptivity = 0.0; rm.use_smooth_shade = True
    sm = hair.modifiers.new("Soften", "SMOOTH"); sm.factor = 0.5; sm.iterations = 6
    return hair

# --------------------------------------------------------------------------
# STEP 3a: base body (proportions + 30 deg A-pose; clothes go over it later)
# --------------------------------------------------------------------------
FLOOR_Z = 0.21                      # 2.5-head proportions: head top ~1.255
ARM_DEG = 30.0                      # arms 30 deg out from the body (Mixamo)
SHOULDER = Vector((0.09, 0.006, 0.745))
ARM_LEN = 0.235
ARM_SC = ARM_LEN / 0.2           # arm-relative offsets scale with the arm


def arm_dir(sx):
    a = radians(ARM_DEG)
    return Vector((sx * sin(a), 0.0, -cos(a)))


def body_parts():
    P = []
    P.append(((0, 0.006, 0.715), (0.104, 0.08, 0.088), (0, 0, 0), 2.0))    # chest: one smooth shoulder line
    P.append(((0, 0.004, 0.6), (0.106, 0.081, 0.1), (0, 0, 0), 2.0))       # soft belly, same depth as the chest
    P.append(((0, 0.006, 0.495), (0.103, 0.079, 0.072), (0, 0, 0), 2.0))   # hips
    P.append(("tube", (0, 0.01, 0.77), (0, 0.01, 0.83), 0.035, 1.6))       # short neck, soft blend
    for sx in (-1, 1):
        d = arm_dir(sx)
        sh = Vector((sx * SHOULDER.x, SHOULDER.y, SHOULDER.z))
        wr = sh + d * ARM_LEN
        # shoulder flesh: blends the arm root into the torso (metaball fillet, no crease)
        P.append(((sx * 0.077, 0.004, 0.73), (0.036, 0.034, 0.036), (0, 0, 0), 1.6))
        hip = Vector((sx * 0.058, 0.008, 0.47))
        ank = Vector((sx * 0.062, 0.0, FLOOR_Z + 0.04))
        P.append(("tube", tuple(hip), tuple(ank), 0.032, 2.0))                 # whole leg (thinner)
        P.append(((sx * 0.062, 0.006, FLOOR_Z + 0.022), (0.018, 0.02, 0.021), (0, 0, 0), 2.0))   # slim heel
        P.append(((sx * 0.065, -0.034, FLOOR_Z + 0.023), (0.029, 0.032, 0.023), (0, 0, 0), 2.0))  # wide toe ball
    return P


def hand_frame(sx):
    d = arm_dir(sx)                                    # along the arm, toward the fingertips
    out = Vector((sx * cos(radians(ARM_DEG)), 0.0, sin(radians(ARM_DEG))))   # back of the hand
    w = Vector((0, 1, 0))                              # across the knuckles (front -> back)
    return d, out, w


HAND_S = 1.4
HAND_K = 0.85          # overall hand size (fingers + palm)


def hand_scale(sd):
    u = min(max((sd + 0.02) / 0.03, 0.0), 1.0)
    return 1.0 - (1.0 - HAND_K) * u * u * (3 - 2 * u)

# hand loft stations: (distance from the wrist along the arm, half-thickness, half-width)
HAND_LOFT = [(-0.215, 0.02, 0.018), (-0.195, 0.0288, 0.0238), (-0.165, 0.0284, 0.0255),
             (-0.125, 0.0252, 0.0256), (-0.085, 0.0232, 0.0232), (-0.05, 0.0218, 0.0218),
             (-0.025, 0.0204, 0.0208), (-0.005, 0.0195, 0.02), (0.008, 0.018, 0.019)]


def build_hand_loft_mesh():
    """Forearm -> wrist -> flat hand as one smooth loft (round at the arm, flat at the knuckles)."""
    bm = bmesh.new()
    RING = 28
    for sx in (-1, 1):
        d, out, w = hand_frame(sx)
        wr = Vector((sx * SHOULDER.x, SHOULDER.y, SHOULDER.z)) + d * ARM_LEN
        # smooth the station profile with a dense resample (Catmull-Rom style)
        st = HAND_LOFT
        rings = []
        dense = []
        for a, b in zip(st[:-1], st[1:]):
            for u in [i / 5 for i in range(5)]:
                f = u * u * (3 - 2 * u)
                dense.append(tuple(a[n] + (b[n] - a[n]) * (u if n == 0 else f) for n in range(3)))
        dense.append(st[-1])
        for sd, ht, hw in dense:
            f = hand_scale(sd)
            ht, hw = ht * f, hw * f
            sd = sd * HAND_K if sd > 0 else sd * ARM_SC
            c = wr + d * sd
            rings.append([bm.verts.new(c + out * cos(2 * pi * j / RING) * ht + w * sin(2 * pi * j / RING) * hw)
                          for j in range(RING)])
        for ra, rb in zip(rings[:-1], rings[1:]):
            for j in range(RING):
                bm.faces.new((ra[j], ra[(j + 1) % RING], rb[(j + 1) % RING], rb[j]))
        # closing caps
        c0 = bm.verts.new(wr + d * dense[0][0]); c1 = bm.verts.new(wr + d * (dense[-1][0] * HAND_K + 0.005))
        for j in range(RING):
            bm.faces.new((rings[0][(j + 1) % RING], rings[0][j], c0))
            bm.faces.new((rings[-1][j], rings[-1][(j + 1) % RING], c1))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("HandLoft_tmp")
    bm.to_mesh(me); bm.free()
    return me


def bez(b, c, e, n):
    return [(1 - u) ** 2 * b + 2 * (1 - u) * u * c + u * u * e for u in [i / (n - 1) for i in range(n)]]


def hand_palm_parts():
    P = []
    S, K = HAND_S, HAND_K
    for sx in (-1, 1):
        d, out, w = hand_frame(sx)
        q = Matrix((out, w, d)).transposed().to_quaternion()
        wr = Vector((sx * SHOULDER.x, SHOULDER.y, SHOULDER.z)) + d * ARM_LEN
        P.append(("tube", tuple(wr - d * 0.014), tuple(wr + d * 0.008), 0.0195, 2.0))      # wrist
        P.append((tuple(wr + d * 0.024 * S * K), (0.0122 * S * K, 0.026 * S * K, 0.024 * S * K), q, 2.0))  # palm
    return P


def build_finger_mesh():
    """The first hand design: sausage fingers + thumb (unions of spheres)."""
    bm = bmesh.new()
    S, K = HAND_S, HAND_K

    def sausage(pts, r0, r1):
        n = len(pts)
        for i, p in enumerate(pts):
            r = r0 + (r1 - r0) * i / (n - 1)
            bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=8, radius=r, matrix=Matrix.Translation(p))

    for sx in (-1, 1):
        d, out, w = hand_frame(sx)
        wr = Vector((sx * SHOULDER.x, SHOULDER.y, SHOULDER.z)) + d * ARM_LEN
        palm = wr + d * 0.024 * S * K
        # long, slender, tightly packed fingers lying almost straight (reference glove hand)
        for yo, ln in [(-1.5, 0.06), (-0.5, 0.068), (0.5, 0.065), (1.5, 0.054)]:
            b = palm + (d * 0.0 + w * yo * 0.0158 + out * 0.0025) * K
            c = b + d * ln * 0.6 * K
            e = c + (d * 0.93 - out * 0.3).normalized() * ln * 0.4 * K
            sausage(bez(b, c, e, 40), 0.0092 * K, 0.0089 * K)
        tb = palm + (-d * 0.016 - w * 0.03 - out * 0.004) * K
        tc = tb + (d * 0.4 - w * 0.9 - out * 0.2).normalized() * 0.02 * K
        te = tc + (d * 0.9 - w * 0.2 - out * 0.4).normalized() * 0.02 * K
        sausage(bez(tb, tc, te, 22), 0.0125 * K, 0.0112 * K)
    me = bpy.data.meshes.new("Fingers_tmp")
    bm.to_mesh(me); bm.free()
    return me


def bake_modifiers(obj):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(obj.evaluated_get(dg))
    old = obj.data
    obj.modifiers.clear()
    obj.data = me
    bpy.data.meshes.remove(old)


def build_body(coll, mat):
    old = bpy.data.objects.get("Hands")
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    me = join_meshes("Body_Base", [metaball_mesh(coll, body_parts() + hand_palm_parts(), res=0.0018, up=3.0),
                                   build_hand_loft_mesh(), build_finger_mesh()])
    body = finish("Body_Base", me, coll, mat, False)
    rm = body.modifiers.new("Fuse", "REMESH")                # one watertight skin
    rm.mode = "VOXEL"; rm.voxel_size = 0.0014; rm.adaptivity = 0.0; rm.use_smooth_shade = True
    bake_modifiers(body)
    # heavy smoothing on the torso/shoulders only (fingers keep their creases)
    vg = body.vertex_groups.new(name="smooth_torso")
    for v in body.data.vertices:
        x, y, z = v.co
        wz = min(max((z - 0.44) / 0.05, 0.0), 1.0) * min(max((0.84 - z) / 0.04, 0.0), 1.0)
        wx = min(max((0.17 - abs(x)) / 0.05, 0.0), 1.0)
        wgt = wz * wx
        if wgt > 0:
            vg.add([v.index], wgt, "REPLACE")
    sm = body.modifiers.new("Smooth_Torso", "SMOOTH"); sm.factor = 1.0; sm.iterations = 30
    sm.vertex_group = "smooth_torso"
    # extra smoothing around each wrist / thumb root (fingers keep their creases)
    vw = body.vertex_groups.new(name="smooth_wrist")
    for sx in (-1, 1):
        d, out, w = hand_frame(sx)
        wr = Vector((sx * SHOULDER.x, SHOULDER.y, SHOULDER.z)) + d * ARM_LEN
        for v in body.data.vertices:
            rel = v.co - wr
            sd = rel.dot(d)
            radial = (rel - d * sd).length
            if -0.045 < sd < 0.03 and radial < 0.05:
                u = 1.0 - min(abs(sd - (-0.008)) / 0.037, 1.0)
                if u > 0:
                    vw.add([v.index], u * u * (3 - 2 * u), "REPLACE")
    smw = body.modifiers.new("Smooth_Wrist", "SMOOTH"); smw.factor = 1.0; smw.iterations = 25
    smw.vertex_group = "smooth_wrist"
    ls = body.modifiers.new("Soften", "LAPLACIANSMOOTH")      # removes voxel wobble, keeps volume
    ls.iterations = 40; ls.lambda_factor = 1.0; ls.lambda_border = 0.0
    ls.use_volume_preserve = True; ls.use_normalized = True
    return body


# --------------------------------------------------------------------------
# STEP 3b: oversized knit sweater (puffy sleeves, ribbed collar / hem / cuffs)
# --------------------------------------------------------------------------
COL_KNIT = (0.84, 0.62, 0.36, 1.0)       # oatmeal knit (preview colour)


def sweater_parts():
    P = []
    # oversized body: roomy, boxy, a bit longer
    P.append(((0, 0.006, 0.70), (0.128, 0.11, 0.105), (0, 0, 0), 2.0))     # chest, sloping shoulder line
    P.append(((0, 0.004, 0.585), (0.127, 0.114, 0.11), (0, 0, 0), 2.0))    # roomy middle
    P.append(((0, 0.006, 0.515), (0.124, 0.108, 0.075), (0, 0, 0), 2.0))   # hem area
    for sx in (-1, 1):
        P.append(((sx * 0.088, 0.006, 0.72), (0.044, 0.055, 0.044), (0, 0, 0), 2.0))    # soft shoulder fill
    return P


def build_sleeve_mesh():
    """Smooth lofted puff sleeves: full in the middle, gathered into the cuff, soft folds."""
    bm = bmesh.new()
    RING, ROWS = 40, 48
    for sx in (-1, 1):
        d, out, w = hand_frame(sx)
        sh = Vector((sx * SHOULDER.x, SHOULDER.y, SHOULDER.z))
        s0, s1 = -0.004, ARM_LEN - 0.03
        rows = []
        for i in range(ROWS + 1):
            t = i / ROWS
            sd = s0 + (s1 - s0) * t
            puff = sin(pi * min(t / 0.92, 1.0) ** 0.85)           # 0 at both ends, max ~ mid/low
            r = 0.029 + 0.006 * min(t / 0.18, 1.0) + 0.016 * puff - 0.007 * max(0.0, (t - 0.85) / 0.15)
            c = sh + d * sd + out * (0.007 * puff)
            gather = max(0.0, (t - 0.55) / 0.45)
            ring = []
            for j in range(RING):
                a = 2 * pi * j / RING
                fold = r * 0.045 * gather * sin(7 * a + 2.5 * t)   # soft gathers toward the cuff
                rr = r + fold
                ring.append(bm.verts.new(c + out * cos(a) * rr + w * sin(a) * rr * 1.07))
            rows.append(ring)
        for ra, rb in zip(rows[:-1], rows[1:]):
            for j in range(RING):
                bm.faces.new((ra[j], ra[(j + 1) % RING], rb[(j + 1) % RING], rb[j]))
        c0 = bm.verts.new(sh + d * s0); c1 = bm.verts.new(sh + d * s1)
        for j in range(RING):
            bm.faces.new((rows[0][(j + 1) % RING], rows[0][j], c0))
            bm.faces.new((rows[-1][j], rows[-1][(j + 1) % RING], c1))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Sleeves_tmp")
    bm.to_mesh(me); bm.free()
    return me


def rib_band(bm, centre, u, v, n, rx, ry, h, th, ribs, rib_depth=0.0016, seg=160, ring=18):
    """Closed ribbed band (torus with an oval cross-section) around axis n."""
    rows = []
    for i in range(seg):
        a = 2 * pi * i / seg
        rib = rib_depth * (0.5 + 0.5 * cos(ribs * a))
        row = []
        for j in range(ring):
            p = 2 * pi * j / ring
            rad_off = th * 0.5 * cos(p) + (rib if cos(p) > 0 else 0) * cos(p)
            pt = (centre + u * cos(a) * (rx + rad_off) + v * sin(a) * (ry + rad_off)
                  + n * (h * 0.5 * sin(p)))
            row.append(bm.verts.new(pt))
        rows.append(row)
    for i in range(seg):
        ra, rb = rows[i], rows[(i + 1) % seg]
        for j in range(ring):
            bm.faces.new((ra[j], ra[(j + 1) % ring], rb[(j + 1) % ring], rb[j]))


def build_sweater_bands():
    bm = bmesh.new()
    X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
    rib_band(bm, Vector((0, 0.01, 0.795)), X, Y, Z, 0.044, 0.042, 0.032, 0.013, 44)      # collar
    rib_band(bm, Vector((0, 0.006, 0.455)), X, Y, Z, 0.12, 0.103, 0.042, 0.017, 110)       # hem
    for sx in (-1, 1):
        d, out, w = hand_frame(sx)
        sh = Vector((sx * SHOULDER.x, SHOULDER.y, SHOULDER.z))
        rib_band(bm, sh + d * (ARM_LEN - 0.018), out, w, d, 0.027, 0.0278, 0.034, 0.012, 32)        # cuffs
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Bands_tmp")
    bm.to_mesh(me); bm.free()
    return me


def build_sweater(coll, mat):
    old = bpy.data.objects.get("Sweater")
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    shell = metaball_mesh(coll, sweater_parts(), res=0.0025, up=2.0)
    sleeves = build_sleeve_mesh()
    knit = finish("Sweater_knit_tmp", join_meshes("Knit_tmp", [shell, sleeves]), coll, mat, False)
    rm = knit.modifiers.new("Fuse", "REMESH")              # sleeve root melts into the shoulder
    rm.mode = "VOXEL"; rm.voxel_size = 0.0022; rm.adaptivity = 0.0
    bake_modifiers(knit)
    vg = knit.vertex_groups.new(name="shoulder")
    for v in knit.data.vertices:                           # smooth only around the shoulder seam
        x, y, z = v.co
        wgt = max(0.0, 1.0 - abs(abs(x) - 0.105) / 0.045) * max(0.0, 1.0 - abs(z - 0.72) / 0.06)
        if wgt > 0:
            vg.add([v.index], wgt, "REPLACE")
    sm = knit.modifiers.new("Smooth_Shoulder", "SMOOTH"); sm.factor = 1.0; sm.iterations = 25
    sm.vertex_group = "shoulder"
    ls = knit.modifiers.new("Soften", "LAPLACIANSMOOTH")
    ls.iterations = 8; ls.lambda_factor = 1.0; ls.use_volume_preserve = True; ls.use_normalized = True
    bake_modifiers(knit)
    knit_me = knit.data; knit.data = bpy.data.meshes.new("dummy"); bpy.data.objects.remove(knit, do_unlink=True)
    me = join_meshes("Sweater", [knit_me, build_sweater_bands()])
    sw = finish("Sweater", me, coll, mat, False)
    ss = sw.modifiers.new("Subdivision", "SUBSURF"); ss.levels = 1
    return sw


# --------------------------------------------------------------------------
# STEP 4: wide long pants + small round shoes
# --------------------------------------------------------------------------
COL_PANTS = (0.26, 0.34, 0.50, 1.0)      # soft denim blue (preview colour)
COL_SHOES = (0.92, 0.88, 0.80, 1.0)      # cream canvas
COL_SOLE = (0.45, 0.30, 0.22, 1.0)


def build_pant_legs_mesh():
    """Wide straight legs: one loft per leg with a little drape near the hem."""
    bm = bmesh.new()
    RING, ROWS = 40, 36
    for sx in (-1, 1):
        top = Vector((sx * 0.058, 0.007, 0.5))
        bot = Vector((sx * 0.066, 0.0, FLOOR_Z + 0.038))
        axis = (bot - top)
        rows = []
        for i in range(ROWS + 1):
            t = i / ROWS
            c = top + axis * t
            rx = 0.05 + 0.006 * t                    # a touch wider toward the hem
            ry = 0.053 + 0.006 * t
            drape = max(0.0, (t - 0.35) / 0.65)
            if t > 0.93:                             # soft rolled hem instead of a flat cut
                k = (t - 0.93) / 0.07
                shrink = 1.0 - 0.28 * k * k
                rx *= shrink; ry *= shrink
            ring = []
            for j in range(RING):
                a = 2 * pi * j / RING
                fold = 0.0042 * drape * (sin(3 * a + 1.3 * sx + 2.0 * t) + 0.7 * sin(5 * a + 0.4 + 4 * t))
                ring.append(bm.verts.new(c + Vector((cos(a) * (rx + fold), sin(a) * (ry + fold), 0))))
            rows.append(ring)
        for ra, rb in zip(rows[:-1], rows[1:]):
            for j in range(RING):
                bm.faces.new((ra[j], ra[(j + 1) % RING], rb[(j + 1) % RING], rb[j]))
        c0 = bm.verts.new(top); c1 = bm.verts.new(bot)
        for j in range(RING):
            bm.faces.new((rows[0][(j + 1) % RING], rows[0][j], c0))
            bm.faces.new((rows[-1][j], rows[-1][(j + 1) % RING], c1))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("PantLegs_tmp")
    bm.to_mesh(me); bm.free()
    return me


def build_pants(coll, mat):
    old = bpy.data.objects.get("Pants")
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    seat = metaball_mesh(coll, [((0, 0.008, 0.49), (0.112, 0.09, 0.068), (0, 0, 0), 2.0)], res=0.0025, up=2.0)
    me = join_meshes("Pants", [seat, build_pant_legs_mesh()])
    pants = finish("Pants", me, coll, mat, False)
    rm = pants.modifiers.new("Fuse", "REMESH")
    rm.mode = "VOXEL"; rm.voxel_size = 0.002; rm.adaptivity = 0.0; rm.use_smooth_shade = True
    bake_modifiers(pants)
    ls = pants.modifiers.new("Soften", "LAPLACIANSMOOTH")
    ls.iterations = 12; ls.lambda_factor = 1.0; ls.use_volume_preserve = True; ls.use_normalized = True
    return pants


def shoe_parts():
    P = []
    for sx in (-1, 1):
        x = sx * 0.064
        P.append(((x, 0.008, FLOOR_Z + 0.032), (0.03, 0.032, 0.032), (0, 0, 0), 2.0))    # heel / back
        P.append(((x + sx * 0.002, -0.034, FLOOR_Z + 0.03), (0.036, 0.042, 0.031), (0, 0, 0), 2.0))  # round toe box
        P.append(((x, 0.002, FLOOR_Z + 0.05), (0.027, 0.027, 0.02), (0, 0, 0), 2.2))     # ankle collar
    return P


def sole_parts():
    P = []
    for sx in (-1, 1):
        x = sx * 0.064
        P.append(((x, 0.006, FLOOR_Z + 0.009), (0.03, 0.033, 0.011), (0, 0, 0), 3.0))
        P.append(((x + sx * 0.002, -0.035, FLOOR_Z + 0.009), (0.037, 0.043, 0.011), (0, 0, 0), 3.0))
    return P


def build_shoes(coll, mat, mat_sole):
    for n in ("Shoes",):
        old = bpy.data.objects.get(n)
        if old:
            bpy.data.objects.remove(old, do_unlink=True)
    upper = metaball_mesh(coll, shoe_parts(), res=0.0018, up=3.0)
    sole = metaball_mesh(coll, sole_parts(), res=0.0018, up=3.0)
    n_up = len(upper.polygons)
    me = join_meshes("Shoes", [upper, sole])
    shoes = finish("Shoes", me, coll, mat, False)
    shoes.data.materials.append(mat_sole)
    for p in shoes.data.polygons:
        p.material_index = 0 if p.index < n_up else 1
    return shoes



# --------------------------------------------------------------------------
# Eyes: separate part (dark glossy oval + two highlights), sitting on the face
# --------------------------------------------------------------------------
COL_EYE = (0.06, 0.035, 0.03, 1.0)


FACE_EYE_X, FACE_EYE_Z = 0.07, 0.952
FACE_BROW_Z = 1.003
FACE_MOUTH_Z = 0.912


# expression presets: every expression uses the SAME vertex layout -> morph targets
EXPRESSIONS = {
    #          eye: half-w, depth, lid arch, lid tilt, lid w0, lid w1 | brow: arch, tilt, lift | mouth: half-w, curve, w | blush r
    "neutral": dict(hw=0.024, dep=0.0145, amp=0.0025, tilt=-0.001, lw0=0.0028, lw1=0.0042,
                    barch=0.006, btilt=-0.003, blift=0.0, mw=0.0085, mc=0.0032, mwid=0.0024, blush=0.0),
    "sad":     dict(hw=0.022, dep=0.011, amp=0.0012, tilt=-0.0065, lw0=0.003, lw1=0.0045,
                    barch=0.001, btilt=-0.017, blift=0.008, mw=0.012, mc=0.0075, mwid=0.0026, blush=0.0),
    "happy":   dict(hw=0.022, dep=0.0004, amp=0.011, tilt=0.0, lw0=0.0042, lw1=0.0042,
                    barch=0.008, btilt=-0.002, blift=0.007, mw=0.012, mc=-0.0055, mwid=0.0028, blush=1.0),
    "angry":   dict(hw=0.022, dep=0.0105, amp=-0.001, tilt=0.008, lw0=0.0042, lw1=0.0046,
                    barch=0.0, btilt=0.019, blift=-0.007, bw=0.0042, mw=0.013, mc=0.006, mwid=0.0028, blush=0.0),
    "surprised": dict(hw=0.017, dep=0.017, amp=0.016, tilt=0.0, lw0=0.0026, lw1=0.0026, round=1.0,
                    barch=0.009, btilt=-0.002, blift=0.004, mw=0.0085, mc=0.0, mwid=0.0026, blush=0.0,
                    mo=1.0, mr=0.0055),
    "pout":    dict(hw=0.023, dep=0.0115, amp=0.001, tilt=0.002, lw0=0.003, lw1=0.0042, look=0.007,
                    barch=0.003, btilt=0.006, blift=0.0, mw=0.0055, mc=0.0042, mwid=0.0026, blush=0.0, mx=0.004),
    "blink":   dict(hw=0.024, dep=0.0003, amp=-0.0018, tilt=-0.001, lw0=0.0034, lw1=0.0042,
                    barch=0.006, btilt=-0.003, blift=0.0, mw=0.0085, mc=0.0032, mwid=0.0024, blush=0.0),
}


def face_layout(p):
    """2D (x, z) points + faces + material index, identical structure for every expression."""
    P, F, MI = [], [], []

    def vid(x, z):
        P.append((x, z)); return len(P) - 1

    def fan(pts2d, mat):
        cx = sum(q[0] for q in pts2d) / len(pts2d); cz = sum(q[1] for q in pts2d) / len(pts2d)
        c = vid(cx, cz); vs = [vid(x, z) for x, z in pts2d]
        for a, b in zip(vs, vs[1:] + vs[:1]):
            F.append((c, a, b)); MI.append(mat)

    def stroke(pts2d, w0, w1):
        n = len(pts2d); L, R = [], []
        for k, (x, z) in enumerate(pts2d):
            a = pts2d[max(k - 1, 0)]; b = pts2d[min(k + 1, n - 1)]
            tx, tz = b[0] - a[0], b[1] - a[1]
            ln = (tx * tx + tz * tz) ** 0.5 or 1.0
            nx, nz = -tz / ln, tx / ln
            u = k / (n - 1)
            w = (w0 + (w1 - w0) * u) * (sin(pi * u) ** 0.35) + 0.0004
            L.append(vid(x + nx * w * 0.5, z + nz * w * 0.5)); R.append(vid(x - nx * w * 0.5, z - nz * w * 0.5))
        for k in range(n - 1):
            F.append((L[k], R[k], R[k + 1], L[k + 1])); MI.append(0)

    for sx in (-1, 1):
        ex = sx * FACE_EYE_X
        def lid_z(x):
            u = min(max((sx * (x - ex) + 0.029) / 0.06, 0.0), 1.0)
            return FACE_EYE_Z + p["amp"] * sin(pi * u) + p["tilt"] * u
        # eye fill hangs under the lid line (collapses onto it when depth ~ 0)
        pts = []
        for k in range(25):
            a = pi * k / 24
            x = ex + p["hw"] * cos(a)
            lz = lid_z(x)
            bot = lz - p.get("round", 0.0) * (lz - FACE_EYE_Z)          # round=1: bottom ignores the lid arch
            pts.append((x + p.get("look", 0.0) * sin(a), bot - 0.0008 - p["dep"] * sin(a)))
        # top edge follows the lid (so round eyes fill up to the arched lid)
        for k in range(1, 12):
            x = ex - p["hw"] + 2 * p["hw"] * k / 12
            pts.append((x + p.get("look", 0.0) * 0.6, lid_z(x) - 0.0008))
        fan(pts, 0)
        lid = [(ex + sx * (-0.029 + 0.06 * u), lid_z(ex + sx * (-0.029 + 0.06 * u))) for u in [k / 20 for k in range(21)]]
        stroke(lid, p["lw0"], p["lw1"])
        brow = [(sx * (0.042 + 0.06 * u),
                 FACE_BROW_Z + p["blift"] + p["barch"] * sin(pi * (0.15 + 0.75 * u)) + p["btilt"] * u)
                for u in [k / 20 for k in range(21)]]
        stroke(brow, p.get("bw", 0.0028), p.get("bw", 0.0028))
    mo, mr, mx = p.get("mo", 0.0), p.get("mr", 0.005), p.get("mx", 0.0)
    mouth = []
    for u in [k / 16 for k in range(17)]:
        ax, az = p["mw"] * (2 * u - 1), FACE_MOUTH_Z + p["mc"] * (1 - (2 * u - 1) ** 2)
        th = pi + 2 * pi * 0.97 * u                      # nearly closed loop -> small 'o'
        ox, oz = mr * cos(th), FACE_MOUTH_Z - 0.002 + mr * 1.15 * sin(th)
        mouth.append((mx + ax + (ox - ax) * mo, az + (oz - az) * mo))
    stroke(mouth, p["mwid"], p["mwid"])
    return P, F, MI



def build_blush(coll, face, bvh):
    """Soft radial-gradient blush; its strength follows the 'happy' shape key (opacity, not size)."""
    old = bpy.data.objects.get("Blush")
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    RINGS, SEG = 8, 40
    V, F, A = [], [], []
    for sx in (-1, 1):
        cx, cz, rx, rz = sx * 0.092, 0.913, 0.03, 0.02
        base = len(V)
        def proj(x, z):
            hit, n, _, _ = bvh.ray_cast(Vector((x, -1.0, z)), Vector((0, 1, 0)))
            return hit + n.normalized() * 0.0008
        V.append(proj(cx, cz)); A.append(1.0)
        for r in range(1, RINGS + 1):
            u = r / RINGS
            for k in range(SEG):
                a = 2 * pi * k / SEG
                V.append(proj(cx + rx * u * cos(a), cz + rz * u * sin(a)))
                A.append(exp(-3.2 * u * u) * (1 - u ** 6))       # smooth falloff to 0 at the edge
        for k in range(SEG):
            F.append((base, base + 1 + k, base + 1 + (k + 1) % SEG))
        for r in range(1, RINGS):
            o0, o1 = base + 1 + (r - 1) * SEG, base + 1 + r * SEG
            for k in range(SEG):
                k2 = (k + 1) % SEG
                F.append((o0 + k, o1 + k, o1 + k2, o0 + k2))
    me = bpy.data.meshes.new("Blush")
    me.from_pydata(V, [], F); me.update()
    for p in me.polygons:
        p.use_smooth = True
    ca = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    for k, a in enumerate(A):
        ca.data[k].color = (1.0, 1.0, 1.0, a)
    ob = bpy.data.objects.new("Blush", me)
    coll.objects.link(ob)
    mm = fresh_material("SDv2_Blush"); nt = mm.node_tree
    bs = nt.nodes.new("ShaderNodeBsdfPrincipled"); outn = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(bs.outputs[0], outn.inputs[0])
    set_input(bs, "Base Color", (0.95, 0.38, 0.40, 1)); set_input(bs, "Roughness", 0.9)
    cn = nt.nodes.new("ShaderNodeVertexColor"); cn.layer_name = "Col"
    strength = nt.nodes.new("ShaderNodeValue"); strength.name = "BlushStrength"
    mul = nt.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"
    nt.links.new(cn.outputs["Alpha"], mul.inputs[0]); nt.links.new(strength.outputs[0], mul.inputs[1])
    nt.links.new(mul.outputs[0], bs.inputs["Alpha"])
    try: mm.surface_render_method = "BLENDED"
    except Exception: mm.blend_method = "BLEND"
    # Blender preview: strength follows Face > Shape Keys > happy (0..0.8)
    fc = strength.outputs[0].driver_add("default_value")
    dv = fc.driver.variables.new(); dv.name = "h"; dv.type = "SINGLE_PROP"
    dv.targets[0].id_type = "KEY"; dv.targets[0].id = face.data.shape_keys
    dv.targets[0].data_path = 'key_blocks["happy"].value'
    fc.driver.expression = "0.8 * h"
    me.materials.append(mm)
    return ob


def build_eyes(coll):
    """Face part with morph targets: base = neutral, shape keys 'sad' and 'happy'."""
    for n in ("Eyes", "Face"):
        old = bpy.data.objects.get(n)
        if old:
            bpy.data.objects.remove(old, do_unlink=True)
    head = next((o for o in bpy.data.collections[COLLECTION_NAME].objects if o.name.startswith("Head")), None)
    dg = bpy.context.evaluated_depsgraph_get()
    hm = head.evaluated_get(dg).to_mesh()
    bvh = BVHTree.FromPolygons([head.matrix_world @ v.co for v in hm.vertices], [tuple(q.vertices) for q in hm.polygons])
    head.evaluated_get(dg).to_mesh_clear()

    def proj(x, z, lift):
        hit, n, _, _ = bvh.ray_cast(Vector((x, -1.0, z)), Vector((0, 1, 0)))
        return hit + n.normalized() * lift

    def positions(name, MI, F):
        P, _, _ = face_layout(EXPRESSIONS[name])
        blush_v = {v for f, m in zip(F, MI) if m == 1 for v in f}
        return [proj(x, z, 0.0009 if k in blush_v else 0.0016) for k, (x, z) in enumerate(P)]

    _, F, MI = face_layout(EXPRESSIONS["neutral"])
    me = bpy.data.meshes.new("Face")
    me.from_pydata(positions("neutral", MI, F), [], F)
    me.update()
    for poly, m in zip(me.polygons, MI):
        poly.material_index = m; poly.use_smooth = True
    face = bpy.data.objects.new("Face", me)
    coll.objects.link(face)
    face.shape_key_add(name="Basis", from_mix=False)
    for name in [n for n in EXPRESSIONS if n != "neutral"]:
        sk = face.shape_key_add(name=name, from_mix=False)
        for k, co in enumerate(positions(name, MI, F)):
            sk.data[k].co = co
        sk.value = 0.0
    # materials: matte ink + soft blush
    def simple(name, col, alpha=1.0):
        mm = fresh_material(name); nt = mm.node_tree
        bs = nt.nodes.new("ShaderNodeBsdfPrincipled"); outn = nt.nodes.new("ShaderNodeOutputMaterial")
        nt.links.new(bs.outputs[0], outn.inputs[0])
        set_input(bs, "Base Color", col); set_input(bs, "Roughness", 0.85); set_input(bs, "Alpha", alpha)
        if alpha < 1.0:
            try: mm.surface_render_method = "BLENDED"
            except Exception: mm.blend_method = "BLEND"
        return mm
    me.materials.append(simple("SDv2_FaceInk", (0.02, 0.015, 0.013, 1)))
    build_blush(face.users_collection[0], face, bvh)
    return face


# --------------------------------------------------------------------------
# Build
# --------------------------------------------------------------------------
def build():
    coll = prepare_collection()
    m_clay = felt_material("SDv2_Clay", COL_CLAY, sheen=0.1, bump=0.0, mottle_scale=3.0,
                           darken=0.98, layers=[("groove", COL_LINE, 1.0), ("blush", COL_BLUSH, 0.75)])
    build_head(coll, m_clay)
    build_eyes(coll)
    m_hair = felt_material("SDv2_Hair", (0.085, 0.05, 0.034, 1.0), sheen=0.02, bump=0.0,
                           mottle_scale=3.0, darken=0.98)
    build_hair(coll, m_hair)
    build_body(coll, m_clay)
    m_knit = felt_material("SDv2_Knit", COL_KNIT, sheen=0.35, bump=0.35, fiber_scale=900.0, mottle_scale=6.0, darken=0.92, knit=0.4, knit_scale=55.0)
    build_sweater(coll, m_knit)
    m_pants = felt_material("SDv2_Pants", COL_PANTS, sheen=0.15, bump=0.3, fiber_scale=1600.0, mottle_scale=9.0, darken=0.86, knit=0.08, knit_scale=160.0)
    build_pants(coll, m_pants)
    m_shoe = felt_material("SDv2_Shoes", COL_SHOES, sheen=0.1, bump=0.2, fiber_scale=1400.0, mottle_scale=8.0, darken=0.93)
    m_sole = felt_material("SDv2_Sole", COL_SOLE, sheen=0.05, bump=0.0, mottle_scale=4.0, darken=0.98)
    build_shoes(coll, m_shoe, m_sole)


def setup_view():
    for window in bpy.context.window_manager.windows:
        for area in window.screen.areas:
            if area.type != "VIEW_3D":
                continue
            space = area.spaces.active
            space.shading.type = "MATERIAL"
            space.overlay.show_overlays = False
            r3d = space.region_3d
            if r3d is not None:
                r3d.view_perspective = "PERSP"
                r3d.view_rotation = Euler((radians(88), 0, radians(-12))).to_quaternion()
                r3d.view_location = Vector((0.0, 0.0, 0.95))
                r3d.view_distance = 0.9


if True:  # runs on Alt+P or when pasted
    build()
    setup_view()
    print("SD v2 built in collection", COLLECTION_NAME)
