import { Check, Dumbbell, Undo2 } from 'lucide-react'
import { Card } from '../components/Card'
import { GoalStepper } from '../components/GoalStepper'
import { useNow } from '../lib/clock'
import { setWeeklyGoal, setWorkout } from '../planner/actions'
import { dayOf, goalsOn, workoutStats } from '../planner/selectors'
import { usePlanner } from '../planner/store'
import { LIMITS } from '../planner/types'
import styles from './Workout.module.css'
import { WorkoutGrid } from './WorkoutGrid'

export function Workout() {
  const { dateKey } = useNow()
  const { data, update } = usePlanner()
  const logged = dayOf(data, dateKey).workout
  const goal = goalsOn(data, dateKey).weeklyWorkouts
  const { current, longest, thisWeek } = workoutStats(data, dateKey)
  const days = (n: number) => (n === 1 ? 'day' : 'days')

  return (
    <Card
      title="Workout"
      icon={Dumbbell}
      aside={
        <GoalStepper
          label="Weekly goal"
          value={goal}
          unit="workouts"
          limits={LIMITS.weeklyGoal}
          onChange={(value) => update((d) => setWeeklyGoal(d, dateKey, value))}
        />
      }
    >
      <div className={styles.summary}>
        <dl className={styles.stats}>
          <Stat label="Current streak" value={current} unit={days(current)} />
          <Stat label="Longest streak" value={longest} unit={days(longest)} />
          <Stat label="This week" value={thisWeek} unit={`of ${goal}`} />
        </dl>
        {/* One button in both states, so keyboard focus stays put. */}
        <button
          className={logged ? 'button' : 'button primary'}
          onClick={() => update((d) => setWorkout(d, dateKey, !logged))}
        >
          {logged ? <Undo2 size={15} aria-hidden /> : <Check size={16} aria-hidden />}
          {logged ? "Undo today's workout" : "Log today's workout"}
        </button>
      </div>
      <WorkoutGrid days={data.days} today={dateKey} />
    </Card>
  )
}

function Stat({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <strong>{value}</strong> {unit}
      </dd>
    </div>
  )
}
