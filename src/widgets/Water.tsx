import { Droplet, Minus, Plus, Undo2 } from 'lucide-react'
import { useId } from 'react'
import { Card } from '../components/Card'
import { GoalStepper } from '../components/GoalStepper'
import { useNow } from '../lib/clock'
import { addWater, removeWater, setWaterGoal, undoWater } from '../planner/actions'
import { dayOf, goalsOn, progressOn } from '../planner/selectors'
import { usePlanner } from '../planner/store'
import { LIMITS } from '../planner/types'
import styles from './Water.module.css'

const litres = (ml: number) => `${(ml / 1000).toLocaleString('en-US', { maximumFractionDigits: 2 })} L`

export function Water() {
  const { dateKey } = useNow()
  const { data, update } = usePlanner()
  const { bottles, canUndo } = dayOf(data, dateKey).water
  const { waterBottles: goal, bottleMl } = goalsOn(data, dateKey)
  const ml = bottles * bottleMl
  const left = goal - bottles

  return (
    <Card title="Water" icon={Droplet} className={styles.water}>
      <div className={styles.main}>
        <Bottle fill={progressOn(data, dateKey).water} />
        <div className={styles.numbers}>
          <p className={styles.count} data-testid="water-count">
            {bottles}
          </p>
          <p className={styles.of}>
            of {goal} {goal === 1 ? 'bottle' : 'bottles'}
          </p>
          <p className={styles.ml}>
            {ml.toLocaleString('en-US')} ml
            <br />
            {litres(ml)} of {litres(goal * bottleMl)}
          </p>
        </div>
      </div>

      <div
        className={styles.pips}
        role="progressbar"
        aria-label="Water target"
        aria-valuemin={0}
        aria-valuemax={goal}
        aria-valuenow={Math.min(bottles, goal)}
        aria-valuetext={`${bottles} of ${goal} bottles`}
      >
        {Array.from({ length: goal }, (_, i) => (
          <span key={i} data-full={i < bottles || undefined} />
        ))}
      </div>
      <p className={styles.left}>
        {left > 0 ? `${left} to go` : left === 0 ? 'Target reached' : `${-left} past the target`}
      </p>

      <div className={styles.actions}>
        <button className="button primary" onClick={() => update((d) => addWater(d, dateKey))}>
          <Plus size={16} aria-hidden /> Add bottle
        </button>
        <div className={styles.secondary}>
          <button
            className="button"
            disabled={bottles === 0}
            aria-label="Remove a bottle"
            onClick={() => update((d) => removeWater(d, dateKey))}
          >
            <Minus size={14} aria-hidden /> Remove
          </button>
          <button
            className="button"
            disabled={!canUndo}
            aria-label="Undo last added bottle"
            onClick={() => update((d) => undoWater(d, dateKey))}
          >
            <Undo2 size={14} aria-hidden /> Undo
          </button>
        </div>
      </div>

      <div className={styles.goal}>
        <GoalStepper
          label="Daily goal"
          value={goal}
          unit="bottles"
          limits={LIMITS.waterGoal}
          onChange={(value) => update((d) => setWaterGoal(d, dateKey, value))}
        />
        <p>{bottleMl} ml bottles. A tracking target, not health advice.</p>
      </div>
    </Card>
  )
}

const BODY = 'M36 26 V36 C36 46 12 50 12 72 V184 Q12 204 32 204 H68 Q88 204 88 184 V72 C88 50 64 46 64 36 V26 Z'
const TOP = 40
const BOTTOM = 204

function Bottle({ fill }: { fill: number }) {
  const id = useId()
  return (
    <svg className={styles.bottle} viewBox="0 0 100 210" aria-hidden>
      <defs>
        <clipPath id={`${id}-body`}>
          <path d={BODY} />
        </clipPath>
        <linearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fc3cd" />
          <stop offset="0.35" stopColor="#6aa4b0" />
          <stop offset="1" stopColor="#2f6d80" />
        </linearGradient>
      </defs>
      <rect x="32" y="5" width="36" height="17" rx="5" className={styles.cap} />
      <g clipPath={`url(#${id}-body)`}>
        <path d={BODY} className={styles.glass} />
        <g
          className={styles.level}
          style={{ transform: `translateY(${(BOTTOM - TOP) * (1 - fill)}px)`, opacity: fill ? 1 : 0 }}
        >
          <path
            className={styles.wave}
            d={`M-100 ${TOP} q25 -6 50 0 t50 0 t50 0 t50 0 V400 H-100 Z`}
            fill={`url(#${id}-water)`}
          />
        </g>
        <path d="M23 80 V172" className={styles.shine} />
      </g>
      <path d={BODY} className={styles.outline} />
    </svg>
  )
}
