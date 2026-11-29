# Reads the spark documents and writes src/content/sparks.js, so no prompt is retyped. Run with: python3 -I scripts/make-sparks.py .
# The documents (src/Prompts) are the research team's and are kept out of the repository.
import sys, zipfile, re, json, os
import xml.etree.ElementTree as ET
W='{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
repo=sys.argv[1]; src=os.path.join(repo,'src/Prompts')
FILES=[('S04','S04_spark_prompts.docx'),('S14P1','S14_part1_spark_prompts.docx'),('S14P2','S14_part2_spark_prompts.docx'),('S14P4','S14_part4_spark_prompts.docx'),
       ('S29','S29_spark_prompts.docx'),('S32','S32_spark_prompts.docx'),('S35','S35_spark_prompts.docx'),('S40','S40_spark_prompts.docx')]
sets={}
def is_red(r):
    c=r.find(f'{W}rPr/{W}color'); v=(c.get(W+'val') if c is not None else '') or ''
    return bool(re.fullmatch(r'[0-9A-Fa-f]{6}', v)) and int(v[0:2],16)>150 and int(v[2:4],16)<100 and int(v[4:],16)<100
for key,name in FILES:
    root=ET.fromstring(zipfile.ZipFile(os.path.join(src,name)).read('word/document.xml'))
    numbering=ET.fromstring(zipfile.ZipFile(os.path.join(src,name)).read('word/numbering.xml'))
    absid={n.get(W+'numId'): n.find(W+'abstractNumId').get(W+'val') for n in numbering.findall(W+'num')}
    fmt={a.get(W+'abstractNumId'): a.find(W+'lvl').find(W+'numFmt').get(W+'val') for a in numbering.findall(W+'abstractNum')}
    prompts=[]
    for p in root.iter(W+'p'):
        # a run in red is the research team's own note: ignored
        text=''.join((t.text or '') for r in p.iter(W+'r') if not is_red(r) for t in r.findall(W+'t')).strip()
        num=p.find(f'{W}pPr/{W}numPr')
        if text and num is not None and fmt.get(absid.get(num.find(W+'numId').get(W+'val')))=='decimal':
            prompts.append(text)
    assert prompts, name
    sets[key]={'source': name, 'prompts': prompts}
    print(key, len(prompts), 'numbered prompts')
q=lambda s: json.dumps(s, ensure_ascii=False)
out=['// The spark prompts, generated from the documents in src/Prompts (do not retype them here: edit the document, then run',
     '// scripts/make-sparks.py again). As the research team asked (29 Nov 2026): only the sentences numbered 1 to n are used, the',
     '// number is the code recorded when a participant sees one, and the red notes and the group headings are ignored.',
     '// Numbers are only comparable within one SPARK_SET: bump it whenever a document is changed.',
     'export const SPARK_SET = "2026-11-29";','','export const SPARK_SETS = {']
for key,v in sets.items():
    out.append(f'  {key}: {{ source: {q(v["source"])}, prompts: [')
    for t in v['prompts']: out.append(f'    {q(t)},')
    out.append('  ] },')
out+=['};','',
'// every prompt of one place: { id, text }; the id is its number in the document',
'export const promptsOf = (key) => SPARK_SETS[key].prompts.map((text, i) => ({ id: i + 1, text }));','']
open(os.path.join(repo,'src/content/sparks.js'),'w').write('\n'.join(out))
print('total', sum(len(v['prompts']) for v in sets.values()))
