#!/usr/bin/env python3
"""Pack STL parts into one 3MF as a single object with one part per colour.

Usage: make-3mf.py OUT.3mf NAME=FILE.stl=#RRGGBB [...]

Slicers such as Bambu Studio, OrcaSlicer and PrusaSlicer load the object as one model
with several parts, so each part can get its own filament (AMS slot). Standard library
only; reads the ASCII STL that OpenSCAD writes.
"""
import sys
import zipfile
from xml.sax.saxutils import escape

CONTENT_TYPES = """<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
 <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
 <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>
</Types>
"""

RELS = """<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
 <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>
</Relationships>
"""


def read_ascii_stl(path):
    """Return (vertices, triangles) with shared vertices merged."""
    index, vertices, triangles, face = {}, [], [], []
    with open(path, encoding="ascii") as f:
        for line in f:
            words = line.split()
            if words and words[0] == "vertex":
                key = tuple(words[1:4])
                if key not in index:
                    index[key] = len(vertices)
                    vertices.append(key)
                face.append(index[key])
                if len(face) == 3:
                    if len(set(face)) == 3:
                        triangles.append(face)
                    face = []
    if not triangles:
        sys.exit(f"{path}: no triangles (is it an ASCII STL?)")
    return vertices, triangles


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    out, specs = sys.argv[1], sys.argv[2:]
    parts = [spec.split("=") for spec in specs]

    materials = "".join(
        f'  <base name="{escape(name)}" displaycolor="{colour}FF"/>\n' for name, _, colour in parts
    )
    objects, components = [], []
    for i, (name, path, _) in enumerate(parts):
        vertices, triangles = read_ascii_stl(path)
        vs = "".join(f'     <vertex x="{x}" y="{y}" z="{z}"/>\n' for x, y, z in vertices)
        ts = "".join(f'     <triangle v1="{a}" v2="{b}" v3="{c}"/>\n' for a, b, c in triangles)
        object_id = i + 2
        objects.append(
            f'  <object id="{object_id}" name="{escape(name)}" type="model" pid="1" pindex="{i}">\n'
            f"   <mesh>\n    <vertices>\n{vs}    </vertices>\n"
            f"    <triangles>\n{ts}    </triangles>\n   </mesh>\n  </object>\n"
        )
        components.append(f'    <component objectid="{object_id}"/>\n')
    assembly_id = len(parts) + 2

    model = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<model unit="millimeter" xml:lang="en-US" '
        'xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">\n'
        ' <metadata name="Title">Boardcraft logo</metadata>\n'
        " <resources>\n"
        f'  <basematerials id="1">\n{materials}  </basematerials>\n'
        + "".join(objects)
        + f'  <object id="{assembly_id}" name="Boardcraft logo" type="model">\n'
        f'   <components>\n{"".join(components)}   </components>\n  </object>\n'
        " </resources>\n"
        f' <build>\n  <item objectid="{assembly_id}"/>\n </build>\n'
        "</model>\n"
    )

    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", CONTENT_TYPES)
        z.writestr("_rels/.rels", RELS)
        z.writestr("3D/3dmodel.model", model)


if __name__ == "__main__":
    main()
