"""Cross-check every dashboard scenario against independently sorted facts."""
import duckdb,json
from pathlib import Path
db=duckdb.connect('audit.duckdb',read_only=True)
data=json.loads(Path('summary.json').read_text())
for scope,item in data.items():
    facts=db.execute("""select day_id,reference_points+25*amount_match::int+
        15*order_match::int+10*(lag_days<8)::int s,rupees,id,duplicate
        from intake where (?='All' or channel=?) and s>=40
        order by day_id,s desc,rupees desc,id""",[scope,scope]).fetchall()
    from itertools import groupby
    daily=[list(group)[:500] for _,group in groupby(facts,key=lambda x:x[0])]
    for cut in range(40,101,5):
        total=[0,0,0]
        for cap in range(0,501,25):
            for group in daily:
                for day,s,value,key,flag in group[max(0,cap-25):cap]:
                    if s>=cut:
                        total[0]+=1
                        total[1]+=flag
                        total[2]+=flag*value
            assert total==[sum(x[i] for x in item['rows'] if x[0]<=cap and x[1]>=cut) for i in (2,3,4)],(scope,cut,cap)
    print(scope,'273 scenarios verified')
