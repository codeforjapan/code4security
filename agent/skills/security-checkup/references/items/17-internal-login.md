# No.17 `internal-login`：組織内向けのシステムや管理画面にも、ログインを必須にする

フェーズ 2 で、この項目を照らし合わせるときに読む。

## 何を守るか

- 守るもの：管理画面や組織内向けの画面から見られるデータと、そこからできる操作（データの書き換え、公開、削除）
- 脅威：「URL を知っている人しか来ない」「リンクをどこにも載せていない」と考えて、ログインなしで置いている。URL は、転送、ブラウザの履歴、検索エンジン、推測（`/admin` など）で他人に知られる
- 起きたときの影響：個人情報の閲覧、データの書き換えや削除、利用者向けの画面の改ざん

フェーズ 1 の脅威に「内部の画面やデータへの不正なアクセス」に当たるものがあれば結びつける。`pii`・`sensitive` なら優先順位を上げる。

## 前提

条件 `admin`（組織内向けの画面や管理画面がある）のときだけ。当てはまらなければ `not_applicable`。CMS の管理画面、プレビュー用の環境、データの確認用の画面も含む。

## 済みの条件

すべての組織内向けの画面に、ログインが要ることを、オーナーが確かめた。

- 「URL が分かりにくいから大丈夫」は満たさない
- 画面でボタンや項目を隠すだけでなく、サーバー側（API）でもログインと権限を確かめている
- 1 つのパスワードをメンバーで共有する形（Basic 認証など）は、人ごとのログインでないので `partial` にする。抜けた人も入れ、誰が操作したか分からないため

## 確かめ方

1. 組織内向けの画面のルートを探す
   ```sh
   grep -rnE "['\"/](admin|dashboard|manage|internal|staff|console|cms)['\"/]" \
     --include='*.ts' --include='*.tsx' --include='*.js' --include='*.jsx' --include='*.py' --include='*.rb' --include='*.php' \
     --exclude-dir={node_modules,.next,dist,build,.git,.venv} . | head -50
   find . -type d \( -name admin -o -name dashboard -o -name manage \) -not -path './node_modules/*' -not -path './.git/*'
   ```
2. ログインの処理がどこにかかっているかを探す
   ```sh
   ls middleware.* src/middleware.* 2>/dev/null
   grep -rnlE 'getServerSession|auth\(\)|currentUser|requireAuth|login_required|authenticate_user!|before_action|@login_required|isAuthenticated|basicAuth|WWW-Authenticate' \
     --exclude-dir={node_modules,.next,dist,build,.git,.venv} . | head -30
   ```
3. 1 で見つけた画面ごとに、2 の処理がかかっているかをコードで追い、表にしてオーナーに見せる。画面だけでなく、その画面が呼ぶ API のルートも並べる
4. オーナーに聞く：「この表のほかに、組織内向けの画面や、プレビュー用の環境はありますか？ ホスティング側（Vercel の Deployment Protection、Cloudflare Access など）でログインをかけているものはありますか？」

ホスティング側でかけているログインは、リポジトリには出てこない。設定がないことを、ログインがないことと読まない。

## 判定

| 状況 | status |
|---|---|
| すべての組織内向けの画面と API に、人ごとのログインがかかっているとオーナーが確かめた | `done` |
| 共有のパスワードだけでかけている、または一部の画面や API だけ | `partial` |
| ログインのない組織内向けの画面がある | `todo`。`pii`・`sensitive` なら優先順位を上げる |
| 画面の一覧をオーナーが確かめられない | `unverified` |

## 満たす方法の例（フェーズ 3）

| 方法 | 防げること | 当てはまるとき |
|---|---|---|
| 実績のある認証サービスやライブラリ（Firebase Authentication、Supabase Auth、Auth.js など）でログインを付ける | URL を知った人に入られる | すべて |
| ログインを、画面でなく、ミドルウェアやサーバー側でまとめてかける | 画面だけ隠して API が開いている | すべて |
| ホスティングのアクセス制御（Vercel の Deployment Protection、Cloudflare Access など）で、組織のアカウントだけを通す | 同上。コードを変えずに付けられる | ホスティングが対応しているとき |
| プレビュー用の環境にも、本番と同じ扱いでログインをかける | プレビューの URL から本番に近いデータを見られる | プレビュー用の環境があるとき |

## シビックテックで気をつけること

- 試作のときに「あとでログインを付ける」と置いた管理画面が、そのまま本番に残りやすい
- 自治体や団体の職員が使う画面を、アカウントを配る手間を避けて、共有のパスワードやログインなしで済ませていることがある。職員が異動しても使える形（組織のアカウントでのログインなど）を一緒に考える
- 組織内向けの画面は、作った人が抜けると、存在自体が忘れられる。画面の一覧を残しておく
