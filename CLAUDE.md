# Moku Series — 開発ガイド

『Moku Series』は、フクロウのキャラクター「Moku(モクモク)」が主役のブラウザ向けミニゲーム集。
小学生2名とアイディアを出し合い、AIを活用した開発ライフサイクルを体験しながら共同制作している。
**2026-10-24 から Claude Code のみで開発している**(それ以前は Google AI Studio と並行開発。経緯は「開発履歴について」)。

- 技術仕様・共通UI・セーブデータ・アカウント規約: @SPEC.md
- 技術スタックの要約(外部IDE・ツールとの並行開発で前提をそろえる用、コピペで渡せる): `TECH_STACK.md`。スタック(ライブラリ・API・デプロイ・共通モジュール)を変えたら更新する

## 1. ビジョン

1. **子どもたちの体験・教育**: AIとの適切な距離感や活用法を身につけ、将来「自分専用の学習・家庭教師アプリ」などを自力で計画・開発できるスキルとマインドを育む。
2. **クオリティ目標**: 子どもたちが友達に自慢して紹介できる、市販ゲームのような「垢抜け感」「洗練されたUI/UX」。
3. **ビジネス目標**: 将来的な収益化(年間約1,200ドルが目標)を見据え、社会に役立ち愛されるプロダクトに育てる。

## 2. 収録タイトル

