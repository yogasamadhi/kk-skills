# 本机 AI 漫剧工作流

适用于连载漫剧和带对白的二维分层动画。默认用 Blender 合成画面、MOSS-TTS Local-Transformer v1.5 配音、Stable Audio 3.0 Medium 配乐。沿用用户明确指定的工具和已有素材。

## 定位本机环境

先读 `~/.config/kk-skills/video-production/comic-drama-local.json`。配置记录现有 Blender、MOSS 的 MLX Python、v1.5 权重和 Audio Tokenizer v2、按角色映射的本机 `voice_tokens`、Stable Audio 的 MLX CLI、Medium 权重、本地缓存，以及教程和示例 ZIP 的位置。按配置确认路径可用。遇到缺失或磁盘未挂载时先检查原安装位置；输出里注明缺失的组件和它影响的交付。

机器已有示例时，从 `example_archive` 解压独立副本并运行 `python3 run_local.py check`。`run_local.py` 可用 `--profile` 指定本机配置文件。没有示例的环境可从已有作品的分镜和分层素材开始，按下面步骤调用已安装的工具。内存紧张时串行运行 MOSS 主模型、音频解码器、Stable Audio 和 Blender 渲染。

## 准备分镜与声音

1. 定义画幅、帧率、时长和角色。给每个镜头记录起始时间、台词相对起点、角色和文本。同一角色跨镜头复用表情、嘴型和经选定的声线。分镜至少覆盖开场、关键反转和结尾的留白。
2. 用本机 **MOSS-TTS Local-Transformer v1.5** 按句生成 48 kHz 双声道 WAV。按角色复用参考音色，中文提供语言和简短表演提示。示例用 `python3 run_local.py voice` 批量生成，可用 `voice --lines 5 7 --take 1` 试新的录音。模型与 **MOSS-Audio-Tokenizer-v2** 分阶段加载。对白生成后检查首尾、重复发声及漏字。短句过长时先听或用本机转写定位，剪掉无声、过长停顿或句外发声，再小幅调速。台词仍放不进镜头时调整留白或重生成。 [OpenMOSS 官方 v1.5 说明](https://github.com/OpenMOSS/MOSS-TTS/blob/main/moss_tts_local_v1.5/README.md)
3. 用本机 **Stable Audio 3.0 Medium** 生成足够覆盖整集的器乐。示例 `python3 run_local.py music --seed 26112637` 读取 `music-prompt.txt` 和片长。直接调用 MLX CLI 时选择 `--dit medium --decoder same-l`，给出提示词、秒数、种子和绝对 WAV 输出路径。选配乐时听人声频段是否留白、情绪是否吻合。记录提示词、种子、模型和实际时长。 [Stability AI 官方 MLX 指南](https://github.com/Stability-AI/stable-audio-3/blob/main/optimized/mlx/README.md)
4. 把对白、配乐和音效对到同一条时间线。对白期间压低背景音乐，留出笑点和切镜前后的停顿。根据最终剪辑后的实际发声起止生成字幕和嘴型开合曲线。响度曲线驱动的是开合；需要明确音素口型时用音素时间戳映射嘴型。示例的 `assemble_audio.py` 输出混音 WAV、`sync.json` 和 SRT。

## 在 Blender 中合成画面

- 把背景、角色、道具、前景和贴近相机的字幕分到独立图层。保持前后遮挡关系，给透视相机做小幅平移或推拉，确认视差和活动道具在关键帧表现正常。需要复用二维素材时，可用透明 PNG 和表情图集。中文标题与字幕先验证字形和排版，再输出贴图。对需要真正三维结构和光照的场景，继续参考 [Blender 工作流](blender.md)。
- 用同一组镜头起止和对白帧驱动画面。音频时间线通常以 0 起算，Blender 示例从第 1 帧开始，建立关键帧时加 1。字幕和嘴型以最终剪辑音轨为准。先检查开场、反转、开门或遮挡变化以及结尾，再用 EEVEE 输出连续 PNG 序列。保留打包素材和混音的 `.blend`。
- 用 FFmpeg 把序列和混音封装为成片。核对分辨率、帧率、逐帧数、音轨、实际总时长和完整解码。60 秒、24 fps 的样片对应 1,440 帧。复听至少一个双人对白镜头和结尾，核对字幕、音效和进出点。给出成片、可编辑工程及需要交付的音轨，说明只验证了哪些环节。
