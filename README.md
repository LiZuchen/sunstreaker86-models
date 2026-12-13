# 飞毛腿 SS86 · 3D 模型与变形动画

**继续做动画时，先打开 [Flight V2 骨骼版](Sunstreaker86-Flight-V2.glb)。** 想单独调整轮胎、折叠板或连杆，就用同一动作的 [刚体版](Sunstreaker86-Flight-V2-Rigid.glb)。

![Flight V2 从冲刺、起跳、翻转到着地的连续画面](preview.jpg)

## 选择模型

| 文件 | 时长 | 结构 | 用途 |
| --- | --- | --- | --- |
| [Flight V2](Sunstreaker86-Flight-V2.glb) | 12 秒 | 35 根骨骼，46 条轨道 | 人形冲刺、腾空变车、着地加速。左右肢体错时收拢 |
| [Flight V2 · Rigid](Sunstreaker86-Flight-V2-Rigid.glb) | 12 秒 | 34 个网格，1 个运动根节点 | 保留独立零件的父子层级，适合拆件和检查枢轴 |
| [Sprint V1](Sunstreaker86-Sprint-V1.glb) | 12 秒 | 35 根骨骼，45 条轨道 | 前一版动作，可对比起跳、收膝和上身翻转 |
| [Manual V4.2](Sunstreaker86-Manual-V4.2.glb) | 30 秒 | 28 个网格，37 条轨道 | 车形到人形的慢速演示，使用 V4.2 网页的场景数据 |

所有模型均为自包含的 glTF 2.0 二进制文件，内含几何、材质和动画。预览图展示成片效果，公路、城市、电影运镜和音轨均未打包进 GLB。

## 导入与编辑

- 在 Blender 中将帧率设为 60 fps，然后通过「文件 → 导入 → glTF 2.0」选择一个 GLB。运行版时长为 720 帧间隔，含起止共 721 个采样姿态。
- 两个骨骼版本的每个顶点仅受一根骨骼控制。GLB 源坐标以 +Y 为上方、+Z 为前进方向。根节点 `Sprint` 控制前进位移，做原地演示时可单独静音该节点的平移轨道。
- 重点查看约 3.55–7.20 秒的起跳、空中翻转和落地。重心根据零件分布估算，颈部、车轮和前臂归位时仍可能有局部重叠。

## 离线重建

下载完整仓库并解压，在仓库根目录用 Node.js 运行。只使用内置模块，已在 Node.js 25.6.0 验证。

```sh
node build.cjs --verify
node build.cjs
```

第一条命令在内存中重建四个模型，与归档文件逐字节比对。第二条命令将新版本写入 `build/`，原件保持不变。不同运行时的浮点运算可能导致导出字节有差异。检查下载的 GLB 是否完好，可比对 [SHA-256 清单](SHA256SUMS.txt)。

| 修改内容 | 文件 |
| --- | --- |
| 网格、材质、关节位置和教学变形顺序 | [geometry.cjs](geometry.cjs) |
| V2 收腿、拧腰、车壳合拢、重心和落地 | [flight-v2.cjs](flight-v2.cjs) · [mass.json](mass.json) |
| V1 原始跑步和变形轨迹 | [sprint-v1.cjs](sprint-v1.cjs) |
| 运动根节点、重采样与姿态检查 | [tracks.cjs](tracks.cjs) |
| GLB 编码、刚性蒙皮和权重检查 | [codec.cjs](codec.cjs) · [skin.cjs](skin.cjs) |
| 导出与验证入口 | [build.cjs](build.cjs) |
