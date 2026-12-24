import { useState } from 'react'

export type MotionConfig = {
  durationMs: number
  staggerMs: number
  offsetY: number
  hoverGlassMs: number
  pressScale: number
  pressMs: number
  preset: 'drawer' | 'easeOut' | 'smooth' | 'expoOut' | 'custom'
  curve: [number, number, number, number]
}

export const CURVE_PRESETS: Record<Exclude<MotionConfig['preset'], 'custom'>, { label: string; bezier: [number, number, number, number] }> = {
  drawer: { label: 'iOS Sheet', bezier: [0.32, 0.72, 0, 1] },
  easeOut: { label: 'Ease Out', bezier: [0.23, 1, 0.32, 1] },
  smooth: { label: 'Smooth', bezier: [0.25, 0.1, 0.25, 1] },
  expoOut: { label: 'Expo Out', bezier: [0.16, 1, 0.3, 1] },
}

export const DEFAULT_MOTION: MotionConfig = {
  durationMs: 830,
  staggerMs: 125,
  offsetY: 16,
  hoverGlassMs: 1080,
  pressScale: 0.97,
  pressMs: 260,
  preset: 'drawer',
  curve: [0.32, 0.72, 0, 1],
}

export function MotionTuner({
  config,
  onChange,
  onReplay,
}: {
  config: MotionConfig
  onChange: (next: MotionConfig) => void
  onReplay: () => void
}) {
  const [open, setOpen] = useState(true)
  const [copied, setCopied] = useState(false)
  const [x1, y1, x2, y2] = config.curve
  const bezierStr = `cubic-bezier(${x1.toFixed(2)}, ${y1.toFixed(2)}, ${x2.toFixed(2)}, ${y2.toFixed(2)})`

  const copyConfig = () => {
    const text = `duration: ${config.durationMs}ms\nstagger: ${config.staggerMs}ms\noffsetY: ${config.offsetY}px\nhoverGlass: ${config.hoverGlassMs}ms\npressScale: ${config.pressScale.toFixed(3)}\npressMs: ${config.pressMs}ms\neasing: ${bezierStr}`
    navigator.clipboard?.writeText(text).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 1200)
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed right-4 bottom-4 z-50 cursor-pointer rounded-full border border-black/10 bg-white px-4 py-2 text-[13px] font-medium text-[#111111] shadow-[0_8px_24px_rgba(0,0,0,0.08)]"
      >
        Анимация
      </button>
    )
  }

  const slider = (label: string, value: number, min: number, max: number, step: number, unit: string, onVal: (v: number) => void) => (
    <label className="flex flex-col gap-1">
      <span className="flex items-center justify-between text-[12px] leading-tight">
        <span className="text-[#6c6c6c]">{label}</span>
        <span className="font-mono text-[11px] font-medium text-[#111111] tabular-nums">
          {value}
          {unit}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onVal(+e.target.value)}
        className="h-4 w-full cursor-pointer appearance-none bg-transparent [&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-[#e8e8ec] [&::-webkit-slider-thumb]:-mt-[5px] [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#111111]"
      />
    </label>
  )

  return (
    <aside className="fixed right-4 bottom-4 z-50 w-[308px] rounded-[20px] border border-black/[0.08] bg-white/95 p-4 shadow-[0_14px_40px_rgba(0,0,0,0.1)] backdrop-blur-md">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[13px] font-semibold text-[#111111]">Настройка анимации</span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="cursor-pointer rounded-full px-2 py-0.5 text-[12px] text-[#6c6c6c] hover:bg-[#f4f4f5]"
        >
          Свернуть
        </button>
      </div>

      <div className="mb-3 flex flex-col gap-2">
        {slider('Вход (длительность)', config.durationMs, 150, 2000, 10, ' мс', (v) =>
          onChange({ ...config, durationMs: v }),
        )}
        {slider('Шаг между блоками', config.staggerMs, 0, 250, 5, ' мс', (v) =>
          onChange({ ...config, staggerMs: v }),
        )}
        {slider('Сдвиг снизу (Y)', config.offsetY, 0, 48, 1, ' px', (v) =>
          onChange({ ...config, offsetY: v }),
        )}
        {slider('Ховер в стекло', config.hoverGlassMs, 100, 1500, 20, ' мс', (v) =>
          onChange({ ...config, hoverGlassMs: v }),
        )}
        {slider('Нажатие (масштаб)', config.pressScale, 0.92, 1, 0.005, '', (v) =>
          onChange({ ...config, pressScale: v }),
        )}
        {slider('Нажатие (скорость)', config.pressMs, 80, 600, 10, ' мс', (v) =>
          onChange({ ...config, pressMs: v }),
        )}
      </div>

      <div className="mb-2.5 grid grid-cols-4 gap-1">
        {(Object.keys(CURVE_PRESETS) as Array<keyof typeof CURVE_PRESETS>).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => onChange({ ...config, preset: key, curve: CURVE_PRESETS[key].bezier })}
            className={`cursor-pointer rounded-full px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
              config.preset === key ? 'bg-[#111111] text-white' : 'bg-[#f4f4f5] text-[#444] hover:bg-[#e8e8ec]'
            }`}
          >
            {CURVE_PRESETS[key].label}
          </button>
        ))}
      </div>

      {/* Live Bezier SVG preview + fine handles */}
      <div className="mb-3 flex items-center gap-3 rounded-[12px] bg-[#f4f4f5] p-2.5">
        <svg viewBox="0 0 100 100" className="size-[60px] shrink-0 overflow-visible rounded-[8px] bg-white p-1.5">
          <line x1="0" y1="100" x2="100" y2="0" stroke="rgba(0,0,0,0.08)" strokeDasharray="3 3" strokeWidth="1.5" />
          <line x1="0" y1="100" x2={x1 * 100} y2={(1 - y1) * 100} stroke="#3c19ff" strokeWidth="1.2" opacity="0.5" />
          <line x1="100" y1="0" x2={x2 * 100} y2={(1 - y2) * 100} stroke="#3c19ff" strokeWidth="1.2" opacity="0.5" />
          <path
            d={`M 0 100 C ${x1 * 100} ${(1 - y1) * 100}, ${x2 * 100} ${(1 - y2) * 100}, 100 0`}
            fill="none"
            stroke="#111111"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx={x1 * 100} cy={(1 - y1) * 100} r="4" fill="#3c19ff" />
          <circle cx={x2 * 100} cy={(1 - y2) * 100} r="4" fill="#3c19ff" />
        </svg>
        <div className="grid flex-1 grid-cols-2 gap-x-3 gap-y-2">
          {([
            ['x1', 0, 0, 1],
            ['y1', 1, 0, 1.4],
            ['x2', 2, 0, 1],
            ['y2', 3, 0, 1.4],
          ] as const).map(([name, i, min, max]) => (
            <label key={name} className="flex flex-col gap-0.5 text-[10px] text-[#6c6c6c]">
              <span className="flex justify-between font-mono leading-none tabular-nums">
                <span>{name}</span>
                <span>{config.curve[i].toFixed(2)}</span>
              </span>
              <input
                type="range"
                min={min}
                max={max}
                step={0.01}
                value={config.curve[i]}
                onChange={(e) => {
                  const next = [...config.curve] as [number, number, number, number]
                  next[i] = +e.target.value
                  onChange({ ...config, preset: 'custom', curve: next })
                }}
                className="h-3.5 w-full cursor-pointer appearance-none bg-transparent [&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-black/15 [&::-webkit-slider-thumb]:-mt-1 [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#3c19ff]"
              />
            </label>
          ))}
        </div>
      </div>

      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={onReplay}
          className="flex-1 cursor-pointer rounded-full bg-[#111111] py-2 text-[12px] font-semibold text-white hover:bg-[#262626]"
        >
          Повторить
        </button>
        <button
          type="button"
          onClick={copyConfig}
          className="flex-1 cursor-pointer rounded-full bg-[#f4f4f5] py-2 text-[12px] font-semibold text-[#111111] hover:bg-[#e8e8ec]"
        >
          {copied ? 'Скопировано' : 'Копировать'}
        </button>
      </div>
    </aside>
  )
}
