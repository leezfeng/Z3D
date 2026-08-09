import type { EditorLocale } from '../store/use-locale'

/**
 * Fallback map for verbatim English UI strings (tool hints, plugin labels, etc.).
 * Structured screens should prefer `messages/*.ts` via `translate()`.
 */
const EN_ZH: Record<string, string> = {
  // Camera
  Pan: '平移',
  Rotate: '旋转',
  Zoom: '缩放',
  Dismiss: '关闭',
  'Scroll wheel': '滚轮',

  // Levels
  'Ground Floor': '首层',
  'Floor 1': '楼层 1',
  'Floor 2': '楼层 2',
  'Floor 3': '楼层 3',
  'Basement 1': '地下 1 层',

  // Snapping
  Grid: '网格',
  Lines: '对齐线',
  Angles: '角度',
  Off: '关闭',
  'Snapping mode — click or press Shift to cycle': '吸附模式 — 点击或按 Shift 切换',
  'Grid step — click or tap Ctrl to cycle': '网格步长 — 点击或按 Ctrl 切换',

  // Continuation
  'Room (auto-close)': '房间（自动闭合）',
  'Single wall': '单段墙',
  Continuous: '连续',
  'Single fence': '单段围栏',
  'Curved fence': '曲线围栏',
  'Place once': '放置一次',
  'Place multiple': '连续放置',
  'Single cabinet': '单个柜体',
  'Continuous run': '连续柜体',
  'Straight: Single': '直线：单段',
  'Straight: Continuous': '直线：连续',
  'Type: Curved': '类型：曲线',
  'Type: Straight': '类型：直线',
  'Continuation — click or press C to cycle': '连续模式 — 点击或按 C 切换',

  // Paint
  'Select a material to paint': '选择要涂刷的材质',
  'Hover a surface to paint': '悬停在要涂刷的表面',
  'Paint scope — click or press Shift to cycle': '涂刷范围 — 点击或按 Shift 切换',

  // Plugins
  Plugins: '插件',
  Nature: '自然',
  'Loading…': '加载中…',
  'This panel hit an error and was unloaded for this session. The rest of the editor is unaffected — reload to try again.':
    '此面板出错已卸载。编辑器其余部分不受影响 — 刷新页面重试。',

  // Common actions
  Cancel: '取消',
  Exit: '退出',
  'Left click': '左键点击',
  'Right click': '右键点击',
  'Middle click': '中键点击',
  Click: '点击',
  'Click again': '再次点击',
  Enter: 'Enter',
  Esc: 'Esc',
  Shift: 'Shift',
  Alt: 'Alt',
  Ctrl: 'Ctrl',
  'Cmd/Ctrl': 'Cmd/Ctrl',
  'R / T': 'R / T',
  'R': 'R',
  'T': 'T',
  'E': 'E',
  'M': 'M',
  'C': 'C',
  'F': 'F',
  'Q': 'Q',
  'Space': '空格',
  Scroll: '滚轮',
  'Delete / Backspace': 'Delete / Backspace',

  // Tool hints — walls / structure
  'Set wall start / end': '设置墙体起点 / 终点',
  'Trace slab outline': '描绘楼板轮廓',
  'Finish slab': '完成楼板',
  'Trace ceiling outline': '描绘天花板轮廓',
  'Finish ceiling': '完成天花板',
  'Place door on wall': '在墙上放置门',
  'Flip side': '翻转朝向',
  'Force place': '强制放置',
  'Place column': '放置柱',
  'Place elevator': '放置电梯',

  // Tools
  'Rotate ±45°': '旋转 ±45°',
  'Rotate ±45° (floor / ceiling)': '旋转 ±45°（地面/天花板）',

  // Contextual help
  'Hold to rotate freely': '按住自由旋转',
  'Rotating freely (no angle step)': '自由旋转（无角度步进）',

  // Node labels (registry)  Zone: '区域',
  Level: '楼层',
  Wall: '墙',
  Door: '门',
  Window: '窗',
  Slab: '楼板',
  Ceiling: '天花板',
  Column: '柱',
  Elevator: '电梯',
  Fence: '围栏',
  Roof: '屋顶',
  Stair: '楼梯',
  'Stair Segment': '楼梯分段',
  'Spawn Point': '出生点',
  Register: '风口',
  'Duct Fitting': '风管管件',
  'Duct': '风管',
  'HVAC Unit': '暖通设备',
  'Liquid Line': '冷媒管',
  Trap: '存水弯',
  'Eyebrow Vent': '眉式通风口',
  'Box Vent': '箱式通风口',
  'Ridge Vent': '脊式通风口',
  Skylight: '天窗',
  Cupola: '穹顶',
  Dormer: '老虎窗',
  'Roof Segment': '屋顶分段',

  // Display / viewer toolbar (partial)
  Solid: '实体',
  Rendered: '渲染',
  'Flat and fast — no ambient occlusion': '平面快速 — 无环境光遮蔽',
  'Full ambient occlusion': '完整环境光遮蔽',
  'Automatic dimensions': '自动尺寸',
  'Manual dimensions': '手动尺寸',
  Measurements: '测量标注',
  'Door/window marks': '门窗标记',
  'Structural grids & column centers': '结构网格与柱中心',
  'Room labels': '房间标签',
  'Stair annotations': '楼梯标注',
  Default: '默认',
  Expert: '专家',
  'Clean plan; dimensions appear with selection': '简洁平面图；选中时显示尺寸',
  'Full documentation and annotation controls': '完整文档与标注控制',
  'Finished faces': '完成面',
  'Full wall thickness': '墙全厚',
  'Wall centerline': '墙中心线',
  'Single wall axis': '墙单轴线',
  'Face of stud': '龙骨面',
  'Structural core face': '结构芯面',
  'Default mode': '默认模式',
  'Expert mode': '专家模式',
  'Structure only': '仅结构',
  'Full floor plan': '完整平面图',
  Soft: '柔和',  Strong: '强烈',
  'No edge lines': '无边缘线',
  'Faint outline of major creases': '主要折痕淡轮廓',
  'Crisp, opaque edge lines': '清晰不透明边缘线',

  // Display menu
  'Display settings': '显示设置',
  '3D measurements': '3D 测量',
  'Floor plan mode': '平面图模式',
  'Floor plan annotations': '平面图标注',
  'Wall dimensions': '墙体尺寸',
  'Magnetic snap': '磁吸对齐',
  On: '开启',
  Shadows: '阴影',
  Camera: '相机',
  Perspective: '透视',
  Orthographic: '正交',
  Units: '单位',
  Meters: '米',
  Millimeters: '毫米',
  'Feet & inches': '英尺与英寸',
  Render: '渲染',
  Edges: '边缘线',
  Theme: '主题',
  Studio: '工作室',
  Paper: '纸张',
  Sunset: '日落',
  Overcast: '阴天',
  Mediterranean: '地中海',
  Twilight: '暮光',
  Night: '夜晚',
  Verdant: '葱郁',
  Straight: '直线',
  Curved: '曲线',
  Scans: '扫描',
  'Guide images': '参考图',
  Guides: '参考图',
  References: '参考',
  Visible: '可见',
  Hidden: '隐藏',
  Opacity: '不透明度',
  'Upload scan or guide image': '上传扫描或参考图',
  'Reference settings': '参考设置',
  'Scan settings': '扫描设置',
  'Upload GLB meshes as scan references or blueprint images as guide references.':
    '上传 GLB 网格作为扫描参考，或上传蓝图图片作为平面参考图。',
  'File is too large. Maximum size is 200 MB.': '文件过大，最大 200 MB。',
  'Upload a .glb/.gltf scan or an image.': '请上传 .glb/.gltf 扫描或图片。',
  'Could not add that guide image.': '无法添加该参考图。',
  'Scan upload is unavailable.': '扫描上传不可用。',
  'Open a project before uploading a scan.': '上传扫描前请先打开项目。',
  'guide image': '参考图',
  'guide images': '参考图',
  'on this level': '在本楼层',

  // Levels UI
  'Drag to reorder': '拖动以重排',
  'Level height': '层高',
  'Duplicate level': '复制楼层',
  'Duplicate with options...': '带选项复制…',
  'Paste copied selection': '粘贴已复制内容',
  'Delete level': '删除楼层',
  Delete: '删除',
  'Are you sure you want to delete': '确定要删除',
  'All walls, floors, and objects on this level will be permanently removed.':
    '此楼层上的所有墙、楼板和物体将被永久删除。',
  'Add level above': '在上方添加楼层',
  'Add level below': '在下方添加楼层',
  'Insert level here': '在此处插入楼层',

  // Fence
  'Fence type — click or press T to switch between straight and curved':
    '围栏类型 — 点击或按 T 在直线与曲线间切换',
  'Straight continuation is unavailable while curved fence type is active':
    '曲线围栏模式下无法使用直线连续',
  'Straight fence continuation — click or press C to toggle':
    '直线围栏连续 — 点击或按 C 切换',
  'Finish curve (or double-click)': '完成曲线（或双击）',
  'Set fence start / end': '设置围栏起点 / 终点',

  // Plugins panel
  'All plugins': '全部插件',
  Installed: '已安装',
  'Not installed': '未安装',
  'Adds a new tool panel to the editor.': '向编辑器添加新的工具面板。',
  'Plugin ID': '插件 ID',
  Creator: '作者',
  Plugin: '插件',
  'View plugin': '查看插件',
  Install: '安装',
  Uninstall: '卸载',
  'Add focused tools and content to this project.': '为本项目添加专用工具与内容。',
  'Create a Pascal plugin': '创建 Pascal 插件',

  // More tool hints
  'Place window on wall': '在墙上放置窗',
  'Place item': '放置物品',
  'Cycle snapping mode': '切换吸附模式',
  'Place shelf': '放置搁板',
  'Place spawn point': '放置出生点',
  'Rotate spawn point': '旋转出生点',
  'Place stairs': '放置楼梯',
  'Place unit': '放置设备',
  'Place fitting': '放置管件',
  'Hover a duct end': '悬停在风管端点',
  'Snap onto the run': '吸附到管段',
  'Start segment': '开始管段',
  'Place and continue': '放置并继续',
  'Go vertical ↕, click to place': '垂直放置 ↕，点击确认',
  'Duct diameter down / up': '风管直径减小 / 增大',
  'Round / rect trunk': '圆形 / 矩形主管',
  'Ceiling / floor height': '天花板 / 地面高度',
  'Cancel start point': '取消起点',
  'Start run': '开始管路',
  'Place it (waste falls ¼″/ft)': '放置（排水坡度 ¼″/ft）',
  'Waste / vent': '排水 / 通气',
  'Pipe size down / up': '管径减小 / 增大',
  'Vertical stack ↕, click to place': '垂直立管 ↕，点击放置',
  'Start lineset': '开始管线组',
  'Place it (locked to 45°)': '放置（锁定 45°）',
  'Start liquid line': '开始冷媒管',
  'Follow: trace a lineset': '跟随：沿管线组绘制',
  'Place trap': '放置存水弯',
  'Mount: floor / ceiling / wall': '安装：地面 / 天花板 / 墙',
  'Place register': '放置风口',
  'Place gutter on roof eave': '在屋檐放置檐沟',
  'Place skylight on roof': '在屋顶放置天窗',
  'Place chimney on roof': '在屋顶放置烟囱',
  'Place cupola on roof': '在屋顶放置穹顶',
  'Place dormer on roof': '在屋顶放置老虎窗',
  'Rotate ghost ±15°': '旋转预览 ±15°',
  'Place box vent on roof': '在屋顶放置箱式通风口',
  'Place ridge vent on roof': '在屋顶放置脊式通风口',
  'Place eyebrow vent on roof': '在屋顶放置眉式通风口',
  'Place turbine vent on roof': '在屋顶放置涡轮通风口',
  'Place solar panel array on roof': '在屋顶放置太阳能板阵列',
  'Highlight outlet': '高亮出水口',
  'Drop downspout from outlet': '从出水口放置落水管',
  'Start grid axis': '开始网格轴',
  'Finish grid axis': '完成网格轴',
  'Bypass snapping': '绕过吸附',
  'Pick witness point': '选择见证点',
  'Finish multi-point witnesses': '完成多点见证',
  'Place dimension line when needed': '按需放置尺寸线',
  'Remove last witness': '移除上一个见证点',
  'Step back or cancel': '后退或取消',
  'Place measurement point': '放置测量点',
  'Finish measurement': '完成测量',
  'Remove last point': '移除上一个点',
  'Finish and continue': '完成并继续',
  'Place cabinet': '放置柜体',
  'Placement type': '放置类型',
  'Cancel run / exit': '取消连续 / 退出',
  'Modular Cabinet': '模块化柜体',
  'Cabinet Module': '柜体模块',
  'DWV Pipe': '排水管',
  'Pipe Fitting': '管件',
  'Lineset': '管线组',
  'Solar Panel': '太阳能板',
  Downspout: '落水管',
  Gutter: '檐沟',
  Chimney: '烟囱',
  'Turbine Vent': '涡轮通风口',
  'Construction Dimension': '施工尺寸',
  Measurement: '测量',
  Item: '物品',
  Shelf: '搁板',
  Stairs: '楼梯',
  Painting: '涂刷',
  Terrain: '地形',
  MEP: '机电',

  // Site panel
  Site: '场地',
  Building: '建筑',
  'Add level': '添加楼层',
  'No levels yet': '尚无楼层',
  'Upload scan/floorplan': '上传扫描/平面图',
  Structure: '结构',
  Furnish: '装修',
  Zones: '区域',
  '3D Scan': '3D 扫描',
  'Guide Image': '参考图',
  'Camera snapshot': '相机快照',
  'View snapshot': '查看快照',
  'Take snapshot': '拍摄快照',
  'Update snapshot': '更新快照',
  'Duplicate level with options': '带选项复制楼层',
  'The ground level cannot be deleted': '首层不可删除',
  'Clear selection': '清除选择',
  scan: '扫描',
  guide: '平面图',

  // Items panel
  Furniture: '家具',
  Appliance: '电器',
  Kitchen: '厨房',
  Bathroom: '卫浴',
  Outdoor: '户外',
  'Search...': '搜索…',
  Library: '库',
  Community: '社区',
  Mine: '我的',
  'No results for': '无结果：',
  'No results': '无结果',

  // Nature plugin
  Flowers: '花卉',
  Grass: '草地',
  Trees: '树木',
  planted: '已种植',
  Oak: '橡树',
  Pine: '松树',
  Aspen: '白杨',
  Ash: '梣树',
  Bush: '灌木',
  Trellis: '格架',
  Height: '高度',
  Foliage: '枝叶',
  Trunk: '树干',
  'Bare (leafless)': '光秃（无叶）',
  'Click the ground to plant. Press Esc to stop.': '点击地面种植。按 Esc 停止。',
  'Pick a grass, then click the ground.': '选择草种，然后点击地面。',
  'Pick a tree, then click the ground.': '选择树木，然后点击地面。',
  'Pick a flower, then click the ground.': '选择花卉，然后点击地面。',
  'Procedural trees, flowers, and grasses for outdoor scenes.': '户外场景的程序化树木、花卉与草地。',
  Preview: '预览',
  'Preview mode': '预览模式',
  Daisy: '雏菊',
  Tulip: '郁金香',
  Lavender: '薰衣草',
  Meadow: '草甸草',
  Fescue: '羊茅',
  Reed: '芦苇',

  // Catalog items (common)
  Cactus: '仙人掌',
  'TV Stand': '电视柜',
  'Dining table': '餐桌',
  'Single Bed': '单人床',
  'Livingroom Chair': '客厅椅',
  'Small Plant': '小盆栽',
  Sofa: '沙发',
  'Coffee Table': '茶几',
  'Dining Chair': '餐椅',
  'Office Chair': '办公椅',
  'Floor Lamp': '落地灯',
  'Ceiling Lamp': '吊灯',
  'Table Lamp': '台灯',
  Bookshelf: '书架',
  Closet: '衣柜',
  Dresser: '梳妆台',
  Piano: '钢琴',
  Guitar: '吉他',

  // Selection / contextual help
  'Add or remove objects from the selection': '向选择添加或移除物体',
  'Click or drag the selection to move it as one': '点击或拖动选择以整体移动',
  'Rotate the selection ±45°': '旋转选择 ±45°',
  'Clear the selection (or click outside)': '清除选择（或点击外部）',
  'Click a handle dot to show move arrows': '点击手柄点显示移动箭头',
  'Detach the joint while dragging an arrow': '拖动箭头时分离连接',
  'Click the handle dot to show move + rotate handles': '点击手柄点显示移动与旋转手柄',
  'Switch the rotation axis (Y → X → Z)': '切换旋转轴（Y → X → Z）',
  'Drag selected movable object': '拖动选中的可移动物体',
  'Drag left or right to rotate selected object': '左右拖动旋转选中物体',

  // Scene themes (common names)
  Clay: '黏土',
  Blueprint: '蓝图',
  Graphite: '石墨',
  Midnight: '午夜',
}
export function translateUi(locale: EditorLocale, text: string): string {
  if (locale !== 'zh' || !text) return text
  return translateUiInner(text)
}

