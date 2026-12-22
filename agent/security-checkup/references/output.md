# 出力の形

点検したプロジェクトの `.code4security/` に、次のファイルを置く。中身は未対策の穴の一覧なので、既定で `.gitignore` に入れる（オーナーが選べば `.git/info/exclude`）。

```
.code4security/
  README.md          # 生成したファイルの説明と、点検の記録
  threat-model.md    # 脅威モデル
  todo/
    <ID>.md          # 対策 1 つにつき 1 ファイル。状態と進み具合の正本
  index.html         # ToDo の一覧。todo/ から作る
  render.mjs         # index.html を作るスクリプト
  draft/             # 点検の途中の下書き。最後に消す
  previous/<日>/     # 前回までの結果の写し。再点検か、やり直しのときに作る
```

オーナーは一覧（`index.html`）を上から見て、ToDo を 1 つずつ片づけていく。ToDo の状態・優先度・追跡先は、`todo/<ID>.md` の先頭の欄にだけ書き、README.md には写さない。

文章は、オーナーと話している言語で書く。先頭の欄の名前と、決まった値（`partial` など）は、どの言語でも変えない。

## 状態の呼び方

状態は、済み・一部済み・未着手・対象外・リスクを受け入れる・未確認、の 6 つ。「Issue にした」「返事待ち」は状態にせず、ToDo の `tracking` に書く。threat-model.md の `status` は、CyberRiskScape の呼び方に合わせる（[ADR 0009](https://github.com/codeforjapan/code4security/blob/main/docs/adr/0009-cyberriskscape.md)）。

| 状態 | ToDo の `status` | threat-model.md の status |
|---|---|---|
| 済み | `done` | `mitigated` |
| 一部済み、または一部の運用の形だけ済み | `partial` | `partially_mitigated` |
| リスクを受け入れる | `risk_accepted` | `risk_accepted` |
| 未着手 | `todo` | `unmitigated` |
| 対象外 | `not_applicable` | （脅威の表に載せない） |
| 未確認 | `unverified` | `unmitigated`（Open questions にも書く） |

## 下書き（`.code4security/draft/`）

点検の途中で、フェーズごとの詳しい内容を書く。書き始める前に、SKILL.md の「下書きの置き場所」の確認を済ませる。

| ファイル | 書くこと | 移す先 |
|---|---|---|
| `phase1.md` | 守るもの、脅威の表、当てはまる条件と根拠、まだ分からないこと、質問と答え | threat-model.md、README.md の「点検の記録」 |
| `phase2.md` | 21 項目すべての状態と根拠、項目と脅威の結びつき、質問と答え | README.md の「Starter の項目の状態」「点検の記録」、threat-model.md |
| `phase3.md` | 優先順に並べた対策と、対策ごとの内容 | `todo/` |

- 表の列は、移す先のファイルに合わせる
- オーナーが途中で開いて読むので、いちばん上に、確かめてほしいところを書く
- オーナーの答えで内容が変わったら、下書きも直す

## `.code4security/README.md`

```markdown
# セキュリティ点検の結果

<プロジェクト名> を、Code for Security の Starter（21 項目）で点検した結果です。
中身は、まだ対策していない穴の一覧です。公開の場所に置かないでください。

- 点検した日: 2026-11-17
- リポジトリ: <o>/<r>@<コミット>
- Starter の版: <このスキルを読んだ版（タグかコミット）>
- 点検したエージェント: <エージェントとモデル>

## 進め方

`index.html` をブラウザで開き、ToDo を上から順に片づけます。`index.html` がなければ、`todo/` のファイルを `order` の小さい順に読みます。

ToDo を進めたら、次の順で記録します。

1. `todo/<ID>.md` の「進み具合」に、したこと・根拠・誰の判断かを書く
2. 同じファイルの先頭の `status`・`tracking`・`updated` を直す
3. 状態が変わったら、`threat-model.md` の、その ToDo が防ぐ脅威の status を直す
4. やらないと決めた、優先度を変えたなど、判断を変えたら、答えをそのままの文面で、下の「質問と答え」に足す。リスクを受け入れるときは、理由と見直す日（決めなければ 3 か月後）も書く
5. `node .code4security/render.mjs` で一覧を作り直す

`index.html` は直接直しません。作り直すと消えます。

## ファイルの説明

- `README.md`: このファイル。進め方と、点検の記録
- `threat-model.md`: 守るもの、想定する脅威、その根拠。ToDo の「なぜやるか」のもとになる
- `todo/`: 対策 1 つにつき 1 ファイル。状態、やること、済んだかの確かめ方、進み具合を書いている
- `index.html`: ToDo の一覧。`todo/` から作ったもの
- `render.mjs`: `index.html` を作るスクリプト（Node.js で動く。外部とは通信しない）

## Starter の項目の状態

21 項目すべての、点検した日の結果を載せる。ToDo にしなかった項目（済み・対象外・リスクを受け入れる）は、ここで理由を確かめられる。ToDo にした項目の今の状態は、ToDo のファイルを見る。

| ID | 項目 | 点検した日の状態 | 運用の形 | 根拠・理由 | ToDo |
|---|---|---|---|---|---|
| repo-protection | … | 一部済み | すべて | gh api … → 削除の禁止だけ（2026-11-17） | [リンク](todo/repo-protection.md) |
| supabase-rls | … | 対象外 | — | Supabase を使っていない（条件 supabase） | — |

## 点検の履歴

| 日 | スキルの版 | 点検したコミット | 種類 | 変わったこと |
|---|---|---|---|---|
| 2026-11-17 | v0.2.0 | b5d384e7 | 初回 | — |

## 点検の記録

### 運用の形

- local: 自分の PC だけで使う
- internet: インターネットに公開する

### 当てはまる条件

| 条件 | 当てはまるか | 根拠 |
|---|---|---|
| actions | はい | 推測（.github/workflows/ci.yml）、オーナーが確認 |
| pii | はい | オーナーの答え（q2） |

### 質問と答え

質問と答えは、そのままの文面で残す。答えた日も書く。点検のあとにオーナーが決めたことも、f1、f2、… として同じ形で足す。

- **q1**（2026-11-17）このソフトウェアは、自分の PC だけで使う、組織の中で共有する、インターネットに公開する、のどれを想定しますか？
  - 答え: 複数の使い方を想定
  - 変わった判断: 運用の形、脅威 report-exposure
- **f1**（2026-12-19、点検のあと）地図の配信を自前に切り替えますか？
  - 答え: 地図は今の方式で進めると決まっているので、やりません
  - 変わった判断: ToDo x-self-hosted-map を「リスクを受け入れる」に
  - 見直す日: 2027-03-19
- **r1**（2027-01-19、再点検。q1 を聞き直した）前回は「複数の使い方を想定」との答えでした。今も同じですか？
  - 答え: インターネットへの公開だけにしました
  - 変わった判断: 運用の形から local を外した
```

- 番号は、フェーズ 1 の質問が q、フェーズ 2 が p、点検のあとが f、[再点検](recheck.md)が r で始まる。前の答えは消さない。聞き直したら、新しいほうの答えを使う
- 「点検の履歴」は、点検のたびに 1 行足す。種類は「初回」「再点検」「やり直し」のどれか。「変わったこと」には、済んだ・崩れた・増えた ToDo や脅威の数を書く
- 条件の ID は [conditions.md](conditions.md)、項目の ID は [starter-items.md](starter-items.md) のものを使う
- 根拠には、推測（コードから推測し、オーナーが確認した）か、オーナーの答えかを書く

#### リスクを受け入れるとき

オーナーが「リスクを受け入れる」と決めたら、その答えに次の 2 つを残す。どちらも、再点検で聞き直すかを決めるのに使う。

- 理由。答えに入っていなければ聞く
- 見直す日。オーナーが決めなければ、決めた日の 3 か月後にし、そう書いたことを伝える

## `.code4security/todo/<ID>.md`

フェーズ 3 で並べた対策を、すべて 1 つずつファイルにする。ファイル名は、Starter の項目なら項目の ID、項目の外の対策なら `x-` で始まる短い英語の ID にする。順番は先頭の `order` で示し、ファイル名には入れない。

セキュリティの点検の範囲の外のこと（AI の分析結果の正しさなど）は ToDo にせず、threat-model.md の Deprioritized に書く。

```markdown
---
title: main ブランチを守る
priority: high
order: 1
status: partial
effort: small
item: repo-protection
tracking: ["[#12](https://github.com/<o>/<r>/issues/12)", "ダッシュボードでの設定"]
owner: 佐藤
updated: 2026-12-19
---

## なぜやるか

守るもの、防ぐ脅威（threat-model.md の脅威の ID）、必要な運用の形、優先する理由。

## 今の状態

確かめたことと、その根拠（コマンドと結果、ファイルの場所、オーナーの答え）、確かめた日。事実・推測・未確認を分けて書く。

## やること

満たす方法の例を、取りかかる順に書く。同じ穴を塞ぐ方法がいくつかあれば、重ねてよいと書く。

## まだ確かめること

取りかかる前に、誰に何を確かめるか。なければ「なし」。

## 済んだかの確かめ方

項目のファイルの「確かめ方」と「判定」をもとに、オーナーが自分で確かめられるように書く。

## 進み具合

日付ごとに、したこと・根拠・誰の判断かを書く。まだなければ「まだ取りかかっていない」。

- 2026-12-18: 承認を必須にする作業を #12 にした
- 2026-12-19: オーナーの承認で `gh api -X PUT …` を実行 → 200。`gh api …` で確かめ直し、`pull_request` のルールが出た
```

先頭の欄に書くこと:

| 欄 | 必須 | 書くこと |
|---|---|---|
| `title` | ○ | やることを一文で |
| `priority` | ○ | `high`（高）・`medium`（中）・`low`（低） |
| `order` | | 取りかかる順の番号。1 から |
| `status` | ○ | [状態の呼び方](#状態の呼び方)の値 |
| `effort` | | 作業の量。`small`（小）・`medium`（中）・`large`（大） |
| `item` | | Starter の項目の ID。項目の外の対策は `custom` |
| `tracking` | | 追跡先。Issue・PR のリンク、リポジトリの外の作業、返事待ちの相手。いくつでも書ける。なければ `[]` |
| `owner` | | 担当する人。決まっていなければ空にする |
| `updated` | ○ | 最後に直した日 |

- 1 つの ToDo が、いくつもの Issue や PR に分かれてもよい。すべて `tracking` に並べる。Issue にしただけなら状態は変えず、一部が終わったら `partial`、すべて終わって確かめたら `done` にする
- 1 つの欄は 1 行で書き、コメントは付けない。値に `: ` や ` #` が入るときは、値全体を `"…"` で囲む。`tracking` の値は、いつも 1 つずつ `"…"` で囲む

### 設定を変える ToDo

リポジトリや organization の設定を変える ToDo には、「やること」に次の 2 つを必ず入れる。

1. **変える前**: 影響を受けるもの（外れる人、止まる workflow、ほかのリポジトリ）を読み取りのコマンドで一覧にし、オーナーに見せてから承認をもらう。数だけでなく、名前まで出す
2. **変えたあと**: 同じ読み取りのコマンドで確かめ直し、実行したコマンド・返り値・確かめた結果を「進み具合」に書く

一緒に効く設定がほかにないかも見る。たとえば organization で二段階認証を必須にするとき、SMS を認めない設定も有効にすると、二段階認証を使っている人まで外れることがある。

## `.code4security/index.html` と `render.mjs`

`todo/` のファイルから、ToDo の一覧を作る。どちらもエージェントが中身を書かず、スキルのスクリプトを使う。

1. スキルの [scripts/render.mjs](../scripts/render.mjs) を、中身を変えずに `.code4security/render.mjs` に写す。読んで書き直すと中身が変わることがあるので、コマンドで写す
   - skill として入れているとき: `cp <スキルのフォルダ>/scripts/render.mjs .code4security/render.mjs`
   - URL で読んでいるとき: `curl -fsSL https://raw.githubusercontent.com/codeforjapan/code4security/<版>/agent/security-checkup/scripts/render.mjs -o .code4security/render.mjs`。`<版>` は、README.md の「Starter の版」と同じにする
2. `node .code4security/render.mjs` を動かす。`index.html` ができる
3. 誤りが出たら、示された `todo/` のファイルを直して、もう一度動かす

Node.js がない、オーナーが断った、スクリプトを読めない、のどれかなら、2 つとも作らない。README.md の「進め方」と「ファイルの説明」からも、一覧とスクリプトの説明を外す。

## `.code4security/threat-model.md`

見出しは、CyberRiskScape が書き出す `THREAT_MODEL.md` に合わせる。脅威は平易な文で書き、STRIDE などの分類は使わない。

```markdown
# Threat model: <プロジェクト名>

## System context
何をするソフトウェアか。誰が使い、誰がデータを入れ、誰が結果を見るか。運用の形ごとに 1〜3 行。

## Assets
| 守るもの | 理由 | 運用の形 | 根拠 |
|---|---|---|---|

## Entry points & trust boundaries
データの入口と出口、外部サービスとの境目。ファイルの場所を添える。

## Threats
| ID | 脅威（平易な文） | 影響 | 運用の形 | 対応する Starter の項目 | status | 根拠 |
|---|---|---|---|---|---|---|
Starter の項目の外の脅威は、「対応する Starter の項目」を「なし（独自）」にする。

## Deprioritized
今回は優先しない脅威と、その理由。セキュリティの点検の範囲の外として残したものも、ここに書く。

## Open questions
未確認のこと。誰に何を確かめれば決まるか。

## Provenance
点検した日、リポジトリのコミット、使った Starter の版、エージェントとモデル、質問の数、合わせた THREAT_MODEL.md の版。

## Recommended mitigations
ToDo の一覧（ToDo のファイルへのリンク・防ぐ脅威の ID）。優先度・状態と中身は ToDo のファイルに書き、ここでは繰り返さない。
```
