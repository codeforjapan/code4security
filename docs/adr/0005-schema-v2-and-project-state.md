# ADR 0005: スキーマ v2 にエージェント向けの欄を足し、利用者側に残すファイルを決める

## ステータス

提案中

## 日付

2026-10-16

## コンテキスト

今の項目データ（`schema_version: 1`）は、人が読んで点検することを前提にしている。v1（[ADR 0003](0003-v1-scope.md)）では、エージェントが次のことをできる必要がある。

- 当てはまる条件を、リポジトリの中身から推測する
- 項目が済んでいるかを、自分で確かめる
- 項目を設定する（テンプレを置く、設定を変える）
- 項目を、ルーチンと脅威に結びつける

また、点検の結果をオーナーのリポジトリのどこに、どう残すかを決める必要がある。

## 決定

### 1. 既存の欄は残し、欄を足すだけにする（`schema_version: 2`）

項目の ID は変えない。どうしても変えるときは、古い ID を `deprecated_ids` に残す。

### 2. `conditions.yml` に `detect` と `ask` を足す

```yaml
- id: supabase
  group: 使っているもの
  label: Supabase
  detect:                     # エージェントが推測に使う手がかり。当たれば「当てはまりそう」と提案する
    files: [supabase/config.toml]
    deps: ["@supabase/supabase-js", supabase]
  ask: Supabase を使っていますか？   # detect で決められないときの聞き方
```

`pii`・`sensitive` のようにコードからは分からない条件は、`detect` を持たず、必ずオーナーに聞く。

### 3. 項目に `threats`・`routine`・`verify`・`setup` を足す

```yaml
id: gitleaks
# …既存の欄…
threats: [secret-leak]          # threats.yml の id。脅威モデルで使う
routine:                        # 回し続ける項目だけに付ける
  timing: pre-commit            # pre-commit | pr | weekly | monthly | release
  template: [lefthook-gitleaks] # 設定のひな形の id（ひな形を持つかは #33 で決める）
verify:                         # 済んだかの確かめ方
  - type: file                  # file | command | gh-api | ask
    path: lefthook.yml
    contains: gitleaks
  - type: command
    run: gitleaks git --redact --no-banner .
    expect: exit 0
setup:                          # エージェント向けの手順。人向けの how とは分ける
  - オーナーに、lefthook を入れてよいか（開発者全員の手元で動く）を確かめる
  - Gitleaks と lefthook の公式ドキュメントを読み、lefthook.yml を書く
  - 過去の履歴を一度だけ調べ、見つかったキーは値を表示せずに場所だけ伝え、無効化を案内する
```

