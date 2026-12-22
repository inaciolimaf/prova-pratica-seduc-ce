import json,pathlib,sys
p=pathlib.Path(sys.argv[1])
data=json.loads((p.parent/'data'/'themes-and-syllabus.json').read_text())
stats=[("Arte-Educação",101,5.9,22.0),("Biologia",383,2.6,20.55),("Educação Física",165,1.2,22.4),("Filosofia",205,1.5,22.7),("Física",364,3.0,21.62),("Geografia",393,7.4,22.25),("História",453,7.7,21.25),("Língua Espanhola",136,0.7,23.62),("Língua Inglesa",133,14.3,20.6),("Língua Portuguesa",461,6.5,21.75),("Matemática",671,6.3,20.15),("Química",300,3.3,20.16),("Sociologia",201,3.5,21.6)]
st=[dict(d=a,n=b,elim=c,mediana=e) for a,b,c,e in stats]
j=lambda o: json.dumps(o,ensure_ascii=False).replace('<','\\u003c')
html=(p/'src/template.html').read_text().replace('__DATA__',j(data)).replace('__STATS__',j(st))
(p/'ensaio-prova-pratica.html').write_text(html)
print(len(html))
