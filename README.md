# 手写 · 纸面工作台

把任意文字变成落在真实纸张上的手写页：选一套字迹、一种纸，几秒钟得到像用笔写出来的一页，可直接导出照片级 JPG 或整本打包。

在线体验：<https://handwriting-paper-studio-9enf4v6tdio.qoder.zone>

![五套字迹样张](docs/参赛图片/01-五套字迹.jpg)

## 这是什么

一句话：**把任意文字变成落在真实照片纸上的手写页，可直接导出照片级 JPG 或整本打包。**

需要手写笔记、作业手稿、学习资料誊写的大学生，在电脑上粘贴文字，选一套字迹和一种纸，几秒钟得到像用笔写出来的一页纸。

## 为什么做

问题来自日常：作业、实验报告要手写版；网上找的「手写字体」排出来一眼假——字距整齐、笔画粗细一致、没有纸张光影，像打印体；要么就是需要付费。

想做的不是另一款手写字体，而是把**字形、运笔、改稿、纸张、拍摄**当成一件事：字要像真的写上去的，纸要是真的纸。所以照片纸用实拍原图，横线按像素实测落字，墨迹正片叠底并带纸纤维颗粒，允许笔误涂改和补写。

## 怎么用（5 步）

1. 打开页面，左侧粘贴正文（或导入 TXT），换行与段落会保留；粘贴含 `\documentclass` 的 LaTeX 片段会自动按公式排版。
2. 中间点一套样张：医生速记 / 日常随笔 / 自然连写 / 清爽手写 / 普通草书。
3. 右侧「纸张」选一种纸：照片横线纸、暖灯笔记本、暗光空白纸、暗光横线纸、布面 Memo 便签、扫描打印。
4. 按需微调：字号、字间距、行距、倾斜、连笔、起伏、笔误概率；输入即预览。
5. 顶部导出当前页 JPG，或「全部打包」导出多页 ZIP；换一版笔迹可重抽随机种子。

## 实现要点

- **纸张实测**：把五张实拍纸的照片逐张标定可写区、横线条数与坐标（如布面 Memo 页 19 条横线、7 处采样插值），纸边、书脊、桌面光影全部保留，不重绘。
- **字形拆解**：五套预设各用一种开源字体（流江毛草、青杼手写、龙藏体、悠哉手写、志莽行），把字形栅格化后提取中心线，再按所选运笔方式重画真实笔画，而不是贴图。
- **手写感**：可复现随机制造大小起伏、倾斜、字距变化；笔误模式先写错字、涂掉、再补正确字；改稿位置有后接 / 上方 / 插缝三种比例。
- **纸面贴合**：墨迹以正片叠底压到照片纸上，模糊按字号缩放，纸纤维颗粒做随机透底；扫描纸保持清晰；笔记本按书脊曲线逐笔画投影。
- **公式排版**：粘贴 ctexart 片段时自动识别 LaTeX，按 `\dfrac`、上下标、`\int`、`\sum`、希腊字母与 `\sin/\cos/\lim` 排成手写公式；公式页关闭笔误模拟，避免公式写错。
- **工程与验证**：无框架、无外部请求、可离线直接打开；44 项自动测试 + 资源一致性检查（嵌入图片与原件逐字节比对）。

## 功能细节

- 六种纸：照片横线纸、暖灯笔记本、暗光空白纸、暗光横线纸、布面 Memo 便签、扫描打印。扫描打印输出 2480 × 3508 px（A4 可打印），照片纸输出 2244 × 2804 px。
- 五套字迹：医生速记（流江毛草）、日常随笔（青杼手写）、自然连写（龙藏体）、清爽手写（悠哉手写）、普通草书（志莽行），样张与正文共用同一绘制函数。
- 改稿模拟：可设置笔误概率、两处笔误最小间隔、涂抹占比、后接 / 上方 / 插缝三种补写位置比例；正文字符及顺序保持不变。
- 我的笔迹：用触控笔、触屏或鼠标逐字采集，每字最多 12 个写法；可备份 / 导入字库 JSON；也可临时导入本机 TTF / OTF / WOFF 字体。
- 导出：当前页 JPG、全部打包 ZIP；长文自动分页，最多 10,000 字；同一版预览与导出沿用同一随机种子。

## 展示图

均为真实渲染导出（扫描打印纸模式），非合成示意图。

