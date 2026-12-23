# No.12 `artifact-secrets`：配布物にパスワードやキーが残っていないか調べる

フェーズ 2 で、この項目を照らし合わせるときに読む。

## 何を守るか

- 守るもの：外部サービスのアカウントと、その先にあるデータやお金などのあらゆる資産（No.1 と同じ）
- 脅威：コードには書いていなくても、ビルドの途中でキーが配布物に入る。たとえば、`.env` がパッケージに同梱される、ブラウザ向けの環境変数（`NEXT_PUBLIC_`・`VITE_` など）に秘密のキーを入れて、ページの JavaScript に埋め込まれる、ビルドのログや成果物にキーが残る
- 起きたときの影響：配布物を手に入れた人や、ページを開いた人が、誰でもキーを使える。Supabase の secret キー（旧 service_role キー）なら、データベースを全件読み書きされる

No.1 がリポジトリの中を見るのに対し、この項目はリポジトリの外に出ていくもの（パッケージ、Releases、デプロイしたサイト）を見る。フェーズ 1 で No.1 と結びつけた脅威があれば、この項目とも結びつける。

## 前提

条件 `publish`（パッケージや配布物を公開している）か `deploy`（ホスティングやクラウドにデプロイしている）に当てはまるとき。どちらにも当てはまらなければ `not_applicable`。

## 済みの条件

次のすべてを満たせば `done`。

1. 公開済みの配布物を調べてキーが見つからない、または、CI で配布物を調べる手順がある
2. ブラウザに届く環境変数の名前に、秘密の値を思わせるもの（`KEY`・`SECRET`・`TOKEN` など）がない。あっても、ブラウザに出してよい値だとオーナーが確かめた

`deploy` だけで `publish` でなければ、1 はデプロイの成果物に `.env` などが入らないこと（No.1 の 1 と、`.dockerignore`・`.vercelignore` などの除外の設定）で見る。

## 確かめ方

1. ブラウザに届く環境変数を探す（値は読まない。名前だけを見る）
   ```sh
   grep -rnoE '(NEXT_PUBLIC|VITE|EXPO_PUBLIC|PUBLIC|REACT_APP|NUXT_PUBLIC)_[A-Z0-9_]*(SECRET|TOKEN|PRIVATE|KEY|PASSWORD|SERVICE_ROLE)[A-Z0-9_]*' \
     --exclude-dir={node_modules,.next,dist,build,.git} . | sort -u
   ```
   Firebase の `apiKey` や Supabase の publishable キー（旧 anon キー）のように、ブラウザに出してよいキーも見つかる。見つかったものごとに、ブラウザに出してよい値かをオーナーに聞く
2. CI で配布物を調べる手順があるかを見る
   ```sh
   grep -rnE 'gitleaks|trufflehog|secret' .github/workflows | grep -iE 'release|publish|deploy|dist|build'
   ```
3. `publish` なら、公開済みの配布物を取得して調べる。外にアクセスし、手元にファイルを置くので、動かす前に次の文面でオーナーに承認をもらう
   > 「公開している配布物（npm のパッケージなど）をダウンロードし、中にキーやパスワードが残っていないかを Gitleaks で調べます。調べ終わったら消します。動かしてよいですか？」
   ```sh
   d=$(mktemp -d)
   # npm
   (cd "$d" && npm pack --ignore-scripts <パッケージ名>@latest && tar -xzf *.tgz)
   # GitHub Releases
   gh release download -R <o>/<r> -D "$d"
   gitleaks dir "$d" --redact --no-banner
   rm -rf "$d"
   ```
   PyPI のパッケージは、`pip download` を使わない（ソース配布物だと、ダウンロードのときにコードが動くことがある）。`https://pypi.org/pypi/<パッケージ名>/json` の `urls` にあるファイルを `curl` で取得してから調べる
4. 公開物に入れるファイルの設定を見る
   ```sh
   cat .npmignore 2>/dev/null; jq .files package.json 2>/dev/null; cat .dockerignore .vercelignore 2>/dev/null
   ```

## 判定

| 状況 | status |
|---|---|
| 1 で秘密の値の名前がなく（あってもブラウザに出してよい値）、3 で見つからないか 2 の手順がある | `done` |
| 1 は問題ないが、3 を動かせず、2 もない | `partial`。`to_confirm` に配布物の検査を書く |
| 1 で秘密のキーをブラウザに出している | `todo`。No.1 の「見つかったとき」と同じ順番で、すぐにオーナーへ伝える |
| 3 でまだ使えるキーが見つかった | `todo`。同上 |

## 見つかったとき

No.1 の「見つかったとき」と同じく、まずそのキーを無効にして作り直す。ブラウザに出していたキーは、すでに誰かに読まれた前提で扱う。そのうえで、キーを使う処理をサーバー側に移す。

## 満たす方法の例（フェーズ 3）

| 方法 | 防げること | 当てはまるとき |
|---|---|---|
| 秘密のキーを使う処理を、サーバー側（API のルート、サーバーレスの関数）に移し、ブラウザ向けの環境変数に入れない | ページを開いた人にキーを読まれる | `deploy`。画面がある |
| `package.json` の `files` で、公開に入れるファイルを指定する（除くのでなく、入れるものを決める） | `.env` などの同梱 | `publish`（npm） |
| CI で、公開の前に配布物を Gitleaks で調べ、見つかれば止める | 配布物への混入 | `publish`・`actions` |
| `.dockerignore` に `.env` や `.git` を入れる | コンテナのイメージへの混入 | `container` |

## シビックテックで気をつけること

- Supabase や Firebase を使う試作では、動かすために強いキーをブラウザ向けの環境変数に入れてしまうことがある。試作のまま公開すると、そのまま残る
- 配布物は一度公開すると、取り下げても誰かの手元に残る。公開の手順を知っている人が抜けると、何が公開されているか分からなくなる
