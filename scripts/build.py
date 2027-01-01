"""Build the static station guide."""
import html
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
STATIONS = json.loads((ROOT / "data/stations.json").read_text())
esc = html.escape
physics_version = hashlib.sha256((DOCS / "dice-physics.js").read_bytes()).hexdigest()[:12]

assert [s["id"] for s in STATIONS] == [f"ss{i:02d}" for i in range(1, 30)]
assert all(len(s["pubs"]) == 6 for s in STATIONS)
assert all(len({p["name"] for p in s["pubs"]}) == 6 for s in STATIONS)

def page(title, body):
    return f"""<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#124f47">
<title>{esc(title)}</title>
<meta name="description" content="西武新宿線の全29駅、各駅6軒の飲み屋をサイコロで巡る途中下車の旅。">
<style>
{(DOCS / "style.css").read_text()}
</style>
</head>
<body>
<header class="site-header"><div class="wrap"><a href="index.html" class="brand"><span class="brand-die" aria-hidden="true">⚄</span> サイコロ途中下車の旅</a><span class="line-label" aria-label="西武新宿線">SS <span>西武新宿線</span></span></div></header>
<main class="wrap">{body}</main>
<footer class="site-footer wrap">掲載情報の確認日：2027年1月1日。営業日・料金は訪問前に確認してください。</footer>
<script>
const physicsURL = "./dice-physics.js?v={physics_version}";
{(DOCS / "dice.js").read_text()}
</script>
</body>
</html>
"""

links = []
for i, s in enumerate(STATIONS, 1):
    photo = s["photo"]
    station = esc(s["name"])
    cards = "".join(f'<li class="shop"><span class="die" aria-label="サイコロの目 {j}">{j}</span><div><h3>{esc(p["name"])}</h3><p>{esc(p["detail"])}</p></div></li>' for j,p in enumerate(s["pubs"],1))
    links.append(f"""<li data-station-search="{station}駅 SS{i:02d} {i:02d}"><details class="station-card" name="station">
<summary class="station"><span class="station-code">SS <strong>{i:02d}</strong></span><span class="station-name">{station}<small>駅</small></span><span class="station-meta">6軒</span><span class="chevron" aria-hidden="true">›</span></summary>
<div class="station-content">
<figure class="photo"><img src="images/{s['id']}.jpg" alt="{station}駅の駅舎・街並み" decoding="async" loading="lazy"><figcaption>写真：{esc(photo['author'])} / <a href="{esc(photo['licenseUrl'])}">{esc(photo['license'])}</a> · <a href="{esc(photo['source'])}">原典</a>（縮小・撮影時の外観）</figcaption></figure>
<section><div class="section-head shop-head"><h3>飲み屋 6軒</h3><button class="roll" type="button" data-mode="shop" data-station="{station}">サイコロを振る</button></div>
<ol class="shops">{cards}</ol><p class="small-note">夜の予算は掲載目安です。一杯・一品の会計とは異なります。距離は掲載値です。</p></section>
</div></details></li>""")

home = f"""<section class="hero" aria-labelledby="route-title"><p class="eyebrow"><span class="route-pill">SS</span> SEIBU SHINJUKU LINE</p><h1 id="route-title">西武新宿線</h1><p>次の駅も、次の一杯もサイコロで。</p><div class="route-strip"><span>西武新宿</span><span class="route-rail" aria-hidden="true"></span><span>本川越</span></div><div class="stats"><span><b>29</b> 駅</span><span><b>174</b> 軒</span></div></section>
<section class="journey" aria-labelledby="journey-title"><div class="section-head"><h2 id="journey-title">旅のサイコロ</h2></div><div class="journey-actions"><button class="roll journey-roll" type="button" data-mode="direction"><span class="step-label"><span class="step-number">01</span> 電車に乗る前</span><strong>上り・下り</strong><span class="roll-cta">振る <span aria-hidden="true">⚄</span></span><small>奇数：上り　偶数：下り</small></button><button class="roll journey-roll" type="button" data-mode="stop"><span class="step-label"><span class="step-number">02</span> 乗車中</span><strong>降りる・通過</strong><span class="roll-cta">振る <span aria-hidden="true">⚄</span></span><small>奇数：降りる　偶数：通過</small></button></div><p class="journey-guide"><b>03</b> 降りたら駅名を開いて、飲み屋を決めよう。</p></section>
<section aria-labelledby="station-list"><div class="section-head station-section"><h2 id="station-list">駅一覧</h2><span id="station-count" aria-live="polite">29駅</span></div><label class="search-row"><span aria-hidden="true" class="search-icon">⌕</span><input id="station-search" type="search" autocomplete="off" placeholder="駅名・駅番号で検索" aria-label="駅名・駅番号で検索"></label><p id="station-empty" hidden>該当する駅がありません。</p><ol class="stations">{''.join(links)}</ol></section>"""


