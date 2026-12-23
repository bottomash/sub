# sub

基于 [subconverter](https://github.com/tindy2013/subconverter) 的个人代理订阅配置与规则仓库。`sparkle/policy.yml` 是 Sparkle/Mihomo 配置与客户端策略的单一配置源，`sparkle/rename.js` 维护节点重命名，`rule/*.txt` 是独立规则集；本地通过生成脚本根据这些源文件生成 Sparkle 合并覆写脚本、Surge 托管配置和 subconverter 偏好配置，仓库另提供手动触发的 Docker 镜像发布工作流。

项目来源：[tindy2013/subconverter](https://github.com/tindy2013/subconverter)

## 目录结构

```text
├── .githooks/
│   └── pre-commit            # 本地提交前自动生成客户端配置（Win / Ubuntu 通用）
├── .github/workflows/
│   └── docker.yml            # 构建并发布 Docker 镜像
├── sparkle/
│   ├── policy.yml            # Sparkle/Mihomo 主配置与单一策略源
│   ├── rename.js             # 配置源：节点重命名函数
│   └── sparkle-override.js   # [生成] Sparkle 合并覆写脚本（重命名 + 策略配置）
├── surge/
│   └── policy.conf           # [生成] Surge 托管配置
├── rule/                     # 独立维护的 classical 规则集
│   ├── agi.txt               # AI 服务规则
│   ├── apple.txt             # Apple 服务规则
│   ├── direct.txt            # 直连规则
│   ├── onedrive.txt          # OneDrive / SharePoint 规则
│   ├── proxy.txt             # 代理规则
│   └── ssh.txt               # SSH 进程、端口和地址规则
├── script/
│   ├── build-configs.mjs        # 配置生成与校验脚本
│   ├── package.json             # Node.js 依赖声明
│   └── package-lock.json
├── pref.yml                  # [生成] subconverter 偏好配置
├── emoji.toml                # subconverter 节点 emoji 映射
└── Dockerfile                # 基于上游 subconverter 的配置镜像
```

`[生成]` 文件由 `script/build-configs.mjs` 生成，请修改源文件后重新生成，不要手动编辑生成产物。

## 工作原理

1. 在 `sparkle/policy.yml` 中直接维护 Sparkle/Mihomo 的基础配置、`tag` 节点提供者、策略组、规则提供者和规则顺序。`AGI` 只通过 `use: [tag]` 使用 TAG profile 的节点。
2. 在 `sparkle/rename.js` 中维护节点重命名：`main(config)` 是 Sparkle 脚本覆盖的入口，Sparkle 执行 `main(config)` 并用返回值替换配置；`renameNode` 中的 `replace` 规则由生成脚本解析后写入 subconverter 偏好配置，脚本本身不会被生成脚本执行。YAML 覆盖的 `deepMerge` 会整体替换 `proxy-groups`/`rule-providers`/`rules` 这类数组，所以脚本不删这些字段，两个覆盖的先后顺序不影响结果。
3. 运行 `script/build-configs.mjs`，生成：
   - `sparkle/sparkle-override.js`：将 `sparkle/rename.js` 与 `sparkle/policy.yml` 合并为单个 Sparkle JS 覆写脚本。
   - `surge/policy.conf`：将共享策略组、规则提供者和规则转换为 Surge 格式的托管配置。`use` 的节点来源在 Surge 中转换为 `include-all-proxies`；名称为 `Global`（不区分大小写）的策略组不会写入 Surge 产物，并额外加入 `DOMAIN-SUFFIX,ad.12306.cn,REJECT`。
   - `pref.yml`：subconverter 的偏好配置，包含重命名规则、规则集映射、自定义策略组、`/clash` 别名以及关闭缓存的设置。
4. `rule/*.txt` 独立维护，每行是一条 classical 规则；Sparkle、Surge 和 subconverter 可通过规则提供者或生成后的 URL 共用这些规则。

### 策略组

| 策略组 | 类型 | 实际行为 |
| --- | --- | --- |
| `AGI` | fallback | 只使用 `tag` provider（Sparkle 的 TAG profile）的全部节点；Surge/subconverter 使用当前配置的全部节点 |
| `Auto` | fallback | 优先使用 `PROXY`，再从日本、香港、新加坡、韩国、土耳其节点中自动选择 |
| `PROXY` | select | 手动选择日本、香港、新加坡、韩国、土耳其节点，排除台湾及特定节点 |
| `OneDrive` | select | 在 `DIRECT` 和 `Auto` 之间选择，用于 OneDrive 分流 |
| `GLOBAL` | select | 在 `DIRECT` 和 `Auto` 之间选择；保留在 Clash/Sparkle 和 subconverter 配置中，Surge 产物按生成规则跳过 |

共享策略的规则顺序为：AI → SSH → OneDrive → 直连规则 → 代理规则 → 局域网/中国大陆直连 → 其余流量使用 `Auto`。SSH 分流复用 `AGI` 策略组。

## 本地生成与校验

```bash
cd script
npm ci
node build-configs.mjs          # 本地生成 Sparkle 合并覆写、Surge 和 subconverter 三个产物
node build-configs.mjs --check  # 校验产物是否与源文件一致
```

本地建议使用 Node.js 22。在 `script` 目录执行 `npm ci` 时会自动启用 `.githooks/pre-commit` 钩子（也可手动执行 `git config core.hooksPath .githooks`）；之后在 Windows 或 Ubuntu 上每次 `git commit` 只要涉及源文件或生成产物，钩子都会自动重新生成并把最新产物一起加入本次提交。项目没有 `npm run build` 或 `npm run check`，也可手动运行上述命令生成或校验（`--check` 退出码 0 表示一致）。

## 使用方式

### Docker（subconverter）

`Dockerfile` 基于 `metacubex/subconverter:latest`，将整个仓库复制到上游镜像约定的 `/base/` 目录，不包含独立的转换服务实现。

```bash
docker build -t bottomash/subconverter .
docker run -d --name subconverter -p 25500:25500 bottomash/subconverter
```

启动后可通过 subconverter 接口转换订阅：

```text
http://localhost:25500/sub?target=clash&url=<机场订阅地址>&new_name=true
```

镜像发布地址为 Docker Hub 的 `bottomash/subconverter`。GitHub Actions 需要仓库 Secrets 中的 `DOCKER_USERNAME` 和 `DOCKER_PASSWORD` 才能登录并推送镜像；当前 Docker 工作流已暂停自动触发，仅支持手动运行。

### Sparkle / Mihomo

直接使用合并后的 Sparkle JS 覆写脚本（同时包含节点重命名与策略配置）：

```text
https://raw.zhai.dev/bottomash/sub/latest/sparkle/sparkle-override.js
```

或单独使用以下配置源：

```text
https://raw.zhai.dev/bottomash/sub/latest/sparkle/policy.yml
```

`AGI` 策略组通过 `use: [tag]` 只使用 TAG profile 的节点，SSH 分流直接复用 `AGI`。`tag` provider 是 `type: file`，通过绝对路径读取 Sparkle 的 TAG profile（`C:\Users\haoran\AppData\Roaming\sparkle\profiles\1a2035bc54f.yaml`，即 TAGMeta 订阅）；订阅重新导入后文件名会变化，需要同步修改这里的路径。

mihomo 默认只允许 provider 读取工作目录（Sparkle 为 `%APPDATA%\sparkle\work`），直接指向 `profiles/xxx.yaml` 会在配置检查阶段失败并报错：

```text
Profile Check Failed:
parse proxy provider tag error: path is not subpath of home directory or SAFE_PATHS: ...
```

在 Sparkle 的 设置 → 内核 → 环境变量 → 可信路径 中添加该目录并保存（Sparkle 会自动重启内核）：

```text
C:\Users\haoran\AppData\Roaming\sparkle\profiles
```

该项对应 `%APPDATA%\sparkle\config.yaml` 的 `safePaths`。Sparkle 启动内核时只把 `safePaths` 拼接成 `SAFE_PATHS` 写入内核环境，所以用 `setx SAFE_PATHS` 设置系统环境变量对内核无效。这样订阅更新后 provider 直接读取最新 profile，无需额外复制。

`pref.yml` 是 subconverter 的配置文件，不是 Clash 客户端直接导入的配置；使用本仓库构建的 Docker 镜像时，它会随仓库文件一起放入 `/base/`。

### Surge

将以下地址作为 Surge 托管配置：

```text
https://raw.zhai.dev/bottomash/sub/latest/surge/policy.conf
```

## 自动化

- 客户端配置（`sparkle/sparkle-override.js`、`surge/policy.conf`、`pref.yml`）已改为本地通过 `.githooks/pre-commit` 在提交前自动生成并加入提交，不再通过 GitHub Actions 自动生成。
- `docker.yml`：当前仅支持 `workflow_dispatch` 手动触发，运行后构建并推送 `bottomash/subconverter` Docker Hub 镜像。

## 规则集说明

- `rule/agi.txt`：AI 服务及相关进程、域名规则，例如 ChatGPT、Gemini、Claude、Perplexity、OpenAI 等。
- `rule/apple.txt`：Apple 与 iCloud 相关进程、域名规则。
- `rule/proxy.txt`：常用境外服务和平台规则，例如 Google、GitHub、Telegram、YouTube、Steam 社区等。
- `rule/direct.txt`：国内站点、学术资源和部分本地服务规则，例如 IEEE、CNKI、ScienceDirect、Steam 商店等。
- `rule/onedrive.txt`：OneDrive、SharePoint 及 Microsoft 个人内容规则。
- `rule/ssh.txt`：SSH 进程、端口和指定目标地址规则。

## 许可证与致谢

本项目基于 [subconverter](https://github.com/tindy2013/subconverter) 的配置模板衍生，中文文档见 [README-cn](https://github.com/tindy2013/subconverter/blob/master/README-cn.md)。