- `verify` は checker からも使う（どの場面で何を動かすかは [ADR 0007](0007-checker-entry-points.md)）
- `setup` に書くのは手順と注意点だけにし、設定ファイルの中身は書かない。設定のひな形を持つかと、`routine` の `template` を残すかは、[#33](https://github.com/codeforjapan/code4security/issues/33) で決める

### 4. `guide/data/threats.yml` を新しく作る

```yaml
- id: secret-leak
  title: キーやトークンが漏れ、他人にサービスを使われる
  assets: [credentials]
- id: data-exposure
  title: データベースや共有ファイルから、個人情報がまとめて読まれる
  assets: [pii, sensitive]
```

脅威モデルは「条件 → 守るもの」「項目 → 防いでいる脅威」から組み立てる。v1 では STRIDE のような分類は使わず、平易な文で書く。`threat-model.md` の構造は、CyberRiskScape が書き出す `THREAT_MODEL.md` に合わせる（[ADR 0009](0009-cyberriskscape.md)）。

### 5. 利用者のリポジトリに残すファイル

```
.code4security/
  README.md         # 生成したファイルの説明、項目ごとの状態、点検の記録（使った版、点検の履歴、条件と根拠、質問と答え）
  threat-model.md   # 脅威モデル
  todo/<ID>.md      # 対策 1 つにつき 1 ファイル。ToDo の状態と進み具合の正本
  index.html        # ToDo の一覧。todo/ から作る
  render.mjs        # index.html を作るスクリプト
  previous/<日>/    # 前回までの結果の写し
```

ToDo の状態・優先度・役割・追跡先・担当などは、`todo/<ID>.md` の先頭の欄（YAML の front matter）にだけ書く。README.md には写さない。本文には、なぜやるか・やること・済んだかの確かめ方と、点検のあとの進み具合を書く。

```yaml
---
title: main ブランチを守る
priority: high
order: 2
status: partial
effort: small
item: repo-protection
role: both
tracking: ["[#12](https://github.com/<o>/<r>/issues/12)", "ダッシュボードでの設定"]
owner: 佐藤
updated: 2026-12-19
---
```

- `status` は `todo`・`partial`・`unverified`・`risk_accepted`・`not_applicable`・`done` の 6 つ。欄の意味と書き方は、スキルの [output.md](../../agent/skills/security-checkup/references/output.md) に書く
- 値は、文章の言語が変わっても同じものを使う。日本語・英語のラベルは、一覧の画面で出し分ける
- `role` は `engineer`・`admin`・`both` の 3 つ。役割の分け方と、`owner`・`tracking` をいつまでに決めるかは [ADR 0003](0003-v1-scope.md) に書く
- 「Issue にしただけ」と「手つかず」は、状態を増やさずに `tracking` で見分ける
- ほかに機械が読むための状態のファイル（`project.yml` のようなもの）は置かない

これらは、まだ対策していない穴の一覧になる。そのため既定では `.gitignore` に入れる。チームで共有したいときは、非公開の場所（非公開リポジトリ、checker の Issue を集めるリポジトリなど）に置くよう案内する。

### 6. ToDo の一覧を HTML で見られるようにする

`render.mjs` が `todo/` を読み、1 つの `index.html` を作る。ブラウザで開くだけで見られ、サーバーは要らない。

- 見るだけのものにし、画面からは編集できない。直すのは Markdown だけにする
- 点検の結果を書き終えたあとに、エージェントが作って開き方を案内する。ToDo の状態を変えたら作り直す

[ADR 0004](0004-repo-role-and-distribution.md) は、利用者の PC で動かすこのリポジトリのコードを、できるだけ少なくすると決めている。`render.mjs` は利用者の PC で動くので、次の範囲に絞る。

- 依存パッケージを使わず、外部と通信しない。読むのは `todo/`、書くのは `index.html` だけにする
- 置いて動かす前に、オーナーの了承をもらう
- 使わなくても点検と ToDo は進められるようにする。Node.js がない、または断られたときは、`todo/` の Markdown を直接読んでもらう

### 7. 再点検では、前回の結果を引き継ぐ

`.code4security/` があれば、オーナーに聞いたうえで引き継ぐ。最初からやり直すこともできる。手順はスキルの [recheck.md](../../agent/skills/security-checkup/references/recheck.md) に書く。

- コマンドやファイルで分かる事実は、すべて確かめ直す
- オーナーの答えは引き継ぐ。聞き直すのは、関係するところが変わったとき、事実と食い違うとき、答えに書いた期限か、答えてから 1 年が過ぎたときだけにする
- 「リスクを受け入れる」には見直す日を付け、過ぎたら聞き直す。オーナーが決めなければ 3 か月後にする
- 再点検の目安は、1 か月に 1 度にする
- スキルの版が前回と違えば、このリポジトリのタグで 2 つの版の出力の形を比べ、今動かしている版の形に書き直す
- 見直す日と点検の履歴は README.md に書き、ToDo の先頭の欄は増やさない。ToDo にせずにリスクを受け入れた項目もあるため

## 根拠

- 欄を足すだけなら、今の項目データと `checklist.json` を使っている側は壊れない
- `how`（人向け）と `setup`（エージェント向け）を分けると、人が読む文章を短いまま保てる。エージェントには確認の手順や注意点まで渡せる
- `verify` を決まった形にしておけば、済んだかの判断がエージェントによってぶれない。同じ定義を checker からも使える
- 弱点の一覧を公開リポジトリに置くと、攻撃する側に手がかりを渡してしまう。安全な側を既定にする
- 対策を 1 つずつ片づける使い方には、1 対策 1 ファイルの ToDo が合う。経緯やオーナーの答えのような文章は、Markdown のほうが書きやすく、差分も読みやすい
- ToDo の状態を 1 か所にだけ書けば、直し忘れで食い違わない。README.md の索引にも状態を書く形では、追跡先や更新日を足すほど、直す場所が増える（[#48](https://github.com/codeforjapan/code4security/issues/48)）
- ToDo が十数件になると、残りの数、手つかずのもの、担当は、ファイルを 1 つずつ開いても分からない。一覧を自動で作れば、人が見やすい形と、開発者が Markdown で直せる形を両立できる
- 答えたことをまた聞かれると、点検を続ける気がなくなる。一方で、設定は知らないうちに戻ることがある。人の答えは引き継ぎ、機械で分かることは確かめ直すと、オーナーの手間を増やさずに崩れに気づける（[#49](https://github.com/codeforjapan/code4security/issues/49)）

## 影響

### メリット

- 1 項目に `verify`・`setup` を足す作業が、小さな PR の単位になる（good first issue にしやすい）
- 脅威モデル・ルーチン・checker が、同じ項目 ID でつながる

### 懸念点

- 欄が増え、項目を書く人の負担が大きくなる
  - 緩和策: 新しい欄はすべて任意にし、level 1 の項目から順に埋める。欄の意味は [ADR 0006](0006-schema-definition.md) のスキーマ定義から、エディタで補完と説明が出るようにする
- `verify` の `command` が、利用者の環境で危険なコマンドを動かす
  - 緩和策: 読み取りだけのコマンドに限るとレビューの基準に書く。エージェントは動かす前にオーナーに見せる
- `.gitignore` に入れると、チームで点検の結果を共有しにくい
  - 緩和策: 非公開の置き場所の手順を、導入手順書に入れる
- 利用者の PC で、このリポジトリのスクリプト（`render.mjs`）が動く
  - 緩和策: 決定 6 の範囲に絞り、中身を読める長さに保つ。`agent/` を守るべきパスにする（[ADR 0008](0008-repo-defense.md)）
- `index.html` を作り直し忘れると、古い状態が見える
  - 緩和策: 作った日時を画面に出す。ToDo を進めるときのプロンプトに、作り直すところまで書く
- 先頭の欄の書き方が、エージェントによってぶれる
  - 緩和策: `render.mjs` が欄の名前と値を確かめ、誤りがあればファイル名を示して止まる

## 代替案

- **エージェント向けの情報を項目データに入れず、スキルにまとめて書く**: 項目データは今のまま保てる。一方で、項目ごとの知識が 2 か所に分かれ、項目を足すたびに手順も直す必要がある
- **点検の結果を GitHub の Issue に残す**: 共有しやすいが、公開リポジトリでは弱点が公開される。エージェントが手元で読み書きしにくい
- **状態を `project.yml` に機械が読める形で残す**: Viewer や checker から読みやすい。一方で、人は読まず、ToDo のファイルと内容が二重になる
- **README.md の索引に、状態・追跡先・更新日の列を持つ**（この ADR のはじめの案と、[#48](https://github.com/codeforjapan/code4security/issues/48) の案）: スクリプトが要らず、どこでも読める。一方で、ToDo のファイルと同じことを 2 か所に書くことになり、ずれやすい
- **一覧の HTML を、エージェントに直接書かせる**: スクリプトを配らずに済む。一方で、作るたびに見た目や中身が変わり、写し間違いも起きる

## 今後の方向性

- 決定 1〜4（スキーマ v2）は、まだ項目データに入れていない。v1 のスキルは、項目ごとの Markdown（[starter-items.md](../../agent/skills/security-checkup/references/starter-items.md)）を使う。`guide/` の項目データとどうつなぐかは、[#39](https://github.com/codeforjapan/code4security/issues/39) のあとに決める
- 組織全体の状況を見たくなったら、ToDo のファイルの先頭の欄を集める形を検討する
- 結果の共有範囲は [#51](https://github.com/codeforjapan/code4security/issues/51) で決める

## 参考

- [first-security-checkup の data/README.md](https://github.com/yokinist/first-security-checkup/blob/main/data/README.md)
- [#48: 点検のあと、ToDo の進み具合を管理する方法](https://github.com/codeforjapan/code4security/issues/48)
- [#49: 再点検で前回の結果を引き継ぐ](https://github.com/codeforjapan/code4security/issues/49)
- [ADR 0003: v1 の範囲](0003-v1-scope.md)
- [ADR 0004: このリポジトリの役割と配り方](0004-repo-role-and-distribution.md)
- [ADR 0006: スキーマ定義](0006-schema-definition.md)
- [ADR 0007: checker の起動ルート](0007-checker-entry-points.md)
- [ADR 0009: 脅威モデルと CyberRiskScape](0009-cyberriskscape.md)