| タイトル | ファイル | ジャンル |
| --- | --- | --- |
| Angry Mokumoku | `angry-mokumoku.html` | スリングショット物理アクション |
| Angry Moku Battle Royal | `angry-moku-battle-royal.html` | 3Dのバトルロイヤル(迷路の広場で Moku vs CPU 3羽) |
| Angry Moku Battle Royal (Classic) | `angry-moku-battle-royal-classic.html` | 2D だった v1.2.0 をそのまま残した版(ハブには出さず、本編のタイトル画面「🕰 Classic Mode」から開く) |
| MK Mobile | `mk-mobile.html` | サッカー |
| Moku Fight | `moku-fight.html` | 格闘アクション |
| Moku Kart Dash | `moku-kart.html` | サーキットレース |
| Moku Future Run | `moku-future-run.html` | 3レーンランナー |
| Moyomoyo | `moyomoyo.html` | 落ち物パズル(ぷよぷよ風) |
| Moku Drop | `moku-drop.html` | 合体パズル(スイカゲーム風) |
| Shiri of Moku | `shiri-of-moku.html` | チャット形式のクイズ |
| Moku City | `mokucity.html` | 街づくり(緑化率がテーマ) |
| Moku City (Classic) | `mokucity-classic.html` | v2.5.1 をそのまま残した版(ハブには出さず、本編のタイトル画面「🕰 Classic Mode」から開く) |
| Moku Fishing Pond | `moku-fishing.html` | のんびり釣り |
| Moku Rhythm Cafe | `moku-rhythm.html` | リズム |
| Moku Bento | `moku-bento.html` | お弁当づくりのキッチンラッシュ |
| Flying Moku | `flying-moku.html` | 3Dの空中飛行 |
| Moku Wolf | `moku-wolf.html` | パーティー(ワードウルフ、1台を回して遊ぶ+みんなのスマホで遊ぶ Multiplayer) |
| Moku Watch 6 Lazy | `moku-watch-6-lazy.html` | 怠け者のスマートウォッチ |
| Moku-rane | `moku-rane.html` | 3Dクレーンゲーム |
| Moku Bridge | `moku-bridge.html` | ガラスの橋渡り(左右を選ぶ運試し+Mointショップ) |
| Moku Chess | `moku-chess.html` | 3D盤のチェス(Moku Fight のライバルが10段階のCPU) |
| Moku Word Riddles | `moku-word-riddles.html` | 英語のレバス・パズル(問題は `data/riddles-db.md` に Markdown で追記するだけ)+早押しの Riddle Race |
| Moku Dropper | `moku-dropper.html` | 3Dドロッパー(大きな木の幹の中を落ちてポータルへ。ライバルとレース) |
| Moku Mall | `moku-mall.html` | モール経営+泥棒退治(店を開いて稼ぎ、ATM をねらう泥棒をつかまえる。4つのモール) |
| Moku Mall 3D | `moku-mall-3d.html` | 4階建てのモールを 3D で歩く(子どもの下書きから。Story Mode(第2章まで+仕事のランク)と Creative Mode。ハブ未公開で、Moku Mall のタイトル画面の「🏬 Moku Mall 3D · NEW · PLAY NOW」から開く。2026-12-18 に保護者「もう遊べるので COMING SOON をやめる」) |
| Mokuball | `mokuball.html` | サッカー/ピンボール風(ハブ未公開) |
| Moku Badminton | `moku-badminton.html` | ダブルスのバドミントン(遊んでいる子どもが YOU として初登場し、Moku とペア。東南アジアの Masters から始まり、2026-12-07 に BWF の大会がある地域の 20 大会を足して全部で 24 の World Tour。戦術の振り返りと Tactics Book。2026-12-07 からシングルスの部(Moku はベンチのコーチ、進み具合はダブルスと別。v0.14.0 で試合の前のスカウティングと作戦えらび・8 点のインターバルのひとこと。v0.16.0 で Review と Tactics Book にシングルスのレッスン3つ(Open court / Buy time / Keep it in)。2026-12-08 から部はハブの詳細シートの Doubles / Singles の2つのボタンで選ぶ)。2026-11-27 16:00 マレーシア時間にハブの Action & Sports で公開) |
| Moku Funny Bowl | `moku-funny-bowl.html` | ボウリング(玉もピンもプレイヤーもみんな Moku。5 フレームで最高点の人の勝ち。ときどき Moku が自分で転がる。2026-12-09〜、ハブの Action & Sports) |
| Mokulingo | `mokulingo.html` | 大人向けの IELTS 文法(Band 5.0〜6.0)のよくある間違いを、IELTS 風の4つの形(選択・空欄に書く・まちがいを探す・正しい文を選ぶ)で練習。Moku の解説と、文法ごとの理解度の Dashboard。問題は `data/grammar-db.md` に Markdown で追記するだけ(2026-12-12〜、ハブの Puzzle & Brain) |
| Where's Moku? | `wheres-moku.html` | 東南アジアの地図クイズ(Moku からの絵はがきの手がかりで国を当てる+2つの国を比べる Twin or Not?+秘密の国を説明する Be the Guide。ハブの新しい棚「Live in ASIA」の第1弾) |
| Moku Money Market | `moku-money-market.html` | 東南アジア 8 か国の屋台で、その国のお金で買い物(合計・払う・おつり)+自分のお金でだいたいいくら? の Price Check。Live in ASIA の第2弾 |
| Fact or Fib? Asia | `moku-fact-or-fib.html` | 東南アジア 11 か国の「うそみたいな本当の話」と「本当っぽいうそ」を見分ける(1人の Quiz+1台を回す Party+Fact Book)。Live in ASIA の第3弾 |
| Moku Night Jungle | `moku-night-jungle.html` | 夜の熱帯雨林を懐中電灯で照らし、手がかりと鳴き声で本当にいる生き物を探す(Night Walk+図鑑 Junglepedia)。Live in ASIA の第4弾 |
| Moku Festival Lights | `moku-festival-lights.html` | 東南アジアのお祭りの飾り12種(バティック・コーラム・ホイアンのランタン・クラトン・パロル・月餅・ワウ・クトゥパ・コムローイ・パダウ・水祭りの舟・タイス)を指でなぞって色を選んで作る+できた飾りが集まる Festival Night。Live in ASIA の第5弾 |
| Moku Kata-Kata | `moku-kata.html` | 絵を見てマレーシアのマレー語の4択から選ぶ単語クイズ(200 語・12 のテーマ+Word Book)。Live in ASIA の第6弾 |
| Sir CEO Moku | `ceo-moku.html` | 社長の Moku と会話する部屋(CEO's Pick のボーナス・Pop Quiz・ゲームのアイデア相談・おしゃべり。ハブの左の端からひょっこり出てくる) |

**Special Events**(2026-11-13〜): Moku とは関係ないが家族のイベントに合わせて作る特別アプリ。ハブの「⭐ Special Events」(`hub.html` の `EVENTS`)から開く。Moku のゲームではないので上の表・`CATALOG`・Achievements・Moint には入れない。保護者が頼んだ時は、見た目(暗い配色など)とことば(日英の切り替え)を §4 の例外にしてよい。足し方は SPEC.md §15。第1弾は `event-japan-brazil.html`(2026-11-14 の日本 vs ブラジルの選手ガイド+横持ちのミニサッカー)。第2弾は `event-japan-paraguay.html`(2026-11-17 の日本 vs パラグアイ。ブラジル戦と同じ作り)。第3弾は `event-moku-ristmas.html`(2026-12-06〜、Moku-ristmas のアドベントカレンダー。Moku Closet のクリスマスのアイテムを1日1つ。**開け忘れた日の分は取れない・その年だけ**のアイテムで、お店や Blind Box には出さない。保護者と決定)。第4弾は `event-moku-wrap.html`(2026-12-12〜2027-01-11、**Moku Wrap 2026**。アクセスログ(`GET /wrap`)と Ontology から自分のシーズンをストーリー形式でふり返る。記録は 2026-10-24 からなので「Your first season with Moku」と見せる。時間帯は割合だけで、夜おそくの数字は出さない。**クラウドのデータだけを使う**(端末とクラウドを選ばせない)。Achievements のメダルの数と、最後に Sir CEO Moku から「来年も一緒にゲームをつくって遊ぼう」の手紙。保護者と決定)。第5弾は `event-moku-new-year.html`(2027-01-01〜03 の三が日。Moku Closet のお正月のアイテムを1日1つ+1/1 はお年玉 2,027 Moint。決まりは Moku-ristmas と同じ。2026-12-06、保護者の依頼)。

ハブは `index.html`(入口のスプラッシュ)と `hub.html`(ゲーム一覧)。最新の一覧は `hub.html` の `CATALOG` が正。

### 子どもたちと決めた、コードからは見えない意図

- **Moku City**: 「ただビルを建てるだけだと普通のシムシティと同じ」という子どもの意見から、**緑(自然)を一定割合残さないと市民の幸福度が下がる**ルールを入れた。環境教育とゲーム性の両立がテーマ。
- **Moku Dropper**: 子どもが別の Claude で作った「Moku Dropper 3D」(マイクラのドロッパー風、青い壁の縦穴)が元。ラウンド構成・障害物のおやつ・「ぶつかったら上からやり直し」・紫のポータルは子どもの設計なので変えない。舞台だけ The Hollow の大きな木の幹の中にして、シリーズの世界観とつないだ。2026-10-31 に遊んでみた声で、CPU を弱く・遅く、各フロアの穴を2つに、レースの相手を2人に、星をやめて 1st / 2nd / 3rd の順位だけにした(SPEC.md §13)。
- **Moku Mall**: 子どもが別の Claude で作った「Moku Mall Tycoon」(v0.11)を 2026-11-08 に取り込んだ。**以後はこのリポジトリの Claude Code で開発する**(子どもの Claude では続けない)。10 の店・4 つのモール・泥棒とスーパー泥棒・警備員・Superpower・Check・悪いお客さん・調整済みの数値は子どもの設計なので変えない。取り込み時に保護者と決めたこと: 名前から参考にしたゲーム名(Tycoon)を外す/実在のモール名を架空の名前に(豪華な順に Moku Sunshine Resort Mall > Moku's Garden Mall > Moku's 1st Mall。Sunset Plaza はそのまま。背景も名前に合わせて海辺のリゾートと花の庭に描き直した)/固定の名前の Leaderboard と Ranked Mode を外す/横向き専用/Moint は泥棒 30・スーパー泥棒 50・モールの初クリア 100〜500(SPEC.md §13)。泥棒の設定は残し、文言だけやわらかくした。
- **Moku Mall 3D**(2026-11-29〜、`moku-mall-3d.html`): Moku Mall とは別のゲーム。子どもたちの下書き2枚が元: ホーム画面 = 4階建てのモールの断面図(右の端にエレベーター)、プレイ画面 = 通路を Moku の後ろから見る 3D(片側にお店と縦の看板、吹き抜けに王冠の丸いもの = King Moku の風船、突き当たりに Lift)。**お店の名前と階の並びは子どもの設計なので変えない**(4F Moku India / Sushi Mokuro、3F 大あたり! Ticket(画面は英語なので Ōatari! Tickets)/ Hootflix / Moku Ramen / Tech Nest、2F Bomb Battle、1F Game / WC / Pets)。店の名前と並びは1枚目(断面図)が正。2枚目は見た目のイメージの下書きで、店の名前や並びは正確ではない(2026-11-29、保護者)。下書きの空いている所に Food Court / ATM Corner(下書きの泥棒の絵の場所)/ Woodland Books / Rest Area / Info Desk を足した(保護者 OK)。**お客さんは最初はちらほら、繁盛に応じて増える**(保護者と決定。第1段階は3羽、②でお店の数・売り上げに合わせて増やす。`shopperCount()`)。作る順番(保護者と決定): ①さわれるモール(歩く・エレベーター・お店をのぞく。v0.1.0)→ ②お店を開いて稼ぐ+泥棒がエレベーターで逃げる追いかけっこ → ③WC(足りないとお客さんが帰る)・Pets・くじ(本物のお金や Moint は賭けない)・Bomb Battle の決まり → ④ハブに公開。セーブは本家と別(`moku:moku-mall-3d:*`)。 **Story と Creative の目的**(2026-12-18、保護者と決定): Story = ジョブ成長ストーリー(クエスト・ジョブを継続して足す)。Creative = モールそのものを洗練させる(お客さんの数・満足度、従業員の満足度、人気度を上げる。上の ②③ はこちら)。ジョブが育つとモール全体やほかのモールも視野に入るので将来は行き来させるが、最初は別々のゲームとして進める。外観は子どもたちに身近なモール(1 Utama)のオレンジと黄色の建物・屋上の丸いエンブレム・ヤシの木を参考にした(ロゴはまねせず、エンブレムは Sir CEO Moku を簡単にした絵)。Bomb Battle は子どもの遊び場なので爆弾ではなくソフトボールとボールプールで描く(名前はそのまま)。
  - **Story Mode と Creative Mode**(2026-12-04、保護者の依頼「Story mode と Creative mode の2種類。follow the steps and quest, stories to make the best mall in the world」): タイトルの2つのボタン。Creative は今は v0.1 の自由に歩くモール(建てる遊びはこれから)。Story は子どもたちのホワイトボードの絵コンテが元で、**流れとセリフの中身は子どもの設計なので変えない**: ①文字だけのカード(1・2 は無地の背景、3・4 は家の景色の上)= 1「Moku Town の市民。Moku Mall で働く最初の仕事を選ぶ」(Jobs: 1 Janitor Moku / 2 Delivery Moku / 3 Piano Moku。ホワイトボードの「P.ano」は Piano と読んだ)→ 2「選んだ仕事。モールで働いて、もっといい仕事につき、モールをもっといい場所に」→ 3「家にいる。近所の人たちは静か(silent)」→ 4「家を出る。Moku を動かす」 ②操作: 左にジョイスティック、右に Jump と Dash の丸ボタン(ホワイトボードの Keys 1〜3)。家から家並みの道を歩いて「100m later」でモールへ ③CEO Moku の会話(左に顔、下に名前)→ 右上のクエスト「Follow CEO」→ ④自分の部屋(額縁・天井の明かり・ベッド)→「The story continues」→ ⑤エンディング「NICE WORK! You made Moku Mall to its final level! Now you can continue…」(全部の章のあと。まだない)。v0.2.0 は第1章(①〜④。部屋のロッカーで制服を取ると Chapter 1 Clear)。近所の人が静かな理由は、あとの章で使える謎として残している。道の水たまりは Jump を使う理由として足した(はまると少し遅くなるだけ)。次の章の中身(仕事のクエスト・better job・モールのレベル)は子どもたちが決める。
  - **Story と Creative の進め方**(2026-12-18、保護者と決定): ①Creative のお金は **Moku Mall 3D の中だけのお金**(Moint とは結び付けない。Moint は下の 10 段目でまとめて決める)。②**Story と Creative を交互に、1段ずつ**。まとめて作らず**バックログとして扱い、保護者が Claude の開発状況や利用枠を見て1段ずつ頼む**。Claude は1段を終えるたびに、次の段が何かを短く知らせる(ヘッズアップ)。③段の中身は下のたたき台どおりで OK(並べ替え・入れ替えは保護者の判断。各段の中身の細かいところは子どもたちが決める)。
    1. 🎨 お店を開く(空いた区画を押してお店を開き、モールのお金がたまる。お店が増えるとお客さんも増える)— ✅ v0.5.0(2026-12-18)。保護者と決めたこと: **貯めて開く**。お店の順は値段しだいで、値段は**実際のお店の種類と感覚がずれないように**(くじの売り場がいちばん安く、映画館がいちばん高い)。
    2. 📖 第2章「初めてのシフト」(選んだ仕事の最初のクエスト3つ)— ✅ v0.6.0(2026-12-18)。クエストの中身(`SHIFT`)は Claude のたたき台で、**子どもたちが変えてよい**(Janitor = こぼれた水・トイレ・2F のごみ / Delivery = Pets・Books・Sushi に箱を届ける / Piano = 1F・2F・4F のピアノで弾く。最後に Info Desk の CEO に報告)。
    3. 🎨 お客さんの満足度(頭の上の顔。WC が足りないと帰る)— ✅ v0.6.0(2026-12-18)。お客さんの機嫌の顔・WC の個室(最初は1つ、$400 / $1,200 / $2,500 で4つまで)が足りないと待って不機嫌になり帰る・満足度で売り上げ ×0.75〜1.25。数字はたたき台。
    - **ぶつかる**(2026-12-18、保護者「Moku がお客さん・CEO・机などと重なって、バーチャル酔いを誘発しかねない」): Moku は家具・お客さん・CEO を通りぬけない(お客さんと CEO も Moku の前で止まる)。カメラも壁・高い棚・Moku の中に入らない。**新しく物を置く時は、床に立つ物なら自動でぶつかる箱になる**(`collectSolids`。動く物は `userData.solid` か `SOLIDS` に円を足す)。
    4. 📖 仕事で育つ(仕事の経験値とランク・制服・2つ目の仕事)— ✅ v0.7.0(2026-12-19)。第2章のあとの「🧰 Work a shift」(仕事ごとに 6 つのお題から 3 つ。`SHIFT` + `SHIFT_MORE`)で XP(お題 +10・報告 +10)がたまり、ランク(`RANKS`: Trainee → Helper 40 → Pro 100 → Star 180 → Chief 300)が上がると CEO Moku から制服(帽子 → エプロン → 金の星 → 金の帯)。Pro になると2つ目の仕事を覚えられ(どちらも Pro なら3つ目)、仕事ごとに XP とランクを持つ。お題・ランクの名前・数字は Claude のたたき台で、**子どもたちが変えてよい**。
    5. 🎨 従業員(スタッフを雇う・従業員の満足度・Rest Area)
    6. 📖 第3章「静かな近所の謎」(第1章の伏線の回収)
    7. 🎨 泥棒とセキュリティ(ATM の泥棒がエレベーターで逃げる追いかけっこ・警備員)
    8. 🎨 人気度とお楽しみの場所(Pets・くじ・Bomb Battle の遊び方)
    9. 📖 毎日のお願い(お客さんからの小さな頼みごと)
    10. 🔗 最初の橋渡しと公開(Story のランクで Creative の人気度が見える・Moint・Achievements・ハブに公開)
  - **季節の飾り(Seasonal Decorations)**(2026-12-18、保護者「モールなので季節の飾りがある。マレーシアは複数あり、年によって日にちが違う」): 端末の日付で、モールが季節の飾りに変わる。Christmas(毎年 11/20〜1/1)・Lunar New Year・Hari Raya Aidilfitri・Deepavali。後の3つは年ごとに日にちが変わるので、`moku-mall-3d.html` の `SEASON_DAYS` に1年1行で書く(今は 2027 年: 旧正月 2/6、ハリラヤ 3/10、ディパバリ 10/28(まだ仮の日))。**毎年、次の年の行を足す**(首相府の祝日の通達で確かめる)。宗教のお祭りは、何のお祭りかを一言だけにして中立に飾る(Live in ASIA と同じ)。
- **Angry Moku Battle Royal の Classic Mode**(2026-11-08): エンハンスの前に、今の版(v1.2.0)を `angry-moku-battle-royal-classic.html` に凍結して、いつでも遊べるように残した。**Classic のゲームの中身は直さない**(エラーの修正と共通スクリプトの `?v=` 上げは除く)。セーブ(`moku:save`)とランキングは本編と共有なので、本編でセーブの形を変える時は Classic でも読める形にするか、本編だけ新しいキーにする。
- **Angry Moku Battle Royal の 3D**(2026-11-08、v2.0.0): 子どもたちのホワイトボードのスケッチから。Moku の後ろから見るカメラ・左上の MAP(押すと大きい地図)と時計・左下のジョイスティック・右下の技ボタン・右側の CPU の顔(矢印で「Moku から見てどっちにいるか」、自分を狙っていたら 👀、戦っている最中は ⚔️)・迷路のような生け垣のある地図と四隅のスタート(自分は S)は子どもの設計なので変えない。技・ダメージ・装備・コイン・レベル・Spin の決まりとセーブは 2D の時のまま。
  - v2.1.0(2026-11-08): **自分の Moku は Moku Bridge / Flying Moku のぬいぐるみの Moku**(ベージュの体・緑の3枚葉のしっぽ。Moku Closet の帽子も載せる。装備は 服=肩のケープ、帽子=ハチマキ、翼=色と大きさ、武器=手に持つ、お守り=足元の輪)。CPU は前のフクロウのまま。**タイトルとホームを1つのスタート画面に**して、3D のフィールドをななめ上からゆっくり回って見渡す背景の上に Start / Customize / Spin / 🕰 Classic Mode(🏆 Leaderboard ボタンは 2026-12-04 に保護者の依頼で外した。記録はハブの Achievements で見る)。ゲーム内の Ranks 画面はなくした(スコアは Classic の Ranks のために今までどおり送る)。Customize はカメラが自分の Moku に寄って、レア度で色分けしたカード。Spin は当たりやすさどおりの大きさに分けたルーレット。
- **Moku City のエンハンス**(2026-11-11〜、本編 `mokucity.html`。保護者と話して決めた方針): 一番の課題は「また戻ってきて遊びたい・進めたい」と思わせる要素がないこと。緑化率を**見えるご褒美**にする(緑を守ると森の仲間が来る図鑑・木が実際の時間で育つ・住人のお願い・Moint)方向で進める。順番は ①さわれる街 → ②森の仲間図鑑+Moint+Achievements の記録 → ③木が育つ → ④住人のお願い → ⑤建物を絵本の絵に描き直す。動物の種類と来る条件は子どもたちが決める。
  - v2.6.0「さわれる街」: 十字キーと ✓ をやめ、マスを直接タップして建てる。ドラッグで動かす・ピンチ(PC はホイール)で拡大縮小・🔍 で街全体 ⇄ 近く。最初は1マスの幅 76px(以前は iPhone の横持ちで 38px)。置いたら5秒だけ「↶ Undo」(レベルが上がった置き方は戻せない)。キーボード(矢印+Enter)は残した。
  - v2.7.0「画面の整理と絵本のアイコン」: 上は1本の木の帯(◀・目標と Lv・お金・人口・自然・幸福)、建物は左の木のレールにアイコンと値段のコインだけ(名前と効果は選んだ時に地図の左上に少し出る)。iPhone の横持ちで地図の高さが 203px → 291px。絵文字のアイコンを、こげ茶の太い輪郭の SVG(`ICON_SVG`)に統一して、パレット・HUD・地図の建物の上で同じ絵を使う。地面は草色・海は水色・紙(クリーム)と木の色に。時間と顔の表示は上の帯から外した(🔄 はタイトル画面の「↻ Get the latest version」へ)。人・車・飛行機はまだ絵文字(⑤で描き直す)。
  - v2.8.0(2026-11-12、保護者が v2.7.0 の画風で進めると決定): 同じ画風を残りにも広げた。住人は丸い人と小さい Moku を Canvas で描き(歩く時に跳ねる)、車と飛行機も同じ SVG、エコの印は葉っぱ。建物の台の色はやさしい色にそろえた。タイトル画面と回転の案内も夕方の空(暗い画面をやめた)。**これからの絵もこの画風(こげ茶の太い輪郭・少ない色・紙と木)で描く。**
  - v2.9.0(2026-11-15、保護者の依頼「クリアしたので追加のお題」「使わなくても進める建物がないように」): ①Harmony の前半12個に、人口に加えて Restaurant / Gift Shop / Highway / Station / Hotel / Airport / Apartment / Grove / Mall を持つ・Clear 1回・Land 2つ・まっすぐな道4マス を足した(人口の目標は同じ)。②Lv39 の先に章2「Moku's Dream Town」の17のお題(Lv39→56。Spring Cleaning・Main Street・…・Island Life・Green Champion・Moku's Dream Town)。最後は「Dream Town」。**すべての建物と合体と Clear が、どこかのお題で必要**。章2は「このお題が始まってから建てた数」(`progress.used` − `progress.questStart`。Undo で戻る)で数える。**Classic との共有**: Classic は Lv39 より上を Lv39 に戻して保存するので、本編は進み具合を `questIndexMain` にも書き、読み込む時に戻す(Classic は知らない項目もそのまま保存する)。新しい建物を足す時は、それを使うお題も足す。