function translateUiInner(text: string): string {
  const direct = EN_ZH[text]
  if (direct !== undefined) return direct

  const prefixRules: Array<{ prefix: string; label: string }> = [
    { prefix: 'Snapping: ', label: '吸附: ' },
    { prefix: 'Grid: ', label: '网格: ' },
    { prefix: 'Grid step: ', label: '网格步长: ' },
    { prefix: 'Paint: ', label: '涂刷: ' },
    { prefix: 'Paint scope: ', label: '涂刷范围: ' },
    { prefix: 'Continuation: ', label: '连续: ' },
    { prefix: 'Fence type: ', label: '围栏类型: ' },
    { prefix: 'Fence continuation: ', label: '围栏连续: ' },
    { prefix: 'Reorder ', label: '重排 ' },
    { prefix: 'Levels: ', label: '楼层: ' },
    { prefix: 'Walls: ', label: '墙体: ' },
    { prefix: 'Reference floor: ', label: '参考楼层: ' },
  ]

  for (const { prefix, label } of prefixRules) {
    if (text.startsWith(prefix)) {
      const rest = text.slice(prefix.length)
      return label + (EN_ZH[rest] ?? translateUiInner(rest))
    }
  }

  const pluginCrash = text.match(/^"(.+)" plugin crashed$/)
  if (pluginCrash) {
    const name = translateUiInner(pluginCrash[1]!)
    return `「${name}」插件崩溃`
  }

  const wholeMatch = text.match(/^Whole (.+)$/)
  if (wholeMatch) {
    return `整个${translateUiInner(wholeMatch[1]!)}`
  }

  const plantedMatch = text.match(/^(\d+) planted$/)
  if (plantedMatch) return `${plantedMatch[1]} 已种植`

  const countOnLevel = text.match(/^(\d+) (scan|guide image)s? on this level$/)
  if (countOnLevel) {
    const n = countOnLevel[1]
    const kind = countOnLevel[2] === 'scan' ? '扫描' : '参考图'
    return `本楼层 ${n} 个${kind}`
  }

  const scansOnLevel = text.match(/^(\d+) scans? on this level$/)
  if (scansOnLevel) return `本楼层 ${scansOnLevel[1]} 个扫描`

  const guidesOnLevel = text.match(/^(\d+) guide images? on this level$/)
  if (guidesOnLevel) return `本楼层 ${guidesOnLevel[1]} 张参考图`

  const guidesLabel = text.match(/^Guides: (Visible|Hidden)$/)
  if (guidesLabel) {
    const state = guidesLabel[1] === 'Visible' ? '可见' : '隐藏'
    return `参考图：${state}`
  }

  const scansLabel = text.match(/^Scans: (Visible|Hidden)$/)
  if (scansLabel) {
    const state = scansLabel[1] === 'Visible' ? '可见' : '隐藏'
    return `扫描：${state}`
  }

  const refsLabel = text.match(/^References: (Visible|Hidden)$/)
  if (refsLabel) {
    const state = refsLabel[1] === 'Visible' ? '可见' : '隐藏'
    return `参考：${state}`
  }

  const hideShow = text.match(/^(Hide|Show) (.+)$/)
  if (hideShow) {
    const verb = hideShow[1] === 'Hide' ? '隐藏' : '显示'
    const target = translateUiInner(hideShow[2]!)
    return `${verb}${target}`
  }

  const deleteNoun = text.match(/^Delete (scan|guide)$/)
  if (deleteNoun) {
    return deleteNoun[1] === 'scan' ? '删除扫描' : '删除参考图'
  }

  const uploadingMatch = text.match(/^Uploading (\w+)\.\.\. (\d+)%$/)
  if (uploadingMatch) {
    const type = translateUiInner(uploadingMatch[1]!)
    return `正在上传${type}… ${uploadingMatch[2]}%`
  }

  const roomSlab = text.match(/^Room (\d+) Slab$/)
  if (roomSlab) return `房间 ${roomSlab[1]} 楼板`

  const roomCeiling = text.match(/^Room (\d+) Ceiling$/)
  if (roomCeiling) return `房间 ${roomCeiling[1]} 天花板`

  const slabArea = text.match(/^Slab \((.+)\)$/)
  if (slabArea) return `楼板（${slabArea[1]}）`

  const ceilingArea = text.match(/^Ceiling \((.+)\)$/)
  if (ceilingArea) return `天花板（${ceilingArea[1]}）`

  const zoneArea = text.match(/^Zone \((.+)\)$/)
  if (zoneArea) return `区域（${zoneArea[1]}）`

  const staircase = text.match(/^Staircase \((\d+) segments?\)$/)
  if (staircase) return `楼梯（${staircase[1]} 段）`

  const roofSegments = text.match(/^Roof \((\d+) segments?\)$/)
  if (roofSegments) return `屋顶（${roofSegments[1]} 段）`

  const numbered = text.match(/^([A-Za-z][A-Za-z ]*?)\s+(\d+)$/)
  if (numbered) {
    const type = translateUiInner(numbered[1]!.trim())
    if (type !== numbered[1]!.trim()) return `${type} ${numbered[2]}`
  }

  return text
}

/** Locale-aware label for scene-tree nodes, catalog tiles, and inline rename. */
export function translateDisplayLabel(locale: EditorLocale, text: string): string {
  return translateUi(locale, text)
}
export function translateUiOptional(locale: EditorLocale, text: string | undefined): string | undefined {
  if (!text) return text
  return translateUi(locale, text)
}
