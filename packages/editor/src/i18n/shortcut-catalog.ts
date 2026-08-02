import type { EditorLocale } from '../store/use-locale'

export type ShortcutCatalogEntry = {
  keys: string[]
  action: string
  note?: string
}

export type ShortcutCatalogCategory = {
  title: string
  shortcuts: ShortcutCatalogEntry[]
}

const EN_SHORTCUTS: ShortcutCatalogCategory[] = [
  {
    title: 'Editor Navigation',
    shortcuts: [
      { keys: ['1'], action: 'Switch to Site phase' },
      { keys: ['2'], action: 'Switch to Structure phase' },
      { keys: ['3'], action: 'Switch to Furnish phase' },
      { keys: ['F'], action: 'Switch to Furnish layer' },
      { keys: ['Z'], action: 'Switch to Zones layer' },
      {
        keys: ['Cmd/Ctrl', 'Arrow Up'],
        action: 'Select next level in the active building',
      },
      {
        keys: ['Cmd/Ctrl', 'Arrow Down'],
        action: 'Select previous level in the active building',
      },
      { keys: ['Cmd/Ctrl', 'B'], action: 'Toggle sidebar' },
    ],
  },
  {
    title: 'Modes & History',
    shortcuts: [
      { keys: ['V'], action: 'Switch to Select mode' },
      { keys: ['B'], action: 'Switch to Build mode' },
      { keys: ['M'], action: 'Activate the last measurement tool' },
      { keys: ['X'], action: 'Switch to Delete mode' },
      { keys: ['Esc'], action: 'Cancel the active tool and return to Select mode' },
      { keys: ['Delete / Backspace'], action: 'Delete selected objects' },
      { keys: ['Cmd/Ctrl', 'Z'], action: 'Undo' },
      { keys: ['Cmd/Ctrl', 'Shift', 'Z'], action: 'Redo' },
    ],
  },
  {
    title: 'Selection',
    shortcuts: [
      {
        keys: ['Cmd/Ctrl', 'C'],
        action: 'Copy the selected objects',
        note: 'The copied selection can be pasted into another level, project, or browser tab.',
      },
      {
        keys: ['Cmd/Ctrl', 'X'],
        action: 'Cut the selected objects',
        note: 'Copies the selection to the clipboard, then removes it from this scene.',
      },
      {
        keys: ['Cmd/Ctrl', 'V'],
        action: 'Paste and place copied objects',
        note: 'Carries a preview under the cursor. Click to place it, or press Escape to cancel.',
      },
      {
        keys: ['Cmd/Ctrl', 'Left click'],
        action: 'Add or remove an object from multi-selection',
        note: 'Works in Select mode on the 3D canvas, the 2D floor plan, and the scene graph.',
      },
      {
        keys: ['Shift', 'Left click'],
        action: 'Add or remove an object from canvas multi-selection',
        note: 'In the scene graph, Shift-click selects the visible range like a file browser.',
      },
      {
        keys: ['Left click'],
        action: 'Move the whole multi-selection',
        note:
          'With 2+ objects selected, drag the selection to slide it; click to pick it up and place with the next click.',
      },
      {
        keys: ['R', 'T'],
        action: 'Rotate a multi-selection ±45° around its center',
        note: 'Also works mid-move while carrying the selection.',
      },
      {
        keys: ['Esc'],
        action: 'Clear the selection',
        note: 'Clicking empty space does the same.',
      },
    ],
  },
  {
    title: 'Direct Manipulation',
    shortcuts: [
      {
        keys: ['Cmd/Ctrl', 'Left click'],
        action: 'Move the selected movable object under the cursor',
        note: 'Drag in Select mode with a single object selected.',
      },
      {
        keys: ['Cmd/Ctrl', 'Right click'],
        action: 'Rotate the selected object under the cursor',
        note: 'Drag left or right in Select mode. Rotation snaps to 15° by default.',
      },
      {
        keys: ['Cmd/Ctrl', 'Shift', 'Right click'],
        action: 'Rotate freely',
        note: 'Hold Shift during the drag to bypass the 15° rotation increment.',
      },
    ],
  },
  {
    title: 'Drawing Tools',
    shortcuts: [
      {
        keys: ['Shift'],
        action: 'Bypass guided snapping and angle constraints',
        note: 'Hold during the active gesture.',
      },
      {
        keys: ['Shift'],
        action: 'Rotate freely, bypassing the default 15° rotation snap',
        note: 'Hold while dragging a rotate handle.',
      },
    ],
  },
  {
    title: 'Item Placement',
    shortcuts: [
      {
        keys: ['R', 'T'],
        action: 'Rotate item; with a door selected, R toggles open/closed and T closes',
      },
      {
        keys: ['E'],
        action: 'Operate the selected node — doors, windows, cabinet doors animate',
      },
      {
        keys: ['Shift'],
        action: 'Temporarily bypass placement validation constraints',
        note: 'Hold while placing.',
      },
    ],
  },
  {
    title: 'Camera',
    shortcuts: [
      {
        keys: ['W', 'A', 'S', 'D'],
        action: 'Pan camera',
        note: 'Moves in screen space.',
      },
      {
        keys: ['Middle click'],
        action: 'Pan camera',
        note: 'Drag with middle mouse button, or hold Space while left-dragging.',
      },
      {
        keys: ['Right click'],
        action: 'Orbit camera',
        note: 'Drag with the right mouse button.',
      },
    ],
  },
]