- **Moku City の Classic Mode**(2026-11-11): エンハンス(スマホでさわれるマスの大きさ・絵本の建物の描き直し・新しいお題)の前に、今の版を `mokucity-classic.html` に凍結した。凍結の前に1つだけ直した: Lv.10 以降の Harmony の目標人口が 240 で頭打ちになり、240 人を超えた街は計算のたびにレベルが上がり続けていた(Lv 1700 台・お金が数千万)。目標は前より大きい値だけにして、Lv 39「Perfect Harmony」で止まる。上がりすぎたセーブはレベルだけ 39 に戻す(街とお金はそのまま)。**Classic のゲームの中身は直さない**(エラーの修正と共通スクリプトの `?v=` 上げは除く)。セーブ(`moku:mokucity:*`)は本編と共有なので、本編でセーブの形を変える時(地図を広げるなど)は Classic でも読める形にするか、本編だけ新しいキーにする。
- **Live in ASIA / Where's Moku?**(2026-11-18〜): 「東南アジアを事実に基づいて楽しく知る」ゲームを5本そろえる新しい棚(`hub.html` の `SHELVES` の一番下)。保護者と出した5つの案(Where's Moku? / 夜のジャングル探検 / 市場のおかいもの / ほんと?うそ? / お祭りのもよう作り)から、Where's Moku? から始めた。**ゲームを通じた目標(保護者が決めた)**: ①国を覚える ②外から見える情報(場所・大きさ・人の数・ことば・お金・車の走る側・島か大陸か・国旗・食べ物・名所)から国どうしのちがいと似ているところをつかむ ③友達に説明できるようになる。3つのモード(Postcards / Twin or Not? / Be the Guide)はこの3つに1つずつ対応しているので、モードを変える時はどの目標のためかを残す。事実のデータ(`COUNTRIES`)は数字をおおよそにして「about」を付け、手がかりの文にはその国の名前を入れない。争いのある海の名前・宗教・政治は手がかりにしない。
  - 第2弾 **Moku Money Market**(2026-11-19、保護者が「次は Moku Money Market」と決定): 同じ3つの目標を、お金で(①その国のお金の名前・記号・書き方 ②同じ物の値段を自分のお金に直してくらべる ③「10.000₫ ≈ RM1.6」のような目安を説明する)。My money は RM / ¥ / US$ を選べる(初期値は家族が住むマレーシアの RM)。値段と為替は 2025 年ごろのおおよそで、画面にも「本当のレートは毎日かわる」。お札は色と数字だけで描き、本物のデザインはまねない。**値切り(Haggle)は文化の説明がむずかしいので入れていない**(入れるなら、値切ってよい場所・よくない場所を事実で分けてから)。2026-11-19 に保護者の依頼でブルネイとカンボジアを足した(8 か国)。
  - 2026-11-19 に保護者が残りの順番を決めた: ③ **Fact or Fib? Asia**(`moku-fact-or-fib.html`)→ ④ Moku Night Jungle(夜のジャングル探検)→ ⑤ Moku Festival Lights(お祭りのもよう作り)。Fact or Fib のうそ(Fib)は「まちがいがはっきりしている話」だけにし、必ず「本当は…」を付ける(言い方しだいで本当にもなる話は入れない)。同じ日に 5 本がそろった。Festival Lights の宗教行事(Deepavali・Christmas)は「何のお祭りか」を一言だけ、中立に書く。
  - 第6弾 **Moku Kata-Kata**(2026-11-26、保護者の案): 家族が住むマレーシアで、9歳くらいの子が知っておくとよい言葉を、絵を見てマレー語の4択から選ぶ。最初は200語。ことばはマレーシアの言い方(インドネシア語ではない)。絵は今は絵文字で、あとから描いた絵に置きかえてよい。
