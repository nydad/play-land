"""Blender 4.3 / 5.0. blender -b -t 1 -P scripts/basin.py [-- model.blend]
Build one continuous double-walled moulding. Ship its section instead of
duplicating rotationally symmetric vertex positions in the JS bundle.
"""
from pathlib import Path
from math import sin, cos, pi
import bpy
import sys
import json

bpy.ops.wm.read_factory_settings(use_empty=True)
# radius, height, vertical artwork coordinate in the 256px livery sheet
profile = [
    (.001,.049,255),(.467,.049,253),(.499,.033,250),(.509,.012,248),
    (.52,.002,245),(.57,.002,242),(.598,.018,238),(.612,.046,235),
    (.631,.058,232),(.641,.076,229),(.650,.111,215),(.655,.141,205),
    (.684,.184,191),(.718,.261,171),(.760,.378,141),(.793,.485,111),
    (.804,.524,100),(.813,.547,94),(.818,.57,88),
    (.853,.574,84),(.878,.586,79),(.892,.607,74),(.895,.631,68),
    (.888,.658,62),(.867,.681,56),(.845,.69,52),(.817,.688,48),
    (.795,.675,44),(.780,.652,40),(.768,.608,36),
    (.739,.506,31),(.681,.328,24),(.634,.216,18),
    (.594,.159,13),(.536,.135,9),(.494,.130,5),(.001,.130,0),
]
verts, faces = [], []
steps = 96
for rad, h, _ in profile:
    for n in range(steps):
        a = n*2*pi/steps
        verts.append((rad*sin(a),rad*cos(a),h))
for j in range(len(profile)-1):
    for i in range(steps):
        a, b = j*steps+i, j*steps+(i+1)%steps
        faces.append((a,a+steps,b+steps,b))
faces.append(tuple(range(steps)))
faces.append(tuple(range(len(verts)-1,len(verts)-steps-1,-1)))
data = bpy.data.meshes.new('Basin • rolled rim + ice runner')
data.from_pydata(verts, [], faces)
data.update()
assert not data.validate()
obj = bpy.data.objects.new('Snow Rush • basin 01', data)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active = obj
obj.select_set(True)
obj['Rim, m']=.895
uv = data.uv_layers.new(name='Livery')
for name, rgb in [('Marigold',(1,.55,.002)),('Aqua',(0,.78,1)),('Navy',(.001,.018,.07)),('Interior',(.91,.28,.002))]:
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    mat.diffuse_color=(*rgb,1)
    bs=mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*rgb,1)
    bs.inputs['Roughness'].default_value=.27
    bs.inputs['Coat Weight'].default_value=.33
    data.materials.append(mat)
for f in data.polygons:
    f.use_smooth=True
    j, n = divmod(f.index,steps)
    if j>=len(profile)-1:
        continue
    v=(profile[j][2]+profile[j+1][2])*.5
    k=(n+.5-.062*(166-v))%24
    f.material_index = (1 if 101<v<114 else 2 if (121<v<192 and (2<k<4 or 5<k<7)) or v>235 else 3 if v<30 else 0)
    for li in f.loop_indices:
        vid=data.loops[li].vertex_index
        y,x=divmod(vid,steps)
        if n==steps-1 and x==0: x=steps
        uv.data[li].uv=(x/steps,1-profile[y][2]/256)
# Export the evaluated section in mm. Restore the surface at either LOD.
mesh = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
section=[[round(v.co.y*1000),round(v.co.z*1000),profile[i][2]]
         for i,v in enumerate(list(mesh.vertices)[::steps])]
assert len(section)==len(profile) and max(row[0] for row in section)==895
root=Path(__file__).resolve().parent.parent
(root/'src/basin.json').write_text(json.dumps(section,separators=(',',':'))+'\n')
if '--' in sys.argv:
    filename=sys.argv[sys.argv.index('--')+1]
    bpy.context.preferences.filepaths.save_version=0
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_distance=3.4
            area.spaces.active.shading.color_type='MATERIAL'
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(filename).resolve()))
print('Snow Rush • basin • rings',len(section),'faces',len(faces))
