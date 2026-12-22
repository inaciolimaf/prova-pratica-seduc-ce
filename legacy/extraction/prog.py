import re,json,sys
d=sys.argv[1]; t=open(d+'/e2026.txt').read()
parts=re.split(r'Conhecimentos Específicos \(P2\) – Professor d[eao] ',t)
out={}
for p in parts[1:]:
    name,rest=p.split('\n',1)
    rest=re.split(r'ANEXO IV|DIÁRIO OFICIAL DO ESTADO',rest)[0] if 'Sociologia' in name else rest
    rest=re.sub(r'\n\d+\s+DIÁRIO OFICIAL.*?\n','\n',rest)
    out[name.strip()]=re.sub(r'\s+',' ',rest).strip()
out['Sociologia']=out['Sociologia'][:4000]
json.dump(out,open(d+'/prog2026.json','w'),ensure_ascii=False,indent=1)
for k,v in out.items(): print(k,len(v),v[:120])