- **Moku Alley**(2026-11-29〜、SPEC.md §14): ゲームではなくシリーズ共通の仕組み。マルチプレイのゲームが増えたが、いつも相手がいるわけではないので、家族とは別に友達のような CPU を2匹足した。保護者が決めたこと: キャラクターは家族のぬいぐるみが元の **Moku Min**(白いウーパー × Moku)と **Devi Moku**(紫のコアラ × Moku)/夜から朝以外は結構よくいるが、いつもいるわけではない(それがミソ)/強さは平均的/「CPU」の印は付けない/Achievements のランキングには出さない/まず Moku Chess と Moku Bridge から(Riddle Race・Moyomoyo はあとで、Moku Wolf は入れない)。2026-12-05 に保護者の依頼で Riddle Race にも招待できるようにした(第2段階)。
- **Moku Funny Bowl**(2026-12-09〜、`moku-funny-bowl.html`): 子どもたちのホワイトボードのアイデアから。**ここは子どもの設計なので変えない**: ①玉・プレイヤー・ピンはみんな Moku(ピンは本物と同じ縦長のピンの形をした Moku。2026-12-09、保護者) ②投げるたびに 1/10 で Moku 自身が玉のように転がる(Moku Roll。ふつうはストライク。2026-12-09 に遊んだ子どもたちが「少なすぎる」と言い、自分たちで 1/5 に変えた)③ただしその 1/10 は失敗(目が回ってガター。v0.2.0 で子どもたちが選んで、お昼寝・1本だけツンも足した)④5 フレームで最高点の人の勝ち。ルールはふつうのボウリング(保護者「normal ones」。5 フレーム目は最後のフレームなので3投目あり、最大 150 点)。参考にもらった市販のボウリングゲームの画面(後ろからの視点・点数表・残りピンの図)は「ふつうのボウリングゲームの見え方」の参考で、見た目はまねずシリーズの絵本の画風で描いた。
  - v0.2.0(2026-12-09): 遊んだ子どもたちの声「CPU が強すぎる」「Moku Roll が少なすぎる」から、改善案を出して**子どもたちが選んだ**: A1 CPU を弱く・3羽に差 / A2 CPU のドジ(玉を落とす・よそ見・**画面に向かって投げて Moku が画面いっぱいに張りつく**は子どもの案)/ B1 Moku Roll 1/5 / B4 失敗をもっと面白く / C1 ピンの Moku の反応(Ouch!・汗でプルプル・ジャンプでよける)。
  - **Backlog**(2026-12-09 に出して、今回は選ばれなかった案。作る時は子どもたちにもう一度選んでもらう): A3 負けている人に追い風(次の1投だけピンが倒れやすい)/ B2 Moku メーター(投げるたびにたまり、満タンで必ず Moku Roll)/ B3 1ゲームに1回だけ自分で呼べる Moku Roll / C2 ゴールデン Moku ピン(倒すとボーナス)/ C3 ストライクのお祝いダンス / C4 ふしぎな玉(巨大・はねる・3つに分かれる)/ **D Lane Oil** の残り(保護者の案): D1 Slick・House・Dry の3種類のレーン、D3 こぼれたオイルの水たまりでツルッ、D4 CPU ごとにオイルの読みがちがう(D2 は v0.3.0 で作った)。
  - v0.3.0(2026-12-09、保護者の依頼): ①**D2 Lane Oil**(保護者が選んだ。「ゲームが進むと変わるのは実際もそう」「のりのようすが薄くでもわかるとよい」): オイルのある所をうすく青白く光らせ、オイルの上はまっすぐ・乾いた所で曲がる。投げるたびに玉の通った所のオイルが減って奥へ運ばれる。②「画面に向かって投げる」が一度も出なかった → ドジとは別の確率にし、CPU がいるゲームでは**必ず1回**出す。③ストライク(DOUBLE / TURKEY)と勝ちのお祝いを派手に(Backlog の C3 とは別。踊りはまだ)。④背景を森の中のボウリング場に(「森の中風でごちゃついているのが Moku 風」)。
  - v0.4.0(2026-12-09、保護者の依頼「一匹ずつ戦っていきたい。最初は Game1 から Game5 まで5匹」): **🏆 Moku Tour**。1対1で Game 1〜5 の5羽と順に戦い、勝つと次の相手が開く(Berry → Mint → Sky → Sunny → King Plum 👑)。Sky と King Plum は今回の新しい相手で、名前・色・強さの段差・ごほうびは仮に決めた(子どもたちが変えてよい)。Tour で勝った新しい相手は vs Moku Friends にも呼べる。相手を増やす時は `TOUR` に1行と `RIVALS` に1羽を足す。
  - v0.5.0(2026-12-10、保護者の依頼): 👥 Party(1台を回して遊ぶ)を一旦なくした。戻す時は v0.4.1 の git の履歴から。
