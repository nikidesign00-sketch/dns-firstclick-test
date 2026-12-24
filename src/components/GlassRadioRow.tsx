import { useRef, useState } from 'react'
import { useGlassCap } from './liquid-glass/controls/Checkbox'

const BOX = 100

export type GlassRadioRowProps = {
  name: string
  value: string
  label: string
  checked: boolean
  onSelect: () => void
  hoverMs?: number
  pressScale?: number
  pressMs?: number
  style?: React.CSSProperties
  className?: string
}

export function GlassRadioRow({
  name,
  value,
  label,
  checked,
  onSelect,
  hoverMs = 1080,
  pressScale = 0.97,
  pressMs = 260,
  style,
  className = '',
}: GlassRadioRowProps) {
  const [hovered, setHovered] = useState(false)
  const [isPressed, setIsPressed] = useState(false)
  const pressedRef = useRef(false)
  const showGlass = checked || hovered

  // Exact verbatim Checkbox shape="circle" cap & checkmark (box 20 * CAP 1.2 = 24px, matching the idle 24px circle)
  const glassCap = useGlassCap({
    box: 20,
    radius: BOX / 2,
    on: checked,
    pressed: () => pressedRef.current,
    swell: 1.18,
    drawMark(ctx, progress, cx, cy, b) {
      if (progress <= 0.02) return
      const pts = [
        [-0.27, 0.02],
        [-0.08, 0.2],
        [0.29, -0.2],
      ].map(([px, py]) => [cx + px * b, cy + py * b])
      const l1 = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1])
      const l2 = Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1])
      ctx.save()
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = b * 0.13
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.setLineDash([l1 + l2, l1 + l2])
      ctx.lineDashOffset = (l1 + l2) * (1 - progress)
      ctx.beginPath()
      ctx.moveTo(pts[0][0], pts[0][1])
      ctx.lineTo(pts[1][0], pts[1][1])
      ctx.lineTo(pts[2][0], pts[2][1])
      ctx.stroke()
      ctx.restore()
    },
    mark: (
      <svg
        viewBox="0 0 100 100"
        fill="none"
        stroke="#ffffff"
        strokeWidth="13"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="absolute -inset-px"
      >
        <path d="M23 52 42 70 79 30" />
      </svg>
    ),
  })

  return (
    <label
      style={{
        ...style,
        transform: isPressed && pressScale < 1 ? `scale3d(${pressScale}, ${pressScale}, 1)` : 'scale3d(1, 1, 1)',
        transition: `transform ${pressMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
        willChange: 'transform',
      }}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => {
        setHovered(false)
        pressedRef.current = false
        setIsPressed(false)
      }}
      onPointerDown={() => {
        pressedRef.current = true
        setIsPressed(true)
      }}
      onPointerUp={() => {
        pressedRef.current = false
        setIsPressed(false)
      }}
      onPointerCancel={() => {
        pressedRef.current = false
        setIsPressed(false)
      }}
      className={`flex h-[52px] w-full cursor-pointer items-center gap-[10px] rounded-full bg-white px-[14px] py-[12px] text-[#141414] select-none ${className}`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onSelect}
        className="sr-only"
      />
      <span className="relative size-[24px] shrink-0">
        {/* Flat grey matching the #f4f4f5 page background while idle and unchecked */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[#f4f4f5] will-change-[opacity]"
          style={{
            opacity: showGlass ? 0 : 1,
            transition: `opacity ${hoverMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
          }}
        />
        {/* Verbatim UI kit Liquid Glass circle cap — 20px box * 1.2 CAP = 24px, exact match to idle circle */}
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center will-change-[opacity]"
          style={{
            opacity: showGlass ? 1 : 0,
            transition: `opacity ${hoverMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
          }}
        >
          <span className="relative size-[20px]">{glassCap}</span>
        </span>
      </span>
      <span className="font-display text-[15px] leading-6 font-normal text-[#141414]">
        {label}
      </span>
    </label>
  )
}
