from pathlib import Path
import csv, json
def rows(name):
    with Path('audit',name+'.csv').open(encoding='utf-8-sig') as f:
        return list(csv.reader(f))[1:]
examples={'models':rows('models'),'commands':rows('commands')}
for key,f in [('contact','abaqus_link/contact/reference.csv'),('penalty','audit/contact.csv'),('direct','audit/direct.csv')]:
    examples[key]=Path(f).read_text(encoding='utf8')
Path('offline-data.js').write_text('const Offline='+json.dumps(examples,ensure_ascii=True)+';\n',encoding='utf8')
from markdown_it import MarkdownIt
md=MarkdownIt('commonmark').enable('table')
chapters=[('tests','Test plan','TEST_PLAN'),('samples','Samples &amp; skin','SAMPLES'),('volume','Closed compression &amp; volume','VOLUME'),('math','Abaqus &amp; methods','METHOD'),('history','Mullins &amp; time','HISTORY'),('metal','Metal','METALS'),('link','CLD &amp; shape','LINK'),('audit','Feature audit','AUDIT')]
html="""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Rubber Calib · Experiment and calibration guide</title>
<script src="ui.js"></script><script defer src="ja.js"></script><script defer src="shell.js"></script>
<link rel="stylesheet" href="style.css"><link rel="stylesheet" href="interface.css"><link rel="stylesheet" href="guide.css"><link rel="stylesheet" href="weatherstrip.css"><script defer src="force-range.js"></script></head><body>
<header id="top"></header>
<main><div class="kicker">13 December 2026 &nbsp; / &nbsp; Autograph 500 N &amp; 5 kN + Abaqus 2024</div>
<h1>From test specimen to installed part</h1>
<nav id="chapters">"""
html+=''.join(f'<a href="#{tag}">{k+1:02} &nbsp;{name}</a>' for k,(tag,name,path) in enumerate(chapters))+'</nav>'
summaries=Path('guide-ja.md').read_text(encoding='utf8').strip().split('\n---\n')
assert len(summaries)==len(chapters)
for k,(tag,name,path) in enumerate(chapters):
    raw=Path(path+'.md').read_text(encoding='utf8')
    if tag=='audit':
        raw+='\n\n'+Path('VERIFICATION.md').read_text(encoding='utf8').replace('# Rubber Calib 0.8 verification','## Rubber Calib 0.8 verification')
    body=md.render(raw).replace('<table>','<div class="scroll"><table>').replace('</table>','</table></div>')
    diagrams=''.join(Path(f).read_text(encoding='utf8') for f in ('weatherstrip.html','fixtures.html')) if tag=='tests' else ''
    for target,_,stem in chapters:
        body=body.replace('href="'+stem+'.md"','href="#'+target+'"')
    html+=f'''<article class="chapter" id="{tag}"><a class="toplink" href="#top">↑ Index</a><div class="kicker">{k+1:02} / {name}</div>
<div class="guideJA" lang="ja" data-raw>{md.render(summaries[k])}</div>{diagrams}
<button type="button" class="guideJA outline" lang="ja" aria-controls="original-{tag}" aria-expanded="false" data-raw>英語の全文を表示</button>
<div class="guideText" id="original-{tag}" lang="en">{body}</div></article>'''
Path('guide.html').write_text(html+'</main></body></html>',encoding='utf8')