const ZH_SHORTCUTS: ShortcutCatalogCategory[] = [
  {
    title: '编辑器导航',
    shortcuts: [
      { keys: ['1'], action: '切换到场地阶段' },
      { keys: ['2'], action: '切换到结构阶段' },
      { keys: ['3'], action: '切换到软装阶段' },
      { keys: ['F'], action: '切换到软装层' },
      { keys: ['Z'], action: '切换到区域层' },
      { keys: ['Cmd/Ctrl', 'Arrow Up'], action: '选择建筑中的上一层' },
      { keys: ['Cmd/Ctrl', 'Arrow Down'], action: '选择建筑中的下一层' },
      { keys: ['Cmd/Ctrl', 'B'], action: '显示/隐藏侧栏' },
    ],
  },
  {
    title: '模式与历史',
    shortcuts: [
      { keys: ['V'], action: '切换到选择模式' },
      { keys: ['B'], action: '切换到建造模式' },
      { keys: ['M'], action: '激活上次使用的测量工具' },
      { keys: ['X'], action: '切换到删除模式' },
      { keys: ['Esc'], action: '取消当前工具并返回选择模式' },
      { keys: ['Delete / Backspace'], action: '删除选中对象' },
      { keys: ['Cmd/Ctrl', 'Z'], action: '撤销' },
      { keys: ['Cmd/Ctrl', 'Shift', 'Z'], action: '重做' },
    ],
  },
  {
    title: '选择',
    shortcuts: [
      {
        keys: ['Cmd/Ctrl', 'C'],
        action: '复制选中对象',
        note: '可复制到其他楼层、项目或浏览器标签页。',
      },
      {
        keys: ['Cmd/Ctrl', 'X'],
        action: '剪切选中对象',
        note: '复制到剪贴板后从当前场景移除。',
      },
      {
        keys: ['Cmd/Ctrl', 'V'],
        action: '粘贴并放置对象',
        note: '光标下显示预览，点击放置，Esc 取消。',
      },
      {
        keys: ['Cmd/Ctrl', 'Left click'],
        action: '多选中添加或移除对象',
        note: '适用于 3D 视图、平面图和场景图。',
      },
      {
        keys: ['Shift', 'Left click'],
        action: '画布多选中添加或移除对象',
        note: '在场景图中 Shift 点击可范围选择。',
      },
      {
        keys: ['Left click'],
        action: '移动整个多选',
        note: '选中 2 个以上对象时可拖拽移动。',
      },
      {
        keys: ['R', 'T'],
        action: '将多选绕中心旋转 ±45°',
        note: '移动过程中也可使用。',
      },
      { keys: ['Esc'], action: '清除选择', note: '点击空白处效果相同。' },
    ],
  },
  {
    title: '直接操作',
    shortcuts: [
      {
        keys: ['Cmd/Ctrl', 'Left click'],
        action: '移动光标下的可移动对象',
        note: '在选择模式下单选后拖拽。',
      },
      {
        keys: ['Cmd/Ctrl', 'Right click'],
        action: '旋转光标下的对象',
        note: '默认按 15° 步进吸附。',
      },
      {
        keys: ['Cmd/Ctrl', 'Shift', 'Right click'],
        action: '自由旋转',
        note: '拖拽时按住 Shift 取消角度步进。',
      },
    ],
  },
  {
    title: '绘制工具',
    shortcuts: [
      { keys: ['Shift'], action: '绕过引导吸附与角度约束', note: '进行操作时按住。' },
      { keys: ['Shift'], action: '自由旋转，绕过 15° 步进', note: '拖拽旋转手柄时按住。' },
    ],
  },
  {
    title: '物品放置',
    shortcuts: [
      { keys: ['R', 'T'], action: '旋转物品；选中门时 R 开关、T 关闭' },
      { keys: ['E'], action: '操作选中节点（门、窗、柜门等）' },
      { keys: ['Shift'], action: '临时绕过放置校验', note: '放置时按住。' },
    ],
  },
  {
    title: '相机',
    shortcuts: [
      { keys: ['W', 'A', 'S', 'D'], action: '平移相机', note: '按屏幕方向移动。' },
      { keys: ['Middle click'], action: '平移相机', note: '中键拖拽，或按住空格左键拖拽。' },
      { keys: ['Right click'], action: '环绕相机', note: '右键拖拽。' },
    ],
  },
]

export function getShortcutCategories(locale: EditorLocale): ShortcutCatalogCategory[] {
  return locale === 'zh' ? ZH_SHORTCUTS : EN_SHORTCUTS
}
