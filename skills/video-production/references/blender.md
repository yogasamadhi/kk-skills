# Blender 工作流

适合产品转台、机械结构、空间和材质展示。需要 Blender 与 FFmpeg。使用已有 `.blend` 时保留原件，在工作副本中调整。脚本需要 Blender 内置的 `bpy`。通过 Blender 命令行执行场景脚本。 [Blender 命令行渲染](https://docs.blender.org/manual/en/latest/advanced/command_line/render.html)

## 场景、预览和交付

- 在场景中保存相机、灯光、可编辑几何体和动画数据。按用户的目标画幅检查构图。先用较低分辨率或少量采样看关键帧，再根据材质与光线对画面的影响选择 EEVEE 或 Cycles。
- `--render-frame` 和 `--render-anim` 会按当时已解析的参数执行，先传输出路径、格式和帧范围，再启动渲染。用 `--python-exit-code 1` 让脚本异常以失败状态退出。
- 分别保留预览和正式 PNG 序列。渲染中断时确认第一张缺失或损坏的帧，再给渲染命令加 `--frame-start` 续跑。场景变更后使用新序列目录。合成前点清帧号、间隔及起始编号，尤其注意 Blender 帧范围含首尾。
- 交付 `.blend` 与生成脚本，连同必要的纹理、字体和音频。授权允许时可打包素材。给中文文本对象配置包含所需字形的字体。需要交给 Remotion 加字幕时，可按镜头输出普通视频，同时保留需要继续编辑的 PNG 序列。带透明通道的合成镜头使用支持透明的中间格式。 [Blender 动画输出](https://docs.blender.org/manual/en/latest/render/output/animation.html)

## 可运行起点

在独立工作目录中保存以下代码为 `scene.py`。它生成 640×360、24 fps、48 帧的无声三维转台。驱动器在两秒内完成一周旋转，首尾连续。将示例模型替换成实际产品后，按需要调整相机和灯光。

```python
from math import tau
from pathlib import Path

import bpy
from mathutils import Vector


def aim_at(obj, location):
    direction = Vector(location) - obj.location
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


def area_light(name, position, power, size):
    data = bpy.data.lights.new(name, type='AREA')
    data.energy = power
    data.shape = 'DISK'
    data.size = size
    light = bpy.data.objects.new(name, data)
    scene.collection.objects.link(light)
    light.location = position
    aim_at(light, (0, 0, 0.5))


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.frame_start = 1
scene.frame_end = 48
scene.render.fps = 24
scene.render.resolution_x = 640
scene.render.resolution_y = 360
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'

bpy.ops.mesh.primitive_cube_add(size=2, location=(0, 0, 0.72))
product = bpy.context.object
product.name = 'Turntable subject'
product.dimensions = (2.0, 1.25, 1.36)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
bevel = product.modifiers.new('Rounded edges', 'BEVEL')
bevel.width = 0.14
bevel.segments = 5

finish = bpy.data.materials.new('Satin teal')
finish.use_nodes = True
surface = finish.node_tree.nodes.get('Principled BSDF')
surface.inputs['Base Color'].default_value = (0.045, 0.32, 0.28, 1)
surface.inputs['Roughness'].default_value = 0.32
product.data.materials.append(finish)
rotation = product.driver_add('rotation_euler', 2)
rotation.driver.expression = f'(frame - 1) * {tau / scene.frame_end}'

bpy.ops.mesh.primitive_plane_add(size=200)
bpy.ops.object.camera_add(location=(4.7, -6.3, 4.1))
scene.camera = bpy.context.object
scene.camera.data.lens = 58
aim_at(scene.camera, (0, 0, 0.63))

area_light('Key', (0.5, -3.5, 5.1), 650, 4)
area_light('Rim', (-3.1, 2.4, 3.3), 420, 3)

bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd() / 'turntable.blend'))
```

设定 `blender` 为已安装的可执行文件。macOS 的标准应用位置可用 `/Applications/Blender.app/Contents/MacOS/Blender`。

```bash
blender=blender
mkdir -p out/preview out/frames
"$blender" --background --factory-startup --python-exit-code 1 --python scene.py
"$blender" --background turntable.blend --render-output '//out/preview/shot-####' --render-frame 1,24,48
"$blender" --background turntable.blend --render-output '//out/frames/shot-####' --render-anim
ffmpeg -v error -nostdin -framerate 24 -start_number 1 -start_number_range 1 \
  -i out/frames/shot-%04d.png -frames:v 48 -c:v libx264 -pix_fmt yuv420p \
  -movflags +faststart out/turntable.mp4
```

这里的 `-framerate`、`-start_number` 和 `-frames:v` 必须对应场景设置。需要声音时可在最终编码后单独封装，也可在合成时加入音轨。检查音轨时长和起点，以你的最终时间线规格为准。 [FFmpeg 图像序列](https://ffmpeg.org/ffmpeg-formats.html#image2-1)
