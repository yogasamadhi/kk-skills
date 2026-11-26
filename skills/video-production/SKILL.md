---
name: video-production
description: Produce, edit, and render video with Remotion, Blender, and FFmpeg. Use for 制作视频、AI 漫剧、动效短片、产品演示、录屏剪辑、配音字幕、三维转台, or when exporting or troubleshooting a video deliverable.
---

# 视频制作

从主题、分镜、素材或已有工程制作视频，交付约定格式的成片，并保留可编辑工程。

## 选择工具

- 制作 AI 漫剧、沙雕漫剧或动态漫画时，优先读 [漫剧本机工作流](references/comic-drama.md)。有本机配置时默认复用已安装的 Blender、MOSS-TTS Local-Transformer v1.5 和 Stable Audio 3.0 Medium。用户指定的工具和交付要求优先。
- 制作字幕、图解、数据动画、界面演示及录屏剪辑时，优先读 [Remotion 工作流](references/remotion.md)。沿用现有工程的时间线和素材组织方式。
- 需要真实几何体、材质、光照、产品转台或三维运镜时，读 [Blender 工作流](references/blender.md)。混合项目可以先用 Blender 渲染镜头，再在 Remotion 编排字幕、旁白和转场。
- 只有已有素材的裁剪、缩放、拼接、换轨或格式转换时，直接用 FFmpeg。写实生成镜头可作为时间线素材，按用户指定的服务和素材边界处理付费调用、上传和发布。

## 分镜与渲染

1. 从请求和已有工程确定交付规格。记录尺寸、画幅、帧率、时长、字幕、配乐或旁白、输出位置和需要保留的源码。规格缺失且影响较小时采用可逆默认值并说明。普通横屏 MP4 可用 1920×1080、30 fps、H.264、4:2:0 像素格式，有声时用 AAC。
2. 把分镜写到时间线数据或场景标记里。按 `秒数 × fps` 计算帧数，明确起始帧。先看首帧、关键转场、字幕和结束帧，必要时试听一段。检查中文字体、阅读时间、画面安全区、图层遮挡和音画对点。长片先渲染代表性片段。
3. 预览通过后渲染全片。把缓存、临时音轨和中间帧放在独立输出目录。保留依赖锁文件、字体及媒体引用、分镜和可编辑源码。
4. 用 `ffprobe` 核对成片的编解码器、分辨率、帧率、时长、帧数及预期音轨。核对从首帧到尾帧的解码，并回看有代表性的画面与声音。双版本对比可共用同一条最终音轨和同一组分镜时间点。 [ffprobe 官方文档](https://ffmpeg.org/ffprobe.html)

```bash
ffprobe -v error -count_frames \
  -show_entries format=duration:stream=codec_type,codec_name,width,height,avg_frame_rate,nb_read_frames,channels \
  -of json "$video"
ffmpeg -v error -nostdin -xerror -i "$video" -map 0:v:0 -map '0:a?' -f null -
```

交付时给出成片和源码路径，附上已核验的规格与仍待确认的事项。只收到预览请求时，交付预览即可。
