import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { GlassRadioRow } from './components/GlassRadioRow'
import { DEFAULT_MOTION, MotionTuner, type MotionConfig } from './components/MotionTuner'
import { GlassBadge } from './components/liquid-glass/glass-badge'
import { GlassButton } from './components/liquid-glass/glass-button'
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from './components/liquid-glass/glass-button-group'
import { GlassCard } from './components/liquid-glass/glass-card'
import {
  GlassPopover,
  GlassPopoverClose,
  GlassPopoverContent,
  GlassPopoverTrigger,
} from './components/liquid-glass/glass-popover'
import { GlassSurfaceProvider } from './components/liquid-glass/glass-surface'
import { sweepFrom, sweepPage } from './components/liquid-glass/glass-sweep'
import { GlassTabs, type GlassTabOption } from './components/liquid-glass/glass-tabs'
import { ParticleObject } from './components/canvas-ui/ParticleObject'

const ENDPOINT_URL = 'https://script.google.com/macros/s/AKfycbwzf38bh4nR75UHrat-b__GVZIhuLi_8GfMmRNeY8KwWjP6kD99s4p2RTMA2idKM-tf/exec'
const STORAGE_KEY = 'dns_fc_results_lg_v1'
const PARTICIPANT_KEY = 'dns_fc_participant_v1'
const ATTEMPT_KEY = 'dns_fc_attempt_v1'
const SESSION_STATE_KEY = 'dns_fc_session_v1'
const UNSENT_KEY = 'dns_fc_unsent_v1'
const SWEEP_GREEN = ['#009646', '#35ba00', '#8ceb5a', '#c4ff78']
const LIGHT_CARD_OPTICS = {
  frame: true,
  borderColor: '#ffffff',
  borderAlpha: 0.95,
  borderWidth: 1,
  frostMix: 0.92,
  bendDepth: 0.7,
  bendCurve: 12,
  dark: {
    tintColor: '#ffffff',
    tint: 0.88,
    borderColor: '#ffffff',
    borderAlpha: 0.95,
    outlineAlpha: 0,
  },
}

type Box = { x: number; y: number; w: number; h: number; label: string; tagBottom?: boolean }
type Step2 = {
  img: string
  bubbleTitle: string
  bubbleText: string
  prompt: string
  targets: Box[]
  distractors: Box[]
}
type TaskDef = {
  id: string
  img: string
  prompt: string
  followup: string
  targets: Box[]
  distractors: Box[]
  probe?: Box[]
  step2?: Step2
}

const TASKS: TaskDef[] = [
  {
    id: 't1',
    img: './screens/t1-empty.png',
    prompt: 'Нужен игровой ПК до\u00A0180\u00A0000\u00A0₽, но\u00A0в\u00A0деталях вы\u00A0не\u00A0разбираетесь. С\u00A0чего\u00A0начнёте?',
    followup: 'Что ожидали открыть?',
    targets: [{ x: 1.67, y: 25.11, w: 70.83, h: 12.22, label: 'Не знаете, с чего начать?' }],
    distractors: [{ x: 1.67, y: 45.78, w: 70.83, h: 8.22, label: 'Слот «Процессор»' }],
  },
  {
    id: 't2',
    img: './screens/t2-conflict.png',
    prompt: 'Сборка почти готова. Проверьте, всё\u00A0ли совместимо.',
    followup: 'Какую ошибку заметили и\u00A0что искали дальше?',
    targets: [
      { x: 73.96, y: 41.83, w: 22.22, h: 11.78, label: 'Как исправить' },
      { x: 42.57, y: 64.44, w: 8.95, h: 2.89, label: 'Несовместимо' },
    ],
    distractors: [{ x: 73.96, y: 59.7, w: 22.22, h: 5.78, label: 'Перейти к оформлению' }],
    step2: {
      img: './screens/t2-modal.png',
      bubbleTitle: 'Открылось окно с причиной ошибки',
      bubbleText: 'Открылось окно с\u00A0причиной ошибки. Куда нажмёте, чтобы её\u00A0исправить?',
      prompt: 'Куда нажмёте, чтобы исправить сборку?',
      targets: [{ x: 56.73, y: 60.0, w: 9.7, h: 4.89, label: 'Заменить корпус' }],
      distractors: [
        { x: 60.53, y: 53.28, w: 7.01, h: 3.11, label: 'Другие корпуса' },
        { x: 65.31, y: 31.72, w: 2.78, h: 4.44, label: 'Закрыть' },
      ],
    },
  },
  {
    id: 't3',
    img: './screens/t3-opt.png',
    prompt: 'Хотите проверить, потянет\u00A0ли ПК игры и\u00A0монтаж. Куда нажмёте?',
    followup: 'Что ждали увидеть после клика?',
    targets: [
      { x: 65.58, y: 26.78, w: 4.77, h: 2.22, label: 'Подробнее' },
      { x: 2.78, y: 30.22, w: 13.07, h: 5.44, label: 'Игры' },
      { x: 16.4, y: 30.22, w: 13.07, h: 5.44, label: 'Blender' },
      { x: 30.03, y: 30.22, w: 13.07, h: 5.44, label: 'Монтаж' },
      { x: 43.65, y: 30.22, w: 13.07, h: 5.44, label: 'Офис' },
      { x: 57.28, y: 30.22, w: 13.07, h: 5.44, label: 'VS Code', tagBottom: true },
    ],
    distractors: [],
    probe: [{ x: 73.96, y: 41.83, w: 22.22, h: 4.44, label: 'Все детали совместимы' }],
  },
  {
    id: 't4',
    img: './screens/t4-results.png',
    prompt: 'Нужно сравнить 3\u00A0сборки именно\u00A0в\u00A0CS2. Куда нажмёте?',
    followup: 'Что помогло или\u00A0помешало выбрать место?',
    targets: [
      { x: 25.9, y: 69.89, w: 5.44, h: 2.22, label: 'Выбрать игры' },
      { x: 58.15, y: 69.89, w: 5.44, h: 2.22, label: 'Выбрать игры' },
      { x: 90.39, y: 69.89, w: 5.44, h: 2.22, label: 'Выбрать игры' },
    ],
    distractors: [
      { x: 89.8, y: 19.0, w: 7.49, h: 3.11, label: 'Сравнить сборки' },
      { x: 3.13, y: 62.78, w: 28.22, h: 5.33, label: 'Открыть сборку' },
      { x: 35.37, y: 62.78, w: 28.22, h: 5.33, label: 'Открыть сборку' },
      { x: 67.62, y: 62.78, w: 28.22, h: 5.33, label: 'Открыть сборку' },
    ],
  },
  {
    id: 't5',
    img: './screens/t5-home.png',
    prompt: 'Вам нужно собрать ПК под\u00A0себя. Куда нажмёте на\u00A0главной?',
    followup: 'Что сразу бросилось в глаза?',
    targets: [
      { x: 50.28, y: 18.67, w: 12.78, h: 22.89, label: 'Собрать ПК' },
      { x: 93.68, y: 91.56, w: 3.89, h: 6.22, label: 'Маскот' },
    ],
    distractors: [{ x: 23.68, y: 9.33, w: 42.64, h: 2.67, label: 'Поиск по сайту' }],
  },
]

