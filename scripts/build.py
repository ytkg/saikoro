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
<header class="site-header"><div class="wrap"><a href="index.html" class="brand"><span class="brand-die" aria-hidden="true">⚄</span> サイコロ途中下車の旅</a><span class="line-label">西武新宿線</span></div></header>
<main class="wrap">{body}</main>
<footer class="site-footer wrap">掲載情報の確認日：2027年1月1日。営業日・料金は訪問前に確認してください。</footer>
<script>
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
    links.append(f"""<li><details class="station-card" name="station">
<summary class="station"><span class="station-code">SS <strong>{i:02d}</strong></span><span class="station-name">{station}<small>駅</small></span><span class="chevron" aria-hidden="true">›</span></summary>
<div class="station-content">
<figure class="photo"><img src="images/{s['id']}.jpg" alt="{station}駅の駅舎・街並み" decoding="async" loading="lazy"><figcaption>写真：{esc(photo['author'])} / <a href="{esc(photo['licenseUrl'])}">{esc(photo['license'])}</a> · <a href="{esc(photo['source'])}">原典</a>（縮小・撮影時の外観）</figcaption></figure>
<section><div class="section-head shop-head"><h3>飲み屋 6軒</h3><button class="roll" type="button" data-mode="shop" data-station="{station}">サイコロを振る</button></div>
<ol class="shops">{cards}</ol><p class="small-note">夜の予算は掲載目安です。一杯・一品の会計とは異なります。距離は掲載値です。</p></section>
</div></details></li>""")

home = f"""<section class="hero"><p class="eyebrow">SEIBU SHINJUKU LINE</p><h1>サイコロ途中下車の旅</h1><p>サイコロで行き先とお店を決めよう。</p><div class="stats"><span><b>29</b>駅</span><span><b>174</b>軒</span></div></section>
<section class="journey"><h2>旅のサイコロ</h2><div class="journey-actions"><button class="roll journey-roll" type="button" data-mode="direction"><span>電車に乗る前</span><strong>上り・下り</strong><small>奇数：上り　偶数：下り</small></button><button class="roll journey-roll" type="button" data-mode="stop"><span>電車に乗っている時</span><strong>降りる・通過</strong><small>奇数：降りる　偶数：通過</small></button></div></section>
<section aria-labelledby="station-list"><div class="section-head"><h2 id="station-list">駅一覧</h2><span>西武新宿 → 本川越</span></div><ol class="stations">{''.join(links)}</ol></section>"""

# A single modal is reused for all three dice rolls.
modal = """<dialog id="dice-dialog" aria-labelledby="dice-title">
<div class="dice-dialog-head"><h2 id="dice-title">サイコロ</h2><button type="button" id="close-dialog" aria-label="閉じる" autofocus>×</button></div>
<p id="dice-rule" class="dice-rule"></p>
<div class="bowl-art" aria-hidden="true">
<svg viewBox="0 0 340 220" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="ceramic" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f9f8ef"/><stop offset=".48" stop-color="#d6ddd4"/><stop offset="1" stop-color="#9caea7"/></linearGradient>
<radialGradient id="inside" cx=".5" cy=".08" r=".9"><stop stop-color="#eef1e9"/><stop offset=".62" stop-color="#b9c7bc"/><stop offset="1" stop-color="#e9ece3"/></radialGradient>
<linearGradient id="die-front" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fffefa"/><stop offset="1" stop-color="#dddacf"/></linearGradient>
<filter id="soft-shadow" x="-.4" y="-.6" width="1.8" height="2.2"><feGaussianBlur stdDeviation="5"/></filter>
</defs>
<ellipse cx="170" cy="205" rx="126" ry="12" fill="#203831" opacity=".2" filter="url(#soft-shadow)"/>
<path d="M20 95 C21 163 84 205 170 205 C256 205 319 163 320 95 Z" fill="url(#ceramic)" stroke="#a7b7ad" stroke-width="1.5"/>
<ellipse cx="170" cy="94" rx="150" ry="65" fill="#fffdf4" stroke="#b0c1b7" stroke-width="1.2"/>
<ellipse cx="170" cy="96" rx="139" ry="55" fill="url(#inside)" stroke="#d3ddd3" stroke-width="2"/>
<ellipse cx="170" cy="138" rx="43" ry="11" fill="#213831" opacity=".2" filter="url(#soft-shadow)"/>
<g id="dice-cube">
<path d="M137 81 L156 66 Q158 64 162 64 L210 64 Q214 64 215 69 L199 84 Z" fill="#fffdf5" stroke="#d4d2c7" stroke-width="1.2"/>
<path d="M199 84 L215 69 L215 118 Q215 122 211 125 L199 138 Z" fill="#cbc8ba" stroke="#bab9ad" stroke-width="1.2"/>
<rect x="136" y="80" width="64" height="62" rx="9" fill="url(#die-front)" stroke="#cbc8bb" stroke-width="1.3"/>
<ellipse data-top-pip="0" cx="154.8" cy="77.5" rx="3" ry="1.4"/>
<ellipse data-top-pip="1" cx="189.5" cy="77.5" rx="3" ry="1.4"/>
<ellipse data-top-pip="2" cx="160.1" cy="73.0" rx="3" ry="1.4"/>
<ellipse data-top-pip="3" cx="194.9" cy="73.0" rx="3" ry="1.4"/>
<ellipse data-top-pip="4" cx="165.5" cy="68.5" rx="3" ry="1.4"/>
<ellipse data-top-pip="5" cx="200.2" cy="68.5" rx="3" ry="1.4"/>
<ellipse data-top-pip="6" cx="177.5" cy="73.0" rx="3" ry="1.4"/>
<ellipse data-side-pip="0" cx="202.5" cy="92.6" rx="1.4" ry="3.3"/>
<ellipse data-side-pip="1" cx="211.5" cy="84.2" rx="1.4" ry="3.3"/>
<ellipse data-side-pip="2" cx="202.5" cy="107.7" rx="1.4" ry="3.3"/>
<ellipse data-side-pip="3" cx="211.5" cy="99.3" rx="1.4" ry="3.3"/>
<ellipse data-side-pip="4" cx="202.5" cy="122.8" rx="1.4" ry="3.3"/>
<ellipse data-side-pip="5" cx="211.5" cy="114.4" rx="1.4" ry="3.3"/>
<ellipse data-side-pip="6" cx="207.0" cy="103.5" rx="1.4" ry="3.3"/>
<circle data-pip="0" cx="150" cy="94" r="5"/>
<circle data-pip="1" cx="186" cy="94" r="5"/>
<circle data-pip="2" cx="150" cy="111" r="5"/>
<circle data-pip="3" cx="186" cy="111" r="5"/>
<circle data-pip="4" cx="150" cy="128" r="5"/>
<circle data-pip="5" cx="186" cy="128" r="5"/>
<circle data-pip="6" cx="168" cy="111" r="6"/>
</g>
<path d="M20 95 C20 131 87 159 170 159 C253 159 320 131 320 95 C312 134 253 153 170 153 C87 153 28 134 20 95Z" fill="#fafbf2" opacity=".9"/>
</svg></div>
<p id="dice-result" class="dice-result" aria-live="polite">サイコロを振っています…</p>
<button type="button" id="reroll">もう一度振る</button>
</dialog>"""
DOCS.mkdir(exist_ok=True)
(DOCS / "index.html").write_text(page("西武新宿線｜サイコロ途中下車の旅", home + modal))

print(f"{len(STATIONS)} stations, {sum(len(s['pubs']) for s in STATIONS)} pubs")
