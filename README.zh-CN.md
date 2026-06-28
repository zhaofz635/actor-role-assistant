# 面向演员的剧本情境理解与角色状态可视化辅助系统 MVP

这是一个可运行的第一版原型，支持：

- 上传或粘贴文本剧本
- 自动解析场景与角色
- 选择某一场戏
- 选择某个角色
- 生成角色状态卡
- 标注关键台词意图
- 生成情绪变化曲线
- 演员提问助手
- 可选接入通义千问大语言模型

## 启动

```bash
cd actor-role-assistant
npm start
```

打开：

```text
http://localhost:5177
```

## 启用通义千问分析

不设置 API Key 时，系统会使用本地启发式分析，方便离线演示。

如需启用通义千问：

```bash
cd actor-role-assistant
DASHSCOPE_API_KEY=你的_key npm start
```

可选指定模型：

```bash
DASHSCOPE_API_KEY=你的_key QWEN_MODEL=qwen-plus npm start
```

默认使用公共兼容模式地址：

```text
https://dashscope.aliyuncs.com/compatible-mode/v1
```

如果你的阿里云百炼控制台明确要求使用业务空间专属地址，可以直接配置完整 `QWEN_BASE_URL`：

```bash
DASHSCOPE_API_KEY=你的_key QWEN_BASE_URL=https://你的WorkspaceId.cn-beijing.maas.aliyuncs.com/compatible-mode/v1 npm start
```

也可以只配置 `DASHSCOPE_WORKSPACE_ID`，系统会自动拼接华北 2（北京）地域地址；如果该地址返回 `Workspace endpoint is invalid`，系统会自动重试公共地址：

```bash
DASHSCOPE_API_KEY=你的_key DASHSCOPE_WORKSPACE_ID=你的WorkspaceId npm start
```

如果只是网络较慢，可以延长超时时间：

```bash
DASHSCOPE_API_KEY=你的_key QWEN_TIMEOUT_MS=180000 npm start
```

常见错误：

- `fetch failed` / `Connect Timeout Error`：本机连不上通义千问接口，检查网络、地域或 `QWEN_BASE_URL`。
- `This operation was aborted`：请求超过本地等待时间，增加 `QWEN_TIMEOUT_MS`，例如 `QWEN_TIMEOUT_MS=180000`。
- `401` / `Incorrect API key`：API Key 不正确。
- `404`：`QWEN_BASE_URL` 写错，或 WorkspaceId / 地域不匹配。

## 剧本格式建议

第一版支持文本格式，推荐：

```text
第一场 客厅 夜
林夏：你回来得挺早啊。
周远：路上没什么车。
林夏：谁取消了？

第二场 卧室 深夜
周远：你翻我外套了？
林夏：我只是找钥匙。
```

场景标题建议包含“第一场 / 第二场 / Scene 1 / S1”等标记。

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源。
