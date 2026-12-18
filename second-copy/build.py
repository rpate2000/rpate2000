from pathlib import Path
import duckdb, json
db=duckdb.connect('audit.duckdb')
db.execute("SET threads=1; SET memory_limit='1GB'; SELECT setseed(.181226)")
db.execute(Path('model.sql').read_text())
assert db.execute('select count(*),count(distinct id),min(day_id),max(day_id),min(rupees)>0 from intake').fetchone()==(6000000,6000000,1,120,True)
result={}
for scope,n,d,v in db.execute("""select coalesce(channel,'All'),count(*),sum(duplicate),sum(rupees) filter(duplicate) from intake group by grouping sets ((channel),())""").fetchall():
    # Compact histogram by position bucket and observed score.
    rows=db.execute("""select ((position-1)//25+1)*25 cap,score,count(*),sum(duplicate),sum(if(duplicate,rupees,0))
    from queue where scope=? and position<=500 group by 1,2 order by 1,2""",[scope]).fetchall()
    result[scope]=dict(n=n,d=d,v=v,rows=rows)
    assert sum(x[3] for x in rows)<=d
    print(scope,n,d,v)
allq=result['All']['rows']
for threshold in [40,60,75,90]:
    for cap in [100,200,300,500]:
        values=[sum(x[i] for x in allq if x[0]<=cap and x[1]>=threshold) for i in (2,3,4)]
        if cap==200 or threshold==60: print(threshold,cap,values)
        if cap==200 and threshold==60:
            assert tuple(values)==db.execute("""with ranked as (select * from scored where score>=60 qualify row_number() over(partition by day_id order by score desc,rupees desc,id)<=200)
            select count(*),count(*) filter(duplicate),sum(rupees) filter(duplicate) from ranked""").fetchone()
Path('summary.json').write_text(json.dumps(result,separators=(',',':')))
if Path('template.html').exists():
    Path('index.html').write_text(Path('template.html').read_text().replace('__DATA__',Path('summary.json').read_text()))
