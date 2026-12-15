"""Render evidence from a curated repo/skill manifest. No network or third-party packages."""
from pathlib import Path
from collections import Counter
from html import escape
import csv,re,sys
from datetime import date
ROOT=Path(__file__).resolve().parent
GROUPS=[
    ('METHODS AND TOOLS','#67d6bf',[
        ('py','Python / quantitative analysis'),('sql','SQL / SQLite'),('charts','Dashboard and visual analysis'),
        ('qa','Testing and QA'),('excel','Excel formula workbooks'),('jupyter','Jupyter notebooks'),('pipeline','Data pipelines'),('tableau','Tableau workbooks'),('pbi','Power BI semantic model')]),
    ('BUSINESS APPLICATIONS','#ffbc83',[
        ('capital','Capital markets and custody'),('payments','Payments and investigations'),
        ('controls','Reconciliation and controls'),('retail','Retail analytics'),
        ('workforce','Service and workforce analytics'),('kyc','KYC and onboarding')])]
KNOWN={k for _,_,labels in GROUPS for k,_ in labels}
def render():
    with (ROOT/'skills-evidence.tsv').open(encoding='utf-8',newline='') as f:
        stamp=f.readline().strip()
        if not stamp.startswith('# As of '):raise ValueError('Missing snapshot date')
        asof=date.fromisoformat(stamp[8:]).isoformat()
        table=csv.DictReader(f,delimiter='\t')
        if table.fieldnames!=['repository','skills']:raise ValueError("Invalid header")
        projects={}
        for row in table:
            n=row['repository']
            tags=row['skills'].split(',')
            if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]{0,99}',n) or n.lower()=='rpate2000' or n.lower() in projects:raise ValueError('Invalid or duplicate project: '+n)
            if any(x not in KNOWN for x in tags) or len(set(tags))!=len(tags):raise ValueError('Invalid tags: '+n)
            projects[n.lower()]=tags
    total=len(projects)
    if not total:raise ValueError("No projects")
    c=Counter(tag for tags in projects.values() for tag in tags)
    pairs=sum(c.values())
    visible=[(heading,color,[(k,label) for k,label in group if c[k]]) for heading,color,group in GROUPS]
    nrows=sum(len(group) for _,_,group in visible)
    footer=217+31*nrows
    height=footer+78
    alt=f'{total} projects and {pairs} skill mentions. '+'; '.join(f'{label}: {c[k]} of {total} projects ({c[k]/total:.1%}); {c[k]} of {pairs} skill mentions ({c[k]/pairs:.1%})' for _,_,group in visible for k,label in group)+'. Projects can appear under multiple skills.'
    out=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 {height}" role="img" aria-labelledby="heading reading"><title id="heading">Skills in Projects</title><desc id="reading">{escape(alt)}</desc>',
        f'<rect x="2" y="2" width="956" height="{height-4}" rx="22" fill="#111c2b" stroke="#2c4258" stroke-width="2"/>',
        '<g font-family="system-ui,Segoe UI,sans-serif">']
    def txt(x,y,s,color='#edf5ff',size=21,weight=450,align='start'):
        out.append(f'<text x="{x}" y="{y}" fill="{color}" font-size="{size}" font-weight="{weight}" text-anchor="{align}">{escape(s)}</text>')
    txt(34,56,'SKILLS IN PROJECTS',size=31,weight=800)
    txt(34,88,f'{total} public projects · evidence as of {asof}','#c2d5e9',22)
    txt(926,52,f'{total:02}', '#67d6bf',32,800,'end')
    txt(735,112,'PROJECT COVERAGE','#c2d5e9',14,750,'end')
    txt(925,112,'SKILL SHARE','#c2d5e9',14,750,'end')
    yy=130
    for title,color,group in visible:
        txt(34,yy,title,color,17,800)
        yy+=32
        for key,label in group:
            txt(34,yy,label,size=20,weight=530)
            out.append(f'<rect x="410" y="{yy-13}" width="215" height="10" rx="5" fill="#30445a"/>')
            if c[key]:out.append(f'<rect x="410" y="{yy-13}" width="{215*c[key]/total:.3f}" height="10" rx="5" fill="{color}"/>')
            txt(735,yy,f'{c[key]/total:.0%}  ·  {c[key]}/{total}',size=17,weight=750,align='end')
            txt(925,yy,f'{c[key]/pairs:.1%}  ·  {c[key]}/{pairs}',size=17,weight=750,align='end')
            yy+=31
        yy+=22
    out.append(f'<path d="M34 {footer}h892" stroke="#425870"/>')
    txt(34,footer+30,'Coverage = projects using the skill ÷ all projects. Skill share = mentions ÷ all skill mentions.','#c2d5e9',16)
    txt(34,footer+57,'Projects can use several skills. Skill shares sum to 100% before rounding. Not proficiency scores.','#c2d5e9',16)
    return '\n'.join(out+['</g></svg>',''])
if __name__=='__main__':
    rendered=render()
    data=ROOT/'skills-in-projects.svg'
    if '--check' in sys.argv:
        if data.read_text(encoding='utf-8')!=rendered: raise SystemExit('SVG is stale')
    else:
        data.write_text(rendered, encoding='utf-8')