const EXP_OPTIONS: readonly GlassTabOption<'1-2' | '3' | '4-5'>[] = [
  { value: '1-2', label: 'Почти не разбираюсь' },
  { value: '3', label: 'Ориентируюсь по названиям, не собирал сам' },
  { value: '4-5', label: 'Могу собрать ПК сам' },
]

const DES_OPTIONS: readonly GlassTabOption<'yes' | 'no'>[] = [
  { value: 'yes', label: 'Да' },
  { value: 'no', label: 'Нет' },
]

const CONF_OPTIONS: readonly GlassTabOption<'1' | '2' | '3' | '4' | '5'>[] = [
  { value: '1', label: '1' },
  { value: '2', label: '2' },
  { value: '3', label: '3' },
  { value: '4', label: '4' },
  { value: '5', label: '5' },
]

type ClickRecord = {
  participant_id: string
  attempt: number
  is_repeat: boolean
  session_id: string
  ts: string
  exp: string
  is_designer: string
  task_id: string
  task_order: number
  sub_step: number
  x_pct: number
  y_pct: number
  read_ms: number
  first_click_ms: number
  aoi_hit: 'target' | 'distractor' | 'probe' | 'miss'
  aoi_label: string
  confidence: string
  comment: string
  viewport_w: number
  viewport_h: number
}

