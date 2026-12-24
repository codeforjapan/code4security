# No.7 `sca`：使っているライブラリの既知の弱点を調べる

フェーズ 2 で、この項目を照らし合わせるときに読む。

## 何を守るか

- 守るもの：アプリと、それが扱うデータ。アプリの大部分は、外部のライブラリでできている
- 脅威：使っているライブラリに既知の脆弱性があるのに、誰にも知らされない。攻撃する側は、公開された脆弱性の情報をもとに、古いままのサイトを自動で探す
- 起きたときの影響：ライブラリの穴を通じて、データを読まれる、サーバーを乗っ取られる

フェーズ 1 の脅威に、外から攻撃を受けるものがあれば結びつける。なければ「フェーズ 1 で挙がらなかった脅威への共通の対策」とする。

## 前提

条件 `deps`（外部のパッケージを使っている）のときだけ。当てはまらなければ `not_applicable`。

## 済みの条件

次のどちらかが動いている。

- GitHub の Dependabot alerts が有効
- CI などで、OSV-Scanner などの SCA（使っているライブラリの既知の脆弱性を調べるツール）を定期的に動かしている

## 確かめ方

1. Dependabot alerts が有効かを見る
   ```sh
   gh api repos/<o>/<r>/vulnerability-alerts -i 2>&1 | head -1
   ```
   `204` なら有効。`404` は「無効」のことも「権限が足りない」こともあるので、2 で確かめる
2. alerts を読めるかを見る
   ```sh
   gh api 'repos/<o>/<r>/dependabot/alerts?per_page=1' --jq length
   ```
   数が返れば有効。`403` で「Dependabot alerts are disabled」と出れば無効
3. Dependabot security updates（直すための PR が自動で届く）の状態も見る。済みの条件にはしないが、根拠に書く
   ```sh
   gh api repos/<o>/<r>/automated-security-fixes --jq .enabled
   ```
4. 1〜2 で無効なら、workflow に SCA があるかを見る
   ```sh
   grep -rlE 'osv-scanner|google/osv-scanner-action|npm audit|pnpm audit|pip-audit|trivy|snyk' .github/workflows
   ```
   見つかれば、`gh run list --workflow <ファイル名> -L 1 --json conclusion,createdAt` で最後の実行を見る

## 判定

| 状況 | status |
|---|---|
| Dependabot alerts が有効 | `done` |
| CI の SCA があり、最後の実行が成功している | `done` |
| CI の SCA はあるが、動いていない・失敗している | `partial` |
| どちらもない | `todo` |
| 1・2 とも権限が足りず決められず、4 もない | `unverified`。オーナーに Settings → Code security の画面を見てもらう |

## 満たす方法の例（フェーズ 3）

| 方法 | 防げること | 当てはまるとき |
|---|---|---|
| Dependabot alerts と security updates を有効にする | 既知の脆弱性に気づかない。直す手間で後回しになる | GitHub のリポジトリ。非公開でも追加の料金はない |
| CI で OSV-Scanner を動かす（`osv-scanner scan source -r .`） | 同上 | GitHub 以外の場所。手元での確認 |
| セキュリティのチェックを 1 つの CI にまとめ、通らなければマージを止める | 脆弱性のある版を新しく入れる | `actions` |

## シビックテックで気をつけること

- 作ったあと更新されないプロジェクトでは、通知が届いても誰も見ず、溜まり続ける。誰が通知を受けて直すかを、No.14（脆弱性の一覧）と一緒に決める
- 通知は、リポジトリの管理者などに届く。抜けたメンバーにだけ届いていないかを確かめる
- 使っていないリポジトリは、アーカイブすると通知が止まり、本当に見るべきものが埋もれにくくなる
