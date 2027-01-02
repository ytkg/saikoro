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
<meta name="theme-color" content="#f8f5ee">
<title>{esc(title)}</title>
<meta name="description" content="西武新宿線の全29駅、各駅6軒の飲み屋をサイコロで巡る途中下車の旅。">
<style>
{(DOCS / "style.css").read_text()}
</style>
</head>
<body>
<header class="site-header"><div class="wrap"><a href="index.html" class="brand"><span class="brand-die" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>サイコロ途中下車の旅</a><span class="line-label" aria-label="西武新宿線"><span class="mini-ss">SS</span> <span>西武新宿線</span></span></div></header>
<main class="wrap app-main"><a href="index.html" class="text-button" style="display:inline-block;margin-bottom:8px">← 遊び一覧</a>{body}</main>
<nav class="app-nav" aria-label="メインメニュー"><button type="button" data-view="journey" aria-current="page"><span aria-hidden="true">⚄</span>旅をする</button><button type="button" data-view="guide"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v16m16-16v16M4 7h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="12" cy="7" r="3" fill="currentColor"/><circle cx="12" cy="17" r="3" fill="currentColor"/></svg>駅・お店ガイド</button></nav>
<footer class="site-footer wrap">掲載情報の確認日：2027年1月1日。営業日・料金は訪問前に確認してください。<br>駅写真の出典・ライセンスは各駅の詳細内に掲載しています。</footer>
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
    cards = "".join(f'<li class="shop"><span class="die face-{j}" aria-label="サイコロの目 {j}">{"".join("<i></i>" for _ in range(j))}</span><div><h3>{esc(p["name"])}</h3><p>{esc(p["detail"])}</p></div></li>' for j,p in enumerate(s["pubs"],1))
    links.append(f"""<li data-station-id="{s['id']}" data-station-search="{station}駅 SS{i:02d} {i:02d}"><details class="station-card" name="station">
<summary class="station"><span class="station-code">SS <strong>{i:02d}</strong></span><span class="station-name">{station}<small>駅</small><span class="station-meta">飲み屋 6軒</span></span><img class="station-thumb" src="images/{s['id']}.jpg" alt="" decoding="async" loading="lazy"><span class="chevron" aria-hidden="true"></span></summary>
<div class="station-content">
<figure class="photo"><img src="images/{s['id']}.jpg" alt="{station}駅の駅舎・街並み" decoding="async" loading="lazy"><figcaption>写真：{esc(photo['author'])} / <a href="{esc(photo['licenseUrl'])}">{esc(photo['license'])}</a> · <a href="{esc(photo['source'])}">原典</a>（縮小・撮影時の外観）</figcaption></figure>
<section><div class="section-head shop-head"><h3>飲み屋 6軒</h3><button class="roll" type="button" data-mode="shop" data-station="{station}">サイコロを振る</button></div>
<ol class="shops">{cards}</ol><p class="small-note">夜の予算は掲載目安です。一杯・一品の会計とは異なります。距離は掲載値です。</p></section>
</div></details></li>""")

