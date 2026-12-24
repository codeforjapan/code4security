# No.9 `pinning`：使うライブラリやイメージの版を固定する

フェーズ 2 で、この項目を照らし合わせるときに読む。

## 何を守るか

- 守るもの：ビルドや CI で動くコードと、そこで使う秘密の値
- 脅威：タグ（`v4`・`latest` など）は、後から別の中身に付け替えられる。参照している action やコンテナのイメージが改ざんされると、次の実行から改ざんされたものが動く。2025 年の tj-actions/changed-files の改ざんでは、タグで参照していた多くのリポジトリで、秘密の値がログに流出した
- 起きたときの影響：CI の秘密の値の流出、改ざんされたアプリのビルドと配布

フェーズ 1 の脅威に「CI や配布物の改ざん」に当たるものがあれば結びつける。なければ「フェーズ 1 で挙がらなかった脅威への共通の対策」とする。

## 前提

条件 `deps`・`actions`・`container` のどれかに当てはまるとき。どれにも当てはまらなければ `not_applicable`。当てはまる条件の分だけを見る。

## 済みの条件

当てはまるものすべてで、版を固定している。一部だけなら `partial`。

| 条件 | 固定の形 |
|---|---|
| `deps` | lockfile をコミットしている |
| `actions` | 外部の action を、40 文字のコミットの SHA で参照している |
| `container` | `FROM` や `image:` が、`latest` でないタグか、digest（`@sha256:…`）で固定している |

## 確かめ方

1. `deps`：No.8 の確かめ方の 1 と同じ
2. `actions`：SHA で固定していない外部の action を探す
   ```sh
   grep -rhoE 'uses:\s*[^[:space:]#]+' .github/workflows .github/actions 2>/dev/null \
     | sed -E 's/uses:\s*//' | grep -vE '^\./|^docker://.*@sha256:' | grep -vE '@[0-9a-f]{40}$' | sort -u
   ```
   出てきたものが、固定していない action。自分のリポジトリの中の action（`./` で始まるもの）は除いている
3. `container`：イメージの指定を見る
   ```sh
   grep -rnE '^\s*FROM\s|^\s*image:' --include='Dockerfile*' --include='*.yml' --include='*.yaml' \
     --exclude-dir={node_modules,.git} .
   ```
   タグがない、`latest`、または `node:20` のように大きな版だけのものは、固定していないとみなす。`node:20.18.1-alpine` のように細かい版まで書いていれば、タグでの固定として扱う。digest まであれば、もっとも確か
4. Settings → Actions → General の「Require actions to be pinned to a full-length commit SHA」が有効なら、根拠に書く（オーナーに画面を見てもらう）

## 判定

| 状況 | status |
|---|---|
| 当てはまるものすべてで固定している | `done` |
| 一部だけ固定している | `partial`。固定していないものを `evidence` に書く |
| どれも固定していない | `todo` |

## 満たす方法の例（フェーズ 3）

| 方法 | 防げること | 当てはまるとき |
|---|---|---|
| `pinact run` で、workflow の action をまとめて SHA に書き換える | action のタグの付け替え | `actions` |
| `.github/dependabot.yml` に `package-ecosystem: github-actions` と `docker` を書く | 固定したまま古くなる。SHA で固定した action には Dependabot alerts が出ないので、新しい版は PR で受け取る | `actions`・`container` |
| Settings → Actions → General で「Require actions to be pinned to a full-length commit SHA」を有効にする | SHA で固定していない action が新しく入る | `actions` |
| `FROM` に digest を付ける | イメージのタグの付け替え | `container` |

## シビックテックで気をつけること

- 固定すると、更新の PR が定期的に届く。誰がその PR を見てマージするかを決めておかないと、固定したまま古くなり、No.7 の既知の脆弱性が残る
- workflow は、ほかのプロジェクトからコピーして使うことが多い。コピー元がタグで参照していれば、そのまま入る
