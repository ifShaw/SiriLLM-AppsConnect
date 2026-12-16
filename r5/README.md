# Siri 大模型 · Apps Connect R5 (1.6.2-r5)
发布日期：2026-12-16。R4 安装链接与代码不变。R5 独立安装。
本项目基于 baby (Yu9191) 的 MIT 授权 Siri LLM 1.6.2，沿用 NSNanoCat util 固定版本依赖及原许可证。

## 安装及验收
1. Apps Connect 导入本目录的 SiriLLM-AppsConnect-Panel-1.6.2-r5.sgmodule，先停用 R4，再启用 R5；不要同时启用多个版本。保持 HTTPS 增强和本机证书就绪，重新连接 VPN。
2. 在 iOS 设置 → 千问扩展 → 反馈与申诉打开本地控制面板。设置→关于确认 1.6.2-r5；若出现普通网站或版本不符，不填密钥。
3. 原 R4 设置、会话缓存、普通统计存储键保持；取决于 Apps Connect 是否跨版本共享存储。未共享时重新填写测试 Key。禁止分享含面板令牌的链接、生产密钥或管理 Key。
4. 模型页：OpenAI → 选择模型/推理强度 → 发送测试。联网搜索默认自动（OpenAI Responses API，需 Responses Write），可关闭回到 R4 Chat Completions。点击测试联网确认明确调用了工具。若 Responses 400/403/404/422 明确拒绝则普通对话回退，并提示未联网；429、超时、网络错误不额外重试联网请求。自动搜索最多 3 次内置工具调用；模型自己判断是否需要联网。非 OpenAI 模型沿用原路径，不支持此开关。搜索时只有 OpenAI 收到对话，不是 Google 搜索引擎。
5. 模型页 → 绘图 → ChatGPT → gpt-image-2.6-flare 或 gpt-image-2.6-sunburst → 画一张试试，需 Images Write。绘图默认关闭，选择后保存。说「嘿 Siri，问千问，画一张小企鹅」。明确的画图指令直接调用图像模型；其他有歧义的绘图要求由对话模型判断。图片只存本机，新增限定在千问原图片主机的 siri-llm 路径且 32 位随机 ID 的本地读取规则，错误返回 404。Apps Connect 必须支持 binary-body-mode；手机真机显示仍待验收。
6. iOS 设置 → Siri（或 Apple 智能与 Siri）→ 回应 → 首选语音回应。控制面板「设置 → 语音友好回答」可启用自然短句模式（原协议不变）。模块不能强制 iOS 自动出声，所以 R5 增加备用「读取最近回复 → 朗读/停止」，只读取已有会话缓存并使用浏览器可用本机语音；不调用外部 TTS，不另外保存语音。原生 Siri 自动朗读和浏览器实际播放均需真机验证。
7. 概览 → API 费用统计：合并 R4 旧账本和 R5 新账本，含标准对话、Responses 基础 Token、联网 billable num_requests（$0.01/次）和指定 GPT-Image 2.6 型号 usage 实际估算。若工具用量遗漏、计价非标准、型号未知、绘图缺少明细、第三方供应商等，显示未估算或部分估算。费用不等同真实余额，不是硬限额；以官方账单为准。R4 之前绘图未计费无法补回。清除普通统计不删除费用账本。设备端存储可能并发漏记。
8. 遇到问题：关闭 R5，重新开启 R4（不需清除设置）；不建议同时运行。开启绘图会增加一个精确域名 MITM，关闭绘图不等于解除该域名 MITM；若不接受新域名，请使用 R4。VPN 中断时不要继续打开面板或输入密钥。

## 测试证据
- Node 24.24.0；源码 48 项、打包运行时 48 项、模拟网页控制面板 25 项全部通过（部分为相同场景的双层验证）。
- 所有网络调用为模拟响应，使用合成密钥；没有调用用户的实际 OpenAI API，没有在 iPhone 真机安装验证，无实际消费或音频播放验证。
- 测试覆盖 R4 的模型过滤、推理、设置保存、追问、API Key 遮蔽、权限校验及费用；R5 的自动搜索、失败回退、来源、费用、绘图直调与图片二进制读回、读取授权、浏览器朗读回调。
- 源码压缩包含源文件、构建器与测试。R4 原版依赖及许可证保留。
- 本地存储可能含测试 Key 和缓存对话；没有新增遥测。运行时缺少安全随机数时采用兼容的普通随机数；不分享模块网址中的访问令牌和图片地址。
- 官方文档： https://developers.openai.com/api/docs/guides/tools-web-search ; https://developers.openai.com/api/docs/pricing ; https://developers.openai.com/api/reference/resources/images/methods/generate ; https://developers.openai.com/api/reference/cli/resources/responses/methods/create ; https://support.apple.com/zh-cn/guide/iphone/iphc28624b81abc/27/ios/27