# Original, inline vector illustrations scale crisply on mobile and require no requests.
train = """<svg viewBox="0 0 260 206" role="presentation" aria-hidden="true" class="hero-art">
<circle cx="145" cy="100" r="91" fill="#f6dc55"/>
<path d="M14 188 Q85 158 154 173 T255 156" fill="none" stroke="#f8f5ee" stroke-width="3" stroke-dasharray="5 7"/>
<g transform="translate(34 51) rotate(-9 95 62)">
<path d="M20 111 5 133M169 111l17 22M73 111l-4 22M120 111l4 22" stroke="#222446" stroke-width="5" stroke-linecap="round"/>
<rect x="4" y="128" width="190" height="5" rx="2" fill="#222446"/>
<rect x="11" y="18" width="174" height="94" rx="17" fill="#fcf9ee" stroke="#252442" stroke-width="3"/>
<rect x="15" y="82" width="166" height="18" fill="#e7b229"/>
<path d="M15 96H181" stroke="#df8831" stroke-width="4"/>
<rect x="24" y="30" width="61" height="45" rx="8" fill="#273050"/>
<rect x="91" y="30" width="43" height="45" rx="7" fill="#273050"/>
<rect x="142" y="30" width="30" height="45" rx="7" fill="#273050"/>
<path d="M40 39l-10 15m37-15L46 66m61-27-10 15" stroke="#7c9fba" stroke-width="3" stroke-linecap="round"/>
<circle cx="37" cy="92" r="7" fill="#fff8d5" stroke="#252442" stroke-width="2"/><circle cx="160" cy="92" r="7" fill="#fff8d5" stroke="#252442" stroke-width="2"/>
<rect x="50" y="22" width="45" height="8" rx="4" fill="#252442"/>
<path d="M86 7h27l8 11H78z" fill="#252442"/>
<circle cx="47" cy="116" r="11" fill="#252442"/><circle cx="149" cy="116" r="11" fill="#252442"/>
</g>
<g transform="translate(176 10) rotate(15 30 30)">
<path d="M3 9 16 1h47v48L50 62H3z" fill="#c6d7ff" stroke="#252442" stroke-width="3" stroke-linejoin="round"/>
<rect x="3" y="9" width="47" height="53" rx="8" fill="#fffaf2" stroke="#252442" stroke-width="3"/>
<path d="M50 17 63 4v45L50 62z" fill="#a7bbed" stroke="#252442" stroke-width="2"/>
<g fill="#252442"><circle cx="16" cy="22" r="4"/><circle cx="37" cy="22" r="4"/><circle cx="26.5" cy="35" r="4"/><circle cx="16" cy="49" r="4"/><circle cx="37" cy="49" r="4"/></g><circle cx="56" cy="30" r="3" fill="#252442"/>
</g><path d="M24 30v22M13 41h22M219 102v14m-7-7h14" stroke="#fff9ef" stroke-width="3" stroke-linecap="round"/>
<circle cx="22" cy="77" r="5" fill="#ffad9c"/><circle cx="235" cy="133" r="5" fill="#ffad9c"/>
</svg>"""
direction_icon = """<svg viewBox="0 0 80 80" aria-hidden="true" class="action-art"><circle cx="40" cy="40" r="38" fill="#fff" opacity=".55"/><path d="M14 30h49l-12-12M66 50H17l12 12" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="23" cy="30" r="4" fill="#ff8f74"/><circle cx="57" cy="50" r="4" fill="#ff8f74"/></svg>"""
stop_icon = """<svg viewBox="0 0 80 80" aria-hidden="true" class="action-art"><circle cx="40" cy="40" r="38" fill="#fff" opacity=".53"/><rect x="17" y="15" width="45" height="50" rx="8" fill="#fff9ea" stroke="currentColor" stroke-width="3"/><path d="M39.5 18v44M22 37h13M45 37h12" fill="none" stroke="currentColor" stroke-width="3"/><rect x="23" y="22" width="11" height="12" rx="2" fill="#f6a993"/><rect x="45" y="22" width="11" height="12" rx="2" fill="#f6a993"/><path d="m24 53-10 0 5-5m-5 5 5 5m37-5 10 0-5-5m5 5-5 5" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>"""

