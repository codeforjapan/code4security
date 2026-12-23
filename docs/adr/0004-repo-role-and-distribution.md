# ADR 0004: このリポジトリは「配る側」とし、v1 ではインストールできるスキルを配る

## ステータス

提案中
<!-- 意見は https://github.com/codeforjapan/code4security/issues/11 と、この ADR を直す PR で受け付けている。approve をもらったら承認済みにする -->

## 日付

2026-10-16

## 決定の記録

- 議論した場所: [#11](https://github.com/codeforjapan/code4security/issues/11)、2026-10-30 の打ち合わせ（記録は #11 のコメント）
- 決定の場: 未定（この ADR を直す PR のレビュー）
- 承認者: 未定
- 承認日: 未定

## コンテキスト

実際の設定（`lefthook.yml`・`.github/workflows/*.yml`・`dependabot.yml`）は、各プロジェクトのリポジトリに置かれる。このリポジトリに何を置き、どう配るかを決める必要がある。

v1（[ADR 0003](0003-v1-scope.md)）では、プロジェクトオーナーが手元の AI エージェントといっしょに点検から設定まで進める。はじめの案では、エージェント向けの機能を skill と MCP サーバーをまとめた plugin として配るつもりだった。

2026-10-30 の打ち合わせで、plugin で配ることについて次の点が挙がった。

- plugin の入れ方はエージェントごとに違い、エージェントごとに手順を用意しないと使ってもらえない
- plugin を入れると、利用者は、このリポジトリのコードを自分の PC で動かすことになる。利用者はこのリポジトリを信頼する必要があり、こちらは配ったものを保守し続ける必要がある
- 点検で中心になるのは「どの観点で、何を確かめ、どう設定するか」で、それは Markdown に書ける。plugin は、その Markdown を包んだものにすぎない

そこで v1 のテストでは、公開している Markdown の URL をエージェントに渡して読ませる形で配った（v0.1.0・v0.2.0）。2026 年 12 月の第 3 週にテストが終わったので、これから使い続けてもらうための配り方を決め直す。

打ち合わせのときに挙がった「エージェントごとに入れ方が違う」点は、次のように小さくなっている。

- `SKILL.md` の形（Agent Skills）には共通の仕様があり、Claude Code・Codex・Cursor・GitHub Copilot のどれも読める。`gh skill` を使えば、どれにも同じコマンドで入れられる
- `.claude-plugin/marketplace.json` は、Claude Code・Claude デスクトップ・claude.ai のほか、Codex と GitHub Copilot CLI も読む。1 つ置けば、それぞれの plugin として入れられる

## 決定

### 1. このリポジトリの役割

このリポジトリは、プロジェクトに守りを入れるための材料を配る。

| このリポジトリに置くもの | 各プロジェクトのリポジトリに置かれるもの |
|---|---|
| 項目データ・スキーマ・`checklist.json`・`checklist.md`（`guide/`） | なし（公開しているものを読む） |
| スキル（`agent/skills/`。点検の手順と、対策ごとの Markdown） | なし（利用者の PC の、エージェントのスキルの置き場所に入れる） |
| 設定のひな形（持つかは [#33](https://github.com/codeforjapan/code4security/issues/33) で決める） | エージェントが書いた `lefthook.yml`・workflow・`dependabot.yml` |
| 参照される部品: checker の action（`checker/`） | `uses: codeforjapan/code4security/checker@<sha>` を書いた、数行の呼び出し側の workflow |
| ADR・ロードマップ・導入手順書（`docs/`） | なし |

このリポジトリ自体の lefthook や Actions は、このリポジトリを守るための設定で、上の表とは別に扱う（[ADR 0008](0008-repo-defense.md)）。

### 2. v1 では、インストールできるスキルを配る

点検の手順と対策ごとの Markdown を、[Agent Skills](https://agentskills.io/specification) の形のスキルにまとめ、`agent/skills/<スキルの名前>/` に置く。利用者は、自分のエージェントに入れて使う。主なエージェントには、次の方法で入れられるようにする。スキルの中身は 1 つで、配り方だけを分ける。手順は[進め方](../checkup-session.md)に書く。

| 方法 | 対象 | 要るもの |
|---|---|---|
| plugin | Claude Code・Claude デスクトップ（Code と Cowork）・Codex・GitHub Copilot CLI | `.claude-plugin/marketplace.json` と `agent/.claude-plugin/plugin.json` |
| `gh skill` | Cursor・VS Code の GitHub Copilot など | 標準の置き場所だけ |
| `npx skills` | 上の 2 つを使えないとき | 標準の置き場所だけ |

- URL を渡して読ませる使い方は案内しない
- どの方法でも、同じリリースが入るようにする。`gh skill` は GitHub の最新のリリース、plugin と `npx skills` は `release` ブランチを見る。`main` は直接配らない
- リリースは自動にする。`main` のスキルが変わったら、CI が次の番号を決めてファイルに書き込み、`release` ブランチ・タグ・リリースに出す。人は番号を書かない。流れは [agent/README.md](../../agent/README.md#リリース) に書く
- 出したあとと毎日 1 回、CI が利用者と同じ方法で入れて、版が合っているかを確かめる。失敗したらイシューを立てる
- plugin に入れるのはスキルだけにする。MCP サーバー・hooks・特定のエージェントだけの機能は入れない
- 公式のディレクトリ（Anthropic・OpenAI・Cursor の marketplace）への登録は、v1 のあとに考える

対策ごとの Markdown には、次のことを書く。

- 何を設定する必要があるか、なぜ必要か（OWASP・IPA などの参照先へのリンクを含む）
- 使えるツールの例
- 各ツールの公式ドキュメントと、セットアップガイドへのリンク

例：「API キーやパスワードをコミットしないよう、コミットのときに確認する仕組みを入れる。漏れたキーは悪用され、消しても履歴に残るためである。使えるツールには Gitleaks などがある。公式ドキュメントはここ、セットアップガイドはここ」

エージェントは、リンク先の公式ドキュメントやセットアップガイドを読んで、プロジェクトに合わせて設定を書く。書く前に、オーナーに差分を見せて承認をもらう。このリポジトリで設定のひな形も持つかは、[#33](https://github.com/codeforjapan/code4security/issues/33) で決める。

### 3. 設定は「写す」を基本にし、ロジックを持つ部品だけ「参照させる」

- **写す**: lefthook・CodeQL・zizmor・Dependabot の設定。エージェントが、Markdown とそのリンク先の公式ドキュメントやセットアップガイドを読んで、プロジェクトに合わせて書き、利用者のリポジトリに置く。オーナーが中身を読める長さに保つ。このリポジトリで設定のひな形も持つかは [#33](https://github.com/codeforjapan/code4security/issues/33) で決める
- **参照させる**: checker の action だけ。コミットの SHA で固定してもらい、更新は Dependabot で届ける

### 4. 守りは重ねてよい

GitHub の secret scanning と、lefthook で動かす Gitleaks のように、同じ穴を塞ぐ対策が重なってもよい。どれか 1 つが漏らしても、ほかで止まればよい（スイスチーズモデル）。スキルには「GitHub がやってくれるから要らない」とは書かず、重ねて入れることを勧める。

### 5. 特定のエージェントに依存しない

- スキルは、特定のエージェントでしか動かない書き方をしない。ファイルを読み、コマンドを動かし、ファイルを書けるエージェントなら使える形にする
- `SKILL.md` の frontmatter には、Agent Skills の仕様にある欄だけを書く
- ファイルの変更やコマンドの実行の前に、差分やコマンドをオーナーに見せて承認をもらう、とスキルに書く。エージェントの機能には頼らない

### 6. 対応する場所と、できること

v1 はコーディングエージェントを使うことを前提にする（[ADR 0003](0003-v1-scope.md)）。

| | 点検・脅威モデル | ルーチンの提案 | 設定・確かめる |
|---|---|---|---|
| コーディングエージェント（Claude Code・Codex・Cursor・GitHub Copilot など） | ○ | ○ | ○ |
| チャットだけ（claude.ai・ChatGPT など） | ○（聞き取りだけ） | ○ | Markdown とリンク先を読み、自分で設定する |

Claude Code・Codex・Cursor・GitHub Copilot で使えるようにし、イベントの前にこの 4 つで最後まで試す（[ADR 0003](0003-v1-scope.md)）。

### 7. リモートの MCP サーバーは作らない

CfJ がサーバーを運営すると、利用者の「まだ対策していない穴」の情報がそこに集まる。v1 では MCP サーバー自体を作らないが、のちに作るときも手元で動くものだけにする。

## 根拠

- 実際の設定を持つのはプロジェクトのリポジトリなので、このリポジトリは「材料を配る」役に絞ると、何をどこで直すかが分かりやすい
- スキルの中身は Markdown なので、どのエージェントでも同じものを使える。入れ方も、どのエージェントでも 1〜2 個のコマンドか、画面の操作で済む
- 入れておけば、「セキュリティ点検をしたい」と頼むだけで始められる。必要なファイルも、すべて手元にそろう
- 入れた版が記録に残るので、再点検で前回の版と比べられる
- 利用者の PC で動くコードは、ToDo の一覧を作るスクリプト 1 つだけ（[ADR 0005](0005-schema-v2-and-project-state.md)）なので、利用者が信頼しなければならない範囲と、こちらが保守する範囲が小さい
- 短い設定は、写したほうがオーナーが読めて、このリポジトリへの依存も増えない。checker は中身が大きく、直したときに全員へ届けたいので、参照させる
- 小さな事故（API キーのコミットなど）は、メンバーが入れ替わったときに起きやすい。1 回の点検で終わらせず、コミット時の確認などの仕組みを重ねて入れておくほうが確か
- 弱点の情報を CfJ が預からなければ、守るべきものと運営の手間が増えない

## 影響

### メリット

- 参加者が普段使っているエージェントに、そのエージェントのふだんの入れ方で入れられる
- 点検の観点を、小さな PR で直せる。コードを書かない人も、Markdown を直して貢献できる
- 文書に版の番号を書かなくて済み、直し忘れが起きない

### 懸念点

- エージェントの振る舞いは毎回同じにはならず、点検の結果がぶれる。MCP サーバーで確かめ方を固める案より、ぶれは大きい
  - 緩和策: 項目の `verify` に、決まった確かめ方（読むファイル・叩く API・動かすコマンド）を書き、スキルではそれに従うよう指示する
- スキルが改ざんされると、それを入れた利用者のエージェントが、意図しない変更を加えるおそれがある
  - 緩和策: 変更の前に必ずオーナーの承認をもらう、とスキルに書く。`agent/` を守るべきパスにし、タグを保護する（[ADR 0008](0008-repo-defense.md)）
- 直した内容は、利用者がスキルを更新するまで届かない
  - 緩和策: 再点検の前に更新するよう、[進め方](../checkup-session.md)に書く。リリースは自動なので、出し忘れは起きない（[#58](https://github.com/codeforjapan/code4security/issues/58)）
- `main` へのマージが、そのままリリースになる。試していない手順が配られるおそれがある
  - 緩和策: マージの前に手元で入れて試す。`agent/`・`.claude-plugin/`・`.github/` を守るべきパスにし、レビューを必須にする。`release` ブランチとタグは、CI だけが変えられるようにする（[ADR 0008](0008-repo-defense.md)）
- 入れ方が増え、どれかが動かなくなっても気づきにくい。`gh skill` はプレビューの機能で、使い方が変わることもある
  - 緩和策: 中身を分けず、共通の仕様どおりの置き場所と書き方を守る。イベントの前に、対象のエージェントで入れるところから試す
- 写した設定は、あとから推奨が変わっても利用者に届かない
  - 緩和策: 届ける仕組みは v1 のあとに考える。書くときの材料をどうするか（[#33](https://github.com/codeforjapan/code4security/issues/33)）とあわせて、古くなったことに利用者が気づける方法を考える
- コーディングエージェントを使っていない人が入りにくい
  - 緩和策: 前提を最初に書いておく。このプロジェクトが、エージェントを使い始めるきっかけになるようにする（[ADR 0003](0003-v1-scope.md)）

## 代替案

- **公開している Markdown の URL を渡して読ませる**（v0.2.0 までの形）: 何も入れずに試せるので、v1 のテストで使った。テストが終わり、くり返し使ってもらう段階になったので、やめる
- **skill と MCP サーバーをまとめた plugin として配る**（この ADR のはじめの案）: Claude Code では入れるのも更新するのも簡単で、MCP サーバーで確かめ方を固められる。一方で、エージェントごとに入れ方の手順が要り、利用者の PC で動くコードと、保守するものが増えるので、MCP サーバーは入れず、スキルだけの plugin にする
- **`gh skill` だけで配る**: 手順は 1 つで済む。一方で、Claude デスクトップの Cowork には入れられず、`gh` を使っていない人にも合わない
- **人がタグを打ち、CI は打ち忘れを知らせるだけにする**（[#58](https://github.com/codeforjapan/code4security/issues/58) のはじめの案）: 試す前の手順が配られにくい。一方で、番号の書き間違いや、古い版を配り続けることが残る
- **CLI を作り、決まった手順で設定する**: 結果は安定するが、プロジェクトごとの違いに対応する分岐を作り込む必要があり、期間内に終わらない（[ADR 0003](0003-v1-scope.md)）
- **設定をすべて参照させる**（reusable workflow・lefthook の remotes）: 更新が全員に届く。一方で、このリポジトリへの依存と、改ざんされたときの影響が大きくなる。短い設定ではオーナーが中身を読まなくなる

## 今後の方向性

- `agent/` に置く Markdown の分け方（観点ごとに 1 つか、まとめて 1 つか）は、点検表の項目の整理（[#21](https://github.com/codeforjapan/code4security/issues/21)）とあわせて決める
- [ADR 0005](0005-schema-v2-and-project-state.md)〜[ADR 0009](0009-cyberriskscape.md) にある plugin・MCP サーバーの記述（`plugin/templates/`、手元のルートを MCP サーバーにすることなど）を、この決定に合わせて直す
- v1 のあとに、MCP サーバーを作るかを考える。見直すきっかけ: スキルの中身が固まったとき、エージェントによって結果のぶれが大きく、確かめ方を固める必要が出たとき
- 写した設定の更新を届ける方法（「今の推奨との差分を確かめる」手順など）を検討する

## 参考

- [Agent Skills の仕様](https://agentskills.io/specification)
- [`gh skill install` の説明](https://cli.github.com/manual/gh_skill_install)
- [Claude Code: marketplace の作り方](https://code.claude.com/docs/en/plugin-marketplaces)
- [Claude: claude.ai とデスクトップで plugin を足す](https://claude.com/docs/plugins/overview)
- [Codex: plugin の作り方](https://developers.openai.com/codex/plugins/build)
- [GitHub Copilot CLI: plugin の仕様](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference)
- [ADR 0001: 実装の言語](0001-implementation-language.md)
- [ADR 0003: v1 の範囲](0003-v1-scope.md)
- [ADR 0005: スキーマ v2 と、利用者側に残すファイル](0005-schema-v2-and-project-state.md)
- [ADR 0007: checker の起動ルート](0007-checker-entry-points.md)
- [ADR 0008: このリポジトリの防御](0008-repo-defense.md)
