已移除内置 OSGB 转换功能

- 为遵循用户指示，项目中不再包含自动的 OSGB 转换服务。
- 已删除 `osgb_server.py`，并在 `main.js` 中添加了运行时屏蔽逻辑，自动隐藏可能存在的上传控件并阻止对 `/upload_osgb` 的请求。

如需外部转换，请使用独立的工具（如 Assimp、osgconv、obj2gltf 或第三方服务），或手动在服务器上运行转换后把生成的 `.glb/.gltf` 放入 `converted/` 或通过 CDN 托管并在前端通过 URL 加载。

示例（使用 Assimp）：
```
assimp export "uploads/your.osgb" "converted/your.glb" -f glb
```

如果需要我移除更多残留引用或把转换脚本放入单独仓库，请告知。
