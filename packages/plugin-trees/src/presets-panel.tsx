'use client'

import { useScene } from '@pascal-app/core'
import {
  SegmentedControl,
  SliderControl,
  ToggleControl,
  translateUi,
  useEditor,
  useLocale,
} from '@pascal-app/editor'
import { FLOWER_PRESET_LIST } from './flower-presets'
import type { FlowerPreset } from './flower-schema'
import { GRASS_PRESET_LIST } from './grass-presets'
import type { GrassPreset } from './grass-schema'
import { TREE_PRESET_LIST } from './presets'
import type { TreePreset } from './schema'
import { type TreesPanelMode as Mode, useTreesStore } from './store'

const KIND: Record<Mode, string> = {
  trees: 'trees:tree',
  flowers: 'trees:flower',
  grass: 'trees:grass',
}

const setPluginTool = (tool: string) => {
  const setTool = useEditor.getState().setTool as (value: string) => void
  setTool(tool)
}

function useTu() {
  const { locale } = useLocale()
  return (text: string) => translateUi(locale, text)
}

export default function TreesPanel() {
  const tu = useTu()
  const mode = useTreesStore((s) => s.mode)
  const setMode = useTreesStore((s) => s.setMode)
  const activeTool = useEditor((s) => s.tool)
  const count = useScene(
    (s) => Object.values(s.nodes).filter((n) => (n.type as string) === KIND[mode]).length,
  )

  const arming = activeTool === KIND[mode]

  const hint = arming
    ? tu('Click the ground to plant. Press Esc to stop.')
    : mode === 'grass'
      ? tu('Pick a grass, then click the ground.')
      : mode === 'trees'
        ? tu('Pick a tree, then click the ground.')
        : tu('Pick a flower, then click the ground.')

  return (
    <div className="flex flex-col gap-4 p-4 text-sidebar-foreground">
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-base">{tu('Nature')}</h2>
          <span className="rounded-full bg-sidebar-accent px-2 py-0.5 text-sidebar-foreground/70 text-xs">
            {tu(`${count} planted`)}
          </span>
        </div>
        <SegmentedControl
          onChange={setMode}
          options={[
            { label: tu('Trees'), value: 'trees' },
            { label: tu('Flowers'), value: 'flowers' },
            { label: tu('Grass'), value: 'grass' },
          ]}
          value={mode}
        />
        <p className="text-sidebar-foreground/50 text-xs">{hint}</p>
      </header>

      {mode === 'trees' && <TreesSection arming={arming} tu={tu} />}
      {mode === 'flowers' && <FlowersSection arming={arming} tu={tu} />}
      {mode === 'grass' && <GrassSection arming={arming} tu={tu} />}
    </div>
  )
}

function TreesSection({ arming, tu }: { arming: boolean; tu: (text: string) => string }) {
  const selected = useTreesStore((s) => s.preset)
  const size = useTreesStore((s) => s.size)
  const height = useTreesStore((s) => s.height)
  const foliageDensity = useTreesStore((s) => s.foliageDensity)
  const trunkThickness = useTreesStore((s) => s.trunkThickness)
  const leafless = useTreesStore((s) => s.leafless)

  const activate = (preset: TreePreset) => {
    useTreesStore.getState().setPreset(preset)
    setPluginTool('trees:tree')
    useEditor.getState().setMode('build')
  }

  return (
    <>
      <PresetGrid
        items={TREE_PRESET_LIST}
        onPick={activate}
        selected={arming ? selected : null}
        tu={tu}
      />
      {selected !== 'trellis' && (
        <div className="flex flex-col gap-2">
          <SegmentedControl
            onChange={useTreesStore.getState().setSize}
            options={[
              { label: 'S', value: 'small' },
              { label: 'M', value: 'medium' },
              { label: 'L', value: 'large' },
            ]}
            value={size}
          />
        </div>
      )}
      <div className="flex flex-col gap-0.5">
        <SliderControl
          label={tu('Height')}
          max={15}
          min={1}
          onChange={useTreesStore.getState().setHeight}
          precision={1}
          restoreOnCommit={false}
          step={0.5}
          unit="m"
          value={height}
        />
        {!leafless && (
          <SliderControl
            label={tu('Foliage')}
            max={1.5}
            min={0}
            onChange={useTreesStore.getState().setFoliageDensity}
            precision={1}
            restoreOnCommit={false}
            step={0.1}
            value={foliageDensity}
          />
        )}
        <SliderControl
          label={tu('Trunk')}
          max={2.5}
          min={0.3}
          onChange={useTreesStore.getState().setTrunkThickness}
          precision={1}
          restoreOnCommit={false}
          step={0.1}
          value={trunkThickness}
        />
        <ToggleControl
          checked={leafless}
          label={tu('Bare (leafless)')}
          onChange={useTreesStore.getState().setLeafless}
        />
      </div>
    </>
  )
}

