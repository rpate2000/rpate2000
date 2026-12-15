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
    visible=[(heading,color,group) for heading,color,group in visible if group]
    nrows=sum(len(group) for _,_,group in visible)
    footer=143+46*nrows+42*len(visible)
    height=footer+95
    alt=(f'{total} public projects and {pairs} documented project-skill pairs. '
         'Project coverage divides the per-skill project count by all projects. '
         'Skill share divides that count by all project-skill pairs. Neither measures proficiency. '
         + '; '.join(f'{label}: {c[k]} of {total} projects ({c[k]/total:.1%} coverage); '
                     f'{c[k]} of {pairs} pairs ({c[k]/pairs:.1%} skill share)'
                     for _,_,group in visible for k,label in group))
    out=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 {height}" role="img" aria-labelledby="heading reading"><title id="heading">Skills in Projects</title><desc id="reading">{escape(alt)}</desc>',
        f'<rect x="1" y="1" width="518" height="{height-2}" rx="18" fill="#101b2a" stroke="#304759" stroke-width="2"/>',
        '<g font-family="system-ui,Segoe UI,sans-serif">']
    def txt(x,y,s,color='#eff5fa',size=17,weight=470,align='start'):
        out.append(f'<text x="{x}" y="{y}" fill="{color}" font-size="{size}" font-weight="{weight}" text-anchor="{align}">{escape(s)}</text>')
    txt(23,43,'Skills in Projects',size=32,weight=750)
    txt(24,73,f'{total} public projects  /  {pairs} skill pairs','#caddf0',20,600)
    txt(24,101,f'Evidence as of {asof}','#a6bed3',15)
    txt(402,130,'Coverage','#caddf0',16,670,'end')
    txt(495,130,'Skill share','#caddf0',16,670,'end')
    yy=143
    for title,color,group in visible:
        out.append(f'<rect x="18" y="{yy}" width="484" height="32" rx="8" fill="#213448"/>')
        txt(25,yy+22,title,color,14,800)
        yy+=42
        for key,label in group:
            txt(25,yy+11,label,size=17,weight=570)
            txt(402,yy+11,f'{c[key]/total:.0%}',size=18,weight=770,align='end')
            txt(495,yy+11,f'{c[key]/pairs:.1%}','#bed3e6',18,570,'end')
            out.append(f'<rect x="25" y="{yy+21}" width="282" height="5" rx="2.5" fill="#31465b"/>')
            out.append(f'<rect x="25" y="{yy+21}" width="{282*c[key]/total:.3f}" height="5" rx="2.5" fill="{color}"/>')
            yy+=46
    out.append(f'<path d="M24 {footer}h472" stroke="#425870"/>')
    txt(24,footer+25,f'Coverage: skill count ÷ {total} projects','#caddf0',15)
    txt(24,footer+49,f'Skill share: skill count ÷ {pairs} documented pairs','#caddf0',15)
    txt(24,footer+73,'Projects can count in several skills. Not proficiency ratings.','#a6bed3',14)
    return '\n'.join(out+['</g></svg>',''])
if __name__=='__main__':
    rendered=render()
    data=ROOT/'skills-in-projects.svg'
    if '--check' in sys.argv:
        if data.read_text(encoding='utf-8')!=rendered: raise SystemExit('SVG is stale')
    else:
        data.write_text(rendered, encoding='utf-8')
