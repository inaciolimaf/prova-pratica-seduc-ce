import re,json,sys
d=sys.argv[1]
t18=json.load(open(d+'/temas2018.json')); p26=json.load(open(d+'/prog2026.json'))
def topics(s):
    s=re.sub(r"\s*\d*\s*DIÁRIO OFICIAL DO ESTADO \| SÉRIE 3 \| ANO XVIII Nº150 \| FORTALEZA, 14 DE AGOSTO DE 2026\s*"," ",s)
    s=re.sub(r" \d{2} (?=\d{1,2}\.? [A-ZÁÉÍÓÚ])"," ",s)
    out=[];exp=1;pos=0;starts=[]
    for m in re.finditer(r'(?:(?<=^)|(?<=[\.;:)] ))(\d{1,2})\.?\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ])',s):
        if int(m.group(1))==exp: starts.append(m.start()); exp+=1
    starts.append(len(s))
    for a,b in zip(starts,starts[1:]):
        x=re.sub(r'^\d{1,2}\.?\s+','',s[a:b]).strip()
        if x: out.append(x[:1500])
    return out
key={'ARTE-EDUCAÇÃO':'Arte-Educação','BIOLOGIA':'Biologia','EDUCAÇÃO FÍSICA':'Educação Física','FILOSOFIA':'Filosofia','FÍSICA':'Física','GEOGRAFIA':'Geografia','HISTÓRIA':'História','LÍNGUA ESPANHOLA':'Língua Espanhola','LÍNGUA INGLESA':'Língua Inglesa','LÍNGUA PORTUGUESA':'Língua Portuguesa','MATEMÁTICA':'Matemática','QUÍMICA':'Química','SOCIOLOGIA':'Sociologia'}
data={}
for k,v in p26.items():
    data[k]={'t2018':[],'p2026':topics(v)}
for k,v in t18.items():
    if k in key: data[key[k]]['t2018']=v
for k,v in data.items(): print(k,len(v['t2018']),len(v['p2026']), v['p2026'][-1][:80])
json.dump(data,open(d+'/data.json','w'),ensure_ascii=False,separators=(',',':'))
