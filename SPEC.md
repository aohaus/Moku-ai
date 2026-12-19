# Moku Series 共通仕様

Mokuシリーズはポータル(`index.html`)から各ミニゲーム(単一HTMLファイル)へ遷移する構成。
9タイトル予定、現在5タイトル稼働中(Angry Mokumoku / Moyomoyo / MK Mobile / Angry Moku Battle Royal / Shiri of Moku)。
Mokuball は実装済みだがハブ未公開(準備中)。

## 1. ゲーム間の技術構成

- **フレームワーク不使用、単一HTMLファイル完結**を基本とする(現行3タイトルの構成に合わせる)。
  - 1ゲーム = 1つの `.html`(HTML + CSS + JS 全部インライン)。ビルド工程なし、そのまま静的ホスティング可能。
  - ライブラリを使う場合はCDN経由のみ許可(バンドラー導入はしない)。
- **描画方式**: Canvas 2D を基本とする。ジャンル上どうしても必要な場合のみDOM/CSSアニメーションを併用可(現行ポータルのカードUIのように)。
- **ファイル命名**: `kebab-case.html`(例: `angry-mokumoku.html`)。ポータルの `<a href>` と一致させる。
- **ディレクトリ構成(案)**:
  ```
  /index.html              ポータル
  /angry-mokumoku.html
  /moyomoyo.html
  /mk-mobile.html
  /shared/
    moku-ui.css             共通デザイントークン・カードコンポーネント
    moku-save.js             共通セーブデータAPI
  ```
- **対応環境**: モバイルブラウザ優先(viewport-fit=cover 設定済み)。タッチ操作を第一級とし、マウス/キーボードは補助。
- **オフライン/配布**: 外部通信なしでも起動できることを基本とする(広告SDK等を導入する場合はゲーム側で明示的にopt-in)。

## 2. セーブデータ / 進捗管理

- **保存先**: `localStorage`。ログイン中のプレイヤーは §10 のクラウドセーブで端末間同期される(ゲーム側は従来どおり `localStorage` だけを読み書きすればよい)。
- **キー名前空間**: `moku:<gameId>:<key>` 形式で統一し、ゲーム間の衝突を防ぐ。
  - 例: `moku:angry-mokumoku:progress`, `moku:moyomoyo:highscore`
- **共通スキーマ(ゲームごとのセーブデータJSON)**:
  ```json
  {
    "version": 1,
    "gameId": "angry-mokumoku",
    "unlockedStage": 5,
    "highScore": 12300,
    "stageStars": { "1": 3, "2": 2 },
    "updatedAt": "2026-08-10T00:00:00Z"
  }
  ```
  - `version` はマイグレーション用。フィールドはゲームジャンルにより増減可だが、`version` / `gameId` / `updatedAt` は必須。
- **ポータル側の進捗表示**: 将来的に各ゲームの `highScore` 等をポータルのカードに表示する場合、`shared/moku-save.js` が全ゲームのキーを横断的に読み取れるようにする。
- **共通ヘルパーAPI(案: `shared/moku-save.js`)**:
  ```js
  MokuSave.load(gameId, defaults)
  MokuSave.save(gameId, data)
  MokuSave.reset(gameId)
  ```

## 3. 共通UI / デザインシステム

ポータル(`index.html`)のトーンを全ゲーム共通のベースとする。

- **カラー**
  - 背景: ダークネイビー系グラデーション `#0A0B12 → #121320 → #0A0B12`
  - テキスト: `#EDEEF6`
  - ゲームごとのアクセントカラー(`--hi` / `--lo`)を1色ペア割り当てる
    - Angry Mokumoku: `#4CBE55` / `#1A5020`(緑)
    - Moyomoyo: `#E98FC7` / `#7A3D63`(ピンク)
    - MK Mobile: `#FFC94A` / `#8A6218`(黄)
    - Angry Moku Battle Royal: `#6E7BFF` / `#2B2F80`(藍)
    - Shiri of Moku: `#FF6B4A` / `#7A2E1A`(朱)
    - Mokuball: `#B98CFF` / `#4B2E7A`(紫)
    - Moku Fight: `#2EC4B6` / `#145A55`(ティール。Mokuの蝶ネクタイの色)
    - Moku Watch 6 Lazy: `#FFA552` / `#7A4214`(タンジェリン。夕焼けの色)
    - Moku Bridge: `#5ED6E8` / `#16596A`(グラスアクア。ガラスの橋の色)
    - Moku Chess: `#8FB3E8` / `#2C4A7A`(スレートブルー。夕暮れの空と盤の落ち着いた色)
    - Moku Word Riddles: `#C4D04A` / `#56601A`(オリーブ。鉛筆と葉っぱのノートの色)
    - Moku Dropper: `#A79BFF` / `#3F3590`(ライラック。木の根元の紫のポータルの色)
    - Moku Mall: `#FF8A9E` / `#7A2433`(ローズ。ショッピングバッグの色)
    - Sir CEO Moku: `#D9925A` / `#6A3A1C`(マホガニー。社長の机の色)
    - Where's Moku?: `#E85C9A` / `#7A2050`(ハイビスカスのピンク。南国の花と絵はがきの色)
    - Moku Money Market: `#E8A23A` / `#6E4510`(金貨の金色)
    - Fact or Fib? Asia: `#9A4FA6` / `#42204A`(プラム。ひみつの話の色)
    - Moku Night Jungle: `#3F8FA0` / `#173F47`(月夜の川の色)
    - Moku Festival Lights: `#E0473B` / `#6E1C16`(ちょうちんの赤)
    - Moku Kata-Kata: `#2FA37A` / `#0F4A35`(ジェード。パンダンのお菓子の緑)
    - Moku Mall 3D: `#58B4F0` / `#1B4C78`(スカイブルー。ガラスのエレベーターと吹き抜けの空の色)
    - Moku Funny Bowl: `#7DC948` / `#33591B`(ライム。玉になった Moku の色)
    - Mokulingo: `#3E7CC4` / `#18355E`(万年筆のインクの青。答案用紙の色)
    - 追加タイトルは新規ペアを定義(既存と被らない色相を選ぶ)
- **タイポグラフィ**: `-apple-system, "Segoe UI", Roboto, sans-serif`。見出しは `font-weight: 800`、字間 `0.01〜0.04em`。
- **タイトル画面メニューの統一(2026-08-14〜)**: フォント**ファミリー**はゲームごとの世界観を尊重して統一しない(Angry MokumokuはCourier New、他はArial/システムフォントのままでよい)。ただし**サイズ・太さ・揃え方・行間**は統一する。
  - HTML実装(Battle Royal / Shiri of Moku / Mokuball): `.titleMenuItem`(または相当クラス)は `font-size: 19px; font-weight: 800;` 固定値(`clamp()`にしない)、`padding: 8px 18px;`。コンテナは `margin-top: 10px; gap: 6px;` で中央揃え。
  - canvas実装(Angry Mokumoku): タイトルロゴを基準にメニュー文字サイズを概ね0.38〜0.40倍にする(50px→20px)。太字・中央揃え・選択中はグロー+`▶ `プレフィックス、非選択は低コントラスト。
  - Moyomoyo(2026-10-30〜): タイトル画面をHTMLで作り直した(`#title-screen`。枠いっぱいに、横長は「ロゴ+Moku+進化の列|メニュー」の2列、縦長は1列)。メニューは上の HTML 実装と同じ 19px/800 で、Marathon / ⚔️ Moyo Quest の2つ(各ベストスコアつき)+Moint 残高と今日の分。グミの絵だけ canvas(`#title-art` / 背景の `#title-bg`)で、プレイ中と同じ `drawGummyShape()` を使う。ゲーム内の端末ローカルのランキング(Top 10・名前登録)は廃止(Marathon のベストはハブの Achievements に出る)。古い `moyomoyo-leaderboard` キーは起動時に消す。
  - Moyomoyo のプレイ画面の見た目(2026-11-05、v1.6.0): グミは立体のゼリー(厚み・上が明るいグラデーション・ツヤ・接地の影。1つずつの `shadowBlur` は使わない=iPhone 7 で重いため)、盤面は縁に段差があって内側がへこんだトレイ(`drawBoardTray()`、Marathon / Moyo Quest / Multiplayer 共通)。操作ボタンは一回り大きく半透明(`--btn`)で、白い SVG アイコン・押すと沈む。iPad 縦では盤面の下に1列で並べる(盤面の縦横比を保つ。以前は縦に引き伸ばされていた)。長押しの文字選択・Copy / Look Up のメニューは CSS(`-webkit-user-select` / `-webkit-touch-callout`)と `selectstart` / `contextmenu` で全体を止める(部屋コードの入力欄だけ除く)。
  - **操作ボタンの配置**(2026-11-06、v1.7.0。Nintendo Switch のぷよぷよと同じ考え方): 左手で動かす・右手で回す。左に十字キー(◀ ▶ が上の段、▼ がその間の下の段。真ん中に飾りのくぼみ)、右に**右回転 ↻(右上)と左回転 ↺(左下)**を A / B ボタンのように斜めにずらした丸ボタン。横持ちは盤面の左右の余白の下の方、縦持ち(iPad)は盤面の下の帯の左端と右端。キーボードは ←→↓ で移動、↑ / X で右回転、Space / Z で左回転(Space は以前の1つだけの回転と同じ向き)。
    - 横持ちでは十字キー(キー約3つ分の幅)が盤面に重ならないよう、キーの大きさ(`--pad`、52〜100px)を余白から決め、それでも足りなければ盤面を最大1割小さくする(Marathon のみ。Moyo Quest / Multiplayer は盤面が横に広いので半透明のボタンが重なってもよい)。iPhone 7 の横持ちは画面が狭く、▶ が盤面の左端に少し重なる。
    - 見た目(2026-11-06、v1.7.1): ボタンは背景に溶け込むくらい透けさせる(以前の約半分の濃さ)。十字キーには記号を描かない(置き場所で分かるため)。回転ボタンの ↻ ↺ だけ、白の50%で控えめに描く。
  - **NEXT と GROW**(2026-11-06、v1.8.0): 次のグミだけでなく、その次も見せる(盤面ごとに `nextPair` と `nextPair2`。引く順番は前と同じなので、Multiplayer の共通シードで全員同じ順番のまま)。色が育つ順番(GROW: ミント › ティール › むらさき › ピンク › 青)をヒントとして常に出す。Marathon は盤面の上の帯に、左に GROW・右に NEXT(その次は小さく少し薄く)。盤面の右上にあった NEXT の箱はなくした(盤面が隠れない)。iPad 縦は HUD の行と一時停止が盤面の上にかかるので、帯の下の方に小さめに描く(`hudOnTop`)。Moyo Quest / Multiplayer は各盤面の右上の NEXT の箱に2つ並べ、GROW は画面の上のまん中。
  - **MK Mobileは対象外**: 現状メニューがテキストリストではなくピルボタン(`▶ START`)のまま(§9の積み残しタスク)。テキストリスト化してから本項のサイズ統一を適用する。
- **共通コンポーネント**
  - カード(`.card`): 角丸16px、2pxボーダー(アクセントカラー)、内側に1pxの縁取り、hoverで浮き上がる。
  - ロック中カード(`.card.soon`): 破線ボーダー、低コントラスト、非活性。
  - フッター: 区切り線 + タグライン + `repo-note`。
- **共通レイアウト規約**
  - `max-width: 900px` 中央寄せ、`clamp()` によるレスポンシブ余白/フォントサイズ。
  - 各ゲーム画面にも「ポータルへ戻る」導線を統一デザインで設置する(未実装 — 要検討)。
- **実装方針**: 上記トークン・コンポーネントを `shared/moku-ui.css` に切り出し、各ゲームHTMLで `<link>` または `<style>@import` して再利用する。
- **音の ON / OFF の切り替えは置かない**(2026-12-04〜、保護者の判断「端末の音量で代わりにできる」): 🔊 のアイコン・「Sound: On」のメニューなどは全ゲームから外した(21本)。前に OFF にした人の保存した設定は読まず、いつも音ありで始まる(Moku Bridge は古い `moku:moku-bridge:muted` を読み込み時に消す)。例外は Moku Watch 6 Lazy の時計の中の Settings アプリの「Sound」(時計の設定として残す)と、Classic の2本(凍結)。単語を読み上げる 🔊(Moku Kata-Kata)や鳴き声を聞く「🔊 Listen」(Moku Night Jungle)は切り替えではないので残す。新しいゲームにも作らない。`backend/test/pages.test.js` が確かめる。
- **言語(2026-10-24 確定)**: ハブ(`index.html` / `hub.html`)もゲーム本編も、プレイヤーに見える文言(UI・HUD・ボタン・ダイアログ・トースト・説明文・ゲーム内テキスト)は**すべてシンプルな英語**にする(英語学習・グローバル展開のため)。日本語はコードのコメントと開発用ドキュメントだけに使う。以前の「ゲーム本編は日本語UIのままでよい」という規定は廃止。日本語UIが残っているタイトルは「未決事項」を参照。
  - 例外(2026-11-08): Sir CEO Moku(`ceo-moku.html`)だけは日本語モードに切り替えられる(英語が初期値。§13)。

## 4. 「ポータルへ戻る」導線 / タイトル画面の共通フレーム

**この章は実装済みパターンに合わせて更新済み(2026-08-11)。** 当初案の丸ボタン(`.moku-back`)は採用されず、実際には全タイトルが以下の3点セット(HTML固定要素、canvas描画ではない)をタイトル画面にのみ表示する方式に収束している。

- **`#title-frame`**(**2026-11-26 から全ゲームで出さない**。保護者の声「外側を囲む線をなくせる?」。要素とスタイルは残し、各ページの `<div id="title-frame">` の直前の `<style>` の `#title-frame { display: none !important; }` で隠す。新しいゲームも同じ。Classic の2本(`*-classic.html`)は凍結なので枠が残る。`backend/test/pages.test.js` が確かめる): 以前は画面全体を囲む二重線枠だった。`position: fixed; inset: 14px;` の外枠(3px, `var(--hi)`)+ `::after` による内枠(inset 5px, 1px, `var(--lo)`)。角丸10px/8px。
- **`#hub-link`**: 右上に固定配置する `<a href="hub.html">🦉 Home ▶</a>`(2026-08-14〜英語表記に統一。2026-11-26 に保護者の依頼で「🦉 Moku Series ▶」から「🦉 Home ▶」に変えた。Classic の2本は凍結なので前のまま。`backend/test/pages.test.js` が確かめる)。行き先はゲーム一覧の `hub.html`(2026-11-21〜。`index.html` はログイン後は「Welcome back」の入口の画面なので、タイトルに戻ったように見えた。Sir CEO Moku / Moku Bridge / Moku Chess / Moku Watch 6 Lazy がそうなっていた。`backend/test/pages.test.js` が全ページを確かめる)。ゲームごとの `--hi` を文字色に使い、2.2sの緩いパルスアニメーションを掛ける。
  - 例外: Moku Badminton(`moku-badminton.html`、2026-11-27、保護者の依頼)は、文字を「🏠 Home」にして紙の丸いボタンの見た目にする(行き先は同じ `hub.html`)。ほかのゲームは「🦉 Home ▶」。
- **`#buildInfo`**: 左下に固定配置するバージョン表記。詳細は5章。
- **表示タイミング**: 3要素とも「タイトル画面でのみ表示」。`body.on-title` のようなクラス、または各ゲームの画面遷移関数内で `style.display` を直接切り替える方式のいずれでもよい。プレイ中は必ず非表示にする。
- **実装例**: `angry-mokumoku.html` / `shiri-of-moku.html` / `mokuball.html` を参照。
- **横向き専用タイトルの場合**: `angry-mokumoku.html` と `mokuball.html` はゲーム内容上、横持ち固定(landscape-only)。`@media (max-width: 900px) and (orientation: portrait)` 相当の条件で `#rotate-hint`(回転を促す全画面オーバーレイ)を表示し、同条件で `#title-frame` / `#hub-link` / `#buildInfo` / ゲーム本体を非表示にするパターンを両タイトルで踏襲している。縦持ち基本のタイトルではこの節は不要。
  - Flying Moku(2026-11-15、v1.4.0〜)も横向き専用。縦持ち(幅 1100px 以下)では `#rotate-hint` を出し、その間はゲームを止める。プレイ中の上の表示はミニマル: 左上に ◀(ハブ)とモードの印(Free Flight 以外はアイコンだけ。押すとガイド)、上のまん中にモードごとのピル1つ(Free = 集めた数 / Quest = お題と進み具合 / Real-World = 町 / Art = 進み具合)、右上に ☰(Day/Night・Switch Mode・Collection・Rest / Perch・Sound などはこの中)と小さいレーダー。

## 5. バージョン / 最終更新日時の表示

各ゲームのタイトル画面左下に、目立たないバージョン表記を英語で置く。

- **表示**: `v<version> · Updated <Mon D, YYYY>`(例: `v1.0.0 · Updated Aug 10, 2026`)。日付は英語表記(`Aug 10, 2026`)固定、和暦・スラッシュ区切りは使わない。
- **配置**: 画面左下 `position: fixed`、`env(safe-area-inset-*)` 考慮。`#hub-link`(右上)と対になる位置。
- **見た目**: `color: rgba(255,255,255,0.28)` 程度の低コントラスト、`font-size: 10.5px` 前後。ゲームのアクセントカラーは使わず、常にニュートラルな白の低透明度にする(視認性より控えめさ優先)。
- **表示タイミング**: `#hub-link` / `#title-frame` と同じタイミングでのみ表示(タイトル画面のみ。プレイ中は非表示)。
- **id**: `#buildInfo` で統一。
- **バージョンの更新**: そのゲームに実質的な変更を加えたセッションが、`v<major>.<minor>.<patch>` を適宜インクリメントし、日付を更新する。運用ルールの詳細(何が minor/patch にあたるか等)は今のところ決めておらず、各セッションの裁量に委ねる。

## 6. ゲーム記録集約API(共通ランキング基盤)

Mokuシリーズ全体で使う軽量な共有バックエンド。§1の「外部通信なしでも起動できることを基本とする」方針を維持したまま、
各タイトルが任意でランキング機能を追加できるようにするための共通規約。

- **現在の実装方針: Dreamlo(外部ホスト型リーダーボードサービス) + HTTPSプロキシ**
  - 自前インフラほぼ不要、キー発行のみで使える無料サービス。開発工数を抑えるため採用。
  - タイトルごとに**別々のDreamloリーダーボード**(別々のpublic/private keyペア)を作成する。1リーダーボード共有にしない(下記の理由による)。
  - Dreamloの無料枠は**1リーダーボードにつき上位25件まで**保持(それ以降は最下位が押し出される)。同名で再送すると高い方のスコアだけが残る(自己ベスト管理は不要、Dreamlo側で自動)。ランキング表示用途としてはこの挙動で十分。
  - **⚠️ DreamloのURLは`http://`のみ**(HTTPS化は有料寄付が必要)。GitHub Pages等HTTPS配信のゲームから直接叩くとMixed Contentでブラウザにブロックされるため、`dreamlo-proxy/`(Lambda 1関数、HTTPS入口はFunction URLまたはAPI Gateway)経由で使う。ACMや独自ドメインは使わない。
  - **private codeはクライアントに渡さない**。ゲームHTMLは誰でもソースを閲覧できる公開ファイルのため、Dreamloの書き込み用private codeをクライアント設定に含めるとランキングを自由に改ざんされる。`dreamlo-proxy`が`gameId → {public, private}`のマッピングをLambdaの環境変数(`GAME_KEYS`)として保持し、クライアントは`gameId`とスコアのみを送る(Dreamlo自体のURLやキーは一切意識しない)。仕様・デプロイ手順・**デプロイ済みのProxy base URL**は [`dreamlo-proxy/README.md`](dreamlo-proxy/README.md) を参照。
  - クライアント側ヘルパー: [`shared/moku-scores.js`](shared/moku-scores.js)(`MokuScores.configure({ proxyBaseUrl, gameId })` / `submit` / `fetchTop`)。
  - 外部サービス依存のため、可用性・改ざん耐性はコントロール外。数百人規模のカジュアル用途と割り切る。
- **将来の代替/拡張案: 自前ホスト(API Gateway + Lambda + DynamoDB)**
  - 実装済みテンプレートが `backend/`(AWS SAM)にある。仕様は [`backend/API_SPEC.md`](backend/API_SPEC.md) / デプロイ手順は [`backend/README.md`](backend/README.md)。
  - Dreamloで要件を満たせなくなった場合(25件超の保持、改ざん対策、独自ロジック等)の移行先として保持。
  - 2026-10-24〜 同じスタックに §10 のアカウント / クラウドセーブ API(`/auth/*` `/save`)を同居させている。スコアAPI(`/scores`)は引き続き予備。
- **通信タイミング(opt-in、Dreamlo/自前どちらの実装でも共通)**: 常時通信はしない。ゲーム側が明示的に呼ぶのは以下のみ。
  - スコア確定時にベストスコアを送信
  - ランキング画面を開いた時のみ取得を呼ぶ
  - 通信失敗時もローカルの `localStorage` 記録(§2)を正とし、プレイ継続に影響させない。
- **プレイヤー識別**: ゲストはデバイスごとのUUIDを`localStorage`の`moku:deviceId`(全ゲーム共通、ゲームIDのnamespaceを付けない)に保存し、プレイヤーキーとして使う。ログインは任意(§10)。ログイン中は `shared/moku-scores.js` がセッショントークンを送り、プロキシがアカウントの表示名+検証済みタグ `#u…` に置き換える(ゲスト名は `#u` で始まるサフィックスを使えない)。
- **`gameId`**: ファイル名(拡張子なし、`kebab-case`)と一致させる。例: `angry-moku-battle-royal`。Dreamloのリーダーボード名にもこれを使う。
- **新規タイトルがランキングを実装する場合**: そのタイトル専用のDreamloリーダーボードを作成し、`dreamlo-proxy`の`GAME_KEYS`環境変数にそのタイトルの`gameId`とpublic/private keyを追加する(要AWSコンソール/デプロイ操作)。クライアント側は`shared/moku-scores.js`を`<script>`で読み込み、`MokuScores.configure({ proxyBaseUrl, gameId })`を呼ぶだけでよく、Dreamloのキーには一切触れない。

## 7. ハブ画面へのDashboard統合(2026-08-14〜)

`dashboard.html` は廃止し、統計テーブルはハブ(`index.html`)自体に `#statsTable` として埋め込み済み。各ゲーム名+主要スタッツ(Lv./スコア/コインなど)を1行ずつ、レスポンシブな2〜3列グリッドで表示する。ロジックは旧`dashboard.html`のものをそのまま移植(localStorageのみ参照、ネットワーク通信なし)。新規タイトルを追加する際は、この`GAMES`配列(index.html内のJSブロック)にも1エントリ追加すること。