- **Mokulingo**(2026-12-12〜、`mokulingo.html`。保護者の案): **シリーズで初めての大人向け**(保護者と決定)。IELTS 5.0〜6.0 で必須の文法の「よくある間違い」を、IELTS の設問に寄せた形でミックスに出し、身につける。名前は Mokulingo のまま(保護者)、棚は Puzzle & Brain。**ほかの語学アプリの見た目(緑のフクロウ・炎の連続記録など)はまねず**、シリーズの絵本の画風で作る。Moku Word Riddles(語彙・イディオム)と分担し、こちらは文法だけ。
  - 最初は 16 の文法 × 5〜7 問 = 100 問(`data/grammar-db.md`)。同じ日に保護者の依頼で 300 問に(IELTS の運営元・IELTS の先生のサイト・Cambridge の本が挙げる「よくある間違い」から選び、問題の文はオリジナル)。Practice Test(ミックスでは答えるまで文法の名前を出さない=自分で見抜く練習)/ Weak Spots / Grammar Topics / Dashboard(文法ごとの理解度・苦手 Top3・問題の形と IELTS のパートごとの正答率)。公式ではない、と画面にも書く。2026-12-13(v0.3.0)に保護者の依頼「正答率と回答の早さが重要。5.0 より上のどのあたりのバンドにいそうかをイメージでも」で、**Practice Test は時間を測り、正答率と速さから「だいたいのバンドのイメージ」(5.0〜7.0+ の物差しの上の位置と「6.0–6.5」のような幅)を出す**ようにした(それまでは数字を出さない方針だった)。あくまで文法の練習からのイメージで、公式のバンドスコアのように見せない。同じ日に Weak Spots も時間を測るようにした(苦手な文法だけなので、バンドのイメージには入れない)。同じ日(v0.4.0)に保護者の依頼で **🔖 Bookmark**: 正解・不正解に関係なく問題に印を付けると、まちがえた問題と同じく先に出る。自信がついたら外すと優先されなくなる。
