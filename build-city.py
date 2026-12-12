"""Render a dated snapshot of the public GitHub contribution calendar, not a live feed."""
import argparse,csv,datetime as dt,html,json,math,re
from html.parser import HTMLParser
from pathlib import Path
ROOT=Path(__file__).parent
class Profile(HTMLParser):
    def __init__(self):
        super().__init__();self.days={};self.tooltip={};self.id=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='td' and 'data-date' in a and a.get('id','').startswith('contribution-day-component-'):
            self.days[a['id']]=a['data-date']
        if tag=='tool-tip' and a.get('for','').startswith('contribution-day-component-'):
            self.id=a['for'];self.tooltip[self.id]=''
    def handle_endtag(self,tag):
        if tag=='tool-tip':self.id=None
    def handle_data(self,data):
        if self.id:self.tooltip[self.id]+=data
def read(source):
    p=Profile();p.feed(source);out=[]
    for key,date in p.days.items():
        raw=p.tooltip[key].strip(); m=re.match(r'(No|[\d,]+) contributions? on ',raw)
        if not m:raise ValueError(f'Unknown label for {date!r}. Refusing to guess counts.')
        n=0 if m[1]=='No' else int(m[1].replace(',',''))
        out.append((date,n))
    out.sort()
    ds=[dt.date.fromisoformat(day) for day,_ in out]
    assert 350<=len(ds)<=380 and all((b-a).days==1 for a,b in zip(ds,ds[1:]))
    m=re.search(r'id="js-contribution-activity-description"[^>]*>\s*([\d,]+)\s+contributions?\b',source)
    assert m and int(m[1].replace(',',''))==sum(n for _,n in out), 'Daily counts do not reconcile to GitHub total.'
    return out
