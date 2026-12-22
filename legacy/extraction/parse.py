import re,json,sys,statistics as st
d=sys.argv[1]
t=open(d+'/temas2018.txt').read()
t=re.sub(r'Nota: De acordo.*?2\.26 do Edital”\.','',t,flags=re.S)
t=re.sub(r'• O original.*?Página \d+ de \d+','',t,flags=re.S)
out={}
for blk in re.split(r'Temas para a Prova Prática \(Aula\)\s*',t)[1:]:
    m=re.match(r'CÓDIGO (\d+) - (.+)',blk); name=m.group(2).strip()
    body=blk[m.end():]
    items=re.split(r'\n\s*(?:10|[1-9])\.\s',('\n'+body))
    items=[re.sub(r'\s+',' ',i).strip() for i in items if i.strip()]
    out[name]=items[:10]
json.dump(out,open(d+'/temas2018.json','w'),ensure_ascii=False,indent=1)
for k,v in out.items(): print(k,len(v))
r=open(d+'/c161.txt').read()
rows=re.findall(r'\d+ - ([A-Za-z\- ]+?)\s{2,}(?:---|PcD)\s+([\d,]+)\s+([\d,]+)\s+([\d,]+)\s+(Atingiu|Eliminado \d)',r)
f=lambda x:float(x.replace(',','.'))
by={}
for disc,p,e,tot,s in rows: by.setdefault(disc.strip(),[]).append((f(p),f(e),f(tot),s))
allr=[x for v in by.values() for x in v]
def summ(v):
    tots=[x[2] for x in v]; el=sum(1 for x in v if x[3]!='Atingiu')
    return dict(n=len(v),elim=el,elim_pct=round(100*el/len(v),1),media=round(st.mean(tots),2),mediana=round(st.median(tots),2),ped=round(st.mean(x[0] for x in v),2),esp=round(st.mean(x[1] for x in v),2),max=max(tots))
print('TOTAL',summ(allr))
from collections import Counter; print(Counter(x[3] for x in allr))
for k,v in sorted(by.items()): print(k,summ(v))