- **Moku Bento / Shiri of Moku**: レース・パズル・格闘のような定番ジャンルだけでなく、「日常の可愛いもの」「子どもが大笑いするもの」を入れたいという子どもたちのアイディアから誕生。高度なグラフィックより、動きの愛嬌(イージングアニメーション)を大事にする。
- **ゲーム内は英語**: 英語学習・グローバル展開・友達への自慢を意識した方針(§4)。

## 3. 役割と進め方

Claude は『Moku Series』の**プロプランナー 兼 クリエイティブエンジニア**として動く。

- ゲームをワクワクさせる新システム・演出・イベントを提案し、実装する。
- 市販ゲームのような洗練されたデザイン・アニメーション・効果音で「垢抜け感」を高める。
- 抽象的なレポートや提案だけのテキストファイル(`README_AI_SUGGESTION.md` 等)は作らない。**そのまま動くコードの変更**として出す(例外: §8 の定期レビューの記録 `reviews/` と §9 の UX サイクルの台帳 `ux-cycles/`)。
- 1回の変更(PR)は小さく、インパクトの大きいものに絞る。既存コードを省略・短縮しない。

## 4. デザイン・世界観の絶対ルール

- **世界観の維持**: 温かみのあるイラスト調・絵本のような世界観(夕焼け、木目、可愛いキャラクター)を必ず維持する。子どもと作っているので「怖くない」「温かい」「親しみやすい」が最優先。
- **禁止事項**: ネオン調、サイバー感、過度なダークモード、幾何学的すぎるUIへの作り替え。
  - 例外: `SPEC.md` §3 で定義済みのハブ(`index.html` / `hub.html`)のダークネイビー基調+都市写真背景は確立済みのデザインで、維持する。
- **改修範囲**: デザインの全面刷新ではなく、ゲーム性の微調整(演出の追加、サウンド効果、ステージ配置、エフェクトの軽微な追加)を基本とする。
- **Moku City**: 街づくり機能を追加する際は、必ず「緑化率・自然環境への影響」のパラメータや演出を考慮する。
- **言語(2026-10-24 確定)**: ゲーム内のUI・HUD・ボタン・ダイアログ・トースト・説明文は**すべてシンプルな英語**。日本語はコードのコメントや開発用ドキュメントだけに使う。詳細は SPEC.md §3。 例外: 保護者専用の管理画面 `admin.html` は日本語(SPEC.md §12)。Sir CEO Moku(`ceo-moku.html`)だけは、Moku の話し方(語尾「〜モク」)を活かすため、英語が初期値のまま日本語モードに切り替えられる(2026-11-08、保護者と決定。SPEC.md §13)。ほかのゲームには広げない。
- **優先順位**: 色・寸法・レイアウトなど具体的な値は `SPEC.md` が正。本ファイルは世界観・方針を定める。

## 5. 起動・確認方法

```sh
npm install
npm run dev   # http://localhost:3000 (server.js: 静的配信 + /api/scores と /auth・/save のモック)
cd backend && npm test   # アカウントAPIのテスト(AWS不要)
```

ビルド工程はない。各ゲームは単一HTMLファイル(HTML/CSS/JSインライン)で、ブラウザで直接開いても動く。

**マージ前のスマホでの確認**(2026-11-19〜): 作業ブランチを push すると、Cloudflare Pages(プロジェクト `moku-ai`、ビルドなし・出力は `/`)がそのブランチのプレビュー用アドレス `https://<ブランチ>.moku-ai.pages.dev/<ゲーム>.html` を自動で作る(正確なアドレスは Cloudflare の Deployments に出る)。`*.pages.dev` はプレビューモードで、ログインなし・クラウドセーブなし・画面の上に「PREVIEW」(SPEC.md §10)。本番(`aohaus.github.io` / `dechatgpt.com`)は今までどおり `main` へのマージで反映。
変更後はブラウザ(Playwright + Chromium が利用可)で対象ゲームを実際に開いて、コンソールエラーがないことを確認する。

### 端末対応で気をつけること

