# Fixed-weight copies of fonts/inter.woff2 for the PDF book (src/app/pdf.js). A browser can only put a variable font in a PDF as drawn
# shapes (Type 3), which viewers show unevenly at small sizes; a fixed weight goes in as real type.
# Usage: pip install fonttools brotli; python3 tools/print_fonts.py
import os
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(here, 'fonts', 'print')
os.makedirs(out, exist_ok=True)
# text at its small optical size; titles at the large one
for name, wght, opsz in (('400', 400, 14), ('500', 500, 14), ('600', 600, 14), ('700', 700, 14), ('display', 740, 32)):
    f = instancer.instantiateVariableFont(TTFont(os.path.join(here, 'fonts', 'inter.woff2')), {'wght': wght, 'opsz': opsz})
    for r in f['name'].names:
        if r.nameID in (4, 6):
            r.string = f'InterBook-{name}'
    f['OS/2'].usWeightClass = 700 if name == 'display' else wght
    f.flavor = 'woff2'
    path = os.path.join(out, f'inter-{name}.woff2')
    f.save(path)
    print(path, os.path.getsize(path), 'bytes')