function FlowersSection({ arming, tu }: { arming: boolean; tu: (text: string) => string }) {
  const selected = useTreesStore((s) => s.flowerPreset)
  const height = useTreesStore((s) => s.flowerHeight)

  const activate = (preset: FlowerPreset) => {
    useTreesStore.getState().setFlowerPreset(preset)
    setPluginTool('trees:flower')
    useEditor.getState().setMode('build')
  }

  return (
    <>
      <PresetGrid
        items={FLOWER_PRESET_LIST}
        onPick={activate}
        selected={arming ? selected : null}
        tu={tu}
      />
      <SliderControl
        label={tu('Height')}
        max={2}
        min={0.2}
        onChange={useTreesStore.getState().setFlowerHeight}
        precision={2}
        restoreOnCommit={false}
        step={0.05}
        unit="m"
        value={height}
      />
    </>
  )
}

function GrassSection({ arming, tu }: { arming: boolean; tu: (text: string) => string }) {
  const selected = useTreesStore((s) => s.grassPreset)
  const height = useTreesStore((s) => s.grassHeight)

  const activate = (preset: GrassPreset) => {
    useTreesStore.getState().setGrassPreset(preset)
    setPluginTool('trees:grass')
    useEditor.getState().setMode('build')
  }

  return (
    <>
      <PresetGrid
        items={GRASS_PRESET_LIST}
        onPick={activate}
        selected={arming ? selected : null}
        tu={tu}
      />
      <SliderControl
        label={tu('Height')}
        max={2}
        min={0.1}
        onChange={useTreesStore.getState().setGrassHeight}
        precision={2}
        restoreOnCommit={false}
        step={0.05}
        unit="m"
        value={height}
      />
    </>
  )
}

function PresetGrid<T extends string>({
  items,
  selected,
  onPick,
  tu,
}: {
  items: ReadonlyArray<{ id: T; label: string; thumbnail: string }>
  selected: T | null
  onPick: (id: T) => void
  tu: (text: string) => string
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {items.map((item) => {
        const isSelected = selected === item.id
        return (
          <button
            className={`group relative flex flex-col gap-2 rounded-xl border p-2 transition-all ${
              isSelected
                ? 'border-sidebar-ring bg-sidebar-accent shadow-sm'
                : 'border-sidebar-border hover:border-sidebar-ring/50 hover:bg-sidebar-accent/40'
            }`}
            key={item.id}
            onClick={() => onPick(item.id)}
            type="button"
          >
            <img
              alt=""
              aria-hidden
              className="aspect-square w-full rounded-lg bg-[#f3f4f6] object-cover ring-1 ring-black/10 transition-transform group-hover:scale-[1.02]"
              src={item.thumbnail}
            />
            <span className="pl-0.5 font-medium text-xs">{tu(item.label)}</span>
            {isSelected && (
              <span className="absolute top-3 right-3 h-2 w-2 rounded-full bg-sidebar-ring ring-2 ring-sidebar-accent" />
            )}
          </button>
        )
      })}
    </div>
  )
}
