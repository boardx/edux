# Education X · 离线客户端

下载正式包后请先完整解压。文件名含 preview 的是开发预览包，部分自学场景还未加入。课程学习与本机 AI 都可在断网状态下使用，首次安装 Ollama 或获取缺失权重需要另行准备。

## 开始学习

- **macOS 13+，Apple 芯片**。打开「Education X.app」。包含 Node.js 和许可证，使用独立 WebKit 窗口。退出用 ⌘Q。当前版本使用本地临时签名，尚未通过 Apple 分发签名和公证。如系统拦截，请使用下列便携版。
- **便携版**。需要 [Node.js 22 或更高版本](https://nodejs.org/)。Windows 双击「Start.cmd」，macOS 双击「Start.command」，Linux 在解压目录运行下方命令。也可在任意平台用同一命令。请保留终端窗口，按 Ctrl+C 结束。

    node offline/launch.mjs

便携版自动打开默认浏览器。若没有自动打开，请访问 [本机课程库](http://127.0.0.1:24186)。启动程序须先成功监听端口。请勿在已有其他程序占用端口时直接访问。

进度保存在当前应用或浏览器配置内，删除网站数据或更换浏览器、端口、用户、应用类型均可能导致进度不可见。换设备前请使用「我的学习」导出自学记录，另存实验记录和作品。多人共用电脑时请使用不同系统账户。同步课堂、咨询提交和云端服务不在本地提供。

## 可选本地 AI

1. 安装并启动 [Ollama](https://ollama.com/download)。服务默认读取 127.0.0.1 的 11434 端口。若已准备模型，直接打开自学中的「本地 AI 导师」即可。没有可用模型时，仍可查看教材、练习和本地编排教学计划。
2. 如需新模型，在解压目录双击「Install Models.command」（macOS）或「Install Models.cmd」（Windows）。Linux 用下方命令。选择单个编号，查看来源、条款和空间需求，输入 y 才会触发 Ollama 下载。直接按回车取消。下载前请确认机构允许使用该模型。

    node offline/install.mjs

3. 重新打开「本地 AI 导师」。选择已安装的模型提问。AI 实验室与教学计划默认使用列表中首个可用模型。程序不同时加载八个模型，不会自动下载或切换至云端。运行时离线或推理失败时，界面提示不可用。模型的回答可能编造数字、许可条件或遗漏证据，请逐项回到案例核实。

| Ollama 官方模型页 | 参考下载大小 | 使用条款 |
| --- | ---: | --- |
| [Qwen3.5 2B](https://ollama.com/library/qwen3.5:2b) | 3.1 GB | [Apache 2.0](https://huggingface.co/Qwen/Qwen3.5-2B) |
| [Qwen3.5 4B](https://ollama.com/library/qwen3.5:4b) | 4.0 GB | [Apache 2.0](https://huggingface.co/Qwen/Qwen3.5-4B) |
| [Qwen2.5 1.5B](https://ollama.com/library/qwen2.5:1.5b) | 986 MB | Apache 2.0 |
| [Gemma 3 1B](https://ollama.com/library/gemma3:1b) | 806 MB | Gemma Terms of Use |
| [Llama 3.2 3B](https://ollama.com/library/llama3.2:3b) | 2.0 GB | Llama 3.2 Community License |
| [Phi 3.5 Mini 3.8B](https://ollama.com/library/phi3.5:3.8b) | 2.2 GB | MIT |
| [SmolLM2 1.7B](https://ollama.com/library/smollm2:1.7b) | 1.8 GB | Apache 2.0 |
| [Granite 3.3 2B](https://ollama.com/library/granite3.3:2b) | 1.5 GB | Apache 2.0 |

大小随平台、量化和标签版本而变化。点击模型名查看当前版本、完整条款和下载信息。包内没有模型权重。客户端沿用 WorkspaceX 的轻量客户端思路，复用本机 Ollama 中兼容的语言模型。这里列出八个文本模型，WorkspaceX 的语音识别、嵌入、图像等专用模型不用于对话。Qwen3.5 的 MLX 版本与对应参数规模的普通版本共用一个选项。

**数据边界**。本服务只监听 127.0.0.1，本地 AI 只访问 Ollama 的 [模型清单](https://docs.ollama.com/api/tags) 和 [对话接口](https://docs.ollama.com/api/chat)。服务按已装标签、文件格式、大小和能力判断可用性，实际推理还取决于内存、模型完整性和运行时版本。请使用可信的本机 Ollama 和原厂模型。需要物理隔离的考试环境，可在准备好模型后断开外网。主动打开参考链接、安装模型与系统自带服务不受本服务控制。请勿录入可识别的学生信息。

## 开发和验证

在 Education X 代码仓库根目录运行以下命令。服务器默认打印随机本机地址，加 --port 24186 可固定端口，加 --site 目录可改用指定静态站点。便携启动器固定为 24186，macOS 客户端固定为 24187。

    npm run build
    node offline/server.mjs

在仓库中可运行以下独立检查。smoke 使用本机模型运行两条公开示例，不下载模型。

    node --test offline/server.test.mjs
    node offline/smoke.mjs qwen3.5:2b

在 Apple 芯片 Mac 上使用官方 Node 22+、已安装的项目依赖、Swift 命令行工具、zip、unzip 重新构建完整包。正式构建要求 100 门案例、已发布的自学任务与对应场景完整。生成资产在 offline/dist，校验值见 SHA256SUMS.txt。仅需便携包可加 --portable，内容开发中使用 --preview 单独生成预览文件。

    npm run build
    node offline/package.mjs

解压验收可用下方命令。它需要本机 Chrome，检查包内签名、浏览器与 macOS WebKit 的启动、课程、模型列表和重启后的进度。排课使用公开示例，若有本机模型会调用推理。加 --live 还要求导师实际生成回答。测试使用临时浏览器数据，不读取个人学习进度。

    node offline/verify-package.mjs --live
