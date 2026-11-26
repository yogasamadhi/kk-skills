# Remotion 工作流

适合动态图解、字幕、数据图表、产品界面及已有素材的剪辑。需要 Node.js、项目依赖和可用的 Chrome 或 Chromium。已有项目沿用它的包管理器和锁文件。首次运行可由 Remotion 下载浏览器。若下载失败且本机有兼容的 Chrome，`still` 和 `render` 都可传入 `--browser-executable` 和 `--chrome-mode=chrome-for-testing`。 [Remotion CLI](https://www.remotion.dev/docs/cli/render)

## 时间线和预览

- 用 `Composition` 设置尺寸、帧率和总帧数。CLI 和 `useCurrentFrame()` 从 0 开始。组件放在 `Sequence` 内时，帧编号以该序列为起点。
- 在数据里维护字幕、镜头起点和持续帧。用 `interpolate()`、`spring()` 或基于帧的计算控制状态。把播放速度交给帧率和时间线，避免用 CSS 动画、计时器或系统时间驱动逐帧输出。
- 音视频、图片和字体放在工程可访问的位置。对于 `public/` 内容，使用 `staticFile()`。确保字体和远端资源在首个渲染帧之前就绪。离线交付时检查素材授权、相对路径和依赖锁文件。
- 先看 `studio`，或用 `still --frame=<编号>` 截取代表性帧。对白字幕场景尤其要检查画幅边缘、UI 遮挡和大字号的换行。高分辨率渲染内存不足时调低 `--concurrency`。 [逐帧动画](https://www.remotion.dev/docs/create-videos-with-code) · [静帧命令](https://www.remotion.dev/docs/cli/still)

## 可运行起点

在新工作目录运行以下命令。版本是这段示例的可复现组合。正式项目按自己的兼容范围锁定依赖。

```bash
npm init -y
npm install --save-exact remotion@4.0.547 @remotion/cli@4.0.547 react@19.3.1 react-dom@19.3.1
mkdir -p src out
```

保存为 `src/index.jsx`。示例用 48 帧演示图形与字幕如何共用时间线。制作长片时可沿用这一结构，把每段拆成组件。

```jsx
import React from 'react';
import {AbsoluteFill, Composition, interpolate, registerRoot, useCurrentFrame} from 'remotion';

function Scene() {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [4, 40], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{background: '#10242e', color: '#f4f6f7', padding: 52, fontFamily: 'sans-serif'}}>
      <div style={{fontSize: 42, fontWeight: 700, marginTop: 46}}>从分镜到成片</div>
      <div style={{marginTop: 12, fontSize: 23}}>时间线决定每一帧的画面</div>
      <svg width="536" height="56" style={{marginTop: 38}}>
        <line x1="10" y1="28" x2="526" y2="28" stroke="#3d5561" strokeWidth="6" />
        <line x1="10" y1="28" x2={10 + 516 * progress} y2="28" stroke="#70dfc8" strokeWidth="6" />
        <circle cx={10 + 516 * progress} cy="28" r="9" fill="#70dfc8" />
      </svg>
    </AbsoluteFill>
  );
}

function Root() {
  return <Composition id="Motion" component={Scene} width={640} height={360} fps={24} durationInFrames={48} />;
}

registerRoot(Root);
```

预览后导出 MP4。指定本机 Chrome 时，为两条命令都加上相同的浏览器参数。

```bash
npx remotion still src/index.jsx Motion out/preview.png --frame=23
npx remotion render src/index.jsx Motion out/motion.mp4 --codec=h264 --pixel-format=yuv420p
```

如需复用一条已完成的 AAC 音轨，渲染时可用 `--muted`，再用 FFmpeg 封装到另一个输出文件。先核对音轨起点与长度，必要时按时间线剪切或补静音。

```bash
ffmpeg -v error -nostdin -i out/motion.mp4 -i score.m4a \
  -map 0:v:0 -map 1:a:0 -c copy -movflags +faststart out/motion-with-audio.mp4
```

交付时保留入口、样式、素材、锁文件和渲染命令。把缩略图和成片从最终编码结果中核对一次，避免把 Studio 预览误当成实际交付。
