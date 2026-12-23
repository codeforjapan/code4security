# agent/

コーディングエージェントに読ませる Markdown と、それが使うスクリプトを置く場所です（[ADR 0004](../docs/adr/0004-repo-role-and-distribution.md)）。特定のエージェントでしか動かない書き方はしていません。ファイルを読み、コマンドを動かし、ファイルを書けるエージェントなら使えます。

| ディレクトリ | 何をするか |
|---|---|
| [`security-checkup/`](security-checkup/SKILL.md) | リポジトリを点検し、守るものと脅威を整理してから、Starter の 21 項目と照らし合わせ、優先して入れる対策と、その担当を決める。2 回目からは、前回の結果を引き継いで点検し直せる。点検の間は設定を変えない |

`security-checkup/` は、[Agent Skills](https://agentskills.io/specification) の形（`SKILL.md`・`references/`・`scripts/`）で書いています。frontmatter は仕様にある `name` と `description` だけなので、skill として入れても、ただの Markdown として読ませても使えます。

## 使い方

準備から、点検の結果の ToDo を片づけるまでの流れは、[点検から対策までの進め方](../docs/checkup-session.md)にまとめています。

どちらの方法でも、エージェントはファイルを変える前にあなたに承認を求めます。点検の結果（`.code4security/`）は、未対策の穴の一覧なので、公開リポジトリにコミットしないでください。

### 1. URL を渡して読ませる

いちばん手軽な方法です。何も入れずに使えます。

点検したいリポジトリでエージェントを開き、次のように頼みます。

```
https://github.com/codeforjapan/code4security/tree/<タグ>/agent/security-checkup
の SKILL.md と、そこからリンクしている references/ の Markdown をすべて読み、
その手順に従って、このリポジトリのセキュリティ点検をしてください。
```

`<タグ>` には、使いたい版のタグを入れます。`main` にすると、いつも最新の内容を読みます。ただし、内容が変わると点検の結果も変わります。

エージェントがリンク先の Markdown を読みにいけないときは、2 の方法を使ってください。

### 2. skill として入れる

`security-checkup/` のディレクトリを、使っているエージェントの skill の置き場所にコピーします。

- Claude Code：プロジェクトの `.claude/skills/security-checkup/`、または `~/.claude/skills/security-checkup/`
- そのほかのエージェント：それぞれのドキュメントにある、Agent Skills の置き場所

入れたあとは、「セキュリティ点検をしたい」と頼めば使われます。

## 直すとき

- 項目を足したり変えたりするときは、[#21](https://github.com/codeforjapan/code4security/issues/21) で決めてから、`references/starter-items.md`（目次）と `references/items/` の項目のファイルを直します
- 項目ごとの手順は `references/items/<No.>-<ID>.md` に 1 項目 1 ファイルで書きます。見出しは [01-secrets.md](security-checkup/references/items/01-secrets.md) にそろえます（何を守るか・前提・済みの条件・確かめ方・判定・見つかったとき・満たす方法の例・シビックテックで気をつけること。「見つかったとき」は要る項目だけ）
- `scripts/render.mjs` は、ToDo の一覧（`.code4security/index.html`）を作るスクリプトです。利用者の PC で動くので、依存パッケージを足さず、外部と通信せず、`todo/` を読んで `index.html` を書くだけに保ちます（[ADR 0005](../docs/adr/0005-schema-v2-and-project-state.md)）。直したらテストを動かします
  ```sh
  node --test agent/test/render.test.mjs
  ```
- `SKILL.md` の frontmatter には、Agent Skills の仕様にある欄だけを書きます。特定のエージェントだけが読む欄は書きません（[ADR 0004](../docs/adr/0004-repo-role-and-distribution.md)）
