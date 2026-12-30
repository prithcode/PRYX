import type { ComponentType } from 'react'
import { DaySoFar } from './DaySoFar'
import { Hero } from './Hero'
import { Plan } from './Plan'
import { Water } from './Water'
import { Workout } from './Workout'

/** In reading and tab order. Each id is also its grid area in TodayView.module.css. */
export const WIDGETS: { id: string; Component: ComponentType }[] = [
  { id: 'hero', Component: Hero },
  { id: 'day', Component: DaySoFar },
  { id: 'water', Component: Water },
  { id: 'workout', Component: Workout },
  { id: 'plan', Component: Plan },
]