| | |
| --- | --- |
| ![打印纸整页](docs/参赛图片/02-打印纸整页.jpg) | ![墨迹近景](docs/参赛图片/03-墨迹近景.jpg) |
| 清爽手写《瓦尔登湖》读书笔记整页 | 同一页放大：起收笔粗细与轻微洇开 |
| ![医生体](docs/参赛图片/04-医生体病历.jpg) | ![高数公式](docs/参赛图片/05-高数公式.jpg) |
| 医生速记写门诊病历 | LaTeX 片段自动排成手写公式 |
| ![包浆做旧](docs/参赛图片/06-包浆做旧.jpg) | |
| 用作者的另一项目「电子包浆图生成器」做旧 | |

## 运行

- 直接双击 `index.html` 打开（无外部请求、可离线使用）。
- 若浏览器限制本地资源，安装 Python 3 后双击 `启动手写.cmd`，服务只监听 `127.0.0.1:8765`。

正文和字库保存在本机浏览器，不上传；清除浏览数据前先备份字库。

## 目录结构

| 路径 | 内容 |
| --- | --- |
| `index.html`、`app.js`、`engine.js`、`handwriting.js`、`paper.js`、`presets.js`、`revisions.js`、`style.css` | 页面入口、渲染与交互脚本 |
| `assets/fonts/` | 五款手写字体与 OFL 许可证 |
| `assets/papers/` | 六张纸原图与离线嵌入脚本 |
| `assets/lib/` | LaTeX 公式排版模块 |
| `tests/` | Node 测试与资源一致性检查 |
| `prescription-demo.html` | 早期单文件处方演示页，工作台不依赖它 |

## 开发检查

```bash
node --check app.js
node --test tests/engine.test.cjs tests/paper.test.cjs tests/handwriting.test.cjs tests/presets.test.cjs tests/revisions.test.cjs
python tests/check_files.py
```

## 上游与致谢

字体（完整字体文件随仓库分发，均按 SIL Open Font License 1.1）：

| 字体 | 上游 | 许可 |
| --- | --- | --- |
| 流江毛草 Liu Jian Mao Cao | <https://github.com/googlefonts/liujianmaocao> | OFL 1.1，见 `assets/fonts/OFL-LiuJianMaoCao.txt` |
| 龙藏体 Long Cang | <https://github.com/googlefonts/longcang> | OFL 1.1，见 `assets/fonts/OFL-LongCang.txt` |
| 志莽行 Zhi Mang Xing | <https://github.com/googlefonts/zhimangxing> | OFL 1.1，见 `assets/fonts/OFL-ZhiMangXing.txt` |
| 悠哉手写 Yozai | <https://github.com/lxgw/yozai-font> | OFL 1.1，见 `assets/fonts/OFL-Yozai.txt` |

其他来源：

- **青杼手写**：作者自建字形集——87 个真实字重描 + 3755 个汉字 + 503 个符号，用 [FontDiffuser](https://github.com/yeungchenwa/FontDiffuser) 在本机生成后逐字栅格化、描线并组装为 TTF。生成过程的模型权重不随仓库分发；生成本地使用的结构底本为开心宋体（KaiXinSongA，来源 <http://www.guoxuedashi.net/>），仅用于本地生成，未随仓库分发。
- **电子包浆做旧**：`06-包浆做旧.jpg` 由作者的另一项目「电子包浆图生成器」生成（<https://github.com/Jiacheng6/dianzi-baojiang>），其做旧、压缩与虚拟水印思路参考 [itorr/patina](https://github.com/itorr/patina)（神奇海螺实验室）。
- **思路参考**：[jiangyonghan760/handglyph](https://github.com/jiangyonghan760/handglyph)（个人字形多样本）、[8-321/handwriting-engine](https://github.com/8-321/handwriting-engine)（个人字库与文本分页）。本项目的渲染器与界面为原创实现，未复制上述项目的代码。
- **纸张照片**：项目自备演示素材，仅用于展示排版效果；如涉及第三方权利请联系删除。

## 许可

- 本项目代码：MIT，见 [LICENSE](LICENSE)。
- 内置开源字体：SIL OFL 1.1，各自许可证见 `assets/fonts/`。
- 青杼手写字体与纸张照片为项目演示素材，随本项目分发；再分发时请保留本节来源说明。
