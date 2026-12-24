# No.8 `dependency-cooldown`：乗っ取られた版のライブラリを取り込まない

フェーズ 2 で、この項目を照らし合わせるときに読む。

## 何を守るか

- 守るもの：開発者の PC と CI の中の秘密の値（キー、トークン）、そこからビルドされるアプリ
- 脅威：人気のライブラリの作者のアカウントが乗っ取られ、悪意あるコードを含む版が公開される。公開直後の版を入れると、インストールしただけでキーなどを盗まれる。2025 年には、盗んだ認証情報でほかのパッケージにも次々に広がるワームが出た
- 起きたときの影響：開発者や CI の秘密の値の流出、改ざんされたアプリの配布

フェーズ 1 の脅威に「開発環境や CI からの秘密の値の流出」に当たるものがあれば結びつける。なければ「フェーズ 1 で挙がらなかった脅威への共通の対策」とする。

## 前提

条件 `deps`（外部のパッケージを使っている）のときだけ。当てはまらなければ `not_applicable`。

## 済みの条件

次の両方を満たせば `done`。片方なら `partial`。

1. lockfile をコミットしている（入る版が固定され、知らないうちに新しい版が入らない）
2. 公開されたばかりの版を、数日待ってから入れる設定がある

悪意ある版の多くは、数時間から数日で見つかって取り下げられる。2 は、その間に入れないための設定。

## 確かめ方

1. lockfile がコミットされているかを見る
   ```sh
   git ls-files | grep -E '(^|/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|uv\.lock|poetry\.lock|Pipfile\.lock|Gemfile\.lock|composer\.lock|go\.sum|Cargo\.lock)$'
   ```
   依存の定義ファイル（`package.json` など）ごとに、対応する lockfile があるかを見る
2. 待つ設定があるかを見る
   ```sh
   grep -nE 'cooldown|minimumReleaseAge|minimum-release-age|min-release-age' \
     .github/dependabot.yml .github/dependabot.yaml renovate.json .renovaterc* .github/renovate.json* \
     pnpm-workspace.yaml .npmrc 2>/dev/null
   ```
3. 2 で何もなくても、次のときは待っている
   - Dependabot の version updates（`.github/dependabot.yml`）を使っている。Dependabot は、何も設定しなくても、版を上げる PR を公開から 3 日たつまで出さない（脆弱性を直す PR は待たずに出る）
   - pnpm v11 以降を使っている（`package.json` の `packageManager` や、`pnpm-lock.yaml` の版で見る）。何も設定しなくても 1 日待つ
4. 手元で直接 `npm install <パッケージ>` や `npx` を打つと、3 の待ちは効かない。オーナーに「新しいパッケージを入れるとき、どうやって入れていますか？」と聞く

## 判定

| 状況 | status |
|---|---|
| 1 を満たし、2 か 3 で待つ設定がある | `done` |
| 1 だけ満たす | `partial` |
| 2 か 3 だけ満たし、lockfile がない | `partial` |
| どちらもない | `todo` |

## 満たす方法の例（フェーズ 3）

| 方法 | 防げること | 当てはまるとき |
|---|---|---|
| lockfile をコミットし、CI では `npm ci` のように lockfile を書き換えないコマンドで入れる | 知らないうちに新しい版が入る | すべて |
| `.github/dependabot.yml` の `cooldown` で、待つ日数を決める | 公開直後の版を PR で取り込む | Dependabot を使っているとき |
| npm なら `.npmrc` に `min-release-age=3`、pnpm なら `pnpm-workspace.yaml` に `minimumReleaseAge`（単位は分）を書く | 手元で直接入れるときの公開直後の版 | npm・pnpm |
| Renovate の `minimumReleaseAge` を設定する | 公開直後の版を PR で取り込む | Renovate を使っているとき |
| 足す前に、名前の綴りと公式のリポジトリを確かめる（`npm view <パッケージ名> repository.url`） | 似せた名前の偽物や、AI が勧めた実在しない名前のパッケージ | すべて |

## シビックテックで気をつけること

- 生成 AI に勧められたパッケージを、そのまま入れることが増えている。AI は、実在しない名前を勧めることがあり、その名前を後から誰かが登録していることがある
- ハッカソンなどで急いで足したパッケージが、使われないまま残りやすい。使っていないものを外すと、乗っ取られる入口が減る