type PersistedSession = {
  sessionId: string
  attempt: number
  screen: 'intro' | 'task' | 'done'
  exp: '1-2' | '3' | '4-5' | null
  isDesigner: 'no' | 'yes' | null
  orderIds: string[]
  taskIdx: number
  subStep: 1 | 2
  started: boolean
  step2Bubble: boolean
  pending: ClickRecord | null
  confidence: '1' | '2' | '3' | '4' | '5' | null
  comment: string
  records: ClickRecord[]
  saveStatus: 'local' | 'sent' | 'err' | ''
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

function getOrCreateParticipantId() {
  try {
    const existing = localStorage.getItem(PARTICIPANT_KEY)
    if (existing) return existing
    const next = makeId('p')
    localStorage.setItem(PARTICIPANT_KEY, next)
    return next
  } catch {
    return makeId('p')
  }
}

function readAttemptCount() {
  try {
    const n = parseInt(localStorage.getItem(ATTEMPT_KEY) || '1', 10)
    return Number.isFinite(n) && n >= 1 ? n : 1
  } catch {
    return 1
  }
}

function loadSessionState(forceFresh: boolean): PersistedSession | null {
  if (forceFresh) return null
  try {
    const raw = localStorage.getItem(SESSION_STATE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PersistedSession
    if (!parsed || !parsed.sessionId || !Array.isArray(parsed.orderIds)) return null
    return parsed
  } catch {
    return null
  }
}

const inBox = (x: number, y: number, b: Box) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h

function classify(x: number, y: number, view: { targets: Box[]; distractors: Box[]; probe?: Box[] }) {
  for (const b of view.targets) if (inBox(x, y, b)) return { hit: 'target' as const, label: b.label }
  for (const b of view.distractors) if (inBox(x, y, b)) return { hit: 'distractor' as const, label: b.label }
  for (const b of view.probe || []) if (inBox(x, y, b)) return { hit: 'probe' as const, label: b.label }
  return { hit: 'miss' as const, label: 'мимо зон' }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function toCsv(rows: ClickRecord[]) {
  const head =
    'participant_id,attempt,is_repeat,session_id,ts,exp,is_designer,task_id,task_order,sub_step,x_pct,y_pct,read_ms,first_click_ms,aoi_hit,aoi_label,confidence,viewport_w,viewport_h,comment'
  return [
    head,
    ...rows.map((r) =>
      [
        r.participant_id || '',
        r.attempt || 1,
        r.is_repeat ? 'TRUE' : 'FALSE',
        r.session_id,
        r.ts,
        r.exp,
        r.is_designer,
        r.task_id,
        r.task_order,
        r.sub_step,
        r.x_pct,
        r.y_pct,
        r.read_ms,
        r.first_click_ms,
        r.aoi_hit,
        `"${r.aoi_label.replace(/"/g, '""')}"`,
        r.confidence,
        r.viewport_w,
        r.viewport_h,
        `"${r.comment.replace(/[\r\n]+/g, ' ').replace(/"/g, '""')}"`,
      ].join(','),
    ),
  ].join('\n')
}

function HoverGlassButton({
  children,
  onClick,
  hoverMs = 1080,
}: {
  children: string
  onClick: () => void
  hoverMs?: number
}) {
  const [hovered, setHovered] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [settling, setSettling] = useState(false)
  const wrapRef = useRef<HTMLSpanElement>(null)
  const settleTimerRef = useRef<number>(0)

  useEffect(() => {
    if (!dragging) return
    const endDrag = (e: PointerEvent) => {
      setDragging(false)
      const r = wrapRef.current?.getBoundingClientRect()
      const inside = !!r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
      setHovered(inside)
      if (!inside) {
        setSettling(true)
        window.clearTimeout(settleTimerRef.current)
        settleTimerRef.current = window.setTimeout(() => setSettling(false), 320)
      }
    }
    window.addEventListener('pointerup', endDrag)
    window.addEventListener('pointercancel', endDrag)
    return () => {
      window.removeEventListener('pointerup', endDrag)
      window.removeEventListener('pointercancel', endDrag)
    }
  }, [dragging])

  useEffect(() => () => window.clearTimeout(settleTimerRef.current), [])

  const showGlass = hovered || dragging || settling
  return (
    <span
      ref={wrapRef}
      className="relative inline-flex h-[48px] items-center justify-center rounded-full"
      onPointerEnter={() => {
        window.clearTimeout(settleTimerRef.current)
        setSettling(false)
        setHovered(true)
      }}
      onPointerLeave={() => {
        if (!dragging) setHovered(false)
      }}
      onPointerDown={() => {
        window.clearTimeout(settleTimerRef.current)
        setSettling(false)
        setDragging(true)
      }}
    >
      {/* Flat grey visual underneath while idle */}
      <span
        aria-hidden
        className="font-display pointer-events-none inline-flex h-[48px] items-center justify-center rounded-full bg-[#f2f2f2] px-[32px] text-[15px] font-semibold text-[#202825] transition-opacity select-none"
        style={{
          opacity: showGlass ? 0 : 1,
          transitionDuration: `${hoverMs}ms`,
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {children}
      </span>
      {/* Real interactive Liquid Glass button on top: receives 100% of hover, wobble, press & pull physics */}
      <GlassButton
        material="tinted"
        size="lg"
        pull
        onClick={onClick}
        className="font-display absolute inset-0 h-[48px] bg-[#f2f2f2] px-[32px] text-[15px] font-semibold text-[#202825] will-change-[opacity]"
        style={{
          opacity: showGlass ? 1 : 0,
          transition: `opacity ${hoverMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
        }}
      >
        {children}
      </GlassButton>
    </span>
  )
}

function SpinningSeal({ icon = 'check' }: { icon?: 'check' | 'heart' }) {
  const src = icon === 'heart' ? './screens/heart.svg' : './screens/verified-seal.svg'
  return (
    <div className="relative h-[180px] w-[189px] shrink-0 select-none">
      <ParticleObject
        key={icon}
        src={src}
        className="absolute top-1/2 left-1/2 h-[336px] w-[336px] -translate-x-1/2 -translate-y-[calc(50%-12px)]"
        count={4800}
        size={1.9}
        sizeVariance={0.25}
        color="#141414"
        drift={0.6}
        radius={110}
        strength={1}
        swirl={0.6}
        spring={1}
        scale={3}
        floatIntensity={0.7}
        rotationIntensity={0.4}
        floatSpeed={1.6}
        orbit={false}
        zoom={false}
        autoRotate={false}
      />
    </div>
  )
}

export default function App() {
  const params = useMemo(() => new URLSearchParams(location.search), [])
  const initialSession = useMemo(() => loadSessionState(params.get('fresh') === '1'), [params])
  const [participantId] = useState(getOrCreateParticipantId)

  const [debugOn, setDebugOn] = useState(false)
  const [showAoi, setShowAoi] = useState(false)
  const tuneOn = params.get('tune') === '1'
  const doneIcon: 'check' | 'heart' = params.get('icon') === 'check' ? 'check' : 'heart'
  const [motion, setMotion] = useState<MotionConfig>(DEFAULT_MOTION)
  const [replayKey, setReplayKey] = useState(0)
  const [isNarrow, setIsNarrow] = useState(typeof window !== 'undefined' && window.innerWidth < 1150)

  const [attempt, setAttempt] = useState<number>(() => initialSession?.attempt || readAttemptCount())
  const [sessionId, setSessionId] = useState(() => initialSession?.sessionId || makeId('fc'))
  const [screen, setScreen] = useState<'intro' | 'task' | 'done'>(() => initialSession?.screen || 'intro')
  const [exp, setExp] = useState<'1-2' | '3' | '4-5' | null>(() => initialSession?.exp ?? null)
  const [isDesigner, setIsDesigner] = useState<'no' | 'yes' | null>(() => initialSession?.isDesigner ?? null)
  const [order, setOrder] = useState<TaskDef[]>(() => {
    if (initialSession?.orderIds?.length === TASKS.length) {
      const mapped = initialSession.orderIds.map((id) => TASKS.find((x) => x.id === id)).filter(Boolean) as TaskDef[]
      if (mapped.length === TASKS.length) return mapped
    }
    return params.get('seq') === '1' ? [...TASKS] : shuffle(TASKS)
  })
  const [taskIdx, setTaskIdx] = useState(() => {
    const idx = initialSession?.taskIdx ?? 0
    return idx >= 0 && idx < TASKS.length ? idx : 0
  })
  const [subStep, setSubStep] = useState<1 | 2>(() => (initialSession?.subStep === 2 ? 2 : 1))
  const [started, setStarted] = useState(() => initialSession?.started ?? false)
  const [step2Bubble, setStep2Bubble] = useState(() => initialSession?.step2Bubble ?? false)
  const [step2Exit, setStep2Exit] = useState(false)
  const [hintOpen, setHintOpen] = useState(false)
  const [pending, setPending] = useState<ClickRecord | null>(() => initialSession?.pending ?? null)
  const [confidence, setConfidence] = useState<'1' | '2' | '3' | '4' | '5' | null>(() => initialSession?.confidence ?? null)
  const [comment, setComment] = useState(() => initialSession?.comment ?? '')
  const [records, setRecords] = useState<ClickRecord[]>(() => initialSession?.records || [])
  const [saveStatus, setSaveStatus] = useState<'local' | 'sent' | 'err' | ''>(() => initialSession?.saveStatus || '')
  const [copied, setCopied] = useState(false)

  // Persist session state so F5 / accidental reload never wipes progress
  useEffect(() => {
    try {
      const state: PersistedSession = {
        sessionId,
        attempt,
        screen,
        exp,
        isDesigner,
        orderIds: order.map((x) => x.id),
        taskIdx,
        subStep,
        started,
        step2Bubble,
        pending,
        confidence,
        comment,
        records,
        saveStatus,
      }
      localStorage.setItem(SESSION_STATE_KEY, JSON.stringify(state))
    } catch {}
  }, [sessionId, attempt, screen, exp, isDesigner, order, taskIdx, subStep, started, step2Bubble, pending, confidence, comment, records, saveStatus])

  const readAtRef = useRef(performance.now())
  const readMsRef = useRef(0)
  const shownAtRef = useRef(performance.now())
  const frameRef = useRef<HTMLDivElement>(null)
  const step2ExitTimerRef = useRef<number>(0)

  useEffect(() => () => window.clearTimeout(step2ExitTimerRef.current), [])

  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 1150)
    const onKey = (e: KeyboardEvent) => {
      if (e.shiftKey && e.key.toLowerCase() === 'd') setDebugOn((v) => !v)
      if (e.key === 'Escape') setHintOpen(false)
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const t = order[taskIdx]
  const view = subStep === 2 && t.step2 ? t.step2 : t
  const backdropKind: 'default' | 'modal' | 'home' = view.img.includes('t2-modal')
    ? 'modal'
    : view.img.includes('t5-home')
      ? 'home'
      : 'default'

  // Preload & decode all task screenshots on mount so transitions never flash white
  useEffect(() => {
    const urls = new Set<string>()
    for (const task of TASKS) {
      urls.add(task.img)
      if (task.step2) urls.add(task.step2.img)
    }
    urls.forEach((url) => {
      const img = new Image()
      img.decoding = 'async'
      img.src = url
      img.decode?.().catch(() => {})
    })
  }, [])

  // Keep the outgoing screen painted underneath during crossfade (updated before paint)
  const [activeScreen, setActiveScreen] = useState<{ img: string; kind: 'default' | 'modal' | 'home' }>({
    img: view.img,
    kind: backdropKind,
  })
  const [prevScreen, setPrevScreen] = useState<{ img: string; kind: 'default' | 'modal' | 'home' } | null>(null)
  if (activeScreen.img !== view.img) {
    setPrevScreen(activeScreen)
    setActiveScreen({ img: view.img, kind: backdropKind })
  }
  useEffect(() => {
    if (!prevScreen) return
    const timer = window.setTimeout(() => setPrevScreen(null), 540)
    return () => window.clearTimeout(timer)
  }, [prevScreen])

  const numText = `${taskIdx + 1} из ${order.length}`
  const chipLabel = t.step2 && subStep === 2 ? `${numText}, шаг 2` : numText

  const handleStimClick = (ev: React.MouseEvent<HTMLDivElement>) => {
    if (!started || (step2Bubble && !step2Exit) || pending || !frameRef.current) return
    if (hintOpen) {
      setHintOpen(false)
      return
    }
    const r = frameRef.current.getBoundingClientRect()
    const x = +(((ev.clientX - r.left) / r.width) * 100).toFixed(2)
    const y = +(((ev.clientY - r.top) / r.height) * 100).toFixed(2)
    const ms = Math.round(performance.now() - shownAtRef.current)
    const res = classify(x, y, view)
    const rec: ClickRecord = {
      participant_id: participantId,
      attempt,
      is_repeat: attempt > 1,
      session_id: sessionId,
      ts: new Date().toISOString(),
      exp: exp || 'preview',
      is_designer: isDesigner || 'preview',
      task_id: t.id,
      task_order: taskIdx + 1,
      sub_step: subStep,
      x_pct: x,
      y_pct: y,
      read_ms: subStep === 1 ? readMsRef.current : 0,
      first_click_ms: ms,
      aoi_hit: res.hit,
      aoi_label: res.label,
      confidence: '',
      comment: '',
      viewport_w: window.innerWidth,
      viewport_h: window.innerHeight,
    }
    if (t.step2 && subStep === 1 && res.hit === 'target') {
      window.clearTimeout(step2ExitTimerRef.current)
      setRecords((prev) => [...prev, rec])
      setSubStep(2)
      setStep2Exit(false)
      setStep2Bubble(true)
      return
    }
    setPending(rec)
  }

  const handleNext = (btn?: HTMLElement | null) => {
    if (!pending) return
    const finalized: ClickRecord = { ...pending, confidence: confidence || '', comment: comment.trim() }
    const nextRecords = [...records, finalized]
    if (taskIdx + 1 < order.length) {
      setRecords(nextRecords)
      setPending(null)
      setConfidence(null)
      setComment('')
      setTaskIdx((i) => i + 1)
      setSubStep(1)
      setStarted(false)
      window.clearTimeout(step2ExitTimerRef.current)
      setStep2Exit(false)
      setStep2Bubble(false)
      setHintOpen(false)
      readAtRef.current = performance.now()
      return
    }
    try {
      const prev = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...prev, ...nextRecords]))
    } catch {}
    const commitDone = () => {
      flushSync(() => {
        setRecords(nextRecords)
        setPending(null)
        setConfidence(null)
        setComment('')
        setScreen('done')
      })
    }
    // Send to Google Sheets immediately in the background (keepalive survives tab close)
    // so the green sweep wave never stalls waiting for Apps Script cold starts.
    if (ENDPOINT_URL) {
      fetch(ENDPOINT_URL, {
        method: 'POST',
        // text/plain avoids CORS preflight on Google Apps Script web apps
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        keepalive: true,
        body: JSON.stringify({
          participant_id: participantId,
          attempt,
          sessionId,
          user_agent: navigator.userAgent,
          records: nextRecords,
        }),
      })
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`)
          setSaveStatus('sent')
        })
        .catch(() => {
          try {
            const q = JSON.parse(localStorage.getItem(UNSENT_KEY) || '[]')
            localStorage.setItem(UNSENT_KEY, JSON.stringify([...q, ...nextRecords]))
          } catch {}
          setSaveStatus('err')
        })
    } else {
      setSaveStatus('local')
    }
    const work = Promise.resolve()
    if (!btn || !sweepPage({ ...sweepFrom(btn, 'center'), from: 'center', colors: SWEEP_GREEN, work, change: commitDone })) {
      commitDone()
    }
  }

  const jumpTo = (key: string) => {
    if (key === 't2s2') {
      const idx = order.findIndex((x) => x.id === 't2')
      if (idx < 0) return
      window.clearTimeout(step2ExitTimerRef.current)
      setScreen('task')
      setTaskIdx(idx)
      setSubStep(2)
      setStarted(true)
      setStep2Exit(false)
      setStep2Bubble(true)
      setHintOpen(false)
      setPending(null)
      return
    }
    const idx = order.findIndex((x) => x.id === key)
    if (idx < 0) return
    window.clearTimeout(step2ExitTimerRef.current)
    setScreen('task')
    setTaskIdx(idx)
    setSubStep(1)
    setStarted(true)
    setStep2Exit(false)
    setStep2Bubble(false)
    setHintOpen(false)
    setPending(null)
    shownAtRef.current = performance.now()
  }

  const resetAll = () => {
    const nextAttempt = attempt + 1
    try {
      localStorage.setItem(ATTEMPT_KEY, String(nextAttempt))
      localStorage.removeItem(SESSION_STATE_KEY)
    } catch {}
    setAttempt(nextAttempt)
    setSessionId(makeId('fc'))
    setRecords([])
    setOrder(params.get('seq') === '1' || debugOn ? [...TASKS] : shuffle(TASKS))
    setScreen('intro')
    setTaskIdx(0)
    setExp(null)
    setIsDesigner(null)
    setStarted(false)
    setPending(null)
    setSubStep(1)
    window.clearTimeout(step2ExitTimerRef.current)
    setStep2Exit(false)
    setStep2Bubble(false)
    setHintOpen(false)
    setConfidence(null)
    setComment('')
    setSaveStatus('')
  }

  const downloadCsv = () => {
    let rows: ClickRecord[] = []
    try {
      rows = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    } catch {}
    if (!rows.length) rows = records
    const blob = new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'dns-firstclick.csv'
    a.click()
  }

  return (
    <GlassSurfaceProvider surface="hybrid">
      {isNarrow && !debugOn ? (
        <div className="lg-clean-bg flex min-h-dvh items-center justify-center p-6">
          <div className="w-full max-w-[440px] rounded-[28px] border border-black/[0.08] bg-white p-8 shadow-[0_12px_40px_rgba(0,0,0,0.06)]">
            <div className="mb-4 inline-flex items-center gap-2 text-xs font-medium text-[#6c6c6c]">
              <span className="size-[7px] rounded-full bg-[#3c19ff]" />
              Нужен компьютер
            </div>
            <h1 className="font-display m-0 mb-2 text-[30px] leading-[1.12] font-semibold tracking-[-0.025em]">
              Откройте ссылку с&nbsp;ПК
            </h1>
            <p className="m-0 mb-6 text-[15px] leading-relaxed text-[#6c6c6c]">
              Экраны показываются в&nbsp;размере от&nbsp;1280&nbsp;px. На&nbsp;телефоне кнопки слишком мелкие.
            </p>
            <GlassButton
              material="tinted"
              size="lg"
              className="bg-[#111111] text-white"
              onClick={() => {
                navigator.clipboard?.writeText(location.href).catch(() => {})
                setCopied(true)
              }}
            >
              {copied ? 'Скопировано' : 'Скопировать ссылку'}
            </GlassButton>
          </div>
        </div>
      ) : screen === 'intro' ? (
        <div
          className="lg-clean-bg flex min-h-dvh items-center justify-center p-6"
          style={
            {
              '--enter-dur': `${motion.durationMs}ms`,
              '--enter-y': `${motion.offsetY}px`,
              '--enter-ease': `cubic-bezier(${motion.curve.join(', ')})`,
            } as React.CSSProperties
          }
        >
          <div key={replayKey} className="flex w-full max-w-[460px] flex-col gap-[32px]">
            <div className="flex flex-col gap-[28px]">
              <div className="lux-in flex flex-col gap-[12px] px-[4px]" style={{ '--d': '0ms' } as React.CSSProperties}>
                <h1 className="font-display m-0 text-[32px] leading-[36px] font-semibold tracking-[-1px] text-[#111111]">
                  Проверка конфигуратора&nbsp;ПК
                </h1>
                <p className="font-display m-0 text-[17px] leading-[24px] font-normal text-[#6c6c6c]">
                  Откроем 5&nbsp;экранов магазина. На&nbsp;каждом нажмите
                  <br />
                  там, где нажали&nbsp;бы сами.
                </p>
              </div>

              <div className="lux-in flex flex-col gap-[28px]" style={{ '--d': `${motion.staggerMs}ms` } as React.CSSProperties}>
                <div className="flex flex-col gap-[20px]">
                  <div className="font-display px-[4px] text-[17px] leading-[24px] font-semibold text-[#111111]">
                    Насколько хорошо разбираетесь в&nbsp;компьютерах?
                  </div>
                  <div className="flex flex-col gap-[8px]" role="radiogroup" aria-label="Уровень опыта в железе">
                    {EXP_OPTIONS.map((o) => (
                      <GlassRadioRow
                        key={o.value}
                        name="exp"
                        value={o.value}
                        label={String(o.label)}
                        checked={exp === o.value}
                        hoverMs={motion.hoverGlassMs}
                        pressScale={motion.pressScale}
                        pressMs={motion.pressMs}
                        onSelect={() => setExp(o.value)}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-[20px]">
                  <div className="flex flex-col gap-[6px] px-[4px]">
                    <div className="font-display text-[17px] leading-[24px] font-semibold text-[#111111]">
                      Занимаетесь продуктовым или&nbsp;UX/UI-дизайном?
                    </div>
                    <div className="font-display text-[15px] leading-[21px] font-normal text-[#8a8a8a]">
                      Отмечайте честно, тест всё&nbsp;равно откроется.
                    </div>
                  </div>
                  <div className="flex flex-col gap-[8px]" role="radiogroup" aria-label="Связаны ли с дизайном интерфейсов">
                    {DES_OPTIONS.map((o) => (
                      <GlassRadioRow
                        key={o.value}
                        name="des"
                        value={o.value}
                        label={String(o.label)}
                        checked={isDesigner === o.value}
                        hoverMs={motion.hoverGlassMs}
                        pressScale={motion.pressScale}
                        pressMs={motion.pressMs}
                        onSelect={() => setIsDesigner(o.value)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="lux-in flex h-[48px] items-center" style={{ '--d': `${motion.staggerMs * 2}ms` } as React.CSSProperties}>
              <GlassButton
                material="tinted"
                size="lg"
                disabled={!exp || !isDesigner}
                className="font-display h-[48px] bg-[#111111] px-[32px] text-[15px] font-semibold text-white"
                onClick={() => {
                  setScreen('task')
                  setTaskIdx(0)
                  setSubStep(1)
                  setStarted(false)
                  setStep2Bubble(false)
                  readAtRef.current = performance.now()
                }}
              >
                Начать
              </GlassButton>
            </div>
          </div>
        </div>
      ) : screen === 'done' ? (
        <div className="flex min-h-dvh flex-col items-center justify-center bg-white p-6">
          <div className="glass-dialog-in flex w-full max-w-[420px] flex-col items-center justify-center gap-[36px] text-center">
            <SpinningSeal icon={doneIcon} />
            <div className="relative z-10 flex w-full flex-col items-center gap-[28px]">
              <div className="flex w-full flex-col items-center gap-[12px]">
                <h1 className="font-display m-0 text-[36px] leading-[40px] font-semibold tracking-[-1px] text-[#111111]">
                  Готово, спасибо
                </h1>
                <p className="font-display m-0 text-[17px] leading-[24px] font-normal text-[#6c6c6c]">
                  Ответы записаны, вкладку можно закрыть.
                </p>
                {saveStatus === 'err' && (
                  <div className="mt-1 text-[13px] text-[#b42318]">
                    Сеть недоступна, копия сохранена в браузере.
                  </div>
                )}
              </div>
              <HoverGlassButton hoverMs={motion.hoverGlassMs} onClick={resetAll}>
                Пройти заново
              </HoverGlassButton>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#f6f6f6]">
          {/* Viewport-fitted 1440×900 DNS screen with seamless full-bleed header/bg */}
          <main
            data-backdrop={backdropKind}
            className="fc-stage relative flex size-full items-start justify-center overflow-hidden"
          >
            {prevScreen && prevScreen.kind !== backdropKind && (
              <div aria-hidden className={`fc-backdrop fc-backdrop-${prevScreen.kind}`} />
            )}
            <div
              key={backdropKind}
              aria-hidden
              className={`fc-backdrop fc-backdrop-${backdropKind} ${
                prevScreen && prevScreen.kind !== backdropKind ? 'stim-crossfade-in' : ''
              }`}
            />
            <div
              ref={frameRef}
              onClick={handleStimClick}
              className="fc-frame relative z-10 cursor-crosshair overflow-hidden bg-white"
            >
              {prevScreen && (
                <img
                  key={`prev-${prevScreen.img}`}
                  src={prevScreen.img}
                  alt=""
                  aria-hidden
                  draggable={false}
                  className="pointer-events-none absolute inset-0 block size-full select-none object-cover"
                  style={{
                    filter: !started && !pending ? 'blur(28px) saturate(1.12)' : undefined,
                    transform: !started && !pending ? 'scale(1.06)' : undefined,
                  }}
                />
              )}
              <img
                key={view.img}
                src={view.img}
                alt="Экран конфигуратора"
                draggable={false}
                className={`relative block size-full select-none object-cover ${
                  prevScreen
                    ? !started && !pending
                      ? 'stim-drift-in'
                      : 'stim-crossfade-in'
                    : ''
                }`}
                style={{
                  filter: !started && !pending ? 'blur(28px) saturate(1.12)' : undefined,
                  transform: !started && !pending ? 'scale(1.06)' : undefined,
                  transition: started
                    ? 'filter 420ms cubic-bezier(0.32, 0.72, 0, 1), transform 420ms cubic-bezier(0.32, 0.72, 0, 1)'
                    : 'none',
                }}
              />
              {showAoi && (
                <>
                  {view.targets.map((b, i) => (
                    <div
                      key={`t-${i}`}
                      className={`aoi-box ${b.tagBottom ? 'tag-bottom' : ''}`}
                      style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}
                    >
                      <div className="aoi-tag">{b.label}</div>
                    </div>
                  ))}
                  {view.distractors.map((b, i) => (
                    <div
                      key={`d-${i}`}
                      className="aoi-box distractor"
                      style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}
                    >
                      <div className="aoi-tag">{b.label}</div>
                    </div>
                  ))}
                  {(view.probe || []).map((b, i) => (
                    <div
                      key={`p-${i}`}
                      className="aoi-box probe"
                      style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}
                    >
                      <div className="aoi-tag">{b.label}</div>
                    </div>
                  ))}
                  {records
                    .filter((r) => r.task_id === t.id && r.sub_step === subStep)
                    .map((r, i) => (
                      <div
                        key={`dot-${i}`}
                        className="click-dot"
                        style={{
                          left: `${r.x_pct}%`,
                          top: `${r.y_pct}%`,
                          background: r.aoi_hit === 'target' ? '#18794e' : '#b42318',
                        }}
                      />
                    ))}
                </>
              )}
            </div>
          </main>

          {/* Corner Liquid Glass Popover (verbatim UI kit morph, matching 442:9024 type & radius) */}
          {started && !pending && (!step2Bubble || step2Exit) && (
            <div key={`${t.id}-${subStep}-pill`} className="corner-pill-enter-a fixed bottom-5 left-5 z-30">
              <GlassPopover from="top" surface="frosted" open={hintOpen} onOpenChange={setHintOpen}>
                <GlassPopoverTrigger>
                  {`Задача ${chipLabel}`}
                </GlassPopoverTrigger>
                <GlassPopoverContent over="edge" side="top" align="start" className="squircle-60 w-[min(458px,calc(100vw-2rem))] rounded-[44px]! p-[32px]!">
                  <div className="flex flex-col gap-[16px]">
                    <span className="font-display inline-flex h-[22px] w-fit items-center rounded-full bg-[#c86336] px-2.5 text-[12px] leading-none font-semibold text-white">
                      {chipLabel}
                    </span>
                    <p className="font-display m-0 pb-[12px] text-[23px] leading-[28.52px] font-medium text-[#111111]">
                      {view.prompt}
                    </p>
                    <GlassPopoverClose variant="solid" className="font-display h-[48px] w-fit bg-[#111111]! px-[32px] text-[15px] font-semibold">
                      Понятно
                    </GlassPopoverClose>
                  </div>
                </GlassPopoverContent>
              </GlassPopover>
            </div>
          )}

          {/* Persistent frosted veil: never unmounts between post-click and next task intro */}
          {(pending || !started) && (
            <div className="veil-in fixed inset-0 z-40 flex items-center justify-center bg-white/50 p-6 backdrop-blur-[28px]">
              {!started && !pending ? (
                <GlassCard
                  key={`${t.id}-${subStep}-cover`}
                  material="clear"
                  surface="liquid"
                  tintColor="#ffffff"
                  tint={0.88}
                  blur={16}
                  optics={LIGHT_CARD_OPTICS}
                  className="glass-dialog-in squircle-60 w-full max-w-[458px] rounded-[44px] border border-white/95 p-[32px] shadow-[0_20px_56px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9)]"
                >
                  <div className="flex flex-col gap-[16px]">
                    <div className="flex items-start">
                      <GlassBadge speed={0.32} showDot={false} className="bg-[#c86336] text-white">
                        {numText}
                      </GlassBadge>
                    </div>
                    <p className="font-display m-0 pb-[24px] text-[23px] leading-[28.52px] font-medium text-[#111111]">
                      {view.prompt}
                    </p>
                  </div>
                  <div className="flex h-[48px] items-center">
                    <GlassButton
                      material="tinted"
                      size="lg"
                      className="font-display h-[48px] bg-[#111111] px-[32px] text-[15px] font-semibold text-white"
                      onClick={() => {
                        readMsRef.current = Math.round(performance.now() - readAtRef.current)
                        shownAtRef.current = performance.now()
                        setStarted(true)
                      }}
                    >
                      Открыть экран
                    </GlassButton>
                  </div>
                </GlassCard>
              ) : pending ? (
                <GlassCard
                  key={`${t.id}-${subStep}-post`}
                  material="clear"
                  surface="liquid"
                  tintColor="#ffffff"
                  tint={0.88}
                  blur={16}
                  optics={LIGHT_CARD_OPTICS}
                  className="glass-dialog-in squircle-60 w-full max-w-[440px] rounded-[44px] border border-white/95 p-[28px] shadow-[0_20px_56px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9)]"
                >
                  <div className="flex flex-col gap-[16px]">
                    <div className="flex items-start">
                      <GlassBadge
                        speed={0.24}
                        showDot={false}
                        className="h-[22px] w-[108px] bg-[#018B4E]! text-[11px] font-semibold text-white!"
                      >
                        {showAoi ? pending.aoi_label : 'Клик записан'}
                      </GlassBadge>
                    </div>
                    <div className="font-display pb-[12px] pl-[4px] text-[23px] leading-[28.52px] font-medium text-[#111111]">
                      Насколько уверены?
                    </div>
                  </div>
                  <div className="flex flex-col">
                    <GlassTabs
                      aria-label="Уверенность в выборе"
                      surface="liquid"
                      size="md"
                      options={CONF_OPTIONS}
                      value={confidence}
                      onValueChange={setConfidence}
                      highlightClassName="bg-white shadow-[0_2px_4px_rgba(0,0,0,0.08)]"
                      className="h-[44px] w-full bg-[#f2f2f2] p-[4px] [&_[role=radio]]:h-[36px] [&_[role=radio]]:flex-1 [&_[role=radio]]:text-[14px]"
                    />
                    <div className="flex h-[19px] items-start justify-between px-[4px] pt-[6px] text-[11px] leading-normal text-[#8a8a8a]">
                      <span>Наугад</span>
                      <span>Точно сюда</span>
                    </div>
                  </div>
                  <div className="pt-[20px]">
                    <textarea
                      id="fc-comment"
                      name="comment"
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder={`${t.followup} (необязательно)`}
                      className="no-scrollbar font-display block h-[88px] w-full resize-none rounded-[20px] border border-black/10 bg-white/75 px-[14px] py-[12px] text-[14px] leading-normal text-[#111111] outline-none placeholder:text-[#8a8a8a] focus:border-[#111111] focus:bg-white"
                    />
                  </div>
                  <div className="flex items-start pt-[20px]">
                    <GlassButton
                      material="tinted"
                      size="lg"
                      className="font-display h-[48px] bg-[#111111] px-[32px] text-[15px] font-semibold text-white"
                      onClick={(e) => handleNext(e.currentTarget)}
                    >
                      Дальше
                    </GlassButton>
                  </div>
                </GlassCard>
              ) : null}
            </div>
          )}

          {/* Step 2 floating Liquid Glass bubble matching 442:9024 */}
          {step2Bubble && !pending && t.step2 && (
            <div className="fixed top-4 left-1/2 z-40 w-[min(458px,calc(100vw-32px))] -translate-x-1/2">
              <GlassCard
                material="clear"
                surface="liquid"
                tintColor="#ffffff"
                tint={0.88}
                blur={16}
                optics={LIGHT_CARD_OPTICS}
                className={`${step2Exit ? 'step2-exit-a' : 'step2-enter-a'} squircle-60 rounded-[44px] border border-white/95 p-[32px] shadow-[0_20px_56px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9)]`}
              >
                <div className="flex flex-col gap-[16px]">
                  <div className="flex items-start">
                    <GlassBadge speed={0.32} showDot={false} className="bg-[#c86336] text-white">
                      Шаг 2
                    </GlassBadge>
                  </div>
                  <p className="font-display m-0 pb-[24px] text-[23px] leading-[28.52px] font-medium text-[#111111]">
                    {t.step2.bubbleText}
                  </p>
                </div>
                <div className="flex h-[48px] items-center">
                  <GlassButton
                    material="tinted"
                    size="lg"
                    className="font-display h-[48px] bg-[#111111] px-[32px] text-[15px] font-semibold text-white"
                    onClick={() => {
                      if (step2Exit) return
                      shownAtRef.current = performance.now()
                      setStep2Exit(true)
                      window.clearTimeout(step2ExitTimerRef.current)
                      step2ExitTimerRef.current = window.setTimeout(() => {
                        setStep2Bubble(false)
                        setStep2Exit(false)
                      }, 170)
                    }}
                  >
                    Понятно
                  </GlassButton>
                </div>
              </GlassCard>
            </div>
          )}
        </div>
      )}

      {tuneOn && (
        <MotionTuner
          config={motion}
          onChange={setMotion}
          onReplay={() => setReplayKey((k) => k + 1)}
        />
      )}

      {/* Real nested GlassButtonGroup debug toolbar (?debug=1 or Shift+D) */}
      {debugOn && (
        <div className="fixed top-4 right-4 z-50">
          <GlassButtonGroup aria-label="Панель исследователя" size="sm" surface="liquid" tint={0.65}>
            <GlassButtonGroup>
              <GlassButtonGroupItem
                onClick={() => setShowAoi((v) => !v)}
                className={showAoi ? 'font-semibold text-[#3c19ff]' : ''}
              >
                {showAoi ? 'AOI вкл' : 'AOI выкл'}
              </GlassButtonGroupItem>
            </GlassButtonGroup>
            <GlassButtonGroup>
              <GlassButtonGroupItem onClick={() => jumpTo('t1')}>1</GlassButtonGroupItem>
              <GlassButtonGroupItem onClick={() => jumpTo('t2')}>2</GlassButtonGroupItem>
              <GlassButtonGroupItem onClick={() => jumpTo('t2s2')}>2б</GlassButtonGroupItem>
              <GlassButtonGroupItem onClick={() => jumpTo('t3')}>3</GlassButtonGroupItem>
              <GlassButtonGroupItem onClick={() => jumpTo('t4')}>4</GlassButtonGroupItem>
              <GlassButtonGroupItem onClick={() => jumpTo('t5')}>5</GlassButtonGroupItem>
            </GlassButtonGroup>
            <GlassButtonGroup>
              <GlassButtonGroupItem onClick={downloadCsv}>CSV</GlassButtonGroupItem>
              <GlassButtonGroupSeparator />
              <GlassButtonGroupItem onClick={resetAll}>Сброс</GlassButtonGroupItem>
            </GlassButtonGroup>
          </GlassButtonGroup>
        </div>
      )}
    </GlassSurfaceProvider>
  )
}