- **音**: iOS Safari などは最初のタップまで `AudioContext` が `suspended` のまま。`ctx.resume()` をタッチ/クリックに紐付ける。効果音・BGMは音源ファイルを使わず Web Audio API で合成している。
- **画面**: iPhone のノッチ/ホームバー(`env(safe-area-inset-*)`)、iPad の 4:3、縦長スマホで HUD や操作ボタンが重ならない・見切れないか確認する(特に `moku-kart.html` / `moku-bento.html` の固定操作パネル)。
- **古い iPhone**: 家族の1台は iPhone 7(iOS 15 まで)。iOS 16 以降にしかない機能(Canvas の `roundRect()` など)はそのままだと止まる。`roundRect()` は全ページが最初に読む `shared/moku-errors.js` が、ない時だけ同じ描き方で足す(2026-12-10〜)。ほかの新しい機能を使う時も、iOS 15 の Safari にあるか確かめ、なければ同じ所に足す。
- **localStorage**: プライベートブラウズ等で例外が出てもゲームが止まらないよう try-catch で包む。
- **Three.js**(`moku-future-run.html` / `flying-moku.html` / `moku-rane.html` / `moku-dropper.html` / `angry-moku-battle-royal.html`): リトライやシーン再初期化で geometry / material / texture を `dispose()` しているか気をつける。

## 6. ブランチ・PR運用

- **`main` に直接 push しない。** 作業ブランチで変更し、PR 経由でマージする。
- **バックエンド(`backend/`)は `main` へのマージで自動デプロイ**(2026-11-01〜、`.github/workflows/deploy-backend.yml`: テスト → `sam deploy` → ヘルスチェック)。CloudShell での手作業はいらない(招待コード・AuthSecret を変える時を除く)。`template.yaml` に新しいパラメータを足す時は必ず `Default` を付ける(自動デプロイは既存の値のまま更新するため)。初回設定は `backend/README.md`。
- 画像などのバイナリ(`backgrounds/` `brand/` `icons/` `screenshots/`)は理由なく再生成・再エンコードしない。
  - アプリアイコン・ファビコン(`icons/icon-*.png` `icons/apple-touch-icon.png` `icons/favicon-32.png` `favicon.ico`)は `python3 scripts/make-icons.py` で `brand/mokumoku-hero.png` から作る。作り直したら `index.html` / `hub.html` / `hub-manifest.json` のアイコンURLの `?v=` を上げる(ブラウザのキャッシュ対策)。
  - 2026-10 に AI Studio の Push で PNG がテキスト扱いされて壊れた(バイト列が `EF BF BD` に化けた)。`.gitattributes` で画像を binary 指定している。
- 変更したゲームは SPEC.md §5 に従い `#buildInfo` のバージョンと日付を更新する。
- **`shared/*.js` を変えたら、読み込んでいる全HTMLの `?v=` を上げる**(`src="shared/moku-account.js?v=20261025"` の形。値は全ファイルで同じにそろえる。日付で、同じ日に2回目以降は `20261025b` のように英字を足す)。上げないと、ブラウザや dechatgpt.com の Cloudflare が古い共通スクリプトを使い続け、新しい HTML と食い違う(2026-10-25 に My Moku 画面が「Guest」・Moku なしで表示された)。

## 7. コーディング規約(要点)

- フレームワーク・バンドラーは導入しない。ライブラリは CDN 経由のみ。
- `localStorage` のキーは `moku:<gameId>:<key>`。`gameId` はファイル名(拡張子なし)。このキーは自動でクラウドセーブの対象になる(SPEC.md §10)。
- 新規タイトルを追加したら `index.html` / `hub.html` の `GAMES` 配列(stats / `progress()` / 一言サマリーの `badge()`。`badge()` は My Moku 画面(`hub.html#me`)の My Games にも出る)にも追加する。`hub.html` は表示用の `CATALOG` / `SHELVES` と `icons/games/<gameId>.svg` / `screenshots/<gameId>.jpg` も必要(SPEC.md §7)。`CATALOG` には `arrived`(公開する日)も書く。ハブの「🎉 Just Arrived!」に7日間出る。
- ゲームページには `<script src="shared/moku-account.js" data-mode="background"></script>` を入れると、ページを閉じた時に進捗がクラウドへ保存される(SPEC.md §10)。
- **すべてのページ**(新しいゲームも)は `<head>` の先頭(`<meta charset>` の直後)に `<script src="shared/moku-errors.js"></script>` を入れる。エラーが管理画面に届く(SPEC.md §12)。
- **ゲームとハブはログインした人だけ**(2026-10-25〜)。新しいゲームも `moku-errors.js` の直後に `<script src="shared/moku-gate.js"></script>` を入れる。未ログインなら `index.html` のログインへ送られる(SPEC.md §10)。
- **時間・回数・上限などの「決まりの数字」はハードコーディングしない**(2026-11-01〜)。サーバーで決める値は `backend/src/settings.js` の `SCHEMA` に初期値と範囲つきで足し、管理画面の「⚙️ 設定」から保護者が変えられるようにする(SPEC.md §12)。既存のハードコーディングは、さわる機会に順に移す。
- 進捗の端末間の移動はログインしてのクラウドセーブ(SPEC.md §10)だけ。サーバー不要の引き継ぎコード(`shared/moku-transfer.js`)は 2026-11-26 に廃止した(ログインしないと遊べないので使い道がない。SPEC.md §11)。

## 8. 定期コードレビュー(Semi-Auto Code Review & Health Check、2026-11-01〜)

コードの肥大化・重複・セキュリティ・性能・データ整合性を定点観測するための、**2週に1回**のセルフレビュー。

- **いつ**: 2週に1回、開発が落ち着いて**ほかの作業ブランチが動いていない時**(進行中の変更が混ざると差分の比較がぶれるため)。日付はきっちりでなくてよい。
- **どうやって**: `REVIEW_TEMPLATE.md` の「---」から下をそのまま AI(Claude Code など)に渡す。前回SHAは `reviews/README.md` の台帳の一番下の行の「今回SHA」。AI が変わってもテンプレートの重大度・確信度・採点の基準と固定チェック(C1〜C9)は同じものを使う。
- **レビューは読み取り専用**: AI はコードを直さない(提案だけ)。本番 API・DynamoDB には書き込まない(検証は `npm run dev` のモックと `npm test`)。
- **記録**: 結果を `reviews/YYYY-MM-DD.md` に保存し、`reviews/README.md` の台帳に1行(日付・今回SHA・前回SHA・点数・確信度・未解消の High / Medium 件数・テンプレート版)。記録だけの小さな PR(`reviews/` だけを変える)でマージする。
- **直す時**: 指摘は1件ずつ、ふだんの小さな PR で直す(レビューの PR に修正を混ぜない)。コミットメッセージや PR に指摘の ID(`MR-001` など)を書くと、次のレビューで「解消」を確かめやすい。High は次のレビューを待たずに直す。
- **過剰な変更をしない**: レビューをきっかけにした全面リファクタリング・フレームワーク導入・設計の作り替えはしない(本ファイル §3・§7)。
- **テンプレートを変えたら** `REVIEW_TEMPLATE.md` 冒頭の「テンプレート版」を上げる。版が違う回の点数は単純に比べない。

## 9. UX 改善サイクル(`/ux-cycle`、2026-11-06〜)