**ゲーム一覧のリデザイン(2026-10-13〜、`hub.html`)**: 旧来の「全タイトル同サイズのカードグリッド(枠線+絵文字+説明文)」を廃止し、以下の構成に変更した。
- **Today's Pick**: 1日1本を大きなバナーで紹介(実際のゲーム画面スクリーンショット背景)。候補はプレイ画面が撮れているタイトルのみ(`FEATURED` 配列)。
- **Continue**: `moku:played:<card>` のタイムスタンプが新しい順に最大3本。未プレイなら非表示。
- **ジャンル棚**(`SHELVES` 配列): Action & Sports / Puzzle & Brain / Cozy & Create / Party & Arcade / Live in ASIA(2026-11-18〜、東南アジアを事実で楽しく知るゲーム。CLAUDE.md §2。2026-11-20 に一番下へ)。各ゲームは「遊びの内容を想起させるモノ」のアイコン(`icons/games/<gameId>.svg`)をアクセントカラーの角丸タイルに載せて表示。Mokuのキャラ絵は並べない。
- **詳細シート**: タイルを押すと開く。スクリーンショット(`screenshots/<gameId>.jpg`)・説明文・ローカル進捗(`GAMES[].badge()` / `progress()`)・Playボタン。
- **NEW表示**は `CATALOG[].newUntil` の日付まで自動で出る(付けっぱなしにしない)。
- **一斉公開**(2026-11-20〜): `CATALOG[].opensAt`(時刻とタイムゾーンつき)を書いたタイトルは、その時刻までハブの `CATALOG` から外す(棚・詳細シート・My Games・Achievements に出ない。中身が空の棚は出さない)。ハブを開いたまま時刻を過ぎたら、見えている時に読み直す。ゲームのページも同じ時刻まで「Coming soon」だけを出す(ページの `<head>` の `OPENS_AT`。**両方そろえる**)。プレビュー(`*.pages.dev`)・localhost・ファイルを直接開いた時はすぐ見える。Live in ASIA の5本は 2026-11-21 16:00 マレーシア時間(`hub.html` の `RELEASE_ASIA`。保護者の依頼で 13:00 から変更)。公開前は、ハブの Special Events の下に**告知バナー**「🎁 Coming Soon」を出す(`buildTease()`。ゲームの名前と中身は内緒で、5つの「?」と公開日時・「Opens in 5h 28m」のカウントダウンだけ。公開の時刻に消える)。開発用に `hub.html?tease=1` でプレビューやファイルでも公開前の見え方を試せる。公開のあとは同じ欄が **お知らせ「🎉 Just Arrived!」** になり、Special Events より上に移る(`buildArrive()`)。
- **告知のバナーの中身**(2026-11-27〜): 公開前のタイトルの `CATALOG[].tease`(`{ flag, title, tag }`)があれば、名前を出して告知する(「🎁 Coming Today」/ 別の日なら「Coming Soon」、`flag` の絵文字・`title`・`tag`・その色・カウントダウン)。`tease` がなければ Live in ASIA の時のように名前は内緒の5つの「?」。いちばん早く公開するタイトルのものを出す。第1号は **Moku Badminton**(`moku-badminton.html`、`RELEASE_BADMINTON` = 2026-11-27 16:00 マレーシア時間、保護者の依頼。ハブの Action & Sports の棚、Achievements は Longest Rally、My Games は勝った大会の数 n / 24(2026-12-07 に BWF の大会がある地域の 20 大会を足した。v0.13.0 からシングルスの部のカップがあれば「· 🧍 n / 24」も。進み具合と Completed はダブルスの 24 だけ、Longest Rally は両方の部で共通。2026-12-08 から詳細シートの Play は「👥 Doubles」「🧍 Singles」の2つ(`CATALOG[].modes`、ページに `?mode=doubles` / `?mode=singles`。ゲームの中の切りかえはなくした。`?mode=` のない Continue などは前に遊んだ部)。ページの `OPENS_AT` も同じ時刻)。
- **Just Arrived**(2026-11-26〜、保護者の依頼「New Game が追加されたときは1週間くらい目立つように」): 新しいゲームはハブに来た日から **7日間**(`ARRIVE_DAYS`)、ハブの Special Events の上の「🎉 Just Arrived!」に出る。来た日は `CATALOG[].arrived`(`'YYYY-MM-DD'`。なければ `opensAt` の日)。**新しいタイトルを足す時は `arrived` に公開する日を書く**。1本なら名前・一言・アイコン・「Take a look ›」(詳細シート)、何本かあればアイコンを新しい順に並べ、みんな同じ棚なら棚の名前と「See the shelf ›」。✕ はその時に出ているゲームだけをこの端末で消す(`moku:hub:arrive-seen` = カードキー → 日付。次に来たゲームはまた出る。前の `moku:hub:arrive-asia` はその5本を消したものとして読む)。`arriveUntil` を書くとその日まで出す(Live in ASIA の5本は 2026-12-05)。棚の中のゲームがみんな NEW の間は、棚の見出しにも NEW。
- **新しいモードのお知らせ**(2026-12-08〜、保護者の依頼「リリースは告知と共に」): 今あるゲームに大きな新しいモードを足した時は、`CATALOG[].news = { day, until?, flag, eyebrow, title, tag, go, q }` を書く。`day` から7日間(`until` があればその日まで)、Just Arrived と同じ欄に「✨ New in <ゲーム>!」のカード(ゲームのアイコンで詳細シート、`go` のボタンで `<gameId>.html?<q>` へ)。新しいゲームの Just Arrived が出ている間はそちらが先。✕ は `moku:hub:arrive-seen` に `news:<カード>:<day>` を書く(次のお知らせはまた出る)。第1号は Moku Badminton のシングルスの部(2026-12-08)。
- 表示用データは `hub.html` の `CATALOG`、進捗ロジックは従来どおり `GAMES`(同じ `card` キー)。新規タイトル追加時は両方+`SHELVES`+アイコンSVG+スクリーンショットを追加する。
- **Moint の印**: `CATALOG[].moint` があるゲームはタイルの左上に金色のMコイン、詳細シートに「Earn Moints」(§13)。
- **マルチプレイの印**(2026-10-30〜): `CATALOG[].multi = { how }` があるゲーム(友達とオンラインで遊べる。§14)はタイルの左上に青い「2人」バッジ(Mコインがあればその右)、詳細シートに「Play with Friends」。今は Moku Chess(Play a Friend)/ Moku Bridge(Challenge a Friend)/ Moku Word Riddles(Riddle Race)/ Moyomoyo(Multiplayer)/ Moku Wolf(Multiplayer)。
- **Find a game(探す・見やすくする、2026-12-10〜)**: Today's Pick の下に検索ボックス・絞り込みチップ・表示の切り替えを置く(`hub.html` の `#findSection`、`buildFind()` / `renderFind()`)。検索はゲーム名・ジャンル・一言・説明を空白区切りの全部の語で絞る。チップは「All / With friends(`multi`)/ Earn Moints(`moint`)/ Live in ASIA / New」で重ねがけ(AND)。**チップのアイコンはシステムの絵文字ではなく、ゲームのアイコンの絵(顔の Moku・Moint コイン・Where's Moku? の地図とピン・Funny Bowl のきらめき)から作った SVG**(`FIND_ICONS`)。表示は Shelves(今までの棚)/ Grid / List。検索か絞り込みをしている間は、Shelves でも Grid の結果に切り替わる(棚と Continue は隠す)。Grid / List は並べ替え: Most played(全プレイヤーの `plays` の合計、§10 Achievements)/ Newest(`arrived` +7日 か `newUntil`)/ A–Z / Recently played。見え方と並べ替えは `mokuhub:find`(同期しない)に覚える。
- **引っぱって更新(Pull to refresh)**(2026-11-21〜): Home の一番上で画面を下へ引っぱって離すと、ハブを読み直す(`hub.html` の末尾のスクリプト。丸い矢印 `#ptr`: 引くと下に出て、線(72px)を越えると矢印が上向き、離すとくるくる回って `location.reload()`)。タッチ端末だけ。My Moku / Hollow / Achievements・ゲームの詳細シート・ポップアップ・下部メニューの上では動かない。引いている間はブラウザ自身の更新とページのバウンスを止める(`overscroll-behavior-y: contain` と `touchmove` の `preventDefault`)。最新のゲームを取り直す時は今までどおり My Moku の「↻ Get the latest games & updates」。
- **Invites**(2026-10-31〜): ハブの一番上(Today's Pick の上)に、友達が待っているマルチプレイを最大4件出す(ログイン中だけ。なければ欄ごと出さない)。招待されてまだ入っていない部屋(Moku Wolf / Moyomoyo / Riddle Race のロビー。`GET /rooms?game=` の `joined: false`)→ 友達のチャレンジでまだ遊んでいないもの(Moku Bridge。`GET /challenges` の `yourTurn` で自分が作っていないもの)→ 自分の番のオンライン対局(Moku Chess。`GET /matches` の `yourTurn`。相手が指してから管理画面の「対局のお知らせを出す時間」(初期値24時間)たったものは `inviteExpired` で出さない。対局は残り、Moku Chess の Your games から続けられる。2026-11-09〜)の順。開いた時・タブに戻った時・1分おきに読み直す(10秒以内の読み直しはしない)。どれかの API が失敗してもその分を出さないだけ。
  - ボタンは各ゲームへの直リンク: `moku-wolf.html?join=<コード>` / `moyomoyo.html?join=` / `moku-word-riddles.html?join=` / `moku-bridge.html?challenge=<id>` / `moku-chess.html?match=<id>`。ゲーム側はページを開いたらその部屋・対局に入り、URL からクエリを消す(再読み込みでくり返さない)。新しいマルチプレイのゲームは `hub.html` の Invites の `GAMES`(と部屋なら `ROOM_GAMES`)に足し、ゲーム側にも同じ直リンクを入れる。
- **アイコンの角丸**(2026-10-30〜): ゲームアイコンのタイルは `border-radius: 18%`(以前は 26%。少し四角に寄せた)。My Games の行のアイコンも同じ、Achievements のカードの小さいアイコンは 8px。

**ハブ背景の写真化(完了、2026-08-14)**: 手描きSVGシルエットは廃止し、`backgrounds/<city>.jpg`(都市ごとに1枚、JPEG・軽量化済み)を実背景として採用。時間帯ごとの見た目は画像を差し替えず、CSSの `filter`(brightness/saturate/hue-rotate)+ `mix-blend-mode: multiply` の色調オーバーレイのみで作る。太陽/月の可動域は狭い帯に収めてある(`hub.html` は上部バーの高さ(28〜40px)でプロフィールカードに重ならない、`index.html` は上部バーのすぐ下(画面の高さの6〜9%))。新しい都市を追加する場合は `backgrounds/<key>.jpg` を追加し、`hub.html`/`index.html` 両方の `PLACES` 配列にエントリを足すだけでよい。

**背景ローテーションの粒度(2026-08-15更新)**: 当初は「訪問者のローカル曜日」だけで都市を1つに固定していたため、同じ曜日にアクセスすると丸1日同じ都市(例: 土曜だけ常にOtherworld)しか見えないという報告があった。これを修正し、`slot = dayOfWeek * 4 + bandOrder(morning=0/day=1/evening=2/night=3)`、`place = PLACES[slot % 7]` という式で、時間帯(1日4回)が変わるたびに都市も切り替わるようにした。7都市 × 4時間帯 = 28通りのスロットが1週間でちょうど1周し、各都市は週4回、毎回違う時間帯の光で登場する。

## 8. ブランド素材とタイトル画面ヒーローマスコット(2026-08-14〜)

- **`brand/` ディレクトリ**: シリーズ共通のマスターイラスト置き場。アプリアイコン書き出し用の `icons/` とは別。
  - `brand/mokumoku-hero.png` — モクモクの高精細マスターイラスト(透過PNG、正方形、キャラがフレームの大部分を占める構図)。
  - `brand/moku-series-wordmark.png` — 「MOKU SERIES」ロゴタイプ素材(未採用。現状ハブは2段組みCSSテキストのロゴ実装を使用 — 下記参照)。
- **ハブのマスコットバッジ**: `index.html` ヘッダーは `brand/mokumoku-hero.png` を円形クロップし、レインボーリング(`conic-gradient`)をCSSで再構築して表示する(`.owl-badge` / `.owl-inner`)。素材自体にはリングを焼き込まない。
- **ハブのロゴタイプ**: 画像化はせず、CSSで「MOKU」(白・太字)を上段、「SERIES」(レインボーグラデーションの `background-clip: text`)を下段に2行組み。
- **各ゲームのタイトル画面ヒーローマスコット**: モクモク(フクロウ)がタイトル画面の主役として登場するタイトル(Angry Mokumoku / MK Mobile / Angry Moku Battle Royal / Shiri of Moku / Mokuball)は、タイトル画面だけ `brand/mokumoku-hero.png` を使ったHTML `<img>` に統一済み。**ゲームプレイ中に描画される `drawMokumoku()`(スリングで飛ばす鳥、選手アバター、チャット中の反応する顔など)は対象外・変更しない** — あくまで各タイトルのタイトル画面という「静止した1カット」だけを高精細イラストに差し替える。
  - Moyomoyo はモクモクではなく独自キャラ(グミ)が主役のため、この置き換え対象外。
  - 実装パターン: `<img>` にタイトル画面用のCSS(`width`/`object-fit: cover`/`object-position: center 30%`/浮遊アニメーション/ゲームごとのアクセントカラーで `drop-shadow` グロー)を当て、`#title-frame`・`#hub-link`・`#buildInfo` と同じタイミング(タイトル画面のみ)で表示・非表示を切り替える。
  - canvas内部座標を基準に配置する場合、`#wrapper` がcanvasぴったりのサイズでない実装(flexで中央寄せしているだけ等)では、canvasだけを包む専用コンテナ(例: `#canvasBox { position:relative; display:inline-block; line-height:0; }`)を追加してから、その中に `%` 指定で `<img>` を重ねること(MK Mobileがこのパターン)。
- **タイトル画面の英語化(2026-08-14〜)**: ハブに合わせて、各ゲームの**タイトル画面のみ**を英語表記に統一した(`#hub-link` のラベル `🦉 Moku Series ▶` 含む)。2026-10-24 以降はゲーム本編も英語に統一する方針になった(§3)。

## 9. MAINページとハブのローカル集計XP(2026-08-14〜)

- **`main.html`(新規)**: シリーズの入口となるシンプルなスプラッシュページ。マスコットバッジ・2段ロゴ・タグライン・「▶ Get Started」ボタン(`index.html`へ遷移)のみのミニマル構成。背景はハブと同じ写真+時間帯グラデーションシステムをそのまま複製している(`PLACES`/`BANDS`/`updateSky()`ロジック共通)。「What's Moku Series?」の説明トグルボタンを備える。設定歯車は非活性のプレースホルダー。ログイン導線は 2026-10-24 に §10 で実装した(API未設定の環境では従来どおり `Log In (Coming Soon)` のまま)。
- **ハブのグリーティング + Lv/XPバー**: `index.html` ヘッダーに「Hello, Moku! What will you play today?」の挨拶文と、Lv./XPバー(`#xpBar`)を追加した。**サーバーもログインも一切使わず、`#statsTable`と同じ`GAMES`配列から算出する完全ローカル集計値**。
  - 各ゲームエントリに `progress()` 関数を追加(0〜1を返す、未プレイなら0)。ゲームごとの指標例: Angry Mokumoku = クリアLv/30、Shiri of Moku = 解放ステージ/20、Mokuball = 解放ステージ/5、Moyomoyo = ベストスコアとQuestベストをそれぞれ3000点で正規化し50%ずつ合算、MK Mobile・Battle Royalはポイント/レベルを適当な上限値で正規化。
  - `XP_PER_GAME = 400`、`XP_PER_LEVEL = 200`。全ゲームの `progress() * 400` を合算して総XPを算出し、`Lv = floor(総XP / 200) + 1`。全ゲーム未プレイ(総XP = 0)の場合はXPバー自体を非表示にする(`#xpBar.has-xp`)。
  - 新規タイトル追加時は `progress()` も忘れずに追加すること(`#statsTable`の`read()`とセットで管理)。

## 10. アカウント / クラウドセーブ(2026-10-24〜)

**2026-10-25〜 ゲームとハブ(`hub.html`)はログインした人だけが遊べる**(それまではログイン任意だった)。

- **ゲート**: [`shared/moku-gate.js`](shared/moku-gate.js) をハブと全ゲームの `<head>` の先頭(`shared/moku-errors.js` の直後)で読み込む。保存済みのセッション(`moku:account:token` と `moku:account:user`、トークンの `exp` が未来)がなければ、描画前に `index.html?next=<そのページ>` へ `location.replace` する。`index.html` はログイン画面を開き、ログインして同期が終わると `next` のページへ戻す(`next` は `<英小文字・数字・->.html` だけ受け付ける)。開いている間にサーバーがトークンを拒否した(管理者がPINやIDを変えた)時や、別のタブでログアウトした時も `index.html` へ送る。
- **対象外**: `index.html`(入口・ログイン)と `admin.html`(管理者専用のログイン)。
- **判定は端末内だけ**(トークンの有効期限を見るだけ)なので、ログイン済みならオフラインでも遊べる(§1)。`moku-account.js` も期限切れのトークンはログアウト扱いにする(ゲートと `index.html` の判定を同じにして、行ったり来たりしないため)。
- **プレビューモード**(2026-11-19〜): Cloudflare Pages(プロジェクト `moku-ai`)が、ブランチに push するたびにそのブランチ専用のアドレス(`<ブランチ>.moku-ai.pages.dev`)を作る。マージする前にスマホで動きを確かめる用。`*.pages.dev` では、ゲートはログインを求めず、`moku-account.js` はクラウドセーブとログインを止める(本番のアカウント・セーブ・Moint に何も届かない。保存はそのアドレスの端末の中だけ)。画面の上のまん中に小さく「PREVIEW」(`moku-gate.js` が出す。`index.html` はゲートを読まないので出ない)。ログインが必要な機能(マルチプレイ・Achievements・Hollow の友達)はプレビューでは確かめられない。
- **効く場所**: ページを配信しているすべてのアドレス(`aohaus.github.io`、Cloudflare 経由の `dechatgpt.com/Moku-ai/`、`npm run dev` の localhost:3000、今後増えるドメインも)。新しいドメインからゲートを素通りできないよう、許可リストではなく「開発用だけ除外」にしている。除外はファイルを直接ブラウザで開いた時と、localhost の 3000 番以外のポート(開発用)。
- **公開アドレス**: `https://aohaus.github.io/Moku-ai/`(GitHub Pages)と、それを Cloudflare でマスクした `https://dechatgpt.com/Moku-ai/`。API の CORS は両方を許可している(`backend/template.yaml` の `AllowedOrigin` / `ExtraAllowedOrigin`)。`localStorage` はアドレスごとに別なので、片方でログインしてももう片方では未ログイン。進捗はクラウドセーブで同じになる。
- **限界**: GitHub Pages は静的ホスティングなので、これはブラウザ側の入口のチェック。ふつうの訪問者は入れないが、ページのソースを読める人を完全には止められない。
- **新しいゲームを足す時は、`<head>` の `moku-errors.js` の直後に `<script src="shared/moku-gate.js"></script>` を入れること。**

- **想定規模**: 最大100アカウント(`MaxUsers`)。iPhone / iPad / Android / PC など複数端末から同じアカウントで遊ぶ。
- **ログイン方式**: プレイヤーID(英数字 `-` `_` 3〜16文字、大文字小文字は区別しない)+ PIN(数字)。メールアドレス不要(主な利用者は小学生)。
  - **PIN の決まり**(2026-12-15〜、保護者と決定): 新しく作る PIN と変える PIN は、管理画面の設定 `auth.pinMinLength`(初期値 **6 桁**、4〜8)以上・8 桁まで。同じ数字の並び・連番に加えて、短い並びのくり返し(`1212` `123123`)・`112233`・左右対称(`123321`)・日付(`DDMM` `MMDD` `DDMMYY` `MMDDYY` `YYMMDD` と 8 桁の日付、1940〜2039 年)も `weak_pin` で使えない(きょうだいや友達が最初に試す誕生日をふせぐ。6 桁の約 9% が使えない)。英字や記号を混ぜる決まりは作らない(子どもは忘れたりメモしたりして、かえって弱くなる。長さで強くする)。**前の 4〜5 桁の PIN はそのままログインできる**。管理画面の「👥 ユーザー」に「PIN 4 桁(短い)」の印が出るので、保護者が「編集」で新しい PIN にして、口で伝える(保護者と決定)。桁数はログインした時と PIN を決めた時にプロフィールの `pinLen` に残す(PIN そのものは残さない。まだログインしていない人は「まだ不明」)。
  - **PIN のハッシュのペッパー**(2026-12-15〜): 6 桁は 100 万通りしかなく、テーブル(DynamoDB)の写しが漏れると手元で全部試せてしまう。そこでサーバーは、Lambda の設定にだけある AuthSecret から作った鍵(ペッパー)を PIN に混ぜてから scrypt にかける(`backend/src/pin.js`、`scrypt2$…`)。テーブルだけでは解けない。前の形のハッシュと、保護者の `scripts/accounts.js` が書いたハッシュ(CloudShell には AuthSecret がない)は、次にログインした時に書き直す。管理画面のパスフレーズも同じ。**AuthSecret を変えると全員の PIN とパスフレーズが使えなくなる**ので、変えたら決め直す(`backend/README.md`)。ネットからの当てずっぽうは、今までどおりロック(5 回で 15 分〜24 時間)で防ぐ。
  - 新規登録には**招待コード**が必要(`InviteCode`。保護者が配る)。上限人数に達すると登録不可。
  - PINを5回連続で間違えるとそのIDを15分ロック(以降5回ごとに30分→60分…最大24時間)。API全体にもレート制限あり。PIN忘れ・ロック解除は保護者が `backend/scripts/accounts.js` で行う。
  - 表示名(ランキング用、12文字まで)はIDとは別。IDはランキング等に**公開しない**(ログイン情報の半分のため)。公開用には `#u` + 5桁のタグを使う。
- **バックエンド**: `backend/`(AWS SAM)。`/auth/*` と `/save` を既存の HTTP API に追加。DynamoDB `moku-accounts` テーブル。仕様は [`backend/API_SPEC.md`](backend/API_SPEC.md) の「Accounts」。
- **クライアント**: [`shared/moku-account.js`](shared/moku-account.js)。
  - ハブ(`index.html` / `hub.html`): `<script src="shared/moku-account.js"></script>` + `[data-moku-account]`(ログインボタン/アカウントチップの差し込み先)+ `[data-moku-greeting]`(「Hello, <名前>!」に置き換え)。ページ表示時に同期する。
    - `hub.html` は下部ナビの右端が **My Moku** タブ(着せ替えた Moku のアイコン。下の「My Moku 画面」を開く)。`index.html` はログイン前と後で画面を切り替える(2026-10-25〜。`<html>` の `is-in` クラス、`.guest-only` / `.member-only`)。ログイン前は Moku のバッジ+大きいロゴ+Get Started+幅広のカード型ボタン(`data-moku-account="wide"`。☁️ Log In+説明文+光が流れるアニメーション、`data-moku-new-until` の日付まで NEW バッジ)。ログイン後は Moku Closet で着せ替えた Moku(`MokuMoint.outfitSVG()`)+「Welcome back, <名前>!」+Moint 残高と保存状態(`MokuAccount.statusText()`)+▶ Play Games(ハブへ)+小さいロゴ、右上にアカウントチップ(`data-moku-account`)。Share Moku Series / Add to Home Screen は右上の「⋯」メニュー(ハブの「⋯」も Add to Home Screen / Share Moku Series)。Total Played・Achievements はハブだけに置く。
  - ゲーム: `<script src="shared/moku-account.js" data-mode="background"></script>` を `</head>` 直前に1行足すだけ。UIは出さず、ページを閉じる/隠す時に進捗をアップロードする。未導入のゲームの進捗も次にハブを開いた時に同期される。
  - APIのURLは `moku-account.js` 冒頭の `API_BASE_URL`(2026-10-24 デプロイ済み: `https://d6hl1cxi0i.execute-api.ap-southeast-5.amazonaws.com`、呼べるのは `https://aohaus.github.io` と `https://dechatgpt.com` からのみ)。`npm run dev`(localhost:3000)では常に `server.js` のモック(招待コード `moku-dev`、メモリ保存)を使う。`API_BASE_URL` が空ならログインUIを出さない。
- **同期対象**: `localStorage` のうち `moku:` `moku_` `moyomoyo-` `amoku-` で始まるキー全部(`moku:deviceId` `moku:account:*` `moku:sync:*` は除く)。**新規タイトルはこのどれかの接頭辞のキーを使うこと**(§2の `moku:<gameId>:<key>` 規約に従えば自動で対象になる)。
- **同期ルール**: クラウドセーブは全キーのスナップショット+リビジョン番号(上限300KB)。端末側だけ変化→アップロード、クラウド側だけ変化→ダウンロードしてページ再読み込み。
  - **両方変化したらキーごとに自動でまとめる**(2026-10-25〜): 前回の同期で記録したキーごとのハッシュ(`moku:sync:state` の `keys`)を基準に、片側だけで変わったキーはその側を採用。Moint の財布(`moku:moint:wallet`)は「クラウドの残高 + この端末で前回の同期から増減した分」で足し合わせる(基準の残高は `moku:sync:state` の `wallet`)。`moku:stats:*` `moku:played:*` はこの端末のものを採用。まとめた結果をアップロードしてから端末に書き、ページを再読み込みする(書く前に失敗してもやり直せる。Moint を二重に数えない)。アップロードの前に `moku:sync:pending`(端末側の元の状態と、できあがるはずのセーブのハッシュ)を書いておき、サーバーには届いたのに返事が途中で切れた場合は、次の同期でそれを基準にする(同じ増減を二度足さない)。
  - **同じゲームのセーブが両方で変わった時だけ**「クラウド / この端末」を選ばせる。その時の画面は対象のゲーム名を出し(例「You played Moku Bridge here and on another device」)、選んだ側はそのゲームのキー全部にまとめて使う(Moku Kart のコイン・持っているカート・選んだカートのように、1つのゲームが複数のキーに分けて保存しているため。混ぜると「クラウドのコイン+この端末で買ったカート」のような矛盾が起きる)。ほかはまとめたまま。
  - 前回の同期の記録がない端末(ゲスト進捗がある端末で初ログイン)は従来どおり全体で「クラウド / この端末」を選ばせる。
  - 経緯: 同じアカウントで2台(またはハブを開いただけでも `moku:stats:streak` などが変わる)を使うと、以前は毎回「どちらを残す?」になり、Cloud を選ぶとその端末でクリアした記録や Moint が消えていた。
- **ログアウト**: クラウドへ保存してから、その端末のMoku進捗を消す(兄弟で1台のiPadを共有する想定)。オフラインで保存できない時は「進捗を端末に残したままログアウト」を選べる。
- **My Moku 画面**(2026-10-25〜。旧「プロフィール」モーダルとハブ上部のカード類を1つにまとめた、プレイヤー自身のページ):
  - **開き方**: `hub.html#me`。ハブ上部の帯(着せ替えた Moku・「My Moku ›」ボタン)/下部ナビの My Moku タブ / `index.html` のアカウントチップ(`hub.html#me` へ移動)。古いリンク `hub.html#profile` も開く。下部メニューの 🏠 Home(またはブラウザの戻る・Esc)でハブに戻る。ゲスト(ゲートのない開発環境など)でも開ける。
  - **ハブ上部の帯**(`.me-strip`): 着せ替えた Moku+「Hello, <名前>!」+Lv/XP+Completed+Moint 残高・Daily。旧プロフィールカードと「My Moints」カードを1枚にした。2026-11-13 に「My Moku ›」ボタンと Closet ボタンをなくした(My Moku へは Moku をタップ か 下部メニューの My Moku、Closet は My Moku の Moku の「Dress up」から)。Moku が左、右に挨拶と Moint 行を縦に並べ、Lv/XP の行は下。Lv/XP/Completed の行は狭い画面で帯からはみ出さないよう、バーが縮む(`.me-strip #xpBar` の `min-width: 56px`)。Closet の隠し方は CSS(`.me-strip .me-strip-moints [data-moku-closet]`。Moint の帯は `shared/moku-moint.js` が My Moku 画面と共通で描く)。
  - **レイアウト**: 幅 820px 以上(横向き iPad・PC)は2列(左 330px 固定・スクロールしても残る/右は記録)。それ未満は1列。最大幅 1000px。
    - 左: 着せ替えた Moku(押すと Moku Closet)・表示名+`#u` タグ・Lv/XP/Completed・Moint 残高と Daily。その下にクラウド保存の状態+Save now / Change PIN / Log Out(/ 🛠 Admin)+Player ID(ゲストは ☁️ Log In)。
    - Player ID の下に目立たない文字リンク「↻ Get the latest games & updates」(2026-10-31〜): 新しいゲームが一覧に出ない・ゲームを開いても前のバージョンのまま、という時用(ブラウザが HTML をしばらくキャッシュするため)。`hub.html` をキャッシュを通さず取り直し(`fetch(..., { cache: 'reload' })`)、その中の `CATALOG` の `gameId` から全ゲームのページ+`index.html` / `hollow.html` も同じように取り直す(ブラウザのキャッシュも新しくなるので、次にふつうに開いた時に最新版になる。ボタンに「Updating… n / 全部」)。そのあと `?fresh=<時刻>` を付けてハブを開き直す。開いたあと `moku-account.js` がアドレスから `fresh` を消す。15秒たったら途中でも開き直す。進捗は localStorage にあるので消えない。
      - **結果の表示**(2026-11-07〜): 取り直している間のボタンは「Updating… n / 全部 · 1.2 MB」(読み込んだ量。ブラウザが通信量を出せればそれ、出せなければページの大きさ)。開き直したあと「✨ Up to date! 2 games updated · 2.7 MB downloaded」を一度だけ出し、ボタンの下の小さなメモは**「最後に押した更新の結果」**で、いまの状態を調べ直したものではない(ハブ画面そのものはブラウザが自然に取り直すので、新しいゲームがボタンを押す前に Home に出ることがある)。そのため言い方もそう書く: 「Last update: Nov 7 at 8:20 PM · about 777 KB」「Changed in that update: Moyomoyo, Moku Chess」(その更新でバージョンが変わったゲームの名前。最大3つ+ほか n 個。初回は出さない、変わっていなければ「No game had changed in that update.」)。さらに**「Added since: Moku Mall」**(2026-11-08〜): 前回の更新が知らなかったゲームのうち、いまのハブ(`CATALOG`)にあるもの。ボタンを押さなくても分かる。更新のたびにゲームのページ一覧を `mokuhub:update:last` の `games` に残し、ハブが `window.MOKU_GAME_PAGES()` で今の一覧を渡して比べる(`games` を残す前の古い記録では出さない)。**各ゲームのバージョン**(そのページの `#buildInfo`、例 `v1.8.0`)は My Games の各行の右端、最後に遊んだ時刻の下に小さく薄く出す(最後の更新で読んだ値。まだ一度も更新していない端末では出ない)。**最近更新されたゲーム**(2026-11-16〜): 更新のたびに、各ゲームの更新日(`#buildInfo` の「Updated Nov 15, 2026」。バージョンが変わったのに日付が前回の更新より古い時は、その更新で見つけた時刻)を `mokuhub:update:dates` に残し、7日以内(`hub.html` の `UPDATED_DAYS`)に更新されたゲームは My Games の上に新しい順に並べて、名前の横に「✨ UPDATED」、右下に「v2.9.0 · Nov 15」(金色)を出す。ほかは今までどおり最後に遊んだ順。My Games は遊んだことのあるゲームだけなので、まだ遊んでいないゲームの更新は出ない。`#buildInfo` の前にゲーム名が入っていても読む(例「Moku Future Run v1.7.0 · …」)。記録は同期しないキー `mokuhub:update:last` / `mokuhub:update:versions` / `mokuhub:update:dates`(このブラウザの中身の話なので)。`#buildInfo` がないゲームは「New since last time」に出ない。
    - 右: My Bests → My Games(幅が足りれば2列)→ Players。Badge Showcase(5つのバッジ)は 2026-11-13 に廃止した(今はなくてよいという判断。公開カードの highlights にも出さない)。
    - 縦持ち(幅 819px 以下の portrait)では、左の Moku と背景カードをカードの幅いっぱい(スマホで画面の約9割、最大 460px)に大きくする(2026-11-13)。
    - **📷 Save**(2026-12-06〜): Moku の左下(Dress up の反対側)のボタンで、着せ替えた Moku と背景カードを 1080×1080 の PNG にする(画面と同じ配置。背景がない時はクリーム色の紙のカード)。できた絵を見せる小さな画面の「⬇ Save PNG」で、iPhone / iPad は共有シート(「画像を保存」で写真へ)、PC はダウンロード(`my-moku-YYYYMMDD.png`)。絵を長押ししても保存できる。サーバーには送らない(`hub.html` の `makePicture()`)。
  - **分担**: 画面の骨組みと My Bests / My Games は `hub.html`。`shared/moku-account.js` が `[data-moku-name]` `[data-moku-tag]` `[data-moku-profile="account"]` `[data-moku-profile="players"]` を、`shared/moku-moint.js` が `[data-moku-doll]` `[data-moku-moint-bar]` を埋める。`hub.html` は `window.MOKU_PROFILE_PAGE = { open, isOpen }` を置き、アカウントのボタンはこれを開く(ない画面ではログイン中は `hub.html#me` へ、ゲストはログイン画面)。Change PIN / Log Out の確認は従来どおりモーダル。
  - **My Games**: ゲームごとに1行(アイコン・名前・一言サマリー・最後に保存された時刻)。新しい順。押すとそのゲームの詳細シート。サマリーは `hub.html` の `GAMES[].badge()`、一覧は `saveSummary(savedAt)`。時刻は下の保存時刻、なければハブから始めた時刻(`moku:played:<card>`)。ゲームとキーの対応は `moku:<gameId>:…` と `moku:completed:<card>`、古い形式のキーは `hub.html` の `LEGACY_SAVE_PREFIXES`。**新規タイトルは `GAMES` に `badge()` を書けば一覧に出る。**
  - **保存時刻**: 同期のたびに、前回の同期から値が変わったキーに現在時刻を記録する(`moku:meta:saved-at` = キー→時刻のJSON)。このキーもクラウドセーブ・引き継ぎコードに含まれるので、どの端末でも同じ時刻が見える。端末とクラウドが同じかどうかの比較では、この記録は無視してゲームのデータだけを比べる。初回ログインの端末では、既存のセーブはすべてその時刻になる。
  - **Players → The Hollow**(2026-10-26〜): My Moku 画面の一番下にあった Players の一覧は、下の Hollow 画面に移した(My Moku には「🌳 The Hollow」へのボタン)。
- **The Hollow**(`hub.html#hollow`、2026-10-26〜。下部ナビの左から3番目「🌳 Hollow」。旧「Ranking」の場所): みんなの Moku が1本の大きな木に集まる画面。
  - **表示**(2026-10-26 に「木の穴に1羽ずつ」から「1つの部屋にみんな」へ変更): 木の中の大きな部屋に最大5羽が一緒にいる。部屋は「鳥たちが森で拾い集めて組んだ隠れ家」: 壁は色も大きさもふぞろいな端材の板・樹皮・丸太の切り口・小枝を継ぎはぎ(釘あり)、床は土と落ち葉と小石、端に苔。少し暗いけれど温かい明かり(上の葉の隙間から差す木漏れ日の光の筋・ホタル・琥珀色に光るキノコ・まわりのビネット)。真ん中にわらで編んだ敷物。額縁は小枝の枠、名札は傾いた端材の板。壁と床の絵は `buildHollowScene()` が固定の乱数(同じ見た目が毎回出る)で SVG を組み立てる。幅 620px 以上は床に1列、スマホは手前3羽・奥2羽(少し小さく)。それぞれの Moku はその人が Closet で選んだ服・表情で、**Background はその人の真上の壁に掛けた額縁の絵**(なければ空の額)。Moku の下の木の名札に表示名・`#u` タグ・「● Online」/ 最終アクセス(「5 h ago」など)。自分には YOU。見出しに人数とオンライン人数。
  - **動き**: ふだんは少し浮遊。ときどき(4〜12秒おきにランダム)左右へゆっくり(約22px/秒)よちよち歩いて、また止まる。歩く幅は自分の場所の中(最大 90px。となりと少しすれ違うくらい)。吹き出しを開いている Moku・ページが隠れている時は歩かない。iPhone の「視差効果を減らす」設定の時も、浮遊とよちよちの揺れは止めるが、ゆっくり横に動くのは続ける(2026-10-26、iPhone で歩いていないように見えたため)。
  - **6人以上**: 「Choose Mokus (n)」で選ぶ画面(全員の一覧・チェックで最大5人・「Most Recent」で最近の順に戻す)。選んだ人は `moku:hollow:picks`(`#u` タグの配列、クラウドセーブではこの端末の値を使う)。選んでいなければ自分+最近アクセスした順。
  - **Moku を押す(マウスなら乗せる)と** 吹き出しで、その人の Lv と主な記録(最大4件。My Bests → バッジの数 → 最近遊んだゲームの一言サマリー)と更新時刻。記録がまだない人は「No highlights yet…」。
  - **データ**: ほかの人は `GET /players`(`MokuAccount.loadPlayers()` / `getPlayers()`、取れたら window に `moku:players` イベント)。各プレイヤーの公開カード `card = { level, outfit, highlights, updatedAt }` は、その人のハブがクラウドへ保存するたびに `window.MOKU_PUBLIC_CARD()` で作って `PUT /save` に添える(`backend/API_SPEC.md`)。サーバーは短い文字列とIDだけ残す。セーブの中身はほかの人に見せない。カードはその人が次にハブで保存した時から出る(それまでは素の Moku と「No highlights yet」)。自分の Moku はこの端末から直接描く。
  - Player ID は出さない。オンラインの判定は従来どおり(5分以内のアクセス。開いているページが2分おきに `GET /auth/me`)。ログインしていない時は自分だけ+「Log in to see your friends' Mokus here.」。
  - 下部メニューの 🏠 Home・戻る・Esc でハブへ。
- **Hollow のオントロジー拡張 `hollow.html`**(2026-10-30〜、初期版。ハブの Hollow の「✨ Hidden Links」から開く): 部屋・Moku・吹き出し・Choose Mokus はハブの `#hollow` と同じ(CSS と `buildHollowScene()` / `hollowLayout()` はハブからコピー。**片方を直したらもう片方も**)。その上に次を足した。
  - **意味ネットワーク** [`shared/moku-ontology.js`](shared/moku-ontology.js)(`MokuOntology`、UMD。ブラウザでも Lambda でも同じ結果。テストは `backend/test/sharedModules.test.js`): 3層の小さなグラフ。もの(ゲーム `GAMES` と Closet の服 `ITEM_RULES`)→ 特徴(`TRAITS` 22個。Strategy / Patience / Sweets …)→ 6つの鳥の家族(`SPIRITS`: Brave Hearts / Quiet Thinkers / Forest Friends / Treasure Hunters / Party Birds / Cozy Cooks)。特徴どうしの「相性がいい」辺(`RELATED`。Strategy〜Puzzles など)もある。入力は**サーバーが今も配っている公開カードだけ**(`records` のゲーム・`highlights` のゲーム・`outfit`・`level`)なので、バックエンドの変更はない。自分だけはこの端末から、遊んだゲーム(`moku:played:*`・`moku:<gameId>:*`)・Moint 残高・Closet の数も足す。服の値段の合計が高い = Style、Moint を貯めている = Collecting(Moint の使い方)。
  - **世界観の自動醸成**: `ambience()` が部屋にいる Moku(自分は2倍)から、光の色・木の色味・苔の量・ホタルの数・飾り(`DECOR`。チェスのナイト・釣りざお・クッキーの皿・楽譜など17種、`hollow.html` の `DECOR_ART` が SVG で描く)を決める。部屋は記憶を持つ(`moku:hollow:world`、1日1回 `remember()`。前日までを8割残して今日を2割足す)。訪れた日が増えるほど過去が強く残り、飾りの数が増える(最初2個、3日ごとに1個、最大5個)。記憶は友達のカードが届いてから付ける(読み込み途中の自分だけの部屋を覚えない)。新しく増えた飾りに NEW(`moku:hollow:decor-seen`)。`moku:hollow:` は同期で両方変わってもこの端末の値を使う(§10)。
  - **意外な共通点**: `compare()` が「同じ特徴を違うもの(Chess と Fishing、ゲームと帽子)から持っている」ほど高く評価し、一番の発見を英語の一言にする(例「Who knew? You (Moku Drop) and Aoi (Moku Fishing Pond) are both Patient Souls.」)。同じ入力なら同じ文(乱数を使わない)。Moku を押した吹き出しに「You & ○○」と似ている度合い(%)、画面下の **Hollow Notes**(部屋の日記)に今日の部屋の雰囲気・育ち具合・自分の一言・友達ごとの Hidden Links を出す。Moku はときどき好きな物の絵文字(♟️ 🍪 🎵 …)を頭の上に浮かべる。
  - **Birds Like You**(2026-10-30〜): Hollow Notes の「You」の下。サーバー(`GET /players/kin`、`AccountFunction`。`backend/API_SPEC.md`)が同じ `moku-ontology.js` で**全員**の公開カードと自分のカードを比べ、似ている人を最大3人(`% alike`)と「✨ Surprise」(同じゲームを1つも持っていないのに共通点がある一番意外な1人)を返す。部屋にいない人には「not in the room」と出し、押すと Choose Mokus の選択の最後の1人と入れ替えて部屋に呼び、吹き出しを開く。ログインしていない・オフライン・古いサーバー(404)の時はこの欄ごと出さない。サーバーは自分のカードを使う(この端末だけの遊んだゲーム・Moint は入らない)ので、部屋の Hidden Links と % が少し違うことがある。
    - Lambda には `backend/` しか入らないので `backend/src/vendor/moku-ontology.js` にコピーを置いている。**`shared/` の方を直して `cp shared/moku-ontology.js backend/src/vendor/`**(違うと `npm test` が失敗する)。
  - 次の候補: ハブの `#hollow` と1つにまとめる / マッチ・チャレンジの対戦履歴を辺に足す。
- **Achievements**(`hub.html#awards`、2026-10-26〜。下部ナビの左から2番目「🏆 Achievements」。それまでは Coming soon で押せなかった): ゲームごとに「難関の記録」を1つ決め、全プレイヤーの Top 3 を出す画面。
  - **記録**(大きいほど上。`hub.html` の `RECORDS`、`GAMES` と同じ card キー): Angry Mokumoku / Moku Drop / Moku Bento / Moku Rhythm Cafe / Moku Future Run = High Score、Moyomoyo = Marathon High Score、MK Mobile = Strongest Player(持っている選手の Sp+Sh+Def の最大)、Battle Royal = Battle Level、Shiri of Moku = Stages Cleared、Moku City = City Level、Moku-rane = Prizes Won、Moku Fishing Pond = Fish Caught、Moku Kart = Grand Prix Trophies、Flying Moku = Acorns Found、Moku Wolf = Rounds Played、Moku Fight = Wins、Moku Watch 6 Lazy = Laziest Watch、Moku Bridge = Luckiest Steps、Moku Chess = Strongest CPU Beaten(勝ったCPUの最高レベル)、Moku Word Riddles = Riddles Solved(自力で解いた問題の数)、Moku Dropper = Races Won(1位を取ったレースの数、最大7)、Moku Mall = Most Coins(今までで一番多く持っていたコイン)、Where's Moku? = Stamps Collected(絵はがきで集めた切手の合計)、Moku Money Market = Market Stars(Market Trip で取った ⭐ の合計)、Fact or Fib? Asia = Facts Found(一度でも正解した話の数)、Moku Night Jungle = Critters Found(見つけた生き物の数、最大18)、Moku Festival Lights = Festival Stars(飾りごとのいちばん良い ⭐ の合計、最大36)、Moku Kata-Kata = Words Learned(一度でも正解した語の数、最大200)、Moku Funny Bowl = High Score(vs Moku Friends の 5 フレームの最高点、最大150)、Mokulingo = Questions Solved(一度でも正解した問題の数、最大300)。新しいタイトルは `RECORDS` に1つ足す。
  - **表示**: ゲームごとのカード(アイコン・名前・記録の名前)に 🥇🥈🥉 の3人(着せ替えた Moku の顔・表示名・`#u` タグ・記録)。同じ記録は同じ順位。**1位の行は大きく**(金色の帯、Moku の顔・名前・記録が大きい)、2位・3位・空きの行は小さく1行(2026-10-31〜。2026-11-01 にもう一回り小さくし、2位・3位は `#u` タグを出さず名前だけ)。自分が4位以下なら「⋮」の下に自分の行(小さい方)と「Beat ○○ to move up!」。1位なら「You are No. 1! 👑」。記録がまだないゲームは1行(「No records yet. Be the first!」)で、記録のあるゲームを上に並べる。幅 700px 以上は2列。全部のゲームを出す(「All Games / Games I Play」の切り替えは 2026-10-31 にやめた)。
  - **人気順と5段階の印**(2026-11-20〜): ゲームのカードは**全プレイヤーが始めた回数の合計が多い順**に並べる(同数は今までの並び)。カードの右上に人気の印(5つの縦棒+名前。押す/乗せると「n plays by all players」): 🔥 Hottest / ⭐ Popular / 👍 Liked / 🌱 Growing / 🐣 Newcomer。並び順を5等分して決め(同数のゲームも並び順で分ける。同数が多くても全部が同じ段階にならないように)、まだだれも始めていないゲームは Newcomer。回数はハブの Play ボタンから始めた回数を `moku:stats:launches`(カードキー→回数。この端末の値を使う `moku:stats:` の1つ)に数え、公開カードの `plays`(ゲームID→回数、`records` と同じ形。`backend/API_SPEC.md`)で送る。数え始める前に遊んだゲームは1回として数える。まだだれの `plays` もない間(古いサーバー含む)は印を出さず、並びも今までのまま。
  - **Medal Count**(2026-10-31〜、ゲームのカードの上): 全ゲームのメダルを人ごとに数え、金の多い順(同じなら銀、銅の順)に並べる。メダルは数だけ絵文字を並べる(金5個なら 🥇🥇🥇🥇🥇、銀3個なら 🥈🥈🥈)。1個ずつの要素にして、行の幅を超えたら次の行へ折り返す(同じ色のメダルが2行にまたがってもよい)。画面は横にずれない(`#awardsPage` は `overflow-x: hidden`)。自分はメダルがなくても出す(「No medals yet. Go get one!」)。表彰台のような「終わった感」を出さないよう、順位の数字や台は付けず、「● LIVE」と「It changes every time someone plays. Go grab a medal!」で、いつでも動く途中経過として見せる。
  - **データ**: Hollow と同じ公開カードに `records = { gameId: 数 }` を足した(`window.MOKU_PUBLIC_CARD()`。サーバーは正の数だけ整数で残す。`backend/API_SPEC.md`)。ほかの人の記録はその人が次にハブで保存した時から出る。自分の記録はこの端末から直接読む。管理者アカウントは Players と同じく出ない。
  - 下部メニューの 🏠 Home・戻る・Esc でハブへ。
- **下部メニュー**(2026-11-01〜): 🏠 Home / 🏆 Achievements / 🌳 Hollow / My Moku の4つは、My Moku・Hollow・Achievements の画面の上にも**いつも出ている**(`#bottomNav` の `z-index: 32`、画面は 30。シート・Choose Mokus・Closet などはその上)。今いる画面のボタンが光る(`markNav()`、ハブでは Home)。そのかわり3つの画面の右上の「✕ Close」はなくした。画面から画面へ移る時は履歴を置き換えるので、ブラウザの戻る・Home はいつもハブへ戻る。3つの画面の下には、メニューの高さぶんの余白がある。

## 11. 引き継ぎコード(2026-10-24〜2026-11-26、廃止)と Share Moku Series

- **引き継ぎコードは 2026-11-26 に廃止した**(保護者と決定)。サーバーなしで進捗をコードにまとめて別の端末へ移す仕組み(`shared/moku-transfer.js`、`MOKU1-` + deflate + base64url)だったが、2026-10-25 からゲームとハブはログインした人だけが遊べるので、進捗はいつも §10 のクラウドセーブで端末どうしでそろう。使い道がなくなったので、ハブと `index.html` の「⋯」メニューの「🔁 Transfer Progress」とスクリプトを消した。昔のコードを読む画面もない(必要になったら git の履歴から戻せる)。
- **🔗 Share Moku Series**(2026-11-26〜、ハブの「⋯」メニューの同じ場所): 公開アドレス `https://dechatgpt.com/Moku-ai/` を友達に送る(保護者の希望。ゲームごとのリンクにはしない)。押すと共有シート(LINE・AirDrop…、`navigator.share`)、なければリンクをコピーして「✅ Link copied!」。`index.html` の「⋯」の「🔗 Share Moku Series」も同じアドレス(それまでは開いているアドレスの `hub.html`)。アドレスを変える時は `hub.html` の `SHARE_URL` と `index.html` の `getHubShareUrl()` を両方。

## 12. 管理者と管理画面(2026-10-25〜)

保護者1名用の管理者アカウントと、管理画面 `admin.html`。**管理画面は保護者専用なので日本語UI**(§3の「英語」はプレイヤーに見える画面のルール)。

- **管理者アカウント**: プロフィールに `role: "admin"` を持つアカウント。**アプリの画面からは作れず**、CloudShell で `node scripts/accounts.js create-admin <ID> <PIN>` を実行して作る(もう一度実行するとPINの変更)。この PIN はハブで遊ぶ時だけに使う。管理画面には別の**パスフレーズ**(12 文字以上。`node scripts/accounts.js admin-passphrase <ID>` が画面に出さずに聞く)で入る(2026-12-15〜)。PIN もパスフレーズもリポジトリやチャットに書かない。
  - `MaxUsers`(100人)には数えない(`uncounted`)。Players 一覧にも出さない。
  - `admin` `administrator` `root` `moku` `mokumoku` `system` は予約IDで、子どもは新規登録に使えない。
  - 管理者もハブで普通にログインして遊べる。その場合 My Moku 画面に「🛠 Admin」ボタンが出る。
- **管理画面へのログイン**(2026-12-15〜): `admin.html` の専用フォーム(ID+パスフレーズ、`POST /auth/admin-login`)。管理者は子どもの端末の情報を消したり PIN を変えたりできるので、数字の PIN では入れないようにした。サーバーは管理画面用のトークン(`adm`、12 時間で切れる)を出し、全 `/admin/*` は `role` とこのトークンを確かめる。同じ管理者でも、ハブで PIN でログインしたトークンでは `/admin/*` は `401 admin_login_required`。パスフレーズのまちがいは PIN とは別に数えて、5 回でロック(15 分→…24 時間。ハブの PIN は使える)。パスフレーズを変えると、管理画面のセッションはみんなログアウト(`passVer`)。セッションは `sessionStorage`(タブを閉じると消える)で、ハブのプレイヤー用ログインとは別。次の段階で、パスキー(Face ID / Touch ID)も必須にする予定。
- **ユーザー管理**(`/admin/users`):
  - 一覧: 表示名・ID・タグ・オンライン・最終アクセス・登録日時・ロック状態・PIN失敗回数・クラウドセーブ(更新日時・端末・rev)。
  - 追加: 招待コードなしで ID・表示名・PIN を指定して作る(人数の上限は守る)。
  - 編集: ID(アカウントとセーブを新しいIDへ移す。その人の端末はログアウト)、表示名(その人の端末は次の確認で新しい名前のトークンに自動で切り替わる)、PIN(その人の端末はログアウト)、ロック解除。
  - 削除: アカウントとクラウドセーブ(元に戻せない)。自分の管理者アカウントは削除できない。
- **アクセスログ**(`/admin/logs`、2026-10-25〜): サーバーが自動で記録し、管理画面の「📜 アクセスログ」タブで見る。期間(今日/3日/7日/30日)・プレイヤー・種類で絞り込み、日ごとに新しい順。
  - ログイン: `login`(成功)・`register`(招待コードで新規登録)・`login_failed`(PINまちがい n回目/存在しないID/ロック中)・`locked`(5回まちがえてロック)。
  - プレイ: `play` = クラウドへのセーブで値が変わったキー(最大30個)。管理画面がキーをゲーム名に変換する(`admin.html` の `GAME_NAMES` / `CARD_GAMES` / `LEGACY_PREFIXES`。`hub.html` の `LEGACY_SAVE_PREFIXES` と同じ規則なので、変える時は両方)。`moku:meta:*` `moku:stats:*` だけの変化はプレイに数えない。ログインしていない(ゲストの)プレイは記録されない。
  - 設定変更: `pin_change`(本人)・`admin_create` / `admin_update`(変えた項目と変更前のID・表示名)/ `admin_delete`。
  - 各行に端末(iPad など。User-Agent から判定)。**PINは記録しない。**
  - 保存: DynamoDB の同じテーブルに日ごとのパーティション(`pk = LOG#<UTCの日付>`)。`ttl` 属性で、管理画面の設定 `logs.keepDays`(アクセスログを残す日数、初期値 720 日、7〜1825 日。2026-12-10 に保護者の依頼で 90 日から延ばした)のあとに自動削除。設定は前に書いた記録にも効く: 管理画面でアクセスログを開いた時と設定を変えた時に、サーバーが今ある記録の `ttl` を「書いた時刻+日数」に書き直す(古い日から順に、1回で約2秒ぶん。残りは次に開いた時。進み具合は `pk CONFIG / sk LOGTTL`)。90 日の時に書いた記録も、デプロイのあとに初めてアクセスログを開いた時から 720 日になる。1日あたり最大500件まで取得。
- **ゲームの設定**(`/admin/settings`、管理画面の「⚙️ 設定」タブ、2026-11-01〜): 時間・回数などの決まりの数字を**コードに書かず**、保護者が初期値から変えられるようにする仕組み。
  - 設定は [`backend/src/settings.js`](backend/src/settings.js) の `SCHEMA` に1つずつ書く(`key`・グループ・日本語の名前と説明・単位・初期値・最小/最大)。管理画面のフォームは `SCHEMA` から自動で作るので、**設定を足す時は `SCHEMA` に1行足して、使う所で `(await settings.get())["<key>"]` を読むだけ**。
  - 保存は同じテーブルの `pk CONFIG / sk SETTINGS` に、初期値と違う値だけ。「初期値に戻す」で消える。変更はアクセスログに `admin_settings`(前→後)。ゲームの API は60秒キャッシュするので、変更は最大1分で効く。
  - 今ある設定(グループ「マルチプレイ」): `rooms.inviteExpiryMinutes`(招待の有効時間、初期値60分、5〜1440分)・`rooms.lobbyMaxMinutes`(ロビーで待てる時間、初期値120分、10〜1440分)・`challenges.expiryMinutes`(チャレンジの有効時間、初期値60分、10〜20160分)・`matches.inviteHours`(対局のお知らせを出す時間、初期値24時間、1〜168時間)。§7・§13・§14。グループ「記録の保管」(2026-12-10〜): `logs.keepDays`(アクセスログを残す日数、初期値 720 日、7〜1825 日)。グループ「ログイン」(2026-12-15〜): `auth.pinMinLength`(PIN の最小の桁数、初期値 6 桁、4〜8 桁。§10)。グループ「Moku Alley(CPU の友達)」(2026-11-29〜、§14): `alley.enabled`(1 = 出す)・`alley.fromHour` / `alley.toHour`(来る時間、マレーシア時間 8〜22 時)・`alley.presencePercent`(いる確率 70%)・`alley.chessLevel`(3)・`alley.chessMoveSeconds`(12秒)・`alley.bridgeMinutes`(3分)・`alley.riddleSolvePercent`(Riddle Race で解ける確率 50%)・`alley.riddleSeconds`(答えるまでの時間 24秒)。
- **エラーの確認**(`/errors` `/admin/errors`、2026-10-25〜):
  - **収集**: [`shared/moku-errors.js`](shared/moku-errors.js) を**全ページの `<head>` の先頭**(`<meta charset>` の直後、ほかのどのスクリプトよりも前)で読み込む。予期しないエラー・Promise の未処理エラー・`<script>` の読み込み失敗(three.js の CDN など)を `POST /errors` へ送る。1回のページ表示で最大5件、同じエラーは1回だけ。cross-origin の「Script error.」・ブラウザ拡張・ResizeObserver の警告は送らない。セーブデータやPINは送らない。ログイン中ならトークンを本文に入れ、誰が影響を受けたかだけ分かるようにする(本文は text/plain の JSON にして CORS のプリフライトを出さない)。`aohaus.github.io`・`dechatgpt.com`・`localhost:3000` 以外では何もしない。
  - **まとめ方**: ページ+エラー文+ファイル+行が同じなら1件(`pk = ERR`、`sk` = シグネチャ)。回数・影響した人(ID)・最初/最後の日時・最後の端末/User-Agent/ゲームのバージョン(`#buildInfo`)/スタックを保持。最後の発生から60日で `ttl` により自動削除。
  - **管理画面「🚨 エラー」タブ**: 重要な順(「直す」→未対応→様子見→無視、同じなら影響人数→回数→新しさ)に**上位3件**をカードで表示し、残りは「その他」。カードごとに **改修判断**(🛠 直す / 👀 様子見 / 🙈 無視。もう一度押すと未対応に戻る)・メモ・**Claude Code に渡す情報の選択**(エラー文・ページ・場所・スタック・回数と期間・端末・バージョン・影響した人のID・URL・メモをチェックで選び、プレビューを見てコピー)・削除(直したら消す。また起きれば新しく出る)。無視にしたエラーは、また起きても無視のまま。
  - **新しいページを足す時は、`<head>` の先頭に `<script src="shared/moku-errors.js"></script>` を入れること。**

## 13. Moint(シリーズ共通通貨、2026-10-25〜)

- 共通ヘルパー: [`shared/moku-moint.js`](shared/moku-moint.js)(`MokuMoint.balance()` / `add(n)` / `claimDaily()` / `closet()` / `buy(id)` / `equip(id)` / `outfitSVG(equipped)` / `layerImage(slot)`)。ハブは通常モード(Moint 残高・着せ替えた Moku のスロット+デイリーボーナス+Moku Closet のUI)、ゲームは `data-mode="none"`(APIだけ)で読み込む。
- **デイリーボーナス**(2026-10-25〜): 1日1回 100 Moint。ハブ(`hub.html`)を開くとポップアップで受け取れる(端末のローカル日付で判定)。記録は `moku:moint:daily` = `{ version: 1, last: 'YYYY-MM-DD', days, updatedAt }`。ログイン中はクラウド同期が終わってから出し、受け取ったらすぐアップロードする(同じ日に別の端末でもう一度もらえない・同期の衝突を起こさない)。ゲストは端末ごと。
- **Moku Closet**(2026-10-25〜): ハブ上部の帯の Closet ボタン / My Moku 画面の Moku から開く着せ替えショップ。タブは Hats(24)/ Moods(28)/ Face(16、メガネ・ほっぺのシール・アイパッチなど)/ Necklaces(15)/ Goods(10)/ Backgrounds(7)。スマホでは横にスクロールする。服・表情・グッズは5枠それぞれ1つずつ(2026-10-25 に服を 11 種類から 55 種類に増やした)。一覧が長いので、大きいプレビューが画面の外に出たら右上に小さいプレビューを出す。パネルは上下にだけスクロールする(`overflow-x: hidden` / `touch-action: pan-y`。2026-11-01、背景の光の筋の絵が枠の外まで伸びていて、iPhone で Closet 全体が横に動いたため。背景カードと小さいプレビューは `contain: paint`)。持っていない物はタップで試着(プレビュー)、Buy で購入してすぐ着る。服の値段は 100〜600 Moint。保存は `moku:moint:closet` = `{ version: 1, owned: [id], equipped: { head, mood, face, neck, bg }, updatedAt }`。
  - **Moods**(表情、2026-10-26〜): 28種類、150〜320 Moint。ふつう(Happy / Wink / Heart Eyes / Star Eyes / Sleepy / Surprised / Shy / Puppy Eyes / Laughing / Cool)150〜200、おもしろ系(Googly Eyes / Dizzy / Moint Eyes / Crying a River / Derp / Tongue Out / Snoring / Side-Eye / Sweat Drop / Pixel Eyes)200〜300、子どもたちのアイデア(Cake / Ice Cream / Chocolate / Candy / Rice Cracker / Cookie Eyes、Show-Off(カッコつけ)/ Meh(やる気なし))250〜320。いつもの怒り眉の顔は「Usual」(表情なし)で、いつでも戻せる。
    - 描き方: 元の目と眉を、顔の毛の色(`#F4E6D7`)のふちをぼかした楕円で隠してから新しい目を描く(`moodPatch()`)。重ねる順は 表情 → ネックレス → Face(メガネ)→ 帽子 なので、メガネと同時に付けられる。Closet の一覧では Moku の顔のアップで見せる。
    - 出る場所: 着せ替えた Moku が出る所すべて(ハブの帯・下部ナビ・My Moku・Closet・`index.html`・Moku Bridge のタイトル画面)。Moku Bridge のプレイ中は後ろ姿なので出ない。
  - **Goods**(2026-11-16〜、枠 `hand`): Moku が右の羽(見る人から見て右)に持つグッズ。お店で買えるのはシリーズのゲームに出てくる物10種類: Chess Knight 250 / Fishing Rod 220 / Slingshot 200 / Bento Box 180 / Cafe Latte 150 / Moyo Gummy 160 / Riddle Pencil 150 / Shopping Bag 200 / Golden Acorn 300 / Kart Wheel 260。**サッカーと東南アジアのグッズは Blind Box でだけ**手に入る: **Platinum Box**(900)= サッカー(Soccer Ball / Yellow Card / Team Flag / Goalie Glove / Mini Cup)、**Titanium Box**(1000)= 東南アジア(Wau Kite / Durian / Satay / Merlion / Paper Umbrella)。Goods の箱だけ名前・値段・色が違う(2026-11-17。Platinum = 真珠のような白にラベンダーのリボン、Titanium = 青みのある鋼色に水色のリボンと紫の結び目。タイル・開ける画面の光の筋・★ の印も同じ色。`BOX_LOOKS` / `boxLook(slot, tier)`、絵は `BOX_ART`。データ上の `blind` も `silver` / `gold` のまま。名前は `moku-moint.js` の `BOX_NAMES` / `boxName(slot, tier)`、値段は `BOX_PRICES` / `boxPrice(slot, tier)`、出たアイテムの印は「★ PLATINUM」「★ TITANIUM」)。
    - 描き方: `moku-moint.js` の `GOODS` / `BOX_GOODS`。羽の先 ≈ (89, 72) の近くに小さく描き、`grip()` で羽の先を持ち手の上に重ねて「持っている」ように見せる。`asGood()` がそれを羽の先を中心に 1.5 倍にする(ショップのアイコンの切り抜き `box` も同じ倍率)。重ねる順は 表情 → ネックレス → グッズ → Face → 帽子。
    - Hollow・Achievements の友達の Moku にも出る(公開カードの `outfit.hand`。サーバーの `CARD_SLOTS` に `hand` を足した)。`moku-ontology.js` の `ITEM_RULES` にグッズの特徴(Chess Knight = Strategy など)も足した。
  - **Blind Box**(2026-10-31〜、子どもたちのアイデア): Hats / Moods / Face / Necklaces / Goods の各タブの先頭に **Silver Box(500 Moint)** と **Gold Box(700 Moint)**。箱ごとに、お店では売っていないアイテムが5種類入っている(5タブ × 2箱 × 5 = 50種類。Gold はキラキラした特別なもの)。
    - 開けると、まだ持っていないものから1つがランダムに出る(かぶらない)。5つ全部そろった箱は「All found!」で開けられない。箱のタイルに「n / 5 found」。
    - 開封の演出: 箱がガタガタ揺れて(約1秒)、光の筋の中からアイテムが出る(NEW!・名前・Silver/Gold)。出たものはすぐに着る。
    - 出たアイテムは一覧の後ろに「★ SILVER」「★ GOLD」の印つきで並ぶ。まだ出ていないものは一覧に出さない(お楽しみ)。
    - データ: `moku-moint.js` の `BOX_ITEMS`(各アイテムに `blind: 'silver' | 'gold'`)、`BLIND_BOXES`(名前と値段)、`openBox(slot, tier)`。持ち物は通常のアイテムと同じ `moku:moint:closet` の `owned`。Backgrounds タブには箱はない。
  - **Backgrounds**(2026-10-25〜): My Moku 画面の左の Moku の後ろに敷く背景カード(Closet のプレビューにも出る)。各 300 Moint。Japan / Kuala Lumpur / Singapore / Vietnam / Indonesia / Thailand / Cambodia。シンプルな色数のポップアート調(平らな空+サンバースト+網点+太い輪郭線のランドマーク)。Moku が真ん中に立つので、ランドマークは上と左右に置く。絵は `moku-moint.js` の `BACKGROUNDS`(自分の 100×100 グリッド)。`[data-moku-doll data-moku-scene]` のスロットが背景つきで描く(ハブの帯・下部ナビ・ゲームのタイトル画面は背景なし)。
  - 服の絵は `brand/mokumoku-hero.png` にぴったり重なる 100×100 グリッドの SVG(頭のてっぺん ≈ y 8、目 ≈ (35, 41.5) / (65, 41.5)、葉の蝶ネクタイ ≈ y 44〜58)。どの大きさの Moku にも同じ絵を重ねられる。新しい服は `moku-moint.js` の `ITEMS` に足す。
  - **Moku-ristmas のアイテム**(2026-12-06〜、`XMAS_ITEMS`、§15 の第3弾): アドベントカレンダーで1日1つもらう 25 個(Hats 6 / Face 5 / Necklaces 4 / Goods 5 / Moods 2 / Backgrounds 3。`day` = 何日のとびらか)。`gift: 'xmas2026'` の印があり、値段はなく `buy()` では買えない(`gift(id)` で入る)。Blind Box の物と同じく、持っている物だけ Closet に「★ MOKU-RISTMAS」の印つきで出る。
  - **お正月のアイテム**(2026-12-06〜、`NEWYEAR_ITEMS`、§15 の第5弾): 三が日のとびらで1日1つ。1/1 Kagami Mochi Hat(帽子)/ 1/2 Hagoita Paddle(グッズ。羽根つきの羽根も)/ 1/3 First Sunrise(背景。初日の出・門松・鶴)。`gift: 'newyear2027'`、Closet では「★ NEW YEAR」の印。買えないのは Moku-ristmas と同じ。
  - Moku Bridge はタイトル画面のヒーロー画像に全部の服を、プレイ中の後ろ姿の Moku には帽子だけを描く。他のタイトルでも `MokuMoint.outfitSVG()` / `layerImage()` で同じ服を着せられる。
  - Moku Future Run(2026-10-30〜)も後ろ姿の 3D Moku に帽子だけを載せる(帽子の SVG を Canvas に描いて板ポリゴンのテクスチャにし、頭の上・少しカメラ側に置く。Moku の体の幅 = 76 マス)。それまでのベリーで買う独自の Outfits は廃止した(古いセーブの `outfit` / `unlockedOutfits` は読まないだけで残っていても害はない)。
- 最初に導入したのは Moku Bridge。財布は `localStorage` の `moku:moint:wallet` = `{ version: 1, balance, updatedAt }`(ゲームIDを付けないシリーズ共通キー。`moku:` 接頭辞なのでクラウドセーブ・引き継ぎコードの対象)。
- 他のタイトルで Moint を配る・使う場合も同じキーを読み書きする。`balance` は 0 未満にしない。
- **他のゲームへの展開**(2026-10-25〜、1本ずつ): 相場は「1回遊ぶ(2〜3分)と 50〜150、毎日遊べば 300 Moint の物が1日1個買える」。
  - 配る時は `MokuMoint.earn(gameId, amount)`。毎回もらえる分(勝ち・クリアなど)は**1ゲーム1日 500 まで**(`DAILY_GAME_CAP`)。1回きりの実績は `{ capped: false }` で上限の外。今日の分は `moku:moint:earned` = `{ version: 1, day, games: { gameId: n }, updatedAt }`(クラウドセーブではこの端末の値を使う)。実績を受け取ったかどうかはそのゲーム自身のセーブに記録する(2台で食い違った時、ゲームごとに選ばせるため)。
  - **ハブの印**: `hub.html` の `CATALOG` に `moint: { how, cap }` を書いたゲームは、タイルの左上に小さい金色のMコインが付き、詳細シートに「Earn Moints」(もらい方の説明。`cap` があれば今日の分 n / 500)が出る。今は Moku Fight / Moku Bridge / Moku Drop / Moyomoyo / MK Mobile / Moku Chess / Moku Word Riddles / Moku Dropper / Moku Rhythm Cafe / Moku Bento / Moku Future Run / Moku Mall / Sir CEO Moku / Where's Moku? / Moku Money Market / Fact or Fib? Asia / Moku Night Jungle / Moku Festival Lights / Moku Kata-Kata / Moku Watch 6 Lazy / Moku Funny Bowl / Moku Badminton / Moku Fishing Pond / Moku-rane / Shiri of Moku(この4本は 2026-12-10)/ Angry Mokumoku / Moku City / Moku Kart Dash(この3本は 2026-12-12)/ Mokulingo(2026-12-12)。
  - まだ Moint がないのは Angry Moku Battle Royal・Flying Moku・Moku Wolf(1台を回すパーティーなので入れるなら Multiplayer の参加だけ)。
- **Moku Badminton / Moku Fishing Pond / Moku-rane / Shiri of Moku**(2026-12-10〜、保護者の依頼「Moint 対応を増やす」。4本とも、Moint を入れる前の記録にはさかのぼって払わない):
  - **Moku Badminton**(v0.17.0): 試合の結果画面に1行の内訳と今日の分。毎回(上限 500/日)= 勝ち 30 + 12 × 強さ(`STAGES[].lv` 0〜5。⚡ の大会は +20)、負けても Good game +10、10 本以上のラリー +10。1回きり = その大会の初勝利 50 + 20 × lv(⚡ は 200 + 20 × lv)、24 大会ぜんぶ +500。ダブルスとシングルスは別々に数える。受け取り済みは `moku:moku-badminton:progress` の `mointClaims`(`d:<大会のキー>` / `s:<大会のキー>` / `d:all` / `s:all`)。
  - **Moku Fishing Pond**: 釣れた時のカードに Moint。毎回(上限 500/日)= 魚の種類で Minnow 5 / Carp 8 / Whisker 10 / Starfish 12 / Guppy 15 / Chest 20 / Owl-Fish 25 / King Moku 40(`FISH_MOINTS`)。1回きり = 図鑑に初めて入った魚 +20、図鑑 8 種ぜんぶ +300(その釣りで初めてそろった時だけ)。受け取り済みは新しいキー `moku:moku-fishing:progress` の `mointClaims`(`f:<魚>` / `all`。ゲームの古いキー `moku_fishing_*` はそのまま)。
  - **Moku-rane**(v1.1.0): 60 秒の回の結果画面に Moint。毎回(上限 500/日)= 取ったぬいぐるみ1つにつき points / 20(14〜60)、PERFECT ALL CLEAR +50。1回きり = 初めて取ったぬいぐるみ +30、13 種ぜんぶ +300。受け取り済みは `moku:moku-rane:progress` の `mointClaims`(`p:<種類>` / `all`)。**遊ぶのに Moint は使わない**(本物のクレーンゲームに近づけない)。
  - **Shiri of Moku**(v1.2.0): ステージクリアの画面に Moint(失敗は 0)。毎回(上限 500/日)= 20 + 5 × ステージ(25〜120)、★★★(モヨが落ち着いたまま)+20。1回きり = ステージの初クリア 30 + 10 × ステージ(40〜230)。受け取り済みは `moku:shiri-of-moku:progress` の `mointClaims`(`s<ステージ>`)。
  - Moku Fishing Pond・Moku-rane・Shiri of Moku には、このとき `moku-account.js`(`data-mode="background"`。閉じた時にクラウドへ保存)と `moku-moint.js`(`data-mode="none"`)を足した。
- **Angry Mokumoku / Moku City / Moku Kart Dash**(2026-12-12〜、保護者の依頼。ほかのゲームとちがい、**Moint を入れる前にクリアしていた分も1回きりのボーナスを払う**(保護者「すでにクリアしている場合はボーナスを与えて ok」)):
  - **Angry Mokumoku**(v1.2.1): レベルクリアの画面(Lv.10・20・30 は画面のかわりに下のトースト)に内訳と今日の分。毎回(上限 500/日)= 10 + 3 × Lv(13〜100)、⭐⭐⭐ +15。1回きり = レベルごとのボーナス 30 + 5 × Lv(35〜180)、Lv.10 は +100・Lv.20 は +200・Lv.30 は +500 を足す。前にクリアしていたレベルは、次にクリアした時にもらえる。受け取り済みは新しいキー `moku:angry-mokumoku:progress` の `mointClaims`(`lv<n>`)。負けは 0。
  - **Moku City**(v2.10.1): お題をクリアしてレベルが上がるたびに(お題は1回しかクリアしないので全部1回きり・上限の外)20 + 2 × Lv、**緑が多い(Nature が `NATURE_HIGH` より上 = Moku is thriving)時は +20**(緑を守るほどもらえる。CLAUDE.md §4)。Perfect Harmony(Lv 39)+300、Moku's Dream Town(Lv 56)+500。レベルアップのトーストに「+n Moints」。お題はやり直せないので、前に上がっていたレベルの分(20 + 2 × Lv と Lv 39 / 56 のボーナス。緑の +20 はなし)は、街を開いた時にまとめて払う(`payPastLevels()`、トースト「🎁 Moints for the levels you cleared before」。Lv 56 の街で約 5,090)。受け取り済みは別のキー `moku:mokucity:moints` の `mointClaims`(`q<お題の番号>`。セーブ `moku:mokucity:progress` は凍結した Classic と共有なので入れない)。Classic では払わない。CLAUDE.md の順番②(森の仲間図鑑)の動物は、まだ子どもたちが決めていない。
  - **Moku Kart Dash**: ゲームの Bank Coins(カート・レーサー用)はそのまま、Moint を上乗せ。毎回(上限 500/日)= 1レース 1位 30 + 5 × レベル、2位 20、3位 10、ほか 5。MokuMoku Cup 総合 1位 100 / 2位 60 / 3位 40 / ほか 20、途中で敗退 5。1回きり = そのレベルの金のトロフィー 50 + 25 × レベル、Grand Prix 優勝 +300(前に取っていたトロフィー・優勝も、次に取った時にもらえる)。レースの結果・Cup の結果・敗退の画面に内訳。受け取り済みは `moku:moku-kart:progress` の `mointClaims`(`lv<n>` / `cup`)。
  - **お知らせ**(2026-12-12、保護者の案): ハブの Sir CEO Moku のひょっこりが「✨ MOINT NEWS」の吹き出しで「この3本で Moint がもらえる・前にクリアした分もボーナス」を知らせる(`hub.html` の `NEWS`、2026-12-26 まで)。押すまで毎回出て、押すとその3本のうち最後に遊んだゲーム(なければ Moku City)の詳細シートを開く。押したことは `moku:hub:events-seen` の `news:moint-2026-12-12`(クラウドセーブで同期)。順番は「まだ開いていない Special Event」→ このお知らせ → 開いたイベントの「今日のとびら」のお知らせ。
  - 3本とも、このとき `moku-account.js`(`data-mode="background"`)と `moku-moint.js`(`data-mode="none"`)を足した。Sir CEO Moku の CEO's Pick では、この3本は前と同じ Play Bonus 30 のまま(`ceo-moku.html` の `PICKS[].moint: false`)。
- **Moku Drop**(2026-10-26〜): ビンがいっぱいになった(JAR FULL)時の画面に内訳と今日の分 n / 500。途中で 🔄 でやり直した回は払わない。
  - 毎回(上限 500/日): スコア 100 点ごとに 1(1回で最大 150。コンボで点が大きく伸びるので Moyomoyo より割る数を大きくした)。自己ベスト更新 +30(ベストが 0 の初回は除く)。
  - 1回きり: その大きさの Moku を初めて作った Sakura 50 / Cosmic 100 / Emerald 150 / Ruby 250 / King Moku 500。受け取り済みは `moku:moku-drop:progress` の `mointClaims`(`tier6`〜`tier10`)。
- **Moyomoyo**(2026-10-26〜): 結果画面に内訳と今日の分。
  - 毎回(上限 500/日): マラソンはスコア 30 点ごとに 1(最大 150)+全面クリア 100+自己ベスト更新 30。モヨクエストはネズミを倒すごとに 20 / 30 / 40 / 50 / 80(倒した時点で払う。次へ進む画面に「+n Moints」)。
  - 1回きり: 初めて Lv.5 到達 100、初めての全面クリア 300、ネズミごとの初勝利 100 / 150 / 200 / 250 / 500。受け取り済みは `moku:moyomoyo:progress` の `mointClaims`(`lv5` `clear` `boss1`〜`boss5`)。
  - Multiplayer(§14、2026-10-31〜、**上限の外**): 3試合の合計の順位で 1位 500 / 2位 300 / 3位 200 / 4位 100(同点は同じ順位)。もらえるのは1日2セットまで(兄弟の2アカウントで稼げないように)、1つの部屋で1回だけ。記録は同じ progress の `multi = { day, sets, paid: { 部屋のkey: { got, forgetAt } } }`(`paid` は3日で消す)。
- **Moku Rhythm Cafe**(2026-11-06〜、v1.2.0): 曲が終わった時の結果画面に内訳と今日の分 n / 500。
  - 毎回(上限 500/日): 星の数で ☆0 10 / ★1 30 / ★2 50 / ★3 80、フルコンボ +20、その曲の自己ベスト更新 +20(その曲が初めての時は除く)。
  - 1回きり: 曲ごとの初めての ★★★ 100、初めてのフルコンボ 150。受け取り済みは `moku:moku-rhythm:progress` の `mointClaims`(`<曲のid>:3` `<曲のid>:fc`)。
- **Moku Bento**(2026-11-06〜): お店が閉まった(KITCHEN CLOSED)時の画面に内訳と今日の分。
  - 毎回(上限 500/日): スコア 100 点ごとに 1(1回で最大 150)、自己ベスト更新 +30(ベストが 0 の初回は除く)。
  - 1回きり: 1回のお店で初めて 5 / 10 / 20 個のお弁当を出せた 50 / 100 / 200。受け取り済みは `moku:moku-bento:progress` の `mointClaims`(`served5` `served10` `served20`)。
- **Moku Future Run**(2026-11-06〜、v1.6.0): STAGE CLEAR と GAME OVER の画面に内訳と今日の分。
  - 毎回(上限 500/日): ステージクリア 30 + 15 × ステージ(45〜105)、ベリー 5 個ごとに 1(最大 30)、自己ベスト更新 +30(初回は除く)。途中で終わった時は 100m ごとに 1(最大 30)。Endless はクリアがないので 50m ごとに 1(最大 150)。
  - 1回きり: ステージ 1〜5 の初クリア 100 / 150 / 200 / 300 / 500。受け取り済みは `moku:moku-future-run:progress` の `mointClaims`(`stage1`〜`stage5`)。
  - **Stage 5「Thunder Trail」⭐ HARD**(2026-11-07〜、v1.7.0): Stage 4 をクリアすると開く(`unlockedStages` ≥ 5。全部クリアで 6)。最初から速い(28、50m ごとに +0.5、最大 +10)、ブースト(ロケット)は 1.3 倍速+点数 2 倍だけで無敵にならない、ハードルの 4 割は 3 レーン全部に並ぶ列(低い・高いが必ず混ざり、正しい動きならどのレーンも通れる)、Mochi は出ない、ときどき雷の光。ハードルの間隔はブースト中のジャンプでも着地できる広さ。
- **MK Mobile**(2026-10-26〜): MK Mobile 独自のポイント(選手の購入・強化用)はそのまま、Ready!(CPU戦)の結果画面で Moint も払う。
  - 毎回(上限 500/日): 勝ち = 試合の長さ(1分 25 / 3分 60 / 5分 90)× CPU(Easy ×1 / Normal ×1.3 / Hard ×1.6)。無失点の勝ち +10。引き分け 10。負けは 0。
  - 1回きり: CPU の難易度ごとの初勝利 100 / 200 / 300。受け取り済みは `moku:mk-mobile:profile` の `mointClaims`(`win0`〜`win2`)。
  - 3本とも Moint 導入前の記録にはさかのぼって払わない(Moku Fight と同じ。導入後にもう一度達成すれば1回きりの分ももらえる)。
- **Moku Chess**(2026-10-27〜): 結果画面に内訳(数え上がる)と今日の分 n / 500。タイトル画面に残高と今日の分。負け・投了は 0。
  - 毎回(上限 500/日): 勝ち = 20 + 10 × レベル(Lv.1 30 〜 Lv.10 120)。引き分け(ステイルメイト・3回同じ局面・50手・駒不足)= 5 + 3 × レベル。
  - 1回きり: ライバルごとの初勝利 Lv.1〜10 = 50 / 60 / 80 / 100 / 120 / 150 / 200 / 250 / 300 / 500。受け取り済みは `moku:moku-chess:progress` の `mointClaims`(`win1`〜`win10`)。
  - 使い道: タイトル画面の Board Shop で盤の着せ替え(Forest Oak は無料、Spring Meadow 200 / Cherry Blossom 250 / Sunset Sky 300 / Snowy Birch 350 / Candy Shop 450)。持っている盤と選んだ盤は同じ progress の `boards` / `board`。
  - CPU は10段階(Lv.1 Moyo / 2 Chef Rat / 3 Ponta / 4 Ninja Rat / 5 Kon / 6 Nox / 7 Goro / 8 Sage Kon / 9 King Nox / 10 Thunder King Goro。8〜10 は Moku Fight のキャラの「師範」版で、顔に王冠と後光)。最初は Lv.1〜3 が遊べ、Lv.n に勝つと Lv.n+1 が開く(`progress.best` = 勝った最高レベル)。Lv.1〜4 だけ 💡 Hint と ↩ Undo が使える(初心者の練習用。高いレベルの初勝利ボーナスを Undo で取れないように)。
  - 対局中の盤面は `moku:moku-chess:game`(初期局面からの手順 UCI の配列)に毎手保存し、タイトル画面の「Continue」で再開できる。終局で消す。
- **Moku Word Riddles**(2026-10-31〜、v0.4.0): 英語のレバス・パズル(2026-11-03 時点で300問、Easy 32 / Medium 168 / Tricky 100。11-03 に、前後の単語をつなげるだけではない問題を198問足した。作問の指針は `data/RIDDLES_GUIDE.md`)。1ラウンド5問、正解画面と結果画面に内訳、結果画面とタイトル画面に今日の分 n / 500。
  - 毎回(上限 500/日): 正解 +10、ヒントなし・1回目で正解 +5、5問すべて自力で解いたラウンド +20。リプレイ(全問解いた後)の正解も同じ。
  - Riddle Race(§14、同じ上限の中): 勝った問題 ×5 + 最後まで +10 + 1位(同点も)+30。1レース1回だけ(`progress.race.paid` = 部屋の `key` → 忘れてよい時刻、3日)。
  - 1回きり: 初回のお試し用に 30(`welcomeGift`、上限の外)。
  - 使い道(上限と関係ない): 💡 Hint 10(意味のヒント+文字数のタイル+各単語の頭文字)→ 🔤 Choices 15(4択)→ ⏭ Skip 30(答えを見て次へ。その問題は後でもう一度出る)。
  - 記録は `moku:moku-word-riddles:progress` = `{ version: 1, solved: { id: 1 }, skipped: { id: 1 }, totalScore, bestRound, rounds, played, welcomeGift, race: { paid, played, won } }`。`total`(今ある問題の数)と `count`(そのうち解いた数。消えた問題は数えない)はハブ用に、ゲームが問題を読み込んだ時・保存のたびに書く。
  - **問題データは Markdown**(2026-11-01〜): [`data/riddles-db.md`](data/riddles-db.md) だけが問題の置き場所。**問題を足す・直す時はこのファイルだけ書き換え、コードは触らない**(書き方はファイル先頭のコメント)。1問 = `## ID: <id>` + `Level` / `Pattern` / `Visual` / `Answer` / `Also` / `Hint` / `Why` / `Choices` / `Example`。`id` はセーブのキーなので変えない。**どんな問題を入れるか**(仕掛けがあること・前後の単語をつなげるだけの問題は足さない・子ども向け・覚える価値のあるフレーズ・ねらい(IELTS 7 を意識した語彙の練習))は [`data/RIDDLES_GUIDE.md`](data/RIDDLES_GUIDE.md)。
    - **意味と用例**(2026-11-03〜、v0.4.0): 正解のシートと Riddle Race の答え合わせに、`Why`(仕掛けの説明)の下に 💡 意味(`Hint`)と用例(`Example`。答えのフレーズを太字)を出す。イディオムを当てても意味が分からないまま終わらないように。`Example` は全問必須で、答え(か `Also`)がそのまま入っていることを `npm test` が確かめる。
    - エンジンは [`shared/moku-riddles.js`](shared/moku-riddles.js)(`MokuRiddles`、UMD): `parse(md)`(読めない問題・重複は除いて `problems` / `duplicates` で報告)→ `load()` → `isCorrect()`。ゲームは起動時に `fetch('data/riddles-db.md', { cache: 'no-cache' })` で読み、本文を `mokuwr-riddles-db`(同期対象外のキー)にも残して、オフラインの時はそれを使う。
    - **Visual** は1行の書き方からカードの絵を自動で組み立てる(座標を手で書かない): ` / ` で行、` | ` で横に並べる、`(top)` `(x4)` `(backwards)` `(upside down)` などの動き、`[line]` `[box: WORD]`。文字は**全部同じ色**(色がネタバレにならないように)。`{WORD}` だけアクセント色(色そのものがヒントの時だけ)。
    - **絵文字の足し算(☀️ + 👓 など)は出さない**(`Pattern: emoji` は読み飛ばす)。2026-11-01 にそれまでの絵文字の問題40問を外し、文字の配置の問題に入れ替えた(解いた記録はセーブに残るが数えない)。
    - Riddle Race のサーバーも同じものを使う(`backend/src/riddles.js` が `src/vendor/riddles-db.md` を読む)。書き換えたら `cp data/riddles-db.md shared/moku-riddles.js backend/src/vendor/` → `cd backend && npm test`(読めない問題・重複・コピー違いがあると失敗し、どの ID が悪いかを出す)→ PR をマージ。`backend/` が変わるので GitHub Actions(`.github/workflows/deploy-backend.yml`)が同じテストをしてから自動でデプロイする(手で `sam deploy` しなくてよい)。
    - 問題数は自由(ハブの「n / 全部」も自動)。
  - 出題の順(2026-10-31〜 ランダム): まだ見ていない問題 → スキップした問題 → 全部解いたら解いた問題。それぞれの中はシャッフル。
  - スマホ縦向き(幅 600px 以下)では、正解・答え合わせのシートを画面の下に寄せ、上のパズルのカードを隠さない。
- **Moku Dropper**(2026-10-31〜、v1.1.0): 子どもが作った「Moku Dropper 3D」をシリーズ用に作り直した 3D のドロッパー(three.js r128)。The Hollow の大きな木の幹の中(9×9の縦穴)を、木の床・苔の土の層の穴を通って落ち、根元の紫のポータルに入る。床や動くおやつに当たると上からやり直し。
  - ラウンド: Tutorial 1〜3 → Race 1〜5 → Grand Race。障害物はハンバーガー / ドーナツ / ピザ / アイス / TNT / サボテン / イガ(子どもの Spike balls)/ はちみつブロック / Grand Race は全部。CPU は Moku Fight のライバル5人(Moyo Super Easy / Ponta Easy / Kon Medium / Nox Hard / Goro Super Hard)。
  - v1.1.0(2026-10-31、遊んでみた声から): ①CPU を弱く・遅く(`RIVALS` の `spd` `err` を弱め、上の床でもたもたする `think`、層ごとに迷う `wait`、ふわっと遅く落ちる `fall` = Moku の 0.5〜0.68 倍)。②各フロアに穴を2つ(大きい穴 `g` 4〜5 と小さい穴 `g2` 3〜4。`holeLayout()` / `floorRects()`。CPU は近い方の穴をねらう)。③レースの相手は2人(Tutorial 3 / Race 1 = Moyo & Ponta、Race 2 = Ponta & Kon、Race 3 = Moyo & Kon、Race 4 = Kon & Nox、Race 5 = Nox & Goro。Grand Race は5人)。④星をやめて順位だけ(結果画面に 🥇 1st / 🥈 2nd / 🥉 3rd、練習ラウンドは ✅ CLEAR)。めやす: Race 1 の Moyo / Ponta は 19〜31秒、Race 5 の Goro は 16秒前後。
  - 練習ラウンドはクリア、レースは1位で次のラウンドが開く(`progress.unlocked`)。
  - 落ちている間はカメラを真上からにする(横からだと通った床で Moku が隠れる)。Moku Closet の帽子を頭に載せる(上から見るので Sprite)。
  - 毎回(上限 500/日): クリア 15(レースで1位ならそのラウンドの `win` = Tutorial 3 30 / Race 1〜5 35〜55 / Grand Race 80)、ノーミス +10、自己ベスト更新 +10(初回は除く)。
  - 1回きり: ラウンドごとの初クリア(レースは初の1位)20 / 20 / 30 / 50 / 60 / 80 / 100 / 150 / 300。受け取り済みは `mointClaims`(`r0`〜`r8`)。
  - 記録は `moku:moku-dropper:progress` = `{ version: 1, gameId, unlocked, place: { round: いちばん良い順位(練習はクリアで 1)}, best: { round: 秒 }, played, wins, bonks, mointClaims, updatedAt }`。v1.0.0 の `stars`(ビット)は読み込み時に `place` へ移す(ハブも古い `stars` のビット4を1位として数える)。音のオン/オフは `moku:moku-dropper:settings`。
- **Moku Mall**(2026-11-08〜、v1.1.0): 子どもが作った「Moku Mall Tycoon」をシリーズに取り込んだ横向き専用のモール経営(CLAUDE.md §2)。ゲーム内のお金(`$`)は Moint とは別。
  - 毎回(上限 500/日): 泥棒をつかまえる 30、スーパー泥棒 50(泥棒が気絶から戻って「つかまえた」になった時。Moku の体当たり・ガード・Superpower のどれでも)。トーストに「🪙 +30 Moints」。
  - 1回きり: そのモールで初めて 10 の店を全部開けた 1つ目 100 / 2つ目 200 / 3つ目 300 / 4つ目 500。受け取り済みは `mointClaims`(`mall0`〜`mall3`)。New Game でモールをやり直しても二重にはもらえない。
  - 記録は `moku:moku-mall:progress` = `{ version: 1, gameId, coins, currentMall, unlocked(開いたモールの数), stores(10 マスの店の番号 / null), guards: { outside, inside }, cleared[4](一度でも全部の店を開けたモール), caught, superCaught, bestCoins, played, mointClaims, updatedAt }`。店・ガード・コイン・モールは「Continue」で続きから。New Game で戻すのは遊びの状態だけで、記録と受け取り済みは残す。Game Over はその場で「やり直した後」(コイン $500・店なし、開いたモールはそのまま)を保存する。音のオン/オフは `moku:moku-mall:settings`。
  - 泥棒は ATM で盗んだあと、近い方の横の出口へ走って逃げ、着いたら消える(逃げている間もつかまえられる。逃げられた分の Moint・+$200 はなし)。取り込み前は ATM の前に居座り、スーパー泥棒だと次の泥棒も来なかった。悪いお客さんはモールを切り替えるたびに1〜2人入れ直す。
  - 背景(v1.1.0): モール名に合わせて描いた。Moku's Garden Mall = 晴れた花の庭(花壇・木・温室・バラのアーチ・チョウ)、Moku Sunshine Resort Mall = いちばん豪華な海辺のリゾート(太陽・海・ヤシ・噴水のプール・パラソル)。壁と床の色もそれぞれの雰囲気に合わせた(`MALL_DEFS`)。モールの建物が真ん中をおおうので、見どころは左右の端に置き、メニュー・Check / Superpower・ジョイスティックと重ならない高さにする。看板は右の壁と画面の端のすき間に入る大きさで描き、狭い時は短い名前にする(`drawSignBoard`)。
  - **Moku Mall 3D への入り口**(v1.1.3、2026-12-18、保護者 OK): タイトル画面の New Game の下の「🏬 Moku Mall 3D」(`#mall3dBtn`、`moku-mall-3d.html` へ)。最初は点線の枠の「COMING SOON」だったが、同じ日(v1.1.4)に保護者「もう遊べるので表示も合わせる」で、空色のふつうのボタンと「NEW · PLAY NOW」「Walk a 4-floor mall in 3D!」にした。3D はまだハブに出していないので、ここからだけ入れる。ハブに出したら外すか残すかを決める。
  - 画面: 横向き専用(縦持ちは `#rotate-hint`)。Retina では canvas を最大2倍の画素で描く(`pxRatio`。描画は論理サイズ `VW` × `VH` の座標)。モールの絵は決まった大きさ(`TILE` 44)なので、画面が 1000×860 より小さい時は canvas の内部サイズを広げて全体を縮小表示する(`VIEW_MIN_W` / `VIEW_MIN_H`、`toCanvas()` でタップ位置を直す)。背の低い画面(高さ 520px 以下)では店の一覧を 5 列にする。
- **Moku Mall 3D**(`moku-mall-3d.html`、2026-11-29〜、v0.7.0。ハブ未公開。CLAUDE.md §2): 4階建てのモールを three.js(r128)で歩く。ホームは断面図(4つの階のボタンか、建物の階を押すとその階へカメラが寄る。▶ Explore は 1F の吹き抜けから)。プレイは Moku の後ろのカメラ(左下のジョイスティック・矢印/WASD、画面をドラッグで見回す、◀ Mall で断面図に戻る)。エレベーターは x 31〜38 のガラスのシャフト: 近づくと自動で来て、中で階のボタン(4〜1)。乗っている間はカメラが吹き抜けからガラス越しに見る。お店に入ると上に名前と一言、初めての場所は「New place!」(16 か所 = 15 の場所+エレベーター)。お客さんのフクロウは最初は3羽だけ(繁盛に応じて増やす仕組みは第2段階。`SHOPPERS_START` / `SHOPPERS_MAX` 16 / `shopperCount()`)。Moint はまだなし。記録は `moku:moku-mall-3d:progress` = `{ version: 1, gameId, visited: { 場所の id: 1 }, played, lastFloor, story: { job, jobs, xp: { 仕事: XP }, shifts: { 仕事: 回数 }, last: { 仕事: 前のお題 }, ch1, ch1At, ch2, ch2At }, creative: { cash, open: { お店の id: 開けた時刻 }, earned, lastAt, stalls, left }, updatedAt }`、音は `moku:moku-mall-3d:settings`。
  - **タイトルの2つのモード**(v0.2.0、2026-12-04。CLAUDE.md §2): 🎨 Creative = 上の自由に歩くモール(階のボタンからも入れる)。📖 Story = 子どもたちの絵コンテの物語。第1章: カード1(仕事を選ぶ `JOBS` = janitor / delivery / piano)→ カード2 → カード3・4(Moku の家のまわりをカメラがゆっくり回る `mode = 'cine'`)→ 家(z ≈ 146)から北へ約 120m の道(`ROAD_END` / `GATE_Z`。家並み・静かな近所のフクロウ「…」・街灯・水たまり `PUDDLES`。道とゲートは Story の間だけ見える `town` グループ)→ ゲートを過ぎると CEO Moku(シルクハット・モノクル・メダル)が迎えに来て会話 → クエスト「Follow CEO Moku」(離れると待つ・頭の上に ⬇️)→ 1F の Info Desk の奥の STAFF ONLY の扉 → 自分の部屋(地面の下の別の箱 `ROOM_Y`)→ クエスト「Open your locker」→ 仕事の道具(🧹 / 📦 / 🎹)を持つ → 会話 → Chapter 1 Clear(「🏬 Walk in the mall」で道具を持ったまま 1F へ)。ボタン: 左下のジョイスティック、右下の ⤒ JUMP(Space)と 💨 DASH(Shift。0.9 秒 1.9 倍、1.8 秒待つ)。会話はタップ / Space / Enter で次へ。カードの左上「◀ Title」でいつでもタイトルへ(途中の章は家のカード3からやり直し)。開発用に、ファイルを直接開いた時だけ `window.__mall3d`(テストで Moku を動かす)。
  - **Story と Creative の目的**(2026-12-18、保護者と決定。CLAUDE.md §2): 📖 Story = **ジョブ成長ストーリー**。クエストとジョブをこれからも少しずつ足していき、Moku が仕事で育っていく(タイトルのボタンの説明は「Get a job and grow」)。🎨 Creative = **モールそのものを良くしていく**。お客さんの数・満足度、従業員の満足度、人気度を上げる(「Make the mall better」)。CLAUDE.md の作る順番の ②③(お店を開いて稼ぐ・泥棒・WC・Pets・くじ・Bomb Battle の決まり)は Creative に入る。ジョブがある程度育つとモール全体やほかのモールも見えてくるので、いずれ Story と Creative は行き来するが、**最初は別々のゲームとして作る**(セーブも別のまま)。
  - **外観**(v0.3.0、2026-12-18): 子どもたちがふだん行くモールを参考に、屋上の真ん中にオレンジと黄色の横じまの塔(`buildRoofTower()`)と丸いエンブレム、その下に白い「MOKU MALL」の文字。屋根のふちもオレンジ+黄色の帯。エンブレムの絵は Sir CEO Moku を簡単にした絵(シルクハット・怒り眉の目・モノクルのウインク・オレンジのくちばし・ティールの蝶ネクタイ・M のメダル。こげ茶の輪郭の平らな絵、`mokuEmblemTex()`。2026-12-18、保護者「フクロウのアイコンより Moku のイラスト」)で、参考にしたモールのロゴはまねしない。広場のまわりはヤシの木(`palm()`)・丸い木・花の咲いた低い生け垣(`hedge()`、真ん中は通り道)。カメラの手前(画面の下・ボタンの前)には木を置かない。
  - **Bomb Battle**(v0.3.0、2026-12-18、保護者): 子どもが遊ぶ場所なので本物の爆弾の形はやめ、はずむ大きなソフトボール(ビーチボールの白い帯つき、4色)とボールプールにした。名前は子どもの設計なので「Bomb Battle」のまま、アイコンは 🎈。
  - **季節の飾り**(v0.4.0、2026-12-18。CLAUDE.md §2): `SEASON` = `seasonFor(今日)`。飾る期間は Christmas 11/20〜1/1(毎年)、Lunar New Year はお祭りの日の 27 日前〜14 日後(十五夜 Chap Goh Mei まで)、Hari Raya は 17 日前〜30 日後(シャワル月のあいだ)、Deepavali は 21 日前〜7 日後。重なったら上の順。年ごとの日は `SEASON_DAYS`(2027: LNY 2/6・Raya 3/10・Deepavali 10/28 は仮)。行のない年は Christmas だけ。飾り(`SEASON_BUILD`): Christmas = 広場の大きなツリーとプレゼント・手すりの3色の電飾(順に光る)・King Moku の風船にサンタの帽子 / Lunar New Year = 手すりの赤いちょうちん・梅の花の木・みかんの木2つ / Hari Raya = 手すりのクトゥパ(やしの葉で編んだひし形)・広場の前のプリタ(油のランプ) / Deepavali = 広場の床の大きなコーラム・手すりのディヤ(素焼きのランプ)・マリーゴールドの花綱。どれも屋上の塔の左右に「Merry Christmas! / Happy Lunar New Year! / Selamat Hari Raya! / Happy Deepavali!」の看板、タイトルの左上に「🎄 Christmas at Moku Mall」など。確かめ方: ファイル・localhost・プレビューで `?season=xmas|lny|raya|deepavali|none` か `?now=YYYY-MM-DD`。
  - **🎨 Creative: お店を開く**(v0.5.0、2026-12-18。CLAUDE.md §2 の段の1): 10 のお店(`SHOPS`)は最初は空き区画(「🔑 For Rent」の看板・どのお店が入るかと値段の看板・段ボールとはしご)。区画に入ると上のカードに「🔑 Open <お店> · $値段」(足りなければ「Save $n more」。キーボードは E / Enter)。お金はモールの中だけの `$`(Moint とは別、保護者と決定)。最初は $150。開いたお店は Creative を遊んでいる間ずっと1秒ごとに稼ぐ(右上の 💰 に残高と「+$n a second · 🏪 n / 10」、押すとお店の一覧と値段・「Next」)。値段と稼ぎ(保護者「貯めて開く。順は値段しだいで、実際のお店の種類と感覚がずれないように」): Ōatari! Tickets(くじの売り場)$100・+3 / Woodland Books $300・+4 / Moku Ramen $600・+6 / Moku India $1,000・+9 / Pets $1,500・+12 / Sushi Mokuro(回転ずし)$2,200・+15 / Game Zone $3,200・+19 / Tech Nest $4,500・+24 / Bomb Battle(遊び場)$6,000・+29 / Hootflix(映画館)$8,000・+35。次のお店まではだいたい1分半ずつ、全部で 12 分くらい。離れている間は 1/4 の速さで最大 30 分ぶん(「While you were away」)。Food Court・ATM Corner・Rest Area・Restrooms・Info Desk はモールの設備でいつもある。お客さんは 3 羽+開いたお店の数(`shopperCount()`)で、開いているお店と設備にだけ入る。開いたお店から時々 $ のコインがぽんと出る。**Story ではモール全部が開いている**(働いているモールなので。`applyShopLooks()` が Story の間は全部を開いた見た目にする)。
  - **ぶつかる**(v0.6.0、2026-12-18、保護者「Moku がお客さん・CEO・机と重なって、バーチャル酔いを誘発しかねない」): `SOLIDS` = ぶつかる物の一覧(箱 `{ f, x0, x1, z0, z1, top, g }` と円 `{ f, x, z, r, at() }`。`f` は階か `'room'`、`g` は見えている時だけ効くグループ = 開いたお店 / For Rent の見た目)。お店の中の物は `collectSolids()` が自動で箱にする(床から 1.2 より下に始まり 0.35 より上まである物。看板・床の敷物・絵文字は入らない。動く物はグループに `userData.solid` か、`SOLIDS` に円)。部屋のベッド・机・ロッカー、道のゲートの柱、季節のツリーと木は手で足した。Moku は `walkable()` = 床の範囲(`areaOK()`)+ぶつかる物なし、お客さんと CEO は `crowdOK()`(近づく向きだけ止める。中に入ってしまった時は外へ出られる)。お客さん・CEO・Pets の犬と猫も Moku の前で止まり、お客さんは家具をよけて行き先を選ぶ(`lineClear()`)。カメラは Moku の後ろへ線を伸ばして、壁・となりのお店・高い棚(Moku の目線より高い物)の手前で止まり、近い時は高くなって上から見下ろす(`camReach()`)。真後ろが壁の時はゆっくり回りこむ(`camAvoid()`)。カメラのすぐ前のお客さんは見えなくする。ジャンプでカメラは上下しない。
  - **🎨 Creative: お客さんの満足度**(v0.6.0、2026-12-18。CLAUDE.md §2 の段の3): お客さんの頭の上に機嫌の顔(😄 75 以上 / 🙂 50 / 😐 30 / 😟、Creative の間だけ)。開いたお店に入ると +5。ときどきトイレに行きたくなり(45〜75 秒に1回)、Restrooms の個室が空くのを待つ(1F のお客さんは Restrooms の前まで歩き 🚻、ほかの階はその場で 🚻。1人 5 秒 🚽)。待っている間は 1 秒に −3、15 を下回ると 😤 で帰る(1F は広場へ、ほかの階はエレベーターへ。6 秒後に新しいお客さんが来る)。個室は最初 1 つ。Restrooms に入るとカードに「🚽 n stalls · 🚻 n waiting」と「🚽 Add a stall · $400」(2つ目 $400 / 3つ目 $1,200 / 4つ目 $2,500)。満足度(みんなの機嫌の平均)で売り上げが ×0.75〜×1.25(右上の 💰 に「🙂 73%」、一覧の上に説明)。お店が増えてお客さんが増えると、個室が足りなくなる。離れている間の稼ぎは満足度をかけない。記録は `creative` の `stalls` と `left`(帰った人数)。
  - **📖 Story 第2章「First Shift」**(v0.6.0、2026-12-18。CLAUDE.md §2 の段の2): 第1章のあと(クリアの画面の「▶ Chapter 2」か Story のメニュー)。カード「The next morning…」→ Info Desk の前で CEO Moku が3つの仕事を説明 → クエスト「1 / 3 · …」を順に(`SHIFT`。床の光る輪と、同じ階でいちばん近い所の上に ⬇️。ほかの階の時は「🛗 Take the lift to 2F」)→「Report to CEO Moku」→ Chapter 2 Clear。Janitor = 1F のこぼれた水3つ・Restrooms の2部屋を✨・2F のごみ4つ / Delivery = Pets(1F)・Woodland Books(2F)・Sushi Mokuro(4F)に箱 / Piano = 1F の噴水のそば・2F の Rest Area・4F の Food Court のピアノで弾く(弾いている間は止まって曲と ♪)。お客さんは仕事の場所に立たない(`nearTask()`)。途中でやめたら第2章のはじめから。記録は `story.ch2` / `ch2At`。
  - **📖 仕事で育つ**(v0.7.0、2026-12-19。CLAUDE.md §2 の段の4): 第2章のあと、Story のメニューの「🧰 Work a shift」で何度でも働ける。お題は仕事ごとに 6 つ(第2章の 3 つ+`SHIFT_MORE` の 3 つ。Janitor = 3F のこぼれた水・4F のごみ・2F の手すりを✨ / Delivery = Moku Ramen・Tech Nest(3F)・Game Zone(1F)/ Piano = Hootflix のそば(3F)・Game Zone のそば(1F)・Woodland Books のそば(2F))から 3 つ(前と同じ 3 つにはしない。低い階から順)。その仕事の最初のシフトは第2章の 3 つ。**XP**: お題 1 つ +10(すぐ保存。途中でやめても残る)、CEO Moku に報告して +10(1回 40)。第2章も1回目のシフトとして数える(前に第2章をクリアしていたセーブには 40 を入れる)。**ランク**(`RANKS`): Trainee 0 → Helper 40 → Pro 100 → Star 180 → Chief 300。報告の時にランクが上がっていたら CEO Moku が昇進を伝え、**制服**が増える(`buildUniform()`、Story の間だけ着る。Helper = 仕事の色の帽子(Closet の帽子のかわり)/ Pro = エプロンとポケット / Star = 金の星のバッジ / Chief = 帽子に金の帯とつば)。**2つ目の仕事**: 持っている仕事がみんな Pro 以上なら、もう1つ覚えられる(昇進の時に CEO Moku が知らせ、メニューの「✨ Learn a new job」でも。「Maybe later」でよい)。仕事ごとに XP とランクを持ち、「🔁 Change job」で切りかえる。第1章をもう一度遊ぶ時は今の仕事のまま(選び直さない)。数字はたたき台。
- **Where's Moku?**(`wheres-moku.html`、2026-11-18〜、v0.1.0。ハブの Live in ASIA の棚): 旅に出た Moku から届く絵はがきの手がかりで、東南アジア 11 か国(ASEAN)のどこにいるかを地図で当てる。目標は CLAUDE.md §2。
  - **地図**: 経度・緯度から描いた絵本の地図(SVG、`SHAPES`。1度 = 20)。v0.2.0(2026-11-20)から、国の形は Natural Earth(1:10m、パブリックドメイン)の海岸線と国境を `topojson-simplify` で間引いたもの(ページに直接書いてある。作り直す時は `world-atlas@2` の `countries-10m.json` から、重み 0.006 で間引いて、面積 0.012 度² より小さい島を外す)。まわりの国(中国・インド・バングラデシュ・台湾・パプアニューギニアなど、`GHOSTS`)も同じデータ。シンガポールは点になるので丸い印も重ねる。国の色・こげ茶の輪郭・水色の海。中国・インド・オーストラリアは灰色のうすい陸。名前に争いのある海の名前は書かない。シンガポール・ブルネイ・東ティモールは小さいので、近くの海を押しても当たり(`TINY`)。国名は、Postcards ではもう見つけた国だけ出る(覚えるほど地図がうまっていく)。文字の大きさは地図の縮み方から決め、スマホでも 13〜15px くらいに見える(`fitLabels()`)。
  - **✉️ Postcards**(1回 5 枚): 手がかりは 1 枚ずつ開く(①その国らしい特徴 ②あいさつか食べ物 ③名所かお金 ④国旗+首都)。手がかり1枚で当てると切手 3、2枚で 2、3〜4枚で 1。まちがえると、押した国の名前とあいさつが出て次の手がかりが開く(4枚とも開いて6回まちがえたら答えを見せる)。当てたら Passport のページ(国の情報+いちばん似ている国の「Like …」+ちがいの「Unlike …」+友達に話す一文「Tell a friend」)。まだ見つけていない国が出やすい。
  - **⚖️ Twin or Not?**(8問): どっちが大きい・人が多い・同じ側を走る・同じあいさつ・陸でとなり同士・島の国・海がない・ドル・メコン川。答えのあとに数字つきの説明(「Indonesia is about 6 times bigger」)。地図で2つの国を光らせる。
  - **🗣️ Be the Guide**(1台を回して 2〜4 人、各自2回ガイド): ガイドが秘密の国の手がかりカード(首都と国旗は除く)から 3 枚を順番に選び、次の人が地図で当てる。早く当たるほど2人とも点(1枚目 3 / 2枚目 2 / 3枚目 1)。カードには、その手がかりを持つ国の数(⭐ Only here / 👥 n countries)が出る。結果に「Moku's guide tip」(その国だけの手がかり)。Moint はなし。
  - **📕 My Passport**(v0.3.0〜、日本のパスポートの Moku 版): めくれる冊子。表紙(赤に金色の「MOKU LAND / PASSPORT」と、ふくろうの紋章。本物の国の紋章は使わない)→ 顔写真のページ(着せ替えた Moku・名前・発行日 = 最初のスタンプの日・下の機械読み取りの行は飾り)→ スタンプのページ(1ページに4つ)。当てた日ごとにその国の入国スタンプ(国ごとのインクの色と形・日付「20 NOV 2026」・手がかり1枚なら ★。少し傾いてかすれた本物らしい押し方)。同じ国でも日がちがえばもう1つ押す。新しいスタンプは 1/50 の確率で**レインボースタンプ**(虹色のインクで光る。`RAINBOW_ODDS`、visits の `rainbow: true`)。記録は progress の `visits: [{ c, d: 'YYYY-MM-DD', st, one }]`(前のセーブは見つけた国ごとに最後に保存した日で1つ)。スタンプを押すとその国のページ。その下に国の一覧(国旗。1枚目で当てた国に ⭐)。
  - **事実のデータ**はページ内の `COUNTRIES`(数字は 2024〜2025 年ごろのおおよその値)と、そこから作る `CARDS`。手がかりの文にその国の名前を書かない(起動時にコンソールで知らせる)。
  - Moint: 毎回(上限 500/日)= 切手 1 枚 +5(1回で最大 75)、5 枚とも手がかり1枚で当てた旅 +25、Twin or Not? 1問正解 +5、8問全部 +20。1回きり = その国を初めて見つけた +30、11 か国そろった +300。受け取り済みは `mointClaims`(`c:<国のコード>` `all`)。
  - 記録は `moku:wheres-moku:progress` = `{ version: 1, gameId, found: { 国: 回数 }, master: { 国: 1 }(手がかり1枚で当てた), stamps: { 国: 枚数 }, totalStamps, trips, bestTrip, twinRounds, twinBest, twinCorrect, guideGames, played, mointClaims, updatedAt }`。音のオン/オフと Be the Guide のプレイヤー名は `moku:wheres-moku:settings`。
- **Moku Money Market**(`moku-money-market.html`、2026-11-19〜、v0.1.0。ハブの Live in ASIA の棚): 東南アジア 8 か国(マレーシア・シンガポール・ブルネイ・タイ・カンボジア・ベトナム・インドネシア・フィリピン。ブルネイとカンボジアは v0.2.0 で追加)の屋台で、その国のお金で買い物をする。目標は CLAUDE.md §2(Live in ASIA)。
  - **🛒 Market Trip**(国を選んで 5 人分の注文。v0.5.0〜 9〜12 才向け: 品数は 2・2・3・3・4、それぞれ 1〜3 こ。リストは「2 × Phở 50.000₫ each」と1こあたりの値段だけ): ①合計を**数字のキーで打って**答える(かけ算+たし算。1回目で正解 ⭐。まちがえるとヒント、3回目で答えを見せて先へ)②台の上にお札・硬貨を出して払う(どれを1枚引いても足りなくなる = よけいなお札なし ⭐)③おつりも数字のキーで打つ(1回目で正解 ⭐。ちょうど払えたらおつりなしで ⭐)。VN・ID・KH のキーには 000 がある。1回 ⭐15。屋台の店主はその国の動物(マレートラ・ライオン・テングザル・ゾウ・コープレイ・水牛・コモドドラゴン・フィリピンワシ)で、払い終わるとその国のことばで「ありがとう」。
  - **💱 Price Check**(8問、v0.5.0〜 9〜12 才向け): 見当 3問「この値段は My money でだいたいいくら?」(4択。答えは `niceNum()` の丸め方、ほかの選択肢は ×2・÷2・×4 の近い数)、くらべる 2問「どっちが高い?」(ちがう国の2品。差は 1.12〜1.9 倍の近いもの)、のこり 2問「お札1枚で A を何こと B を何こ買うと、いくらのこる?」、いくつ 1問「お札1枚で何こ買える?」(わり算のあまり)。答えのあとに目安の式(`rule()`。例「10.000₫ ≈ RM1.6」)。My money が RM の時はマレーシアの品を「RM でいくら?」には出さない。
  - **📒 Money Book**: その国の市場に行くと開く。お金の名前と記号・値段の書き方(RM5 / S$5 / B$2 / ฿60 / 5,000៛ / 50.000₫ / Rp20.000 / ₱100)・目安・お札と硬貨・本当の話 3つ・「Tell a friend」の一文。
  - **My money**(タイトル画面): RM / ¥ / US$(`HOME`)。設定は `moku:moku-money-market:settings` の `home`。
  - **事実のデータ**はページ内の `MARKETS`(値段は 2025 年ごろの屋台・ホーカーのだいたいの値段、`perUSD` は 2025 年ごろの 1 US$ あたりのだいたいのレート)。お札と硬貨(v0.3.0〜)は今のシリーズの色・素材(ポリマーの透明な窓、タイの ฿10 とシンガポールの S$1・フィリピンの ₱20 の2色の硬貨、₱5 の9角形)と、裏の絵の題材(凧・サイチョウ・ラフレシア・ホイアンの橋・ワシ など。`MOTIF`)に近づけた。人の顔・中央銀行の紋章・王室・宗教の絵は描かず、本物そのものはまねない(各品の `mo` / `poly` / `metal` / `ring` / `shape`)。硬貨(v0.4.0〜)は本物の硬貨の**裏の題材**を浮き彫りの線で描く(`COIN_MOTIF`。払う時の硬貨にも小さく)。Money Book には払うのに使わない硬貨も並べる(`COIN_BOOK`: マレーシアの sen = デスター・チョンカ・テパシリ・ワウ、シンガポールの ¢ = エスプラネード・HDB・チャンギ空港・港・S$1 マーライオン、タイの寺院、フィリピンの花と木、インドネシアの古い硬貨の鳥と花。ベトナムとカンボジアは硬貨をほぼ使わないという説明だけ)。顔のある面は描かない。料理は絵文字をやめ、40 品すべてをこげ茶の輪郭の SVG で描いた(`FOOD`。品の `em` が絵の id)。値切りはまだ入れない(CLAUDE.md §2)。
  - Moint: 毎回(上限 500/日)= ⭐1つ +5(1回で最大 75)、⭐15 +25、Price Check 1問正解 +5・8問全部 +20。1回きり = その国の市場に初めて行った +30、8 か国全部 +200。受け取り済みは `mointClaims`(`m:<国のコード>` `all`)。
  - 記録は `moku:moku-money-market:progress` = `{ version: 1, gameId, markets: { 国: { played, best } }, totalStars, orders, checkRounds, checkBest, checkCorrect, played, mointClaims, updatedAt }`。音のオン/オフと My money は `moku:moku-money-market:settings`。
- **Fact or Fib? Asia**(`moku-fact-or-fib.html`、2026-11-19〜、v0.1.0。ハブの Live in ASIA の棚): 東南アジア 11 か国の「うそみたいな本当の話(Fact)」と「本当っぽいうそ(Fib)」を見分ける。目標は CLAUDE.md §2。
  - **話のデータ**はページ内の `CLAIMS`(今は 100: Fact 50・Fib 50。v0.2.0 で 56 から増やした。`{ id, c: 国, a: true=Fact / false=Fib, t: 話, why: 理由 }`)。どの話にも国旗と国の名前。うそは、まちがいがはっきりしている話だけ(本当は…を `why` に書く)。`id` はセーブのキー。数を変えたら `hub.html` の `MFF_TOTAL` もそろえる。
  - **🎯 Quiz**(1人、10問): まだ正解していない話を先に、Fact と Fib を半分ずつ。答えるとすぐ FACT ✓ / FIB ✗ のスタンプと理由(Fib は「The truth: …」)。3問以上続けて正解で 🔥 Streak。結果画面にまちがえた話をもう一度。
  - **🎉 Party**(1台を回して 2〜4人、8問): 全員が自分の列で Fact / Fib を押す(押したことだけ「🔒 Locked」と出て中身は見えない。↺ で選び直し)→ 🥁 Reveal で答えと理由 → 当たった人に 1点。Moint はなし。プレイヤー名は `moku:moku-fact-or-fib:settings`。
  - **📚 Fact Book**: 一度でも正解した話が国ごとにたまる(まだの話は 🔒)。
  - Moint: Quiz 1問正解 +5、10問全部 +25(上限 500/日の中)。
  - 記録は `moku:moku-fact-or-fib:progress` = `{ version: 1, gameId, known: { 話の id: 1 }, quizzes, best, bestStreak, correct, parties, played, updatedAt }`。
- **Moku Night Jungle**(`moku-night-jungle.html`、2026-11-19〜、v0.1.0。ハブの Live in ASIA の棚): 夜の東南アジアの熱帯雨林を懐中電灯で照らして、本当にいる生き物を探す。目標は CLAUDE.md §2。
  - **ステージ**(v0.2.0〜、`STAGES`): 本物の場所の名前をもじった3つの場所。🦁 Moku Night Safari(シンガポールの Night Safari)→ 🌳 Taman Moku-gara(マレーシアの Taman Negara)→ ⛰️ Moku-nabalu Park(ボルネオのキナバル公園と川)。場所ごとに出る生き物(`pool`)と背景(空の色・動物園の小道と街灯・キナバル山)がちがう。前の場所で1晩に3つ以上見つけると次の場所が開く(`stageOpen()`)。記録は progress の `stages: { id: { nights, best } }`。
  - **🔦 Night Walk**: 1晩に 5 つ探す(ほかに 2 つおとり)。森は canvas で、暗やみ(`rgba(4,10,16,0.965)`)を懐中電灯の丸い光(半径は画面の 17%、最小 56px)でくりぬく。指でなぞる/マウスを動かすと光が動き、指を離しても最後の場所を照らしたまま。動かさずに短くタップすると、その場所の生き物を選ぶ。夜の動物は暗やみでも**目だけが光る**(eyeshine。本当の話。`eyes` に目の位置)。ホタルは川のそばでみんな同時に光る。上の手がかり(本当の話)と 🔊 Listen(Web Audio で作った「らしい」鳴き声。花・蛾・ホタルは鳴かないので 👃 Sniff / 👀 Hint の文)。電池は 1 秒に 2.2% 減り、まちがいのタップで −5%。5 つ見つけるか電池が 0 で朝になり、結果。まだ見つけていない生き物が先に出る。
  - **📗 Junglepedia**: 見つけた・照らした生き物(`found` / `seen`)の図鑑。本当の話 2 つ・住んでいる国(`where`)・何回見つけたか・Tell a friend。押すと鳴き声。
  - **生き物のデータ**はページ内の `CRITTERS`(18: メガネザル・スローロリス・スンダセンザンコウ・ビントロング・マレーバク・サイチョウ・ラフレシア・オランウータン・ワラストビガエル・オオコウモリ・スンダウンピョウ・ヨナグニサン・マレーグマ・ホタル、v0.2.0 でマメジカ・ウオミミズク・テングザル・スナドリネコ)。絵はこげ茶の輪郭の SVG(`ART`。メガネザル・ロリス・センザンコウ・ビントロング・バク・サイチョウ・ラフレシア)か絵文字。怖くならないよう、毒や牙の話はやわらかく。数を変えたら `hub.html` の `MNJ_TOTAL` もそろえる。
  - Moint: 毎回(上限 500/日)= 見つけた 1 つ +10(1晩で最大 50)、5 つ全部を電池 30% 以上 +20。1回きり = その生き物を初めて見つけた +20、18 全部 +200(`mointClaims` の `s:<id>` / `all`)。
  - 記録は `moku:moku-night-jungle:progress` = `{ version: 1, gameId, found: { id: 回数 }, seen: { id: 1 }, nights, best, perfect, played, mointClaims, updatedAt }`。音は `moku:moku-night-jungle:settings`。
- **Moku Festival Lights**(`moku-festival-lights.html`、2026-11-19〜、v0.1.0。ハブの Live in ASIA の棚): 東南アジアのお祭り・伝統の飾りを指でなぞって作る。目標は CLAUDE.md §2。
  - **🎨 Make**: 12 の飾り(`CRAFTS`): Batik(インドネシア。ろうで描いて染める → ろうの線が白く残る)/ Kolam(マレーシアとシンガポールの Deepavali。米の粉の1本の線)/ Hội An lantern(ベトナム。満月の夜のランタン)/ Krathong(タイの Loy Krathong。バナナの葉の舟)/ Parol(フィリピンのクリスマスの星のランタン)/ Mooncake(中秋節。マレーシア・シンガポール・ベトナム)。v0.2.0 で6つ足した: Wau kite(マレーシアの月の凧)/ Ketupat(ハリラヤのやしの葉で編んだ包み。インドネシア・マレーシア・ブルネイ・シンガポール)/ Yi Peng sky lantern(タイ・チェンマイの空に上げるランタン)/ Padauk flowers(ミャンマーのティンジャン(水かけ祭り)の金色の花)/ Racing boat(カンボジアの水祭りボン・オム・トゥーク)/ Tais cloth(東ティモールの手織りの布)。布の上に作る飾り(batik・kolam・tais)は `onCloth()`。①**なぞる**: 0〜100 の座標の線(`strokes`。楕円・星・バラ曲線・波の円を細かい点にしたもの)を、光る点から順に指でなぞる。次の点(5 点先まで)に `TOL` = 7 以内で近づくと進む。何本かある飾りは順番に。②**色を選ぶ**(4 色。⭐ = 伝統の色)③**できあがり**(絵が光り、本当の話 3 つ・Tell a friend)。なぞった点のうち線の近く(`TOL` × 1.4 以内)の割合で ⭐3(85% 以上)/ ⭐2(65% 以上)/ ⭐1。
  - **🌙 Festival Night**: 作った飾りが夜の景色の決まった場所に集まる(`SPOTS`。ランタンとパロルは吊るされ、クラトンは川に浮かぶ)。まだの飾りは点線。押すとその飾りの話。色は最後に選んだ色(`progress.color`)。
  - 宗教の行事は「何のお祭りか」を一言だけ、中立に書く。
  - Moint: 毎回(上限 500/日)= ⭐1つ +10(最大 30)。1回きり = その飾りを初めて作った +30、12 全部 +200(`mointClaims` の `c:<id>` / `all`)。
  - 記録は `moku:moku-festival-lights:progress` = `{ version: 1, gameId, made: { id: 回数 }, best: { id: ⭐ }, color: { id: 色 }, crafts, played, mointClaims, updatedAt }`。音は `moku:moku-festival-lights:settings`。
- **Moku Kata-Kata**(`moku-kata.html`、2026-11-26〜、v0.1.0。ハブの Live in ASIA の棚の6本目): 保護者の案「マレーシアにいるので、9歳くらいの子が知っておくとよい単語を、絵を出してマレーシア語の四択から選ぶ簡単なクイズ。最初は200問くらい」。kata-kata = ことば。
  - **単語**はページ内の `RAW`(12 のテーマ × 9〜22 語 = 200。`[id, マレー語, 英語, 絵文字, ほかの言い方]`)。マレーシアのマレー語(kereta / basikal / teksi …。インドネシア語の言い方にしない)。ほかの言い方がある語は5つ目に書く(oren → jingga、datuk → atuk、guru → cikgu、kereta api → tren、layang-layang → wau)。絵は今は絵文字(200 語を描くのは後から。よく出る語から SVG に置きかえてよい)。**同じテーマの中で絵と答えが重ならないこと**、1つの絵に2つの答えが当てはまらないこと(オレンジの絵に oren と limau が並ぶ、など。起動時にコンソールで知らせる)。宗教・豚など、マレーシアで気をつける語は入れない。`id` はセーブのキー。数を変えたら `hub.html` の `MKK_TOTAL` もそろえる。
  - **🎯 Quick Quiz**(10問): 絵を見て、マレー語の4つから選ぶ。ほかの3つは同じテーマから(絵だけで当てられないように)。まちがえた語(最大3つ)→ まだ見ていない語 → 正解の少ない語の順に出す。答えると「Betul!」と英語の意味、端末にマレー語の声(なければインドネシア語の声)があれば自動で読み上げ+🔊。声がない端末では 🔊 を出さない。結果画面に「Practice these」。
  - **🗂 Topics**: 12 のテーマ(Animals / Food & Drinks / Fruits & Veggies / Body & Feelings / People / Home & School / Clothes / Nature & Places / Getting Around / Colors / Numbers / Actions & Play)から 10問。テーマごとに覚えた数のバー。
  - **📗 Word Book**: 一度でも正解した語がテーマごとにたまる(まだの語は灰色の絵と英語だけ)。押すと発音。
  - Moint: 毎回(上限 500/日)= 正解 +5(最大 50)、10問全部 +20。1回きり = テーマの語を全部覚えた +50(`mointClaims` の `t:<テーマ>`)、200 語全部 +300(`all`)。
  - 記録は `moku:moku-kata:progress` = `{ version: 1, gameId, words: { id: { r: 正解の回数, w: まちがえた回数, lastWrong } }, quizzes, best, perfect, correct, played, mointClaims, learned, total, updatedAt }`。音は `moku:moku-kata:settings`。
- **Moku Funny Bowl**(`moku-funny-bowl.html`、2026-12-09〜、v0.5.0。ハブの Action & Sports、Achievements は High Score): 子どもたちのホワイトボードから作ったボウリング(CLAUDE.md §2)。玉 = 丸まった Moku、ピン = 10 羽の Moku(2026-12-09、保護者の声で本物と同じ縦長のピンの形。頭に Moku の顔・首に葉の蝶ネクタイ・茶色の羽とクリーム色のおなか・オレンジの足。`pinSprite()` で Canvas に描く)、プレイヤー = Moku(YOU は Closet の服を着たいつもの Moku、CPU の友達と Party は色ちがいの Moku)。
  - **ルール**: ふつうのボウリングの数え方で 5 フレーム(5 フレーム目はストライク・スペアで3投目、最大 150)。全員がフレームごとに順番に投げ、合計がいちばん多い人の勝ち。
  - **Moku Roll**: 投げるたびに 1/5(`MOKU_ROLL_ODDS`。最初は 1/10、2026-12-09 に子どもたちが変えた)で、投げた Moku 自身が転がる(ねらいは無視してポケットへ)。残りのピンが全部倒れる(1投目ならストライク、2投目ならスペア)。ただしその 1/10(`MOKU_FAIL_ODDS`)は失敗で、3つのどれか(`FAIL_KINDS`): 目が回ってガター(0 本)/ レーンの途中でお昼寝(Zzz、0 本)/ いちばん手前のピンの前で止まって1本だけツン(Boop!、1 本)。CPU にも同じ確率で起きる。ドジの投球では起きない。
  - **CPU の強さ**(v0.3.0): `RIVALS` の `err`(ねらいのずれ cm)・`speed`(投げる速さ)・`hookP`・`goof`(drop / wild の確率)・`splat`(画面にべちゃっの確率)。Berry 36cm・16%・9% / Mint 18cm・7%・7% / Sunny 7cm・2%・5%。5 フレームの平均(Moku Roll こみ)は Berry 約 48 / Mint 約 63 / Sunny 約 75(v0.1 は3羽とも 85〜90 だった)。**ドジ**(子どもたちの案): `splat` = 画面の方へ投げてしまい、玉の Moku が画面いっぱいにべちゃっと張りつき、ぷるぷるしてからずり落ちる(0 本、`startSplat()` / `drawSplat()`。v0.2.0 では確率が低く一度も出なかったので、v0.3.0 から CPU がいるゲームでは**必ず1回**: `startGame()` でフレーム 1〜4 のどれか・CPU のだれかの1投目を `G.splatAt` に決める)/ `drop` = 玉を落としてコロコロ(はねながら遅く転がる)/ `wild` = よそ見して大きくそれる。
  - **ピンの Moku の反応**(v0.2.0): 当たったピンがときどき吹き出しで「Ouch! / Oof! / Eek! …」(1投で3つまで、`PIN_SAYS`)。何本か倒れたあと、残ったピンは汗をかいてプルプル。ふつうの玉の 8%(`PIN_DODGE_ODDS`)で、当たりそうなピンが1本「Nope!」とジャンプしてよけ、玉がその下を通る(よけたピンは倒れた数に入らない)。
  - **Lane Oil**(D2、v0.3.0、保護者が選んだ): レーンを横 21 × 縦 30(1マス 61cm)に分けたオイルの量 `oil`(0〜1)。始めは手前から約 11.5m までオイル(真ん中が多い)、奥は乾いている(`freshOil()`、ゲームの始めに戻す)。カーブ(`hook`)は乾いている所ほどかかる(`hookPush()` = hook × `HOOK_K` 1.6 × (1 − オイル))。投げた玉・CPU の読み(`simulateX`)・ねらいの点線で同じ式。玉が通ったマスのオイルが減り、その 3 割が約 5m 奥へ運ばれる(`wearOil()`、キャリーダウン)。ゲームが進むと手前が乾いて早く曲がるようになる。オイルのある所はうすい青白で、ゆっくりきらめく(`drawOil()`)。1・3・5 フレームの最初に「🛢 Oil left: n%」のお知らせ(`#oilNote`)。
  - **お祝い**(v0.3.0、保護者「Spare と同じ程度なのでもっと派手に」): ストライクは続けた数で STRIKE! / DOUBLE! / TURKEY! 🦃 / n IN A ROW!(`p.streak`)。虹色の大きなバナー(`#banner.mega`、光の筋が回る)・両下の角から紙吹雪・画面の白いフラッシュとゆれ・DOUBLE 以上は花火・ドラムロールとジャーン(`SND.strike(lvl)`)。そのあとの間を 2.5 秒に延ばす。勝ち(vs の YOU / Party の1人の勝者)は「YOU WIN!」のバナー・6 秒の紙吹雪の雨と花火・ファンファーレ(`SND.win`)、結果のシートは金色の枠で、勝った Moku が王冠をかぶって踊る(`#resultSheet.champ`)。紙吹雪と花火はいちばん上の `<canvas id="fx">`(`updateFx()`)。
  - **背景**(v0.3.0、保護者「森の中風でごちゃついているのが Moku 風」): 森の中のボウリング場。夕方の空・3列の奥の森・苔の地面と落ち葉・レーンの両側の木(丸い木と三角の木、ゆれる・木の実)・シダ・キノコ・石・花・やぶ・切り株(`FOREST`、決まった乱数 `seeded()` なので毎回同じ)・ピンの奥の板の壁と看板とツタ・レーンの上を横切るちょうちんのひも(`drawLights()`)・ホタル(`drawFireflies()`)・画面の上の角の葉っぱとツタ(`drawCanopy()`。まん中の上は点数表があるので少なめ)。
  - **モード**: 🏆 Moku Tour(v0.4.0〜、下)/ 🎳 vs Moku Friends(YOU と CPU の Berry = Easy / Mint = Normal / Sunny = Hard から1〜3羽。Tour で勝った Sky / King Plum も選べる = `friendsList()`。3羽選んでいる時に4羽目を押すといちばん前に選んだ子が外れる)。👥 Party(1台を回して 2〜4 人)は v0.5.0(2026-12-10、保護者の依頼)で一旦なくした(戻す時は v0.4.1 の git の履歴から。ゲームの中の `mode: 'party'` の結果画面の分岐は残してある)。
  - **🏆 Moku Tour**(v0.4.0、保護者の依頼「一匹ずつ戦っていきたい。最初は Game1 から Game5 まで5匹」): 1対1(5 フレーム)で Game 1 Berry → 2 Mint → 3 Sky(新、Tricky: err 15cm、平均約 67)→ 4 Sunny → 5 King Plum(新、Champ・王冠: err 4cm・hookP 0.2、平均約 86)。勝つと次の Game が開く(引き分け・負けはやり直し)。まだ開いていない相手は「???」と灰色の Moku。Tour の一覧は `TOUR`(`{ rival, prize, line }`、`line` は試合の始めの「GAME n」のバナーの下の一言)、相手は `RIVALS`(`tour: true` = vs Moku Friends には Tour で勝つまで出ない、`crown: true` = 頭に 👑)。結果画面のボタンは「Game n+1 ▶」/「Try Again」/ 全部勝ったら「🏆 Tour」。Moint は vs Moku Friends と同じ毎回の分+1回きりの各 Game の初勝利 +50 / +80 / +120 / +180 / +300(`mointClaims` の `tour1`〜`tour5`)。記録は progress の `tour = { cleared: 勝った Game の数, best: { n: その Game の最高点 } }`。ハブの My Games は「🏆 Tour n / 5」/「👑 Tour champ」。相手を増やす時は `TOUR` に1行と `RIVALS` に1羽(`hub.html` の「/ 5」もそろえる)。
  - **操作**: 下の方で上へスワイプして投げる(向き = ねらい、最後の 200ms の速さ = 強さ、最初と最後の向きの差 = カーブ)。玉を横にドラッグ / ◀ ▶ で立つ位置(YOU の位置は次の投球も同じ。`settings.lastX`)。キーボードは ←→・Q / E・Z / X・Space。
  - **描き方**: 物理はレーンを真上から見た 2D(cm、ファウルライン y = 0、1番ピン y = 1829、レーン ±53・ガター ±76)。ピンどうしもぶつかり、はね返る向きを少しばらつかせる(`PIN_WOBBLE`)。ねらいのよいポケットで半分くらいストライク、まっすぐ真ん中は 2 割くらい。絵は Canvas 2D の透視図(three.js なし)で、カメラが玉を追ってピンのところで止まる。Moku の絵は `brand/mokumoku-hero.png` から作る(色ちがいは multiply で色をかける)。
  - Moint(Moku Tour と vs Moku Friends だけ): 毎回(上限 500/日)= ストライク +10、スペア +5、最後まで投げた +10、みんなに勝った +30。1回きり = 初めてのストライク +50、初めての Moku Roll +30、初めての勝ち +100、100 点以上 +150(`mointClaims` の `strike` / `roll` / `win` / `s100`)。
  - 記録は `moku:moku-funny-bowl:progress` = `{ version: 1, gameId, played, games, wins, bestScore, strikes, spares, mokuRolls, mokuFails, partyGames, tour, mointClaims, updatedAt }`(strikes などは YOU の Tour と vs Moku Friends の分)。設定(友達の選び方・Party の名前・立つ位置)は `moku:moku-funny-bowl:settings`。ハブの完了は 100 点以上(`MFB_GOAL`)。
- **Mokulingo**(`mokulingo.html`、2026-12-12〜、v0.4.0。ハブの Puzzle & Brain、Achievements は Questions Solved): 大人向けの IELTS 文法(Band 5.0〜6.0)の練習(CLAUDE.md §2)。画面は英語だけ。
  - **問題は Markdown**: [`data/grammar-db.md`](data/grammar-db.md) だけが問題の置き場所(書き方はファイル先頭)。1問 = `## ID: <id>` + `Grammar` / `Type` / `Context` / `Question` / (`A`〜`D` / `Answer` / `Also` / `Limit` / `Fix`)/ `Why` / `Rule` / `Mistake`(`まちがい => 正しい`)/ `Example`。`id` はセーブのキー。エンジンは [`shared/moku-grammar.js`](shared/moku-grammar.js)(`MokuGrammar`、UMD: `parse()` / `checkGap()` / `tokens()`)。ページは起動時に `fetch` し、写しを同期しないキー `mokulg-grammar-db` に残してオフラインで使う。`backend/test/grammarDb.test.js` が全問(読めない問題・重複・答えの語数・まちがいの位置)と、ハブの `MLG_TOTAL` / `MLG_GRAMMARS` が問題の数とそろっているかを確かめる。**問題の数を変えたら `hub.html` の `MLG_TOTAL` も**。
  - **問題の数**(v0.2.0、2026-12-12、保護者の依頼「信頼できる IELTS の学習サイトなどから Common Mistake になりそうな問題を3倍に」): 300 問(1つの文法に 18〜19 問。形は choice 120 / error 84 / gap 48 / best 48 くらい)。どの間違いを入れるかは、IELTS の運営元(British Council・IDP / IELTS Australia)と IELTS の先生のサイト(IELTS Liz・Magoosh)・Cambridge の『IELTS Common Mistakes』が挙げるもの(時制・主語と動詞の一致・冠詞・数えられない名詞・前置詞・比較・条件文・語形など)から選び、問題の文はすべてオリジナル(写さない)。イギリス英語(IELTS と同じ)。出典の一覧は `data/grammar-db.md` の先頭。
  - **文法**(`GRAMMARS`、id はセーブのキー): perfect / past / future / agree / articles / nouns / prep / compare / cond / passive / relative / modals / verbpat / linkers / order / adj の 16。それぞれ「Moku's key rules」の一言(`tip`)。
  - **問題の形**(IELTS の設問に寄せた): `choice`(Choose the correct letter, A, B, C or D)/ `gap`(Write ONE WORD ONLY / NO MORE THAN TWO・THREE WORDS。短縮形は1語。語数を超えたら、文法が合っていても不正解で「本番でも点にならない」と出す)/ `error`(まちがいの語を押して Check。[ ] の中の語はどれを押しても正解で、まちがいの部分だけが長く見えないよう1語ずつのボタン)/ `best`(正しい文を選ぶ)。選択肢は毎回並べかえる。上に IELTS のパート(Writing Task 1 / 2・Speaking・Reading・Listening)の札。
  - **解説**: 答えるたびに Moku's Note(なぜ・📌 ルール・❌ よくあるまちがい → ✅ 正しい文・Example)。
  - **📝 Practice Test**(10問): 前にまちがえた問題(3問まで先に)→ まだの問題 → 正解の少ない問題。同じ文法は2問まで。答えるまで文法の名前を出さない。**時間を測る**(v0.3.0、2026-12-13、保護者の依頼): 1問ごとに、問題が出てから答えるまで(解説を読む時間・画面が裏の時間は数えない、1問は最大3分)。上の帯に ⏱ 合計、答えのあとに その問題の秒数。結果画面に 合計の時間・1問あたり・ペース(目安の時間 `TARGET_SEC` = choice 25 秒 / best・error・gap 35 秒の合計とくらべて Quick ≤0.8 / On pace ≤1.2 / A bit slow ≤1.6 / Slow)と**バンドのイメージ**。**🎯 Weak Spots**: 苦手 Top3 の文法から 10問。Weak Spots も時間を測る(v0.3.1、同じ日、保護者の依頼。結果画面に時間・1問あたり・ペース)が、苦手な文法だけの問題なので**バンドのイメージには入れない**(記録も別の `weakTests`。Dashboard の Speed のカードに最近5回の Weak Spots の正答率・1問あたり・ペースを1行)。**📚 Grammar Topics**: 1つの文法から 10問(まちがえた問題 → まだの問題 → 正解の少ない問題。文法のページの一覧には全問、まだの問題の答えは出さない)。
  - **📊 Dashboard**: 答えた数・正答率・Solved(一度でも正解)n / 300・Mastered n / 16、🎯 Focus on these(苦手 Top3)、文法ごとの理解度のバー(All / Weakest first)、問題の形ごと・IELTS のパートごとの正答率、最近のセット。**理解度** = その文法の最近の 8 回の答え(新しいほど重い 1〜8 の重み)の正答率 × min(1, 回数 / 4)。段階: Not started / Just started(3回未満)/ Needs work(<40)/ Getting there(<70)/ Good / **Mastered ★**(85 以上で、その文法の問題の 8 割以上を一度は正解(`MASTER_SOLVED`)。v0.2.1 に保護者と決定。前は全問)。苦手は、割り引く前の正答率が 85% 未満で Mastered でない文法の低い順。Dashboard の **⏱ Speed & band image** は最近5回の Practice Test の正答率・1問あたりの秒数・ペース・バンドのイメージ・テストごとの時間の棒(3回未満の間は「あと n 回で安定」)。**バンドのイメージ**(`bandOf()`): 正答率をペースで直し(Slow −10・A bit slow −5・Quick で 80% 以上なら +3)、45% → 5.0・90% → 7.0 の物差し(4.5〜7.25)に「YOU ▼」を置き、0.5 ごとの区切りで「below 5.0 / 5.5–6.0 / 7.0 or higher」のように幅で言う。文法の練習だけからのイメージで、公式のバンドスコアではないと画面に書く(これと理解度は練習の目安)。記録は progress の `tests: [{ d, n, of, ms, tg }]`(最近 20。`tg` は目安の秒数の合計)と、同じ形の Weak Spots の `weakTests`。
  - **🔖 Bookmark**(v0.4.0、2026-12-13、保護者の依頼): 正解・不正解に関係なく、問題の札の右の「🔖 Bookmark」で印を付けられる(答える前も後も)。印の付いた問題は、前にまちがえた問題と同じく先に出る(`ranked()` の `due`。Practice Test・Weak Spots・Grammar Topics のどれでも)。印の付いた問題が出ると「You bookmarked this one」、答えたあとは「Feeling sure now? Tap 🔖 to remove」。自信がついて外すと、ふつうの順(正解の少ない順)に戻る。文法のページの一覧では 🔖、Dashboard に印の数。記録は progress の `marks = { 問題の id: 1 }`。
  - Moint: 毎回(上限 500/日)= 正解 +5、全問正解(5問以上のセット)+20。1回きり = 文法を Mastered +50(`mointClaims` の `g:<id>`)、全問(300)を一度は正解 +300(`all`)。
  - 記録は `moku:mokulingo:progress` = `{ version: 1, gameId, q: { id: { r, w, last, at } }, hist: { 文法: [1/0 …最近 8] }, types: { 形: { r, n } }, ctx: { パート: { r, n } }, sets: [{ d, n, of, k }](最近 20), tests / weakTests(時間、上), marks(🔖), answered, correct, played, setsDone, best, perfect, mointClaims, solved, mastered, total, updatedAt }`(`solved` / `mastered` / `total` はハブ用)。設定(Dashboard の並べ方)は `moku:mokulingo:settings`。ハブの完了は 16 の文法を全部 Mastered。
- **Sir CEO Moku**(`ceo-moku.html`、2026-11-08〜、v0.5.0。ハブの Cozy & Create、Achievements は Pop Quizzes Solved): Moku-ai games のオーナー「Sir CEO Moku」(シルクハット・モノクル・Moint Medallion。表情は Closet の Moods を会話に合わせて切り替え、大事なセリフで寄る)の社長室で会話する。会話はスクリプトで、外部への通信はしない。UI は英語で、口ぐせは文末の「…, moku」。
  - **日本語モード**(v0.3.0〜、§3 の例外。このページだけ): 会話ウィンドウの右上の「🌐 日本語 / 🌐 English」で切りかえる。英語が初期値で、選んだことばは `moku:ceo-moku:settings` の `lang`。日本語の名前は「モクCEO」(v0.5.0〜。それまでは「モク社長」)、語尾「〜モク」。一人称は「ワタクシ」(いばる時・ていねいな時)か「モク」(気がゆるんだ時・ひとりごと・あまえる時)で、「ワタシ」は使わない(2026-11-08、v0.3.1)。決まり文句は `ceo-moku.html` の **Moku用語**(`MOKU_WORDS`。新しい用語は `[英語, 日本語]` で足す):失礼なことを言われた時(アイデア・クイズの答えに失礼なことばを書いた時。`isRude()`)は怒り眉の顔で「いまなんていったモク!」(英語は “What did you just say, moku?!”)と言い、やさしく注意する。そのことばはアイデアにも記憶(`log`)にも残さず、クイズの回数にも数えない。セリフは `tr(英語, 日本語)` / `L([英語, 日本語])` で両方を持つ(新しいセリフを足す時は両方書く)。Riddle の問題・ヒント・用例と答えの入力は英語のまま(英語の練習のため)。メニューの時に切りかえるとすぐ言い直し、会話の途中なら次のセリフから。アイデアのコメントは日本語のキーワードも見る。
  - **画面**(v0.4.1〜): 外枠(`#title-frame`)なし(§4 の例外)。窓の外は時間帯で変わる(端末の時計。朝 5〜10時 = 水色の空と低い朝日 / 昼 10〜16時 = 青空と高い太陽 / 夕方 16〜19時 = 夕焼け / 夜 19〜5時 = 紺の空・三日月・星・遠くの家の明かり、部屋も少し暗く。`setSky()`、5分おきに見直す。`?sky=night` などで確かめられる)。縦持ちでは会話ウィンドウを上に広げる(高さ 190〜320px、画面の高さの約3割)。上の帯の Moint 残高は、ハブと同じ真ん中に「M」の金色のコイン(`.mcoin`。絵文字の 🪙 は iPhone で銀色になるので使わない。v0.4.2〜)。
  - **ハブの「ひょっこり」**(v0.4.0〜、`hub.html` の `#ceoPeek`): ハブを開いて2.5秒たつと、いちばん前の左の端から社長(シルクハット・モノクル・ウインク)が 45° かたむいて、顔と体の少しだけを出し(足のほうは画面の外。体をぼかすと不自然だったので、ぼかさない)、吹き出しでひとこと(「Tap me ›」)。押すと少し飛び出してから `ceo-moku.html?from=peek` へ行き、社長が左から入ってきて「You found me!」から会話が始まる(URL の `from` は消す)。ハブを開くたびに1回出て、10秒で引っこむ。**戻るボタン・スワイプでハブに戻った時も出す**(v0.5.0〜。iPhone の Safari は戻った時に画面をそのまま復元してスクリプトが動き直さないので、`pageshow` の `persisted` で状態を戻して出し直す。以前は戻った時に出なかったり、飛び出した姿のまま止まったりした)。My Moku・Hollow・Achievements・ゲームの詳細シート・デイリーボーナスなどが開いている間・画面が裏にある間は出さず、閉じる・戻るまで待つ(以前は1分であきらめていた)。ひとことは社長室の記憶から: 来たことがない → 自己紹介/今日のおすすめをまだ聞いていない → 「Today's Pick is MY pick」/CEO Bonus がたまっている(Moint のゲーム)→ 「Your CEO Bonus is ready! +n」/それ以外はランダム。ハブの文言なので英語だけ。
  - **おしゃべりしよう**(Let's chat、v0.5.0〜。v0.4.0 の「じゆうに話す」と、選択肢だけの「おしゃべり」を1つにした): メニューの「💬 Let's chat / おしゃべりしよう」。入力欄 `#freeBox`(1行まるごとの2行の高さ。Enter で送る、Shift+Enter で改行)を出しっぱなしにして、何でも書けて、社長がキーワードで返事をする(AI は使わない・外へは送らない。`freeReply()`)。社長は**最初と、3回話すごとに**自分から話題をふる(`chatTopic()`。ボタンの選択肢。ボタンを押しても、入力欄に書いてもよい。書いた時はその話題はやめる。話題に移る前は ▼ をタップするか、少したてば自動で進む)。社長が話している途中に送ると、残りのセリフを先に出してから受け取る。
    - 話題(英語・日本語): あいさつ・元気?・社長はだれ・何歳・好きな食べ物/色/ゲーム/動物・ギャグ・かんたんな計算(`12 x 7`)・今の日時・気持ち(悲しい/つかれた/ひま/うれしい/怒ってる)・ありがとう・好きだよ・学校・天気・食べ物・Moint・ゲームの名前(19本それぞれに一言)・遊ぼう・質問(「?」で終わる)・わからない時は聞き上手な返事。
    - 覚えること(`memory.facts`): 「call me 〜 / 〜って呼んで / ぼくの名前は〜」→ `nick`(その名前で呼ぶ)、「I like 〜 / 〜が好き」→ `likes`(最新8件。あとの会話や次のあいさつで「〜が好きだったモク?」)。
    - 困っていそうなことば(いじめ・叩かれた・消えたい など)には、1つのセリフで「信じられる大人(おうちの人や先生)にすぐ話して」と伝える。失礼なことばは Moku用語の rude で返し、記憶に残さない。
    - 突発クイズ(1日1問)は、その日の3回目のことば(ボタンの答えも数える)から 30%、6回目で必ず。「quiz / クイズ」と書いてもよい。クイズのあとは、おしゃべりに戻る。寄付のおねだりは、話題に答えたあとにときどき(終わったら、おしゃべりに戻る)。「アイデア…」で始めるとゲームのアイデアとして覚える。「bye / またね」か「Done / おわり」でメニューへ。
  - 会話の進み方: 続けて話す時は、前のセリフを読んだ合図(タップ、▼)を待ってから次を出す(選択肢・入力欄を出したら待たない)。
  - **CEO's Pick = ハブの Today's Pick**(v0.2.0〜): `hub.html` の `FEATURED` と同じ並び・同じ日付の式(`ceo-moku.html` の `PICKS`。**片方を変えたらもう片方も**)。ボーナスは**ゲームの外**で、社長室に戻ってきた時に払う(`earn('ceo-moku', n, { capped: false })`。各ゲームと `shared/moku-moint.js` は変えない)。
    - Moint を配るゲーム(今は Moku Fight): 社長室で発表を聞いた時の、そのゲームの今日の「毎回もらえる分」(`MokuMoint.earnedToday`)を覚えておき、そこから増えた分の 20%(切り捨て)。1回きりの実績は入らない。
    - Moint のないゲーム(Moku Kart Dash / Angry Mokumoku / Moku City): 発表の後にそのゲームのセーブ(`PICKS[].saves` の頭のキー)が変わっていたら Play Bonus 30(1日1回)。
  - **Pop Quiz**(1日1問、v0.2.0〜): メニューには出さず、**おしゃべり(Let's chat)の途中で突然始まる**(v0.5.0〜: その日3回目のことばから 30%・6回目で必ず)。Moku Word Riddles の問題(`data/riddles-db.md`、Easy を優先)を元のゲームと同じ**自由記述**で答える(`MokuRiddles.isCorrect`)。3回まで: まちがえると意味のヒント(`Hint`)→ 頭文字(`Y _ _ / T _ _`)。正解 100 Moint(`{ capped: false }`)。答える前に記録するので、読み直してもやり直せない。
  - **ゲームのアイデア**: 160 文字まで。キーワードでコメント(★4 か ★5。子どもの案を下げない)+考えを深める質問。最新 10 件を覚えていて、次に来た時に話題にする。
  - **寄付のおねだり**: ゲーム内の Moint 10 だけ。1日1回、残高 50 以上の時だけ。断っても何も起きない。
  - 記録は `moku:ceo-moku:memory` = `{ version: 1, gameId, visits, days, firstDay, lastDay, log: [{ at, who, text }](最新 40), ideas: [{ day, text }], quiz: { day, wins, tries, seen }, donate: { askedDay, count, total }, pick: { day, gameId, base, fp, paid }, chat: { day, n }(その日おしゃべりで話した回数), facts: { nick, likes }, bonusTotal, pokes, talks, updatedAt }`。音のオン/オフは `moku:ceo-moku:settings`。
- **Moku Watch 6 Lazy の Moku Moku**(液晶ペット、2026-11-20〜、v0.6.0): 2010年代の電子ペットの「稼ぐ → 買う → 着せる」を Moint で。
  - 毎回(上限 500/日): 💼 Work(30分、実際の時間)から帰ると +15(職場でずっと寝ていた)/ 25% で +40(少し働いた)/ 5% で +150(寝すぎて社長になった)。「どっちを向く?」に勝つ +20。
  - 使い道: ペットの画面の 🛍 Shop で、液晶のドット絵の帽子 4・顔 3・ベッド 3(60〜300)。ベッドは寝ている時だけ見え、ごろごろ度のハートが増える間隔を 30 分 → 25 / 20 / 15 分にする。持ち物と着ている物は `moku:moku-watch-6-lazy:petcloset` = `{ version: 1, owned: [id], equipped: { head, face, bed }, updatedAt }`(世代が変わっても残る。ウォッチの Reset data でも Moint で買った物なので消さない)。ハブの Moku Closet とは別(液晶の 48×32 ドットに描くため)。
- **Moku Fight**(2026-10-25〜): 結果画面に内訳(コインが数え上がる)。タイトル画面に残高と今日の分。負けても減らない。
  - 毎回(上限 500/日): 勝ち Easy 30 / Normal 60 / Hard 120。ノーダメージで取ったラウンドがあれば +20。連勝ボーナスは2連勝目から1つごとに +10(最大 +50)。
  - 1回きり: ライバルごと・CPUの難易度ごとの初勝利 100 / 200 / 300(ゲストのライバルも)。Goro への初勝利は 500(その時の難易度の初勝利も済みにする)。新しい技を覚えた 50。技の練習を初めて終えた 10。
  - 受け取り済みは `moku:moku-fight:progress` の `mointClaims`(`"kon:normal": true` `boss` など)。Moint 導入前に覚えた技・勝った相手には払わない(さかのぼらないと決定。勝ち直せばライバルの初勝利はもらえる)。
  - 今回は貯めるだけ(Moku Fight の中で使う場所はない)。使い道は Moku Closet。
- Moku Bridge 内の買い物(Hint 15 / Magic Carpet 40)と所持数は `moku:moku-bridge:progress` の `items`。初回だけお試し用に 40 Moint 配る(`welcomeGift`)。
- Moku Bridge で橋を渡りきると最低 100 Moint(8段の橋 100 / 9段 110 / 10段 120)+ヒントなしで当てた段ごとに 10 + 1回目でクリアなら 50。このクリア報酬は全部「毎回もらえる分」で、1日 500 まで(2026-10-25〜。`MokuMoint.earn`。超えた分は結果画面に「You got all of today's bridge Moints!」)。落ちた時の −3 や Hint / Magic Carpet の買い物は上限と関係ない。
- Moku Bridge で落ちると 3 Moint 減る(残高が 3 未満ならあるだけ。0 未満にはしない)。
- **Challenge a Friend**(2026-10-30〜、v0.6.0。§14 の `/challenges`): タイトル画面のボタン(ログイン中だけ。自分の番のチャレンジがあれば赤い数字)→「Your challenges」と「Challenge a friend」(Players の一覧)。友達を選ぶと、サーバーが配ったシードから作る9段の新しい橋をすぐ渡る。友達も同じ橋を好きな時に渡り、**落ちた回数が少ない方の勝ち**(同じなら引き分け)。
  - チャレンジ中は Hint / Magic Carpet なし(ボタンも出さない)、お助けセールの成績にも数えない。落ちても Moint は減らない。何度落ちても続きから(ふだんの橋と同じく、分かったガラスは覚えている)。HUD は「VS <名前> · FALLS n」。ふだんの橋の進み具合(`bridge` など)は変えない。
  - 渡りきったら落ちた回数をサーバーへ送る。相手がまだなら「Waiting for …」。相手の結果は自分が送るまで見えない。オフラインで送れなかった時は、次に Challenges を開いた時に送る。
  - Moint: 渡りきった +20、勝ち +30(どちらも1チャレンジ1回、`MokuMoint.earn` の 1日 500 の中)。相手が後から渡って勝ちが決まった分は、次に Challenges を開いた時に払う。同じ友達への勝ちで Moint がもらえるのは1日2回まで(`chalWins`)。
  - **時間切れ**(2026-11-01〜、v0.6.2): 最後の動き(作った・どちらかが渡った)から管理画面の「チャレンジの有効時間」(§12、初期値60分)、もう1人が渡らなければ時間切れ(`expired`、勝ち負けなし)。一覧では「Time ran out ⏰」、自分の番の行には残り時間(「· 42 min left」)。時間切れのあとに渡り終えた結果は受け付けない(「Time ran out for this challenge.」。渡りきった +20 はもらえる)。ハブの Invites からも消える。
  - 記録は `moku:moku-bridge:progress` の `challenges[id] = { steps, seed, name, tag, pattern, solved, broken, tries, falls, done, sent, forgetAt }` と `chalPaid['<id>:finish' | '<id>:win'] = 忘れてよい時刻`。`challenges` はチャレンジを作ってから29日(まだ渡っていない人のチャレンジがサーバーに残りうる最長28日より長く)、`chalPaid` は払ってから15日(サーバーが最後の変化から消す14日より長く)で消す。
- **お助けセール**(2026-10-25〜): その橋で「まだ分からないガラスを自分で選んだ回数」のうちハズレが7割以上(3回以上選んでから)になったら、次の挑戦から Hint / Magic Carpet を強調(光る枠+「50% OFF」タグ)して半額(Hint 8 / Carpet 20、切り上げ)で買えるようにする。一度始まったセールはその橋を渡りきるまで続く(次の挑戦で当てて割合が下がっても取り消さない。`bridgeStats.saleOn`)。半額は橋ごとに各1つまで(買い溜め防止)。分かっているガラス・ヒントを使った段は数えない。成績は `moku:moku-bridge:progress` の `bridgeStats = { guesses, misses, saleUsed: { hint, carpet } }` で、次の橋でリセット。落ちた時の結果画面と次の挑戦の最初のメッセージでも知らせる。
- Magic Carpet は3枚先のガラスへ飛ぶ。とばした2段は踏まないので正解は分からないまま(次の挑戦でも未知)。
- **Luckiest Steps**(2026-10-25〜): 1回の挑戦で、ヒントなしで続けて当てた段数の最高記録を `moku:moku-bridge:progress` の `bestLucky` に保存する。答えが分かっている段は数えず連続も切らない。ヒント・カーペット・ハズレで連続が切れる。
- **My Moku の My Bests**: `hub.html` の `profileBests()` が返す `{ title, game, value, hi, lo, icon }` の一覧を My Moku 画面の右列の先頭に出す。他のタイトルの自慢できる記録もここに足せる。

## 14. マルチプレイの共通基盤(2026-10-30〜)

マルチプレイ(まず Moku Chess のオンライン対戦)に向けて、ブラウザと Lambda(Node.js 20)の両方で同じコードを使う共通モジュールを先に用意した。どちらも UMD 形式(ブラウザは `window.<名前>`、Node は `require`)で、外部ライブラリなし。テストは `backend/test/sharedModules.test.js`(`cd backend && npm test`)。

- **`shared/moku-random.js`(`MokuRandom`)**: シード付きの乱数。同じシード(文字列か数)なら、どの端末でもサーバーでも同じ数が出る(「同じ橋・同じ玉の順番で勝負」用)。`create(seed)` → `next()`(0以上1未満、`Math.random()` の代わり)/ `int(min, max)`(両端を含む)/ `pick(list)` / `shuffle(list)`(コピーを返す)/ `chance(p)` / `fork(label)`(同じシードから別の流れ)。`newSeed()` は人に渡すための8文字のシード(紛らわしい 0/O・1/I/L を使わない)。中身は mulberry32+シード文字列の32ビットハッシュ。**数列を変えると古いページと新しいページで別の問題になる**ので、テストで最初の値を固定している。
- **`shared/moku-chess-rules.js`(`MokuChessRules`)**: チェスのルールだけ(0x88 盤・FEN・合法手・指す/戻す・チェック・終局判定)。`moku-chess.html` から切り出した。`create(fen?)` → `play(uci)`(合法なら指して手を返す、だめなら null で何も変えない)/ `moveFromUci` / `uciOf` / `legalMoves` / `make` / `unmake` / `fen` / `posKey` / `status(keys)`(`checkmate` `stalemate` `fifty` `material` `repetition` / null)。`replay(moves, fen?)` は手の列を最初から指して `{ ok, applied, fen, turn, keys, status }` を返す(サーバーで手の正しさと終局を決める用)。UCI は厳密(成る時は駒の文字が必要、成らない手に付けると無効)。標準の perft 局面で合法手の数を確認している。
  - `moku-chess.html` の CPU(探索・評価・10段階)は `MokuChessEngine(MokuChessRules.create)` としてこの上に載る。Web Worker には `create.toString()` を渡すので、**`create()` の中から外の変数を使わないこと**。
  - Lambda はデプロイ時に `backend/` しか入らないので、`backend/src/vendor/moku-chess-rules.js` にコピーを置いている。**`shared/` の方を直して `cp shared/moku-chess-rules.js backend/src/vendor/`**。違うと `npm test` が失敗する。
- **オンライン対戦の API**(`/matches`、2026-10-30〜。仕様は `backend/API_SPEC.md` の「Matches」): ログインした2人の対戦。最初は Moku Chess(持ち時間なしの手紙チェス型)。`POST /matches`(友達の `#u` タグで作る。相手の一覧にすぐ出る)/ `GET /matches`(自分の対局一覧と「自分の番」の数)/ `GET /matches/{id}?v=`(ポーリング。変化がなければ `changed:false` だけ)/ `POST /matches/{id}/move`(UCI+`version`)。
  - サーバーが毎手、最初からの手順をルールで指し直して合法手と終局を決める。`version` が読んだ時と同じ時だけ書く(二度押し・2台からの同時の手を弾き、今の対局を返す)。
  - DynamoDB は同じ `moku-accounts` テーブル: `MATCH#<id> / STATE`(対局)と `PLAYER#<uid> / MATCH#<id>`(2人それぞれの一覧の行)。プレイヤーは `uid` で持ち、返すのは表示名と `#u` タグだけ。最後の手から7日で消える(終わった対局は30日)。1人20局まで。
  - Lambda は `MatchFunction`(ログインの scrypt で遅くなる `AccountFunction` と分けた)。スロットリングはルートごとに `RouteSettings` で設定(ポーリングの `GET /matches/{id}` は 40/秒・瞬間80。既定の 10/秒 はルートごとの値)。
  - `POST /matches/{id}/resign`(投了。自分の番でなくてもよい。相手の勝ち)も足した。
- **同じ問題で勝負する API**(`/challenges`、2026-10-30〜。仕様は `backend/API_SPEC.md` の「Challenges」): 2人が同時にいなくても遊べる非同期の勝負。サーバーがシードと条件を配り、2人がそれぞれ遊んで結果を1回ずつ送り、そろったらサーバーが勝ち負けを決める。自分が送るまで相手の結果は見えない。最初は Moku Bridge(§13)。新しいゲームは `backend/src/challengeApi.js` の `GAMES` に `params` / `result` / `compare` を足す。Lambda は `MatchFunction` を共用、データは同じテーブルの `CHAL#<id>` と `PLAYER#<uid> / CHAL#<id>`、14日で消える。共通の処理(ログイン確認・相手探し)は `backend/src/playCommon.js`。
- **みんなで同時に遊ぶ部屋 API**(`/rooms`、2026-10-31〜。仕様は `backend/API_SPEC.md` の「Rooms」): 2〜6人が同時に同じ問題を解く早押し。最初は Moku Word Riddles の **Riddle Race**。`src/roomApi.js`、Lambda は `MatchFunction` を共用。データは同じテーブルの `ROOM#<コード>` と `PLAYER#<uid> / ROOM#<コード>`、最後の変化から1日で消える。
  - ホストが部屋を作る(5問か10問)。友達は4文字のコード(I・L・O なし)を入れるか、ロビーの「Invite Friends」から招待されて(タイトルの 👥 Riddle Race に赤い数字)入る。ホストが Start(2人以上)。
  - 開始の4秒後に1問目。みんな同じ問題が同時に出て、**サーバーに最初に届いた正解**がその問題の勝ち。1問最大45秒、正解か時間切れのあと5秒答えを見せて次へ。15秒で意味のヒント、30秒で頭文字が全員に出る(無料)。ヒント・スキップは使えない。まちがいは何回でもよい(ページの中だけで判定し、合っている時だけ送る)。
  - どこまで進んだかは `startAt` と `wins` から `MokuRiddles.raceTimeline()` で出す(ページとサーバーが同じ関数)。サーバーの時刻との差は返事の `now` で直す。ページは `GET /rooms/{id}?v=` を1秒おき(ロビーは2秒、終わった後は3秒)に見る。
  - 終わったら順位(同点は同じ順位)と Moint。ホストの「Play Again」で同じメンバーの新しい部屋ができ、ほかの人の画面も自動でそこへ移る(元の部屋の `next`)。
  - 途中で ◀ Menu で抜けても、Riddle Race の画面の一覧から戻れる。
  - **招待と部屋の期限**(2026-11-01〜、Riddle Race / Moyomoyo / Moku Wolf の部屋すべて。管理画面の設定 §12、部屋を読むたびに判定してタイマーはない): ①**招待は1人ずつ**、招待されてから「招待の有効時間」(初期値60分)入らなければ、その人の一覧とハブの Invites から消える(部屋は残る。もう一度招待すればまた60分)。②ロビーにホストしかいないまま、作ってから同じ時間たつと部屋を閉じる(「No one joined in time, so the room closed.」)。だれか入ればこの期限はない(その人があとで抜けても)。③人が入っていても、作ってから「ロビーで待てる時間」(初期値120分)たっても始まらなければ閉じる(「The game didn't start in time, so the room closed.」)。閉じた部屋はコード・招待で入れず、ホストの画面もメニューに戻る。
- **Moyomoyo の Multiplayer**(2026-10-31〜、v1.5.0。同じ `/rooms` の `game: "moyomoyo"`。仕様は `backend/API_SPEC.md` の「Moyomoyo Multiplayer」、サーバーは `src/moyoParty.js`): 2〜4人がそれぞれの端末で Moyo Quest と同じ盤面を同時に遊び、**3試合のスコアの合計**で順位を決める。
  - **方式**: サーバーは中継と審判だけ(お邪魔のリアルタイム処理はしない)。盤面は各端末が動かし、約0.8秒おきに `POST /rooms/{code}/state` で自分の盤面(スコア・生きているか・90文字の盤面・送った攻撃)を送り、返事で全員の分を受け取る。お邪魔は予告トレイに入って次のグミが出る時に落ちるので、1秒ほど遅れても分からない。WebSocket(接続の管理表・iPhone で画面を切り替えた時のつなぎ直しが必要)や端末どうしの直接通信(スマホの回線ではつながらないことが多い)より軽く、既存の部屋・ポーリングの仕組みをそのまま使える。
  - **公平**: 試合ごとにサーバーが配る `seed` で、全員が同じ順番のグミ(`MokuRandom`、Lv.3 と同じ4色+レインボー)。
  - **お邪魔**: 連鎖の攻撃(相殺の残り)を、まだ残っている相手全員で**山分け**(割り切れない分はスコアの高い人から1つずつ)。受け取った分は予告トレイへ。
  - **試合の終わり**: 残りが1人以下(あふれた・12秒通信がない)か3分。最後のスコアを集めて、9秒の休憩(ここまでの順位)→次の試合。あふれた人も、その時のスコアがその試合の点。
  - **画面**: タイトルの「👥 Multiplayer」(招待があれば「📨 n invites!」)→ Make a Room / コードで Join / Your rooms → ロビー(コード・プレイヤー・Invite friends・ホストの「Start 3 Games」)。試合中は左に自分の盤面、右に相手の小さい盤面(変わった時だけ描き直す)。2026-12-04〜(v1.8.4): 1対1でも相手は小さい盤面にし、自分の盤面は十字キーにかからない所まで右へずらす(`mpLayout()` が画面の十字キー・回転ボタンの実際の位置から、自分の盤面の左端と相手の盤面を置ける場所を決める。相手が1人なら1枚、2人なら横に2枚、3人なら上2枚・下1枚)。iPad 縦ではボタンが盤面の下の帯にあるので、自分の盤面は左のまま。帯の高さは十字キーも入るようにした(`--strip`)。**スコアボード**(2026-12-04〜、v1.9.0。HTML の `#mp-score`): 全員の「この試合」と「合計」のスコアを、同じ物差しのバー(いちばん多い人がいっぱい)で並べ、合計の多い順に 🥇🥈🥉。横持ちは自分の盤面の左の余白(タイトルの下〜十字キーの上)、縦持ちは十字キーと回転ボタンの間に置き(`mpScoreArea()`)、入らない時は出さない。名前の下に、このセットで何連鎖を何回したか(「5-chain ×1」。大きい順)。だれかが3連鎖以上をすると「🔥 Ren: 4-CHAIN!」が上に出て、その人の行が光る。連鎖の回数はページが数えて `state` の `chains` で送る(`backend/API_SPEC.md`)。最後の結果画面にも連鎖の回数。一時停止はできず、右上の ✕ で抜ける(その試合は負け扱い)。最後に順位と Moint(§13)、ホストの「Play Again」で同じメンバーの新しい部屋(Riddle Race と同じ `again`)。
- **Moku Wolf の Multiplayer**(2026-10-31〜。同じ `/rooms` の `game: "wolf"`。仕様は `backend/API_SPEC.md` の「Moku Wolf Multiplayer」、サーバーは `src/wolfParty.js`): 3〜10人が**それぞれのスマホ**でワードウルフを遊ぶ。1台を回すパス&プレイはそのまま残し、セットアップ画面の「👥 MULTIPLAYER」から入る。
  - **流れ**: ホストが Make a Room → 4文字のコードを友だちに教える(または Invite Friends)→ ホストがお題・ワードモクの人数・話し合いの時間(1/2/3/5分)を選んで Start(3人以上)→ みんな自分のスマホで言葉を見て「OK, I Remember!」→ 全員そろったら全員の画面で同じタイマーの話し合い → それぞれのスマホで投票 → つかまったのがワードモクなら、その人が4択で市民の言葉を当てれば逆転勝ち → 結果(両方の言葉・投票・勝ち負け)。ホストの「Play Again」で同じメンバー・同じ設定の新しい部屋(ほかの人の画面も自動で移る)。
  - **言葉はサーバーが配る**: 各スマホには自分の言葉しか届かない(ほかの人の言葉は終わるまでどの端末にもない)。言葉のデータは `shared/moku-wolf-words.js` にまとめ、パス&プレイも同じファイルを使う。Lambda 用のコピーが `backend/src/vendor/` にある(**`shared/` の方を直して `cp shared/moku-wolf-words.js backend/src/vendor/`**。違うと `npm test` が失敗)。
  - **ルール**: 同票・投票なしはだれもつかまらず、ワードモクの勝ち。投票は60秒、ワードモクの答えは30秒で締め切り。ホストはどの段階でもスキップできる(だれかが抜けて止まった時のため)。Moint はなし。
  - 画面の文言はパス&プレイと同じ英語+日本語の2段。
- **Moku Chess の「Play a Friend」**(2026-10-30〜、v0.2.0): タイトル画面のボタン(ログイン中だけ出る。自分の番の対局があれば赤い数字)→ 「Your games」(自分の番が先頭。相手の着せ替えた Moku・`#u` タグ・状態)と「Start a new game」(Players の一覧。先手後手はランダム)。
  - 対局画面は CPU 戦と同じ。上の段は友達(Moku の顔・「Friend」)。黒番の時は盤を逆さにする(マスを h1→a8 の順に作り直し、駒はマスの位置に付いてくる)。Hint / Undo はなし。Give Up はサーバーに投了を送る。Menu は「Your games」へ戻る(対局はサーバーに残っている)。
  - 指すとすぐ盤に反映して送る。サーバーが受け付けなかった時(先に別の手が入った等)は、返ってきた対局に合わせて盤を描き直す。オフラインの間は3秒おきに送り直す。
  - 相手の番の間は3秒おき(2分たったら10秒おき)、自分の番の間も15秒おき(相手の投了に気づくため)に `GET /matches/{id}?v=` を見る。ページが隠れている間は見ない。相手の手は CPU の手と同じアニメーションで動く。
  - Moint: 勝ち 40 / 引き分け 10(`MokuMoint.earn`、1日 500 の上限の中)。同じ友達への勝ちで Moint がもらえるのは1日2回まで(兄弟の2アカウントで稼げないように)。1局につき1回だけ(「Your games」から開き直しても二重にもらえない)。自分の手で終わった対局は、サーバーがその手を受け付けてから結果と Moint を出す(断られたら盤を戻し、何も払わない)。記録は `moku:moku-chess:progress` の `online = { day, wins: { tag: n }, paid: { matchId: 忘れてよい時刻 }, played, won }`。`paid` はサーバーが終わった対局を残す30日より長い31日で消す。CPU 戦の記録(`best` / `winsBy`)は変えない。

- **Moku Alley(CPU の友達、2026-11-29〜)**: 家族がだれもログインしていなくても友達と遊ぶゲームで遊べるように、シリーズ共通で2匹の CPU の友達がいる。ゲームではなく仕組み(CLAUDE.md §2)。サーバーは `backend/src/alley.js`。
  - **キャラクター**(家族のぬいぐるみが元): **Moku Min**(`#ua11e0`。白いウーパールーパー × Moku: 白い羽のようなえら・緑の帯と葉のリボン・黄土色の足)と **Devi Moku**(`#ua11e1`。紫のコアラ × Moku: 大きな丸い耳・大きな鼻・頭に葉っぱ)。絵はシリーズの画風(こげ茶の太い輪郭・少ない色)で `shared/moku-moint.js` の `ALLEY_ART`。公開カードの `outfit.look`(`moku-min` / `devi-moku`)を `MokuMoint.outfitSVG()` に渡すとその子を描き、となりの Moku の `<img>` を隠す(SVG の中の `<style>`、`:has()`)。各ページの描き方はそのままで、Hollow・Players の一覧・対局の相手の顔に出る。
  - **いる時間**: マレーシア時間の 8〜22 時の間だけ(夜から朝はいない)、30分ごとにそれぞれ 70% の確率で Online(いつもいるわけではないのがミソ)。時計と固定のハッシュで決めるので、どのサーバーで読んでも同じ。管理画面の「⚙️ 設定」の「Moku Alley(CPU の友達)」で、出す/出さない・来る時間・いる確率・チェスの強さ(初期値 Lv.3)・チェスの考える時間(初期値 12 秒)・橋を渡るまでの時間(初期値 3 分)を変えられる(§12)。
  - **遊べるもの**(第1段階): Moku Chess の Play a Friend(サーバーが `shared/moku-chess-engine.js`(Moku Chess の CPU と同じエンジン。サーバー用のコピーが `backend/src/vendor/`)で指す)と Moku Bridge の Challenge a Friend(数分後に同じ橋を渡り、ふつうの子と同じくらい落ちる)。手や結果は、だれかが対局・チャレンジを読んだ時に、その時までに CPU がいたなら書く(いない時に指した手は、来てから返ってくる)。Moyomoyo / Moku Wolf の部屋には招待できない(一覧に出さず、サーバーも断る)。
  - **第2段階: Riddle Race**(2026-12-05〜、保護者の依頼): Moku Word Riddles の Riddle Race のロビーの「Invite Friends」に2匹も出る。招待すると数秒で入ってくる(いない時は、招待の有効時間の中で来たら入る)。レースでは、問題が出てから平均 24 秒ごろ(`alley.riddleSeconds`)、1問につき 50%(`alley.riddleSolvePercent`。Easy は +20%、Tricky は −20%)の確率で正解する。それより先に正解すれば人の勝ち。部屋の `key` と問題の番号から決まり、だれかが部屋を読んだ時にサーバーが書く(`backend/src/roomApi.js` の `alleySettle()`)。2匹とも呼べば3人以上のレースにもなる。
  - **「🤖 CPU」の印は付けない**(保護者と決定)。ほかの友達と同じに見せる。ただし `GET /players` の `alley: true` で、ハブの Achievements(Top 3・Medal Count)には出さない(記録もない)。アカウントではないので `MaxUsers` に数えない。Moint は友達との対局と同じ(同じ友達への勝ちは1日2回まで)。

## 15. Special Events(家族のイベント用の特別アプリ、2026-11-13〜)

Moku とは直接関係がないが、家族のイベント(試合を見に行く・旅行など)に合わせて作る特別アプリの置き場所。今後も増やす。

- **ハブ**: `hub.html` の Invites と Today's Pick の間に「⭐ Special Events」。`EVENTS` 配列(`{ name, gameId, flags, tag, date, from, until, hi, lo }`)の1件 = 横長のカード1枚。`from`〜`until`(端末の日付)の間だけ出て、1件もなければ欄ごと出さない。**`opensAt`**(時刻とタイムゾーンつき、例 `2026-11-13T15:30:00+08:00`)を書くと、その時刻まではカードを出さない(先にマージしておき、決まった時刻に公開する用。ハブを開いたまま時刻を過ぎても出てくる)。イベントのページも同じ時刻まで「Coming soon」だけを出す(ページ内の `OPENS_AT`。**両方そろえる**)。**公開されたら Sir CEO Moku のひょっこり(§13)が最優先でイベントを知らせ**(「⭐ SPECIAL EVENT」の吹き出し・`peek` の文・押すとイベントのページへ)、その人がイベントを開くまで(カード・ひょっこり・ページのどれか。`moku:hub:events-seen`)毎回出る。`date` はイベントの日で、カードに「In n days / Tomorrow! / Today!」。ハブの文言は英語(§3)。**並べ方**(2026-12-18): ふつうのカードはいつも横いっぱいの1枚(PC で3列に並ぶと文字が1語ずつ折り返して縦に伸びたため)、終わったイベントの細いカード(`compact`)だけ横に並べる。`EVENTS[].moku: true` で、絵文字のとなりに Moku のイラスト(`brand/mokumoku-hero.png`、絵文字と同じ大きさ。Moku Wrap 2026)。
- **Moku のゲームではない**ので `CATALOG` / `GAMES` / `SHELVES` / `RECORDS` には入れない(XP・Completed・Achievements・Moint・Today's Pick に数えない。アイコン SVG とスクリーンショットもいらない)。
- **足し方**: `event-<名前>.html` を作り、`EVENTS` に1件足す(`name` → `gameId` の順で書く。「Get the latest games & updates」と `ux:smoke` がこの並びでページを見つける)。ページはゲームと同じく `<head>` の先頭に `moku-errors.js` と `moku-gate.js`、最後に `moku-account.js`(`data-mode="background"`)。セーブは `moku:<gameId>:…`。左上に「◀ Hub」、`#buildInfo` はページの下。`#title-frame` はいらない。
- **見た目とことば**: 特別アプリはイベントに合わせてよい(Moku の絵本の世界観・英語だけのルールの例外。保護者が頼んだ時だけ)。
- **第1弾: Japan vs Brazil**(`event-japan-brazil.html`、v1.6.0。公開 2026-11-13 15:30 マレーシア / シンガポール時間。2026-11-14、National Stadium, Singapore): スタジアムの夜の配色、英語 / 日本語を右上のボタンで切り替え(初期値は英語)。
  - **ガイドの上の試合情報**(v1.3.0〜): 情報とリンクを見た目で分ける。情報は押せない小さなカード(🇯🇵 Japan vs Brazil 🇧🇷 の1行+日時・会場・あと何日の1行。ボタンのような枠は付けない)、その下に横並びの2つのボタン(🔮 スタメン予想 › / ⚽ ミニゲーム ›)。高さは以前の約半分(iPhone で約150px)。幅 360px 以下ではタブの絵文字を外し、言語ボタンを短くする(上の帯が重ならないように)。
  - **Squad Guide**: 日本 28 人・ブラジル 26 人。背番号・名前(英日)・ポジション・所属クラブとリーグの国・ステータス(↑ → ↓)・直近5試合の**出場**(チームの勝ち負けではない。○ 出場 / △ 一部だけ出場 / ー 出場なし、右はしが最新。元の表の ⭕️ → ○、🔺 → △、❌ と ➖ → ー。v1.1.0〜)・2026年W杯・W杯の日本戦。チームの切り替え、ポジションの絞り込み、選手をタップで詳細(直近5試合から作る一言つき)。データは保護者が用意した表のまま(ダニーロだけ招集メンバーのイラストに合わせて MF → DF、v1.4.3)、ページ内の `SQUADS`(確かめていない。画面の下にもそう書いてある)。
  - **Starting XI Prediction**(v1.2.0〜、Moint イベント。タブ「🔮 Predict」): 日本とブラジルのスタメンを11人ずつ(GK は1人)予想してエントリー。**キックオフの3時間前**(2026-11-14 15:15 シンガポール時間、`ENTRY_CLOSE`。キックオフは 18:15 の `KICKOFF`)まで何回でも選び直せる。予想タブの説明(あそびかた)は英語と日本語を**両方いつも出す**(選んだことばを先に)。結果は試合終了の1時間後(`SETTLE_AT` = キックオフ+3時間)からで、**ページ内の `ACTUAL_XI` に本当のスタメン(`SQUADS` の英語名で11人ずつ)を書いてマージした時に確定**する(自動では取れない)。書いたあとは端末の時計を戻しても選び直せない。Moint は当たった1人につき 100、1チームで 9〜10人当たり +300、11人全員 +1000(`PRIZE`。最大 4,200)。`MokuMoint.earn('event-japan-brazil', n, { capped: false })` で1回だけ払い、`claimed` に記録。予想は各プレイヤーの端末のセーブ(クラウドセーブで同期)。開発用に、ファイルを直接開いた時だけ `?now=<日時>` と `?actual=demo` で後の画面を試せる。
  - **結果**(v1.6.0、2026-11-14): 試合は日本 3–2 ブラジル(`FINAL`)。本当のスタメンを `ACTUAL_XI` に入れて結果発表を始めた(日本: 鈴木彩艶・中野・町田・瀬古・伊藤洋輝・堂安・田中・鎌田・前田・久保・中村 / ブラジル: Pedro Morisco・Jair Cunha・Wesley Franca・Gabriel Magalhães・Carlos Augusto・Andrey Santos・André Luiz・Bruno Guimarães・Estêvão・Vinicius Junior・Raphinha)。ガイドの上と結果の箱に最終スコア、結果が出たら予想タブの説明は隠す。エントリーしていない人のミニゲームは本当のスタメンで遊ぶ。
  - **Mini Game**: 横持ちの 11 対 11、3分(v1.2.0〜。それまでは 6 対 6・2分)。**予想にエントリーしていればその11人**、していなければおまかせの11人(`DEFAULT_XI`)で、日本を操作して CPU のブラジルと対戦。並びは GK・DF・MF・FW の列(日本の「MF/FW」は `JP_FW` の選手を FW、ほかを MF。FW は最大3人)。広くなったピッチの全体は左上のレーダーで見られる。左の画面でスティック、右に PASS / SHOOT(ボールがない時は SWITCH / TACKLE)。キーボードは 矢印 / WASD・X・Z / Space。Easy / Normal / Hard。ボールは外に出ない(壁ではね返る)。スコア・試合の分(0'〜90')・一言実況。カメラはボールを追う(スマホでは選手が見やすいよう少し拡大)。縦持ちは回転のお願い(ガイドは縦でも読める)。効果音は Web Audio。
  - **顔のイラスト**(v1.4.0〜): 保護者がくれた招集メンバーのイラストから1人ずつ切り出した(日本28人・ブラジル26人、全員。日本の最初のイラストにいた招集外の11人は入れない。足りなかった日本の13人とダニーロは追加のイラストから、v1.4.2) `events/japan-brazil/faces/<名前>.jpg`(160px。名前は英語名を小文字・アクセントなし・ハイフンつなぎにしたもの、例 `vinicius-junior`)。ガイドのカード(背番号は顔の右下の小さな丸)・詳細シート・予想の選手リストに出す。予想の選手リストは名前の下に所属クラブ(国旗つき、長い名前は「…」)も出す(ブラジル戦 v1.7.0 / パラグアイ戦 v1.2.0)。ない選手は今までどおり背番号の箱と、詳細シートは描いた選手。新しい顔は同じ名前の jpg を置いて、ページ内の `FACES` に名前を足す。ミニゲームの選手も、頭をこの顔イラストの丸いバッジ(こげ茶の輪郭)にする(v1.5.0〜。体・ユニフォーム・背番号・走る動きは描いた絵のまま。顔がない選手は描いた頭)。
  - 選手の絵(v1.1.0〜): 頭の大きいレトロなアーケード風(太い輪郭・白目と大きい黒目・太い眉)。ゲームに出る12人は髪型・髪の色・肌の色・ひげを1人ずつ手で決めている(ページ内の `LOOKS`。写真は使わず、特徴だけ)。ほかの選手は名前から自動で決める。ガイドの詳細シートにも同じ絵。
  - 記録は `moku:event-japan-brazil:progress` = `{ version: 1, gameId, lang, level, played, wins, draws, losses, goals, entry: { jp, br, at }, claimed: { moints, jp, br, at }, updatedAt }`。

- **第2弾: Japan vs Paraguay**(`event-japan-paraguay.html`、v1.3.0。2026-11-17 21:10 マレーシア / シンガポール時間 KO、家族はオンラインで観戦。2026-11-16 公開): ブラジル戦のページをもとに作った(`event-japan-brazil.html` と同じ作り。ガイド・🔮 Predict・⚽ Game。プログラムの中では相手チームのキーを `br` のまま使い、`SQUADS.br` = パラグアイ)。
  - 締め切りなどはブラジル戦と同じ決まり: エントリーはキックオフの3時間前(18:10)まで、結果は試合終了の1時間後(`SETTLE_AT` = キックオフ+3時間、00:10)から、`ACTUAL_XI` を入れてマージした時に確定。Moint も同じ(1人 +100、1チーム 9〜10人 +300、11人 +1000)。セーブは `moku:event-japan-paraguay:progress`。
  - 日本: ブラジル戦の表のまま、離脱した鎌田だけ外した(27人。顔は `events/japan-brazil/faces/`)。パラグアイ: 11月7日発表の招集メンバー27人(GK4・DF9・MF8・FW6、監督グスタボ・アルファロ)。所属クラブだけで、背番号・ステータス・直近5試合・W杯のデータは `null`(画面に出さない。チームの数字も「–」)。背番号と英語の表記は、パラグアイ協会が出したシンガポール戦(11月13日)のスタメン表に合わせた(v1.1.0。Clever Ferreira / Allan Wlk / Robert Morales / Maurício Magalhães / Junior Alonso に直し、前の表記でエントリーした予想は `RENAMED` で読み替える。Santiago Rojas はその表になく背番号なし)。顔は招集メンバーのイラストから `events/japan-paraguay/faces/`。
  - ミニゲームのパラグアイは赤いシャツ・青いパンツ(GK は緑)。おまかせの11人(`DEFAULT_XI`)は日本 = ブラジル戦のスタメンの鎌田を佐野海舟に、パラグアイ = シンガポール戦のスタメン(Gill / A.Benítez・Coronel・Alonso・Maidana / Villasanti・Galarza・Maurício・Delmás / Caballero・Morales)。
  - **結果**(v1.3.0、2026-11-17): 試合は日本 1–2 パラグアイ(`FINAL`。負けたので結果の文の絵文字は 🎉 ではなく ⚽)。本当のスタメンを `ACTUAL_XI` に入れて結果発表を始めた(日本: 鈴木彩艶・菅原・板倉・渡辺剛・鈴木淳之介・相馬・鈴木唯人・佐野航大・佐野海舟・坂元・後藤啓介 / パラグアイ: Gill・Alderete・Cáceres・Gamarra・G.Gómez・D.Gómez・Almirón・Bobadilla・Cuenca・Allan Wlk・Enciso)。ハブのカードは「Final: Japan 1–2 Paraguay」、CEO のひょっこりは結果が出たことを知らせる。
  - ハブ: パラグアイ戦のカードを先に、ブラジル戦は「Japan won 3–2! 🎉」(`EVENTS[].result`。イベントの日を過ぎたら日付の横に出す)を付けて残す。CEO のひょっこりはパラグアイ戦を知らせる(まだ開いていない人に)。

- **第3弾: Moku-ristmas**(`event-moku-ristmas.html`、v1.0.1。2026-12-06 18:00 マレーシア時間に公開(hub の `opensAt` とページの `OPENS_AT`)、保護者の企画): 12/1〜12/25 のアドベントカレンダー。木の家の形の板に 25 のとびら(並びはばらばら、`LAYOUT`)。開けると Moku Closet のクリスマスのアイテム(§13 の `XMAS_ITEMS`)がもらえ、「Wear it now」ですぐ着られる。
  - **決まり**(保護者と決定): 開けられるのは**その日のとびらだけ**。開け忘れた日は「❄ MISSED」で取れない(その年だけのアイテム)。ただし公開より前の日(`CATCH_UP_BEFORE` = 2026-12-07 より前、つまり 12/1〜12/6)は 12/25 までいつでも開けられる(黄色の「OPEN ME」)。日付は端末の日付(子どもだけなので、時計をずらすことは考えない)。Moint はなし。
  - ハブ: `EVENTS` の先頭(`date` = 12/25 で「In n days」、12/31 まで)。公開の時刻までは**告知のカード**(`EVENTS[].tease`。押せない・「🎁 COMING TODAY · 6:00 PM」と「Opens in 2h 55m」のカウントダウン・中身は内緒の一言)を出し、時刻になったらハブを開いたままでもふつうのカードに切り替わる(CEO のひょっこりもその時に知らせる)。`tease` を書いたイベントだけ。終わったサッカーの2つは `compact: true` で高さ半分の細いカード(一言は出さない、2026-12-06、保護者の依頼)。今日のとびらをまだ開けていなければ(`fresh()`)、カードの一言を「🎁 Today's door is waiting!」にし、Sir CEO Moku のひょっこりも毎回それを知らせる(一度ページを開いた人にも。`freshPeek`)。
  - セーブ: `moku:event-moku-ristmas:progress` = `{ version: 1, gameId, opened: { 日: 開けた時刻 }, updatedAt }`。開けた日のアイテムは Closet の `owned` に入る。クラウドセーブで2台が食いちがっても、ページを開いた時に開けた日の分を Closet に入れ直す。
  - 確かめ方: ファイルを直接開いた時・localhost・プレビュー(`*.pages.dev`)では `?now=2026-12-14` でその日として見られる。

- **第4弾: Moku Wrap 2026**(`event-moku-wrap.html`、v1.1.0。2026-12-12 0:00 マレーシア時間から 2027-01-11 まで、保護者と決定): Duolingo / Grab の「Year in Review」のように、自分の Moku のシーズンをストーリー形式(上にバー、右をタップで次・左で前)でふり返る。ログとアカウントは 2026-10-24 からなので「1年」ではなく **「Your first season with Moku」**と見せる。
  - スライド: ①プレゼントの箱(タップで開くと着せ替えた Moku が飛び出す)②遊んだ回数(数え上がる)・Moku と過ごした日数・試したゲーム n / 全部 ③No.1 ゲーム(ドラムロール → アイコン、2位・3位)④Moku タイム(朝 🌄 / 昼 ☀️ / 夕方 🌅 の割合のバーだけ。**時刻や夜おそくの数字は出さない**(保護者と決定)。夜は夕方にふくめる)⑤鳥の家族(`moku-ontology.js` の `profile()`。遊んだ回数を `records` として渡し、上位3つの特徴とそのゲーム)⑥家族みんな(The Hollow の合計: 遊んだ人の数・回数・にぎやかだった日・みんなの No.1。管理者は数えない)⑦Achievements のメダル(🥇🥈🥉 の数が数え上がり、メダルを取ったゲーム最大4つ。ハブの Achievements と同じ数え方で今の Top 3。1つもなければ出さない)⑧Sir CEO Moku からの手紙(「来年も一緒にゲームをつくって遊ぼう」。v1.1.0、保護者の依頼)⑨まとめのカード(メダルの数も)+「📷 Save picture」(1080×1920 の PNG。下に CEO のひとこと。サーバーには送らない)・Watch again・◀ Hub。データがないスライドは出さない。
  - データは `GET /wrap`(`backend/src/wrap.js`、`backend/API_SPEC.md`)。アクセスログの `play` を数えるので、遊んだ時間(分)は出さない。**クラウドのデータだけを使う**(v1.1.0、保護者と決定。端末とクラウドを選ばせない)。オフライン・プレビューでは前に取った分(セーブの `wrap`)、それもなければ「インターネットにつないでね」の画面。鳥の家族もサーバーの公開カードの服(`outfit`)と遊んだ回数から出す。Moint はなし。
  - ハブ: `EVENTS` の先頭(告知のカードとカウントダウンはなし(保護者の判断)。12/12 0:00 の `opensAt` からカードが出る、`until` 2027-01-11)。ページの `OPENS_AT` / `CLOSES_AT` とそろえる。終わったあとにページを開くと「over」の画面。
  - ゲーム名の一覧はページの `NAMES`(`hub.html` の `CATALOG` と同じ)、キー → ゲームは `wrap.js` の `CARD_GAMES` / `LEGACY_PREFIXES`(`admin.html` と同じ)。新しいゲームを足したら両方にも。
  - セーブ: `moku:event-moku-wrap:progress` = `{ version: 1, gameId, views, wrap, updatedAt }`。確かめ方: ファイル・localhost・プレビューでは公開前でも見られ、`?demo=1` で見本のデータ。

- **第5弾: Moku New Year**(`event-moku-new-year.html`、v1.0.0。2026-12-06 保護者の依頼「お正月の3日間も。アイテムと、初日はお年玉を 2027 Moint」): 2027-01-01〜03 の三が日に、とびら3つ(神社のような赤い屋根の板)。開けると Moku Closet のお正月のアイテム(§13 の `NEWYEAR_ITEMS`)。
  - **決まり**は Moku-ristmas と同じ: その日のとびらだけ・開け忘れた日は「MISSED」で取れない・端末の日付。公開より前の日の分はない(三が日の前に公開するので)。
  - **お年玉**: 1/1 のとびらを開けた時に 2,027 Moint(`MokuMoint.earn('event-moku-new-year', 2027, { capped: false })`、1回だけ。先に `otoshidama` を記録してから払う)。1/1 を開け忘れたらお年玉も取れない。
  - ハブ: `EVENTS` の先頭。12/26 から出して(`date` = 1/1 で「In n days」)、1/10 まで。`opensAt` はなし(三が日の前はとびらが「まだ」の状態で見られ、楽しみに待てる)。三が日に今日のとびらをまだ開けていなければ、カードの一言と CEO のひょっこりで知らせる(`fresh` = `newYearTodayClosed()`)。
  - セーブ: `moku:event-moku-new-year:progress` = `{ version: 1, gameId, opened: { 日: 開けた時刻 }, otoshidama: 払った時刻, updatedAt }`。
  - 確かめ方: Moku-ristmas と同じく `?now=2027-01-01`。

## 16. オフラインモード(2026-11-21〜。2026-11-26 から ON / OFF のスイッチ)

飛行機の中や海外でネットがない時も遊べるようにする仕組み。ゲームは単一 HTML・ログインの確認は端末の中(§10、トークンは90日)・進み具合は localStorage なので、**ページのファイルが端末にあれば**動く。それを取っておくのが Service Worker `sw.js`。

- **はっきり2つのモード**(2026-11-26、保護者の依頼「機内モードと通常モードを明示的に切り替えられるほうが中途半端ではない」): 以前の「ネットを先に試し、だめなら保存した写し」(6秒待つ・ログイン画面を見分ける)はやめ、My Moku の **「✈️ Offline Mode」スイッチ**で切り替える。
  - **OFF(通常)**: すべてネットから、今までどおり。ネットがない時にページを開くと「✈️ No internet」の画面で、ゲームが保存してあれば **「✈️ Turn on Offline Mode」**ボタン(押すとスイッチを ON にして開き直す)、なければ「online の時に一度 ON にして」の案内。パックがある端末では、ネットで取ったファイルでパックも新しくする(ページは `?` なしの1つだけ)。
  - **ON(オフライン)**: ページ・スクリプト・画像は**全部この端末のパックから**(ネットを試さない。パックにないファイルだけネットへ。ないページは「Not saved on this device」)。クラウドセーブ・Players・Invites など**サーバーへの通信は全部止める**(`moku-account.js` の `api()` がすぐ「offline」で返す。`moku-errors.js` も送らない)。友達と遊ぶ部分(Moku Chess の Play a Friend・Moku Bridge の Challenge・Riddle Race・Moyomoyo / Moku Wolf の Multiplayer・Hollow の Birds Like You)は、各ページの「オンラインで使えるか」の判定に `!A.offlineMode()` を足して**出さない**。全ページの上のまん中に「✈️ OFFLINE MODE」の印(`moku-gate.js`)、ハブの Home の一番上に「Offline Mode is on」の帯と **Turn off** ボタン。My Moku の「Save now」と「Get the latest games & updates」も隠す。進み具合は端末に保存し、OFF にした時に同期する(OFF にするとページを開き直して「Saving your progress…」と出し、同期する)。
  - **ON にする時**: ネットがあれば、先に全部のゲームを保存し直してから ON(いつも最新で飛行機に乗れる。約 9.5 MB)。保存し直しが足りなかった時(空きがない・途中で切れた)は、前に保存したパックで ON。ネットがなければ、パックがある時だけ ON。
  - **スイッチの中身**: ページ用は localStorage の `mokuhub:offline-mode`(`'1'`。同期しないキー)、`sw.js` 用はパックの中の印 `__moku-offline-mode__`(`MODE_MARKER`。Service Worker は localStorage を読めない)。切り替えは `setOfflineMode()`(両方を書き、動いている `sw.js` に `postMessage` してから開き直す)。パックが消えていたら(Safari はホーム画面に追加していないサイトのデータをしばらくで消すことがある)スイッチも OFF に戻す。**ログアウトした・ログインの期限が切れた時も OFF に戻す**(`clearSession()` / 読み込み時の確認。スイッチは My Moku にあってログインの後ろなので、ON のまま残るとログイン画面からサーバーに届かなくなるため。2026-11-26、Codex の指摘)。ページを読み込むたび、スイッチが OFF なのに `sw.js` 用の印が残っていたら消す。`MokuAccount.offlineMode()` / `offlinePackReady()` / `setOfflineMode(on)` / `toggleOffline()`。
  - ネットがない時、スイッチが OFF のままハブが開けたら(ブラウザのキャッシュから)、Home の帯は「No internet」と、パックがあれば「✈️ Turn on」ボタン。
- **`sw.js`**(リポジトリ直下、全ページが対象): 扱うのは同じサイトの**静的ファイルとページ**(拡張子 html / js / css / 画像 / md / json / フォント)と、cdnjs の three.js・Google Fonts だけ。**API には触らない**(開発用サーバーのモックは同じサイトにあるので、`/save` などは拡張子がないことで外している。古いクラウドセーブを出すと同期が混乱するため)。
- **登録**: `shared/moku-account.js` が全ページで `sw.js` を登録する(http / https の時だけ)。
- **保存の中身**(スイッチを ON にする時): ハブ・`index.html`・`hollow.html`・`MOKU_GAME_PAGES()` の全ゲームとイベント、それらのページがリンクしているページ(Classic など、2段まで。`admin.html` は除く)、ページと共通スクリプトの中に書いてある `shared/` `brand/` `icons/` `screenshots/` `backgrounds/` `events/` `data/` のファイル、`gameId` から作るアイコンとスクリーンショット、`PLACES` の `key` から作る背景、cdnjs の three.js(3D の5本)、Google Fonts の CSS とフォントを、6本ずつ並べて取る(スイッチの下に「Saving the games on this device… n / 全部 · 4.2 MB」)。一時的な Cache に全部入れてから入れ替えるので、途中で失敗しても前のパックは残る。前のパックがある時は、ページが1つでも取れなかった・1割より多く取れなかったなら入れ替えない(2026-11-21、Codex の指摘)。入れ替えも、先に新しいファイルを上書きしてから要らなくなったファイルを消す。「前のパックがある」は、保存が最後まで終わった時にパックに入れる印 `__moku-offline-pack__`(`PACK_MARKER`)で見分ける(印のない同じ名前の Cache はパックではない。`sw.js` は印のない Cache を消し、ネットで取ったファイルも印のあるパックにだけ入れる)。結果は同期しないキー `mokuhub:offline` = `{ at, bytes, files, failed }` で、スイッチの下に「Saved on this device: Nov 26 at 8:20 PM · 9.5 MB」。
  - 文字列を組み立てて作る画像の名前(イベントの選手の顔など)は取れない。ネットで一度見たものはパックに入る。
- **「Get the latest games & updates」**はブラウザのキャッシュを消す時に、オフラインパック(`moku-offline-*`)だけは残す。
- **キャッシュの名前**を変える時は `sw.js` と `shared/moku-account.js` の `OFFLINE_CACHE` を両方変える(`backend/test/pages.test.js` が確かめる)。2つの印の名前も両方そろえる。`sw.js` は古い名前のパックを消す。
- **出発前の手順(保護者向け)**: ①ハブをホーム画面に追加する(iPhone / iPad では大事) ②ネットのある所で My Moku の「✈️ Offline Mode」を ON(全部のゲームが保存されて ON になる。ログインの期限90日もここで確かめる) ③そのまま機内モードにして、遊ぶゲームを1回ずつ開いてみる ④旅行中はホーム画面のアイコンから ⑤帰ったらネットのある所でスイッチを OFF(進み具合がクラウドに保存される)。

## 未決事項 / 次に決めること

- [ ] `shared/moku-ui.css`・`shared/moku-save.js` の実ファイルを作成するか
- [x] 各ゲーム画面への「ポータルへ戻る」ボタンのデザイン(上記4章で決定)
- [ ] 広告/課金など収益化まわりの共通化(引き続き対象外)。ランキングAPIは§6で仕様策定済み、実デプロイ・各ゲームへのクライアント実装は今後のセッションで対応
- [ ] 残り6タイトルのアクセントカラー割り当てルール
- [ ] ハブ背景を都市写真ベースに差し替え(§7参照、素材生成待ち)
- [ ] 各ゲームのスタート画面リデザイン(写真背景刷新の後続タスクとして想定)
- [ ] ゲーム内の日本語UIを英語化(§3、2026-10-24 時点): Moku Wolf(お題の単語が中心。英語化すると遊び方が変わるので要相談)、Shiri of Moku、MK Mobile、Angry Mokumoku、Mokuball
- [ ] Moku Future Run への子どもたちの要望(2026-10 AI Studio から引き継ぎ): ①危険な障害物を黒やハザードストライプでひと目で分かるようにする ②ジャンプするとベリーの列も一緒に動くバグ ③クリアはお祝い・失敗は残念な演出で差をはっきりさせる ④しゃがんでくぐる障害物を増やす

## 開発履歴について

2026-10-24 までは Google AI Studio と Claude Code で並行開発していた(詳細は CLAUDE.md「開発履歴について」)。

各ゲームファイルの開発履歴は `aohaus/Dev` から `git merge --allow-unrelated-histories -s ours` で本リポジトリに統合済み。
ワークツリーの内容は変わらないが、コミットログは残っている。ただし**通常の `git log -- <file>` は merge simplification により古い履歴が省略される**ため、
過去の開発経緯を追うときは必ず `--full-history` を付けること。

```sh
git log --full-history --oneline -- moyomoyo.html
```