station_options = "".join(f'<option value="{s["id"]}">SS{i:02d}　{esc(s["name"])}駅</option>' for i,s in enumerate(STATIONS,1))
home = f"""<section id="journey-view" class="view journey-view" aria-labelledby="journey-title">
<div class="journey-heading"><div><p class="section-kicker">SAIKORO TRIP / SS LINE</p><h1 id="journey-title">運まかせの旅。</h1><p>次の行き先は、サイコロに聞こう。</p></div><span class="route-tag">全29駅<br><b>174軒</b></span></div>
<div class="stage-nav" aria-label="旅のステップ">
<button type="button" data-stage="direction" aria-pressed="true"><span class="stage-num">1</span><span>乗る前</span></button><span aria-hidden="true" class="stage-link"></span>
<button type="button" data-stage="stop" aria-pressed="false"><span class="stage-num">2</span><span>乗車中</span></button><span aria-hidden="true" class="stage-link"></span>
<button type="button" data-stage="shop" aria-pressed="false"><span class="stage-num">3</span><span>途中下車</span></button>
</div>
<div class="trip-context" id="trip-context" hidden><span class="context-dot"></span><span id="trip-direction"></span><button type="button" class="context-change" data-stage="direction">変更</button></div>
<div class="journey-layout">
<div class="game-panel">
<section class="stage-panel direction-panel" data-panel="direction">
<p class="panel-step"><span>STEP 01</span> 電車に乗る前</p><h2>どっちに<br>向かう？</h2><div class="panel-visual">{train}</div>
<div class="choice-rules"><div class="choice"><span class="parity">奇数</span><strong>上り</strong><small>西武新宿方面</small></div><div class="choice"><span class="parity">偶数</span><strong>下り</strong><small>本川越方面</small></div></div>
<button type="button" class="roll big-roll" data-mode="direction"><span class="button-dice" aria-hidden="true">⚄</span> サイコロを振る <span class="go-arrow">↗</span></button>
<div class="stage-result" data-stage-result="direction" hidden><div><span class="small-result-label">サイコロの結果</span><strong></strong></div><button type="button" data-continue="direction"></button></div>
</section>
<section class="stage-panel stop-panel" data-panel="stop" hidden>
<p class="panel-step"><span>STEP 02</span> 駅が近づいたら</p><h2>この駅で<br>降りる？</h2><div class="panel-visual stop-visual"><svg viewBox="0 0 230 190" aria-hidden="true"><circle cx="115" cy="95" r="81" fill="#f6dc55"/><path d="M20 162H210" stroke="#242142" stroke-width="4" stroke-linecap="round"/><rect x="55" y="24" width="120" height="137" rx="17" fill="#fcf7ee" stroke="#242142" stroke-width="4"/><rect x="65" y="38" width="47" height="103" rx="7" fill="#ded9f8" stroke="#242142" stroke-width="3"/><rect x="118" y="38" width="47" height="103" rx="7" fill="#ded9f8" stroke="#242142" stroke-width="3"/><path d="M74 91h28m26 0h28" stroke="#242142" stroke-width="4" stroke-linecap="round"/><path d="M25 110H4l9-9m-9 9 9 9M205 110h21l-9-9m9 9-9 9" stroke="#242142" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(157 10) rotate(14 27 27)"><rect x="0" y="0" width="54" height="54" rx="10" fill="#fff9ea" stroke="#242142" stroke-width="3"/><g fill="#242142"><circle cx="15" cy="15" r="4"/><circle cx="39" cy="39" r="4"/><circle cx="27" cy="27" r="4"/></g></g></svg></div>
<div class="choice-rules"><div class="choice"><span class="parity">奇数</span><strong>降りる</strong><small>ちょっと寄り道</small></div><div class="choice"><span class="parity">偶数</span><strong>通過</strong><small>次の駅へ</small></div></div>
<button type="button" class="roll big-roll" data-mode="stop"><span class="button-dice" aria-hidden="true">⚄</span> サイコロを振る <span class="go-arrow">↗</span></button>
<div class="stage-result" data-stage-result="stop" hidden><div><span class="small-result-label">サイコロの結果</span><strong></strong></div><button type="button" data-continue="stop"></button></div>
</section>
<section class="stage-panel shop-panel" data-panel="shop" hidden>
<p class="panel-step"><span>STEP 03</span> 降りた駅で</p><h2>どの店で<br>飲もう？</h2><div class="panel-visual pub-visual"><svg viewBox="0 0 230 190" aria-hidden="true"><circle cx="115" cy="92" r="77" fill="#f9df8e"/><path d="M49 59h132v105H49z" fill="#f9f2e6" stroke="#242142" stroke-width="4" stroke-linejoin="round"/><path d="M43 58l17-25h110l17 25z" fill="#e8765e" stroke="#242142" stroke-width="4" stroke-linejoin="round"/><path d="M48 64h134v40H48z" fill="#343f83" stroke="#242142" stroke-width="3"/><path d="M93 104V64m44 40V64" stroke="#f9f2e6" stroke-width="3"/><circle cx="115" cy="84" r="11" fill="#f9df8e"/><path d="M98 164v-50h34v50" stroke="#242142" stroke-width="3" fill="#ded9f8"/><ellipse cx="55" cy="112" rx="14" ry="22" fill="#f08368" stroke="#242142" stroke-width="2"/><path d="M45 108h20m-20 8h20" stroke="#f9f2e6" stroke-width="2"/><g transform="translate(162 9) rotate(14 26 26)"><rect x="0" y="0" width="52" height="52" rx="10" fill="#fff9ea" stroke="#242142" stroke-width="3"/><g fill="#242142"><circle cx="14" cy="14" r="4"/><circle cx="38" cy="14" r="4"/><circle cx="14" cy="26" r="4"/><circle cx="38" cy="26" r="4"/><circle cx="14" cy="38" r="4"/><circle cx="38" cy="38" r="4"/></g></g></svg></div>
<label class="station-picker"><span>降りた駅を選ぶ</span><select id="trip-station"><option value="">駅を選択してください</option>{station_options}</select></label>
<div class="stage-result" data-stage-result="shop" hidden><div><span class="small-result-label">サイコロの結果</span><strong></strong></div><button type="button" data-continue="shop"></button></div>
<button type="button" id="restart-trip" class="restart" hidden>次の電車に乗る →</button>
<div id="trip-station-content" hidden></div>
</section>
</div>
<aside class="trip-aside"><p class="section-kicker">THE RULES</p><h2>今日のルール</h2><ol><li><b>1</b><div>電車に乗る前<span>上りか下りかを決める</span></div></li><li><b>2</b><div>一駅ずつ運試し<span>奇数なら降りる、偶数なら通過</span></div></li><li><b>3</b><div>降りたら次の一杯<span>6軒のお店をサイコロで選ぶ</span></div></li></ol><p class="aside-line">SS01 西武新宿 <span></span> SS29 本川越</p><button class="text-button" type="button" data-view="guide">全29駅のお店を見る ↗</button></aside>
</div></section>
<section id="guide-view" class="view guide-view" hidden aria-labelledby="station-list"><div class="guide-heading"><p class="section-kicker">STATION GUIDE</p><h1 id="station-list">駅・お店ガイド</h1><p>西武新宿線全29駅。駅ごとに6軒のお店から選べます。</p><span id="station-count" aria-live="polite">29駅</span></div><label class="search-row"><svg viewBox="0 0 24 24" aria-hidden="true" class="search-icon"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input id="station-search" type="search" autocomplete="off" placeholder="駅名・駅番号で検索" aria-label="駅名・駅番号で検索"></label><p id="station-empty" hidden>該当する駅がありません。</p><ol class="stations">{''.join(links)}</ol></section>"""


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
<div id="dice-result" class="dice-result" aria-live="polite">「振る」を押して決めよう。</div>
<button type="button" id="next-stage" hidden></button>
<button type="button" id="reroll">振る</button>
</dialog>"""
DOCS.mkdir(exist_ok=True)
(DOCS / "train.html").write_text(page("西武新宿線｜サイコロ途中下車の旅", home + modal))

print(f"{len(STATIONS)} stations, {sum(len(s['pubs']) for s in STATIONS)} pubs")
