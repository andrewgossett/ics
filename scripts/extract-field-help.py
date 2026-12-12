"""Extract spatially ordered instruction blocks from the local FEMA source PDFs."""
import json,re
from pathlib import Path
import pdfplumber
out={}
for path in Path('public/fema-forms').glob('*.pdf'):
    sections=[]
    with pdfplumber.open(path) as doc:
        for page_no,page in enumerate(doc.pages):
            text=page.extract_text() or ''
            if not all(s in text for s in ['Block Title','Instructions','Number']): continue
            lines=text.splitlines()
            start=next((i for i,line in enumerate(lines) if 'Block Title' in line),None)
            body='\n'.join(lines[start+1:])
            for match in re.finditer(r'(?:^|\n)\s*(\d{1,2})\s+([\s\S]*?)(?=\n\s*\d{1,2}\s+[A-Z]|\Z)',body):
                sections.append({'number':match[1],'text':re.sub(r'\s+',' ',match[2]).strip(),'page':page_no})
    if sections:out[path.stem]=sections
Path('src/fema-help-data.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print('Extracted instruction blocks for',len(out),'forms')
