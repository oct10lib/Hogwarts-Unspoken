# Eric 生日贺卡收件箱

仅收集玩家明确提交的 Eric 12月22日生日贺卡正文、登记名字和服务器接收时间。
不收集头像、其他信件、愿望、学院、年级、完整存档或原始 IP。请求限流临时使用加盐 IP 哈希，约20分钟失效，在后续请求时清理。
用户已指定在游戏外提前告知玩家，因此不在贺卡弹窗中重复公告。

## 当前开通要求

现有连接能识别账户，但 D1 请求返回缺少 `d1.read` 权限的错误；反复点击连接继续不能解决。
需要 D1 Read/Write 和现有 hogwarts-unspoken Worker 的编辑/secret 设置权限。
不在聊天里发送 API token 或管理口令。

1. Cloudflare → Storage & databases → D1 → Create database，名称 `hogwarts-birthday-cards`。
2. Worker 在首次提交或登录时自动建立表结构；也可在数据库 Console 执行 `cloudflare/migrations/0001_cards.sql`。
3. 复制数据库 ID（不是密钥），运行 `node scripts/configure-card-inbox.mjs 数据库ID`。该脚本只更新现有 wrangler.jsonc，不创建新网址或改变自动构建方式。
4. 测试通过后，提交以上真实数据库配置并走现有 main Workers Builds 自动部署。必须先发布带 fetch 处理程序的 Worker：旧纯静态 Worker 不能新增 Secret。后台未设置口令时接口保持关闭，游戏仍可游玩。
5. 新版本部署完成后，现有 Worker `hogwarts-unspoken` → Settings → Variables and Secrets，新增 **Secret** `ADMIN_PASSWORD`，使用唯一且至少20字符的随机口令。不要将口令放入 VITE_*、源码或仓库。保存并部署。
6. 访问原网址 `/admin/cards`，输入管理口令。支持分页查看、单张 TXT、全部 CSV（含 UTF-8 BOM、换行和防公式前缀）。

本地开发：使用隔离的 Wrangler 配置、模拟 D1 和本地 vars，不连接生产数据库。不要发布本地测试 ID 或口令。

## 行为

新贺卡点击“提交”先保存到原本本地存档，再尝试送达；失败提示可重试，不丢失玩家文字，不强迫重写。
旧的已提交贺卡不会自动上传。玩家重新打开原贺卡后可点击“发送贺卡”。已完成剧情不会倒退，也不会后台扫描旧存档。
只有后台状态接口确认启用后，才显示发送状态和补发按钮；GitHub Pages 和未开通后台时保持原来本地功能。
重复提交相同轮次/相同正文不会重复入库。网络故障不改变好感度、分支或剧情推进。

后台 API 读取和导出均要求 HttpOnly Secure SameSite 登录 Cookie，8小时失效。
口令不写入浏览器存储。无公共列表 API。登录及提交均有限流；正文最多4000字符，按纯文本显示。
后台设置 no-store、noindex 和禁止 iframe，CSV 不包含设备标识。
更换 ADMIN_PASSWORD 会使旧登录失效。此版本不提供远程删除或编辑贺卡。
