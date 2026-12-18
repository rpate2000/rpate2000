"""Run a scenario from the command line. Only the standard library is needed."""
import json,argparse
from pathlib import Path
data=json.loads(Path(__file__).with_name('summary.json').read_text())
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--channel',choices=data,default='All')
parser.add_argument('--limit',type=int,choices=range(0,501,25),default=200)
parser.add_argument('--score',type=int,choices=range(40,101,5),default=65)
def report(channel,score,limit):
    item=data[channel]
    def scenario(score,limit):
        reviews,hits,value=[sum(x[i] for x in item['rows'] if x[0]<=limit and x[1]>=score) for i in (2,3,4)]
        return [reviews,hits,reviews-hits,item['d']-hits,value]
    def display(score,limit):
        reviews,hits,false,missed,value=scenario(score,limit)
        precision=f'{hits/reviews:.1%}' if reviews else '—'
        return [score,limit,reviews,hits,false,missed,value,precision,f"{hits/item['d']:.1%}"]
    print(f"Quick facts · {channel} · {item['n']:,} synthetic submissions · {item['d']:,} duplicates · 120 days")
    fmt='{:<12}'+'{:>15}'*9
    print(fmt.format('Policy','Cutoff','Daily cap','Reviews','Caught','False flags','Missed','INR caught','Precision','Recall'))
    print(fmt.format('Baseline',*display(75,200)))
    print(fmt.format('Current',*display(score,limit)))
    delta=[x-y for x,y in zip(scenario(score,limit),scenario(75,200))]
    print('What changed')
    print(fmt.format('Change','','',*[f'{v:+,}' for v in delta],'','') if any(delta) else 'No change in outcomes.')
    if not limit: print('No review capacity. Precision is undefined.')
    print('Cutoff comparison at the selected daily limit')
    for cutoff in range(40,101,5): print(fmt.format(channel,*display(cutoff,limit)))

if __name__=='__main__':
    args=parser.parse_args()
    report(args.channel,args.score,args.limit)
