# ロードマップ

v1 の範囲は [ADR 0003](adr/0003-v1-scope.md)、配り方は [ADR 0004](adr/0004-repo-role-and-distribution.md) を見てください。作業の状況は、[イシュー](https://github.com/codeforjapan/code4security/issues)が正です。ここには、大きな流れだけを書きます。

## 今できること

v1 のテストを終え、2026-12-23 に、インストールして使う形の `v0.3.0` を出しました。

- 点検のスキル: 守るものと脅威の整理、基本の 21 項目との照らし合わせ、優先順位と担当の決定、再点検での引き継ぎ
- 配り方: Claude Code・Claude デスクトップ・Codex・Cursor・GitHub Copilot などへのインストールと、リリースの自動化
- 点検表のページと、毎週の横断チェック（試験運用中）の取り込み

## v1 で欠かせないもの

[#13](https://github.com/codeforjapan/code4security/issues/13) で決めたものです。

- Claude Code で、点検から、設定して確かめるまでを最後まで通せること
- 必ず入れる対策（MUST）の Markdown（[#21](https://github.com/codeforjapan/code4security/issues/21)）と、その確かめ方
- 導入手順書（[点検から対策までの進め方](checkup-session.md)）。コーディングエージェントが要ることを最初に書く
- 配るものの守り。`main` への変更にコアメンバーのレビューを必須にし、タグを保護する。タグの保護は済み、レビューの必須化はまだ（[#14](https://github.com/codeforjapan/code4security/issues/14)）

## 残っていること

**決めること**

- 設定のひな形を持つか（[#33](https://github.com/codeforjapan/code4security/issues/33)）
- checker を v1 で配るか（[#38](https://github.com/codeforjapan/code4security/issues/38)）と、action の形（[#12](https://github.com/codeforjapan/code4security/issues/12)）
- v1 の成功を何で測るか（[#4](https://github.com/codeforjapan/code4security/issues/4)）
- 点検の結果を、どこに、誰まで共有してよいか（[#51](https://github.com/codeforjapan/code4security/issues/51)）
- 点検から作る PR とイシューに入れるクレジット（[#47](https://github.com/codeforjapan/code4security/issues/47)）

**作ること・直すこと**

- このリポジトリの守りの残り（[#14](https://github.com/codeforjapan/code4security/issues/14)）
- 項目ごとの Markdown を仕上げ、`guide/` の項目データ（スキーマ v2。[ADR 0005](adr/0005-schema-v2-and-project-state.md)・[ADR 0006](adr/0006-schema-definition.md)）とどうつなぐかを決める（[#39](https://github.com/codeforjapan/code4security/issues/39)）
- 項目ごとの Markdown に、使えるツールの公式ドキュメントとセットアップガイドへのリンクを足す（[ADR 0004](adr/0004-repo-role-and-distribution.md)。今は入っていない）
- GitHub 以外の項目（Slack・Google Workspace・Notion・独自ドメインなど）。CfJ のメンバーが担当する（イシューはまだない）
- 項目データの `detect`・`ask` と、`threats.yml` の最初の版（イシューはまだない）
- このリポジトリを、このスキルで点検する（[ADR 0008](adr/0008-repo-defense.md)）
- 答えられない質問に、確かめ方を案内する（[#50](https://github.com/codeforjapan/code4security/issues/50)）
- 点検表のページを、このリポジトリから公開する（[#27](https://github.com/codeforjapan/code4security/issues/27)）
- CONTRIBUTING の残りと、行動規範（[#15](https://github.com/codeforjapan/code4security/issues/15)）
- CyberRiskScape の作者への相談と、脅威モデルの形の確認（[#10](https://github.com/codeforjapan/code4security/issues/10)・[#16](https://github.com/codeforjapan/code4security/issues/16)）

v1 は 12/19 の公開を目指していましたが、`v1.0.0` はまだ出していません。上のうちどこまでを入れ、いつ出すかは、これから決めます。

## v1 のあと

- 見つかったものを仕分けて直していく運用（トリアージ）。v1 の次に優先する
- checker の TypeScript への移行（[ADR 0001](adr/0001-implementation-language.md)）
- MCP サーバーを作るか（[ADR 0004](adr/0004-repo-role-and-distribution.md)・[ADR 0007](adr/0007-checker-entry-points.md)）と、診断エンジン（AI によるペネトレーションテスト）を扱うか
- 点検表のページの作り直し
- 他人の OSS を見て回る取り組みと、修正への報酬（方針を作ってから）

## 進め方の決まり

- 決めたことは ADR に残す（書き方は [AGENTS.md](../AGENTS.md)）。Slack で決まった結論も、リポジトリに戻す
- 推奨を変える PR（ツールの差し替え・優先度の変更）と、守るべきパス（[ADR 0008](adr/0008-repo-defense.md)）の変更は、コアメンバーがレビューする。自動ではマージしない。リンクの修正や版の更新などの機械的な変更は、守るべきパスの外なら、確認が通ればマージしてよい
- 項目の `evidence.checked` が古くなったものは、定期的に Issue にする