# A single modal is reused for all three dice rolls.
modal = """<dialog id="dice-dialog" aria-labelledby="dice-title">
<div class="dice-dialog-head"><h2 id="dice-title" tabindex="-1">サイコロ</h2><button type="button" id="close-dialog" aria-label="閉じる">×</button></div>
<p id="dice-rule" class="dice-rule"></p>
<div class="bowl-art" aria-hidden="true">
<div id="dice-scene" hidden></div>
<svg id="dice-fallback" viewBox="0 0 340 340" xmlns="http://www.w3.org/2000/svg">
<defs>
<radialGradient id="ceramic" cx=".38" cy=".30" r=".76"><stop stop-color="#9b6b40"/><stop offset=".65" stop-color="#714324"/><stop offset=".80" stop-color="#4d2c1b"/><stop offset=".91" stop-color="#9a6542"/><stop offset="1" stop-color="#402619"/></radialGradient>
<radialGradient id="inside"><stop stop-color="#b64231"/><stop offset=".68" stop-color="#a92b22"/><stop offset="1" stop-color="#6f1914"/></radialGradient>
<linearGradient id="die-front"><stop stop-color="#fffdf0"/><stop offset="1" stop-color="#e3ded0"/></linearGradient>
<filter id="soft-shadow" x="-.4" y="-.4" width="1.8" height="1.8"><feGaussianBlur stdDeviation="5"/></filter>
</defs>
<circle cx="172" cy="180" r="153" fill="#3d382d" opacity=".24" filter="url(#soft-shadow)"/>
<circle cx="170" cy="169" r="152" fill="url(#ceramic)" stroke="#492719" stroke-width="1"/>
<circle cx="170" cy="169" r="136" fill="url(#inside)" stroke="#9e2b23" stroke-width="4"/>
<g id="dice-cube">
<rect x="140" y="142" width="70" height="70" rx="11" fill="#5a5144" opacity=".32" filter="url(#soft-shadow)" transform="translate(4 5)"/>
<rect x="136" y="136" width="70" height="70" rx="10" fill="url(#die-front)" stroke="#c9c3b4" stroke-width="1.3"/>
<circle data-pip="0" cx="151" cy="151" r="5.3"/>
<circle data-pip="1" cx="191" cy="151" r="5.3"/>
<circle data-pip="2" cx="151" cy="171" r="5.3"/>
<circle data-pip="3" cx="191" cy="171" r="5.3"/>
<circle data-pip="4" cx="151" cy="191" r="5.3"/>
<circle data-pip="5" cx="191" cy="191" r="5.3"/>
<circle data-pip="6" cx="171" cy="171" r="7"/>
</g>
</svg></div>
<p id="dice-result" class="dice-result" aria-live="polite">「振る」を押して決めよう。</p>
<button type="button" id="reroll">振る</button>
</dialog>"""
DOCS.mkdir(exist_ok=True)
(DOCS / "index.html").write_text(page("西武新宿線｜サイコロ途中下車の旅", home + modal))

print(f"{len(STATIONS)} stations, {sum(len(s['pubs']) for s in STATIONS)} pubs")