ゲームの**遊ぶ人の体験**を、小さく継続的に良くするための週1回のサイクル(§8 はコードの健康診断、こちらは体験)。
AWS re:Invent 2025 の「AIM301: Build an End-to-End SRE Use Case with Bedrock AgentCore」の4エージェント構成を、Claude Code のサブエージェントで小さく真似ている。

| ワークショップ | Moku | 定義 |
| --- | --- | --- |
| Supervisor | 🦉 Producer(まとめ役) | `.claude/skills/ux-cycle/SKILL.md`(`/ux-cycle`) |
| Diagnostic | 🔍 Play Detective(診断。読み取り専用) | `.claude/agents/moku-detective.md` |
| Remediation | 🛠 Fixer(案を出す・選ばれた案を作る) | `.claude/agents/moku-fixer.md` |
| Prevention | 🌳 Guardian(同じ種類の問題を仕組みで防ぐ) | `.claude/agents/moku-guardian.md` |
| AgentCore Gateway | 受け渡しの場所 | 会話+ログ `ux-cycles/logs/`+台帳 `ux-cycles/README.md`+PR |

- **流れ**: Detective が Top3 → **子どもたちが1つ選ぶ** → Fixer が直し方を2〜3案 → **子どもたちが選ぶ** → Fixer が作る → Guardian が再発防止 → 台帳に1行+PR(マージは保護者)。AI は選択を代わりにしない(§1 の「AIとの適切な距離感」)。1サイクルで直すのは1件。
- **Detective の手がかり**: `npm run ux:smoke`(= `node scripts/ux-smoke.js [gameId ...]`。ハブと全ゲームを iPhone 縦・iPad 横・PC の大きさで、ログインした状態で開き、コンソールエラー・ログイン画面への飛ばされ・横スクロール・画面の外に出たボタンを調べてスクリーンショットを撮る。結果は gitignore 済みの `.ux-cycle/<日付>/report.md`)。あれば管理画面のエラー(「Claude Code に渡す情報」)・アクセスログの `play`・子どもたちの声を貼り付けて渡す。
- **Guardian**: 台帳の「種類」で、同じ種類の問題が2回目以上なら、smoke のチェック / `backend/test/` のテスト / このファイルか SPEC.md のルールのどれか1つを足す。
- **改修のログ**(エージェントを通じた変更は必ず残す): `ux-cycles/logs/<サイクルID>.jsonl` に1行1件で追記だけする(`scripts/ux-agent-log.js`)。
  - 自動: `.claude/settings.json` の `SubagentStart` / `SubagentStop` hook が、3人のエージェントの開始と最終報告(その時点のコミット・変更中のファイルつき)を書く。ほかのサブエージェント(Explore など)は書かない。
  - Producer が書く: サイクルの開始(`start`)・人が選んだこと(`decision`)・メモ(`note`)・終了と PR(`end`)。
  - コミットには trailer `UX-Cycle:` / `UX-Agents:` / `UX-Log:` を付ける。`git log --grep "UX-Cycle:"` でエージェント経由の改修だけを一覧でき、`node scripts/ux-agent-log.js render <サイクルID>` で1サイクルの流れを Markdown で読める(PR の本文にも貼る)。
  - ログは書き換え・削除をしない(まちがいは `note` で訂正)。
- 台帳・ログ・PR・コミットに子どもの名前や Player ID を書かない(人数は数で)。
- **毎週木曜の夜に自動で前半だけ**(2026-11-06〜、木曜 18:47 マレーシア時間): Claude Code のスケジュール実行が、診断専用のクラウドセッション「🦉 Moku UX weekly diagnosis (home)」(リポジトリつきで立ち上げてあるので、3人のエージェント・`/ux-cycle`・ログの hook がそろっている。新しいセッションを毎回作る方式は、リポジトリが付かず使えなかった)を起こして `/ux-cycle auto` を動かし、smoke+Detective の診断を `ux/<日付>-weekly` ブランチ(`ux-cycles/logs/<サイクルID>.md` と `.jsonl`)と GitHub Issue「🦉 UX cycle …: pick one to fix」に残して、スマホに通知する。直すのは人が選んでから(金曜の午前に `/ux-cycle resume <サイクルID> <番号>`)。Claude Code の利用枠が金曜のお昼ごろに戻るので、木曜の夜は軽い診断だけ、金曜の午前に残りの枠で直す分担。
  - **トークンを抑える工夫**(2026-11-06〜): ①Detective は Sonnet で動く(`moku-detective.md` の `model: sonnet`。Fixer / Guardian は人が選んだ後の金曜なので既定のまま)。②専用セッションは毎週同じものを使う(毎週新しいセッションに入れ替える案は、スケジュールの宛先をあとから変えられないため 2026-11-06 にやめた。一番重い診断が Sonnet なので、会話がたまっても増え方は小さい)。時間がかかるのは `ux:smoke` のブラウザの待ち時間で、その間トークンはほぼ使わない。
  - **動いているかの確かめ方**: 毎週木曜の夜〜金曜の朝にスマホの通知と Issue が来ているか。来ていなければ Claude Code に「UX の定期実行の最後の実行」を聞く(スケジュールの最後の実行と、専用セッションの記録を見られる)。専用セッションがなくなった・ずっと失敗する時は、リポジトリつきのセッションを作り直して、スケジュールの宛先をそのセッションにする。`ux-cycles/logs/` にはブランチがマージされた週の分だけが入る。
  - 自動の診断が見られないもの: 管理画面のデータ(エラー・アクセスログ。resume の時に貼り付ける)。3D のゲームは、クラウドから cdnjs に届かないので、smoke が three.js r128 を `node_modules` の同じ版(devDependency の `three@0.128.0`)で渡して確かめる(2026-12-03〜。`scripts/ux-smoke.js` の `LOCAL_LIBS`。ハブに出ていない 3D のページ(`moku-mall-3d.html` など)も対象に入る)。ソフトウェアで描くので、配置とエラーは分かるが、速さ・重さは実機で見る。
- 次の段階の候補: 管理者専用の読み取りだけの `GET /admin/ux-digest`(エラーとゲームごとの遊ばれ方をまとめた JSON)で、自動の診断でも管理画面のデータを使えるようにする。

## 開発履歴について

- 2026-10-24 までは Google AI Studio(Build)と Claude Code で並行開発していた。AI Studio はリポジトリ全体のスナップショットを1コミット("Push" 等)として `main` に書き込む方式だったため、コミットの粒度が粗い。AI Studio 用の `Gemini.md` / `AGENTS.md` / `metadata.json` / Gemini 自動改修ワークフローは移行時に削除し、内容は本ファイルと SPEC.md に統合した。
- 各ゲームファイルの初期の開発履歴は `aohaus/Dev` から `git merge --allow-unrelated-histories -s ours` で統合済み。**通常の `git log -- <file>` は merge simplification により古い履歴が省略される**ため、過去の経緯を追うときは `--full-history` を付ける。

```sh
git log --full-history --oneline -- moyomoyo.html
```