def render(data):
    start=dt.date.fromisoformat(data[0][0])
    saturday_offset=(start.weekday()+1)%7
    total=sum(k for _,k in data);active=sum(k>0 for _,k in data)
    def pt(w,j,z=0):return 119+17.4*w-12.4*j,144+2.82*w+11.4*j-z
    def path(coords):return ' '.join(f'{x:.2f},{y:.2f}' for x,y in coords)
    def tile(w,j,sw,sj,z=0):
        return [pt(w,j,z),pt(w+sw,j,z),pt(w+sw,j+sj,z),pt(w,j+sj,z)]
    def poly(coords,color,attrs=''):
        return f'<polygon points="{path(coords)}" fill="{color}" {attrs}/>'
    weeks=(len(data)+saturday_offset+6)//7
    outline=tile(-.32,-.26,weeks+.55,7.56)
    grid=[];month=[];towers=[]
    for i,(day,n) in enumerate(data):
        w,j=divmod(i+saturday_offset,7);c=dt.date.fromisoformat(day)
        color='#292751' if w%2==0 else '#28264f'
        grid.append(poly(tile(w+.025,j+.045,.925,.9),color,'stroke="#564c77" stroke-width=".42"'))
        if c.day<=7 and j==0:
            x,y=pt(w+.15,-.52)
            month.append(f'<text x="{x:.1f}" y="{y:.1f}" class="month">{c:%b}</text>')
        if not n:continue
        cols=min(5,max(1,math.ceil(math.sqrt(n))))
        rows=min(4,math.ceil(n/cols));maxfloor=cols*rows
        for k in range(n):
            local=k%maxfloor;level=k//maxfloor;r,s=divmod(local,cols)
            ws=.88/cols;js=.84/rows
            u=w+.08+(s+.08)*ws;v=j+.08+(r+.08)*js
            height=14+3*((k+(i%5))%6)+min(9,n)*1.8
            base=level*24
            corners=tile(u,v,ws*.78,js*.80,base);roof=tile(u,v,ws*.78,js*.80,base+height)
            hues=[('#fbd7fc','#9c66ba','#634286'),('#bdf7f7','#5eadbd','#3d7094'),('#ffdf9f','#bc7957','#88485c')]
            light,east,south=hues[(k+w)%3]
            label=f'{day} · contribution {k+1} of {n}'
            group=f'<g class="unit" data-day="{day}" data-unit="{k+1}" role="img" aria-label="{label}"><title>{label}</title>'
            group+=poly([corners[1],corners[2],roof[2],roof[1]],east)
            group+=poly([corners[2],corners[3],roof[3],roof[2]],south)
            group+=poly(roof,light,'stroke="#f7e6ff" stroke-width=".45"')+'</g>'
            towers.append((w+j*.47+r*.02+s*.01+level*.03,group))
    district=[]
    for i,(day,n) in enumerate([(s,c) for s,c in data if c][-3:]):
        x=38+355*i; y=465
        district.append(f'<g><rect x="{x}" y="{y-26}" width="340" height="119" rx="6" fill="#252144" stroke="#665784"/>')
        district.append(f'<text x="{x+13}" y="{y-10}" fill="#e4cff8" font-family="monospace" font-size="12">{day} · {n} BUILDING'+('S' if n!=1 else '')+'</text>')
        cols=n if n<=10 else min(10,math.ceil(n/2))
        rows=math.ceil(n/cols)
        show=min(n,40)
        for k in range(show):
            rr,ss=divmod(k,cols);px=x+17+ss*29;py=y+26+rr*(27 if rows<=2 else 18)
            hh=10+(k*7+i*4)%15
            light,east,south=hues[(k+i)%3]
            district.append(poly([(px,py-hh),(px+14,py-hh+4),(px+21,py-hh-1),(px+7,py-hh-5)],light))
            district.append(poly([(px,py-hh),(px+14,py-hh+4),(px+14,py+4),(px,py)],south))
            district.append(poly([(px+14,py-hh+4),(px+21,py-hh-1),(px+21,py-1),(px+14,py+4)],east))
        if n>40:
            district.append(f'<text x="{x+15}" y="{y+84}" fill="#f4d6ff" font-family="monospace" font-size="11">+{n-40} more counted in the calendar</text>')
        district.append('</g>')
    first,last=data[0][0],data[-1][0]
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1130 611" width="1130" height="611" role="img" aria-labelledby="title desc">
<title id="title">Contribution City · {total} GitHub contributions</title>
<desc id="desc">{total} isometric buildings across {active} active days. One building represents each contribution shown on the public GitHub calendar from {first} through {last}.</desc>
<defs><linearGradient id="dusk" x2="100%" y2="100%"><stop stop-color="#171832"/><stop offset="1" stop-color="#30264a"/></linearGradient><radialGradient id="haze"><stop stop-color="#cf7c9f" stop-opacity=".27"/><stop offset="1" stop-color="#221d48" stop-opacity="0"/></radialGradient>
<style>.month{{fill:#d3c2ee;font:10px monospace;letter-spacing:.04em}} .unit:hover polygon{{stroke:#fff;stroke-width:1.2}} .star{{animation:dusk 4s ease-out 1}}@keyframes dusk{{0%,100%{{opacity:.55}}50%{{opacity:1}}}}@media(prefers-reduced-motion:reduce){{.star{{animation:none}}}}</style></defs>
<rect width="1130" height="611" rx="16" fill="url(#dusk)"/><ellipse cx="968" cy="192" rx="250" ry="167" fill="url(#haze)"/>
<path d="M24 30v-8h9m1067 0h8v8m0 558v8h-8m-1067 0h-9v-8" fill="none" stroke="#8f7caf"/>
<text x="37" y="46" fill="#dabff0" font-family="monospace" font-size="13" letter-spacing="2.8">RPATE2000 / CONTRIBUTION CALENDAR</text>
<text x="35" y="101" fill="#fff0ff" font-family="Georgia,serif" font-size="52">Contribution City</text>
<text x="38" y="128" fill="#d8c6f1" font-family="monospace" font-size="13">One building for every reported contribution.</text>
<g class="star" fill="#fee0ff" opacity=".55"><circle cx="826" cy="80" r="1.9"/><circle cx="918" cy="103" r="2"/><circle cx="1030" cy="57" r="1.5"/><circle cx="1059" cy="184" r="2"/></g>
<g>{poly([(x,y+7) for x,y in outline],'#151329')}{poly(outline,'#201e3f','stroke="#9476af" stroke-width="1"')}{''.join(grid)}{''.join(month)}{''.join(x[1] for x in sorted(towers,key=lambda item:item[0]))}</g>
<text x="38" y="430" fill="#d9c3ef" font-family="monospace" font-size="13" letter-spacing="1.5">STREET LEVEL / MAGNIFIED RECENT ACTIVE DATES</text>
{"".join(district)}
<path d="M37 571H1092" stroke="#9b80ba" stroke-opacity=".55"/>
<g font-family="monospace"><text x="37" y="592" fill="#fbe4ff" font-size="16">{total} BUILDINGS / {active} ACTIVE DAYS</text>
<text x="1092" y="592" text-anchor="end" fill="#d9c3ef" font-size="13">{first} → {last} · PUBLIC CALENDAR SNAPSHOT</text></g></svg>'''
def main():
    cli=argparse.ArgumentParser();cli.add_argument('html_snapshot',type=Path);args=cli.parse_args()
    data=read(args.html_snapshot.read_text())
    (ROOT/'contribution-city.svg').write_text(render(data))
    with (ROOT/'contribution-days.csv').open('w',newline='') as f:
        w=csv.writer(f,lineterminator='\n');w.writerow(['date','displayed_contributions']);w.writerows(data)
    print('days',len(data),'buildings',sum(k for _,k in data),'active',sum(k>0 for _,k in data),data[0][0],data[-1][0])
if __name__=='__main__':main()
