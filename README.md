# Siri LLM · Apps Connect

用于 Apps Connect 的 Siri 大模型本地网页面板模块。基于 [baby (Yu9191) 的 Siri LLM 1.6.2](https://github.com/githubdulong/Script/tree/0269e9de4ee4ccc120a6fe1585b68e760e9c0c45/BabyBackup/siri-llm)，MIT 许可；第三方许可见 NOTICE 与 licenses。

## 1.6.2-r4

在增强模组 → + → 从 URL 下载，导入 [r4 模块](https://raw.githubusercontent.com/ifShaw/SiriLLM-AppsConnect/main/r4/SiriLLM-AppsConnect-Panel-1.6.2-r4.sgmodule)。确认下载脚本成功后关闭 r3，仅启用 r4，重连 VPN。打开原本机面板入口，查看版本、推理档位以及本机费用统计。不要在未接管的普通网页输入 API 密钥。

两份脚本固定到提交 `549536821636f989c3c11e0ff6fcfc5ecaa89bd0`，不会随 main 更新。保留原 r3 以便回滚。r4 仅完成模拟回归测试，尚待 iPhone / Apps Connect 真机验证。费用是本机按公开费率估算，并非官方账户余额。API Key 应为专用、限额、短期测试凭据，不应写入仓库。

## Runtime SHA-256

- SiriLLM.r4.request.js: 7d3d00bb979da3e226312ff1e609416658007e3617d38a30e513ec5a0f49b090
- SiriLLM.r4.web.js: 832ebad44a0c199e2d53272349d9c753a386cdb8628595b7a72c28c7f78a83ad
