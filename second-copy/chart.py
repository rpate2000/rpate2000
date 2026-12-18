"""Optional static decision exhibit for the README."""
import matplotlib.pyplot as plt
import json
from pathlib import Path
item=json.loads(Path('summary.json').read_text())['All']
fig, ax=plt.subplots(figsize=(10,5.4))
fig.subplots_adjust(left=.10,right=.95,bottom=.18,top=.74)
fig.patch.set_facecolor('#f7f5ed')
ax.set_facecolor('#f7f5ed')
fig.text(.067,.88,'How review volume affects duplicate detection',fontsize=20,weight='bold',color='#193b37')
fig.text(.067,.805,'200 reviews per day   /   120 simulated days   /   All channels   /   Labels show minimum score',fontsize=11)
points=[]
for cut in (90,85,80,75,70,65,60,55,50):
    n,d=[sum(x[i] for x in item['rows'] if x[0]<=200 and x[1]>=cut) for i in [2,3]]
    points.append((n-d,100*d/item['d']))
    x,y=points[-1]
    ax.annotate(str(cut),(x,y),xytext=((-24,0) if cut>70 else (6,-15) if cut==60 else (-9,10)),textcoords='offset points',weight='bold',color='#98401d' if cut==65 else '#193b37')
ax.plot(*zip(*points),'o-',lw=2,color='#196859')
ax.scatter(*points[5],s=110,color='#ba4d19',zorder=3)
ax.text(2350,60,'65 → 60 points',weight='bold',fontsize=14,color='#98401d')
ax.text(2350,54,'24 more catches for 255 more false flags',fontsize=11)
ax.set(xlim=(-350,7150),ylim=(38,97),xlabel='Legitimate submissions flagged for review',ylabel='Duplicates caught (%)')
ax.xaxis.labelpad=10
ax.grid(axis='y',color='#d7d8ce')
ax.set_axisbelow(True)
ax.spines[:].set_visible(False)
ax.tick_params(length=0)
fig.savefig('comparison.png',dpi=135)
