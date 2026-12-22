# 出力の形

点検したプロジェクトの `.code4security/` に、次のファイルを置く。中身は未対策の穴の一覧なので、既定で `.gitignore` に入れる（オーナーが選べば `.git/info/exclude`）。

```
.code4security/
  README.md          # 生成したファイルの説明と、ToDo の索引（優先度の順）
  threat-model.md    # 脅威モデル
  todo/
    <ID>.md          # 対策 1 つにつき 1 ファイル
  draft/             # 点検の途中の下書き。最後に消す
```

オーナーは README.md の索引を上から見て、ToDo を 1 つずつ片づけていく。どのファイルも、人が読むことだけを考えて書く。

## 状態の呼び方

状態は、済み・一部済み・未着手・対象外・リスクを受け入れる・未確認、の 6 つ。threat-model.md の `status` は、CyberRiskScape の呼び方に合わせる（[ADR 0009](https://github.com/codeforjapan/code4security/blob/main/docs/adr/0009-cyberriskscape.md)）。

| 状態 | threat-model.md の status |
|---|---|
| 済み | `mitigated` |
| 一部済み、または一部の運用の形だけ済み | `partially_mitigated` |
| リスクを受け入れる | `risk_accepted` |
| 未着手 | `unmitigated` |
| 対象外 | （脅威の表に載せない） |
| 未確認 | `unmitigated`（Open questions にも書く） |

## 下書き（`.code4security/draft/`）

点検の途中で、フェーズごとの詳しい内容を書く。書き始める前に、SKILL.md の「下書きの置き場所」の確認を済ませる。

| ファイル | 書くこと | 移す先 |
|---|---|---|
| `phase1.md` | 守るもの、脅威の表、当てはまる条件と根拠、まだ分からないこと、質問と答え | threat-model.md、README.md の「点検の記録」 |
| `phase2.md` | 21 項目すべての状態と根拠、項目と脅威の結びつき、質問と答え | README.md の「Starter の項目の状態」「点検の記録」、threat-model.md |
| `phase3.md` | 優先順に並べた対策と、対策ごとの内容 | `todo/`、README.md の「ToDo」 |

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

下の「ToDo」を上から順に片づけます。1 つ終わったら、その ToDo のファイルの「状態」を「済み」にし、この表の状態も直します。

## ToDo

優先度の高いものから順に並べています。

| 順 | 優先度 | ToDo | Starter の項目 | 作業の量 | 状態 |
|---|---|---|---|---|---|
| 1 | 高 | [main ブランチを守る](todo/repo-protection.md) | repo-protection | 小 | 一部済み |
| 2 | 高 | [限定公開のレポートを、ログインした人だけが見られるようにする](todo/x-report-visibility.md) | 独自 | 中 | 未確認 |
| … | | | | | |

## ファイルの説明

- `README.md`: このファイル。ToDo の索引と、点検の記録
- `threat-model.md`: 守るもの、想定する脅威、その根拠。ToDo の「なぜやるか」のもとになる
- `todo/`: 対策 1 つにつき 1 ファイル。やること、済んだかの確かめ方を書いている

## Starter の項目の状態

21 項目すべてを載せる。ToDo にしなかった項目（済み・対象外・リスクを受け入れる）は、ここで理由を確かめられる。

| ID | 項目 | 状態 | 運用の形 | 根拠・理由 | ToDo |
|---|---|---|---|---|---|
| repo-protection | … | 一部済み | すべて | gh api … → 削除の禁止だけ（2026-11-17） | [リンク](todo/repo-protection.md) |
| supabase-rls | … | 対象外 | — | Supabase を使っていない（条件 supabase） | — |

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

質問と答えは、そのままの文面で残す。

- **q1** このソフトウェアは、自分の PC だけで使う、組織の中で共有する、インターネットに公開する、のどれを想定しますか？
  - 答え: 複数の使い方を想定
  - 変わった判断: 運用の形、脅威 report-exposure
```

- 条件の ID は [conditions.md](conditions.md)、項目の ID は [starter-items.md](starter-items.md) のものを使う
- 根拠には、推測（コードから推測し、オーナーが確認した）か、オーナーの答えかを書く

## `.code4security/todo/<ID>.md`

フェーズ 3 で並べた対策を、すべて 1 つずつファイルにする。ファイル名は、Starter の項目なら項目の ID、項目の外の対策なら `x-` で始まる短い英語の ID にする。順番は README.md の索引で示し、ファイル名には入れない。

セキュリティの点検の範囲の外のこと（AI の分析結果の正しさなど）は ToDo にせず、threat-model.md の Deprioritized に書く。

```markdown
# main ブランチを守る

- 優先度: 高
- 状態: 一部済み
- 作業の量: 小
- Starter の項目: repo-protection（項目の外なら「独自」）
- 運用の形: すべて

## なぜやるか

守るもの、防ぐ脅威（threat-model.md の脅威の ID）、優先する理由。

## 今の状態

確かめたことと、その根拠（コマンドと結果、ファイルの場所、オーナーの答え）。事実・推測・未確認を分けて書く。

## やること

満たす方法の例を、取りかかる順に書く。同じ穴を塞ぐ方法がいくつかあれば、重ねてよいと書く。

## まだ確かめること

取りかかる前に、誰に何を確かめるか。なければ「なし」。

## 済んだかの確かめ方

項目のファイルの「確かめ方」と「判定」をもとに、オーナーが自分で確かめられるように書く。
```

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
ToDo の一覧（優先度・ToDo のファイルへのリンク・防ぐ脅威の ID）。中身は ToDo のファイルに書き、ここでは繰り返さない。
```
