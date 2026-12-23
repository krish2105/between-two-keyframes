"""Turns the variable typeface into plain outlines at its six masters, so every point of every letter can be animated."""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
SRC, OUT = sys.argv[1:3]; CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,:;-+!?\'"/()&%'
M = [(w, g) for g in (100, 900) for w in (50, 100, 150)]
out = {c: dict(a=[], c=None) for c in CH}; kern = {}
def pairs(f, names):
    k = {}
    for lk in f['GPOS'].table.LookupList.Lookup:
        for st in lk.SubTable:
            if st.LookupType == 9: st = st.ExtSubTable
            if st.LookupType != 2: continue
            cov = st.Coverage.glyphs
            if st.Format == 1:
                for g, ps in zip(cov, st.PairSet):
                    for r in ps.PairValueRecord:
                        if g in names and r.SecondGlyph in names and r.Value1: k.setdefault((g, r.SecondGlyph), getattr(r.Value1, 'XAdvance', 0) or 0)
            else:
                for g in cov:
                    if g not in names: continue
                    rec = st.Class1Record[st.ClassDef1.classDefs.get(g, 0)].Class2Record
                    for h in names:
                        v = rec[st.ClassDef2.classDefs.get(h, 0)].Value1
                        if v and getattr(v, 'XAdvance', 0): k.setdefault((g, h), v.XAdvance)
    return k
for i, (w, g) in enumerate(M):
    f = instantiateVariableFont(TTFont(SRC), dict(wdth=w, wght=g), overlap=0); cm, gl = f.getBestCmap(), f['glyf']; name = {cm[ord(c)]: c for c in CH}
    for c in CH:
        n = cm[ord(c)]; out[c]['a'].append(f['hmtx'][n][0]); co, ends, flags = gl[n].getCoordinates(gl)
        if out[c]['c'] is None: out[c]['c'] = [[] for _ in ends]
        s = 0
        for q, e in enumerate(ends):
            pts = out[c]['c'][q]
            for j in range(s, e + 1):
                if i == 0: pts.append([flags[j] & 1])
                pts[j - s] += [co[j][0], co[j][1]]
            s = e + 1
    for (a, b), v in pairs(f, name).items(): kern.setdefault(name[a] + name[b], [0] * 6)[i] = v
open(OUT, 'w').write('export default ' + json.dumps(dict(upm=2000, cap=1350, xh=1186, glyphs=out, kern=kern), separators=(',', ':'))); print(len(out), 'letters', len(kern), 'pairs', kern.get('AT'), kern.get('AV'))
