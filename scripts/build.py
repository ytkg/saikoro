"""Build the small, dependency-free station guide."""
import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
STATIONS = json.loads((ROOT / "data/stations.json").read_text())
esc = html.escape

assert [s["id"] for s in STATIONS] == [f"ss{i:02d}" for i in range(1, 30)]
assert all(len(s["pubs"]) == 6 for s in STATIONS)
assert all(len({p["name"] for p in s["pubs"]}) == 6 for s in STATIONS)

def page(title, body, prefix="", script=False):
    return f"""<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#124f47">
<title>{esc(title)}</title>
<meta name="description" content="西武新宿線の全29駅、各駅6軒の飲み屋をサイコロで巡る途中下車の旅。">
<link rel="stylesheet" href="{prefix}style.css">
</head>
<body>
<header class="site-header"><div class="wrap"><a href="{prefix}index.html" class="brand"><span class="brand-die" aria-hidden="true">⚄</span> サイコロ途中下車の旅</a><span class="line-label">西武新宿線</span></div></header>
<main class="wrap">{body}</main>
<footer class="site-footer wrap">掲載情報の確認日：2027年1月1日。営業日・料金は訪問前に確認してください。</footer>
{'<script src="' + prefix + 'dice.js" defer></script>' if script else ''}
</body>
</html>
"""

links = []
for i, s in enumerate(STATIONS, 1):
    links.append(f'<li><a class="station" href="stations/{s["id"]}/"><span class="station-code">SS <strong>{i:02d}</strong></span><span class="station-name">{esc(s["name"])}<small>駅</small></span><span class="chevron" aria-hidden="true">›</span></a></li>')
home = f"""<section class="hero"><p class="eyebrow">SEIBU SHINJUKU LINE</p><h1>サイコロ途中下車の旅</h1><p>降りた駅で、サイコロを振ってお店を決めよう。</p><div class="stats"><span><b>29</b>駅</span><span><b>174</b>軒</span></div></section>
<section aria-labelledby="station-list"><div class="section-head"><h2 id="station-list">駅一覧</h2><span>西武新宿 → 本川越</span></div><ol class="stations">{''.join(links)}</ol></section>"""
DOCS.mkdir(exist_ok=True)
(DOCS / "index.html").write_text(page("西武新宿線｜サイコロ途中下車の旅", home))

for i, s in enumerate(STATIONS):
    prefix = "../../"
    photo = s["photo"]
    station = esc(s["name"])
    cards = "".join(f'<li id="shop-{j}" class="shop"><span class="die" aria-label="サイコロの目 {j}">{j}</span><div><h3>{esc(p["name"])}</h3><p>{esc(p["detail"])}</p></div></li>' for j,p in enumerate(s["pubs"],1))
    prev = f'<a href="../{STATIONS[i-1]["id"]}/">‹ {esc(STATIONS[i-1]["name"])}駅</a>' if i else '<span></span>'
    next_ = f'<a href="../{STATIONS[i+1]["id"]}/">{esc(STATIONS[i+1]["name"])}駅 ›</a>' if i+1<len(STATIONS) else '<span></span>'
    body = f"""<nav class="breadcrumb"><a href="../../">‹ 駅一覧</a></nav>
<div class="detail-heading"><span class="station-code">SS <strong>{i+1:02d}</strong></span><h1>{station}駅</h1></div>
<figure class="photo"><img src="../../images/{s['id']}.jpg" alt="{station}駅の駅舎・街並み" decoding="async"><figcaption>写真：{esc(photo['author'])} / <a href="{esc(photo['licenseUrl'])}">{esc(photo['license'])}</a> · <a href="{esc(photo['source'])}">原典</a>（縮小・撮影時の外観）</figcaption></figure>
<section aria-labelledby="pub-title"><div class="section-head shop-head"><h2 id="pub-title">サイコロで選ぶ飲み屋</h2><button id="roll" type="button">⚄ サイコロを振る</button></div><p id="result" class="result" aria-live="polite" hidden></p>
<ol class="shops">{cards}</ol><p class="small-note">夜の予算は掲載目安です。一杯・一品の会計とは異なります。距離は掲載値です。</p></section>
<nav class="adjacent" aria-label="前後の駅">{prev}{next_}</nav>"""
    directory = DOCS / "stations" / s["id"]
    directory.mkdir(parents=True, exist_ok=True)
    (directory / "index.html").write_text(page(f"{s['name']}駅｜サイコロ途中下車の旅", body, prefix, True))

print(f"{len(STATIONS)} stations, {sum(len(s['pubs']) for s in STATIONS)} pubs")
