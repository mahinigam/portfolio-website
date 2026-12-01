import type { ComponentType } from 'react'
import { type FigureId } from './ids'
import Cartographer from './Cartographer'
import Chemiverse from './Chemiverse'
import GitPolis from './GitPolis'
import ArchAtlas from './ArchAtlas'
import Breakpoint from './Breakpoint'
import Disvent from './Disvent'
import FourXL from './FourXL'
import RiskManager from './RiskManager'
import Vocab from './Vocab'
import AegisMind from './AegisMind'
import Scheduler from './Scheduler'
import AtlasIntelligence from './AtlasIntelligence'

const REGISTRY = {
  'codebase-cartographer': Cartographer,
  chemiverse: Chemiverse,
  gitpolis: GitPolis,
  archatlas: ArchAtlas,
  breakpoint: Breakpoint,
  disvent: Disvent,
  '4xl': FourXL,
  'ai-risk-manager': RiskManager,
  vocab: Vocab,
  aegismind: AegisMind,
  'task-scheduler': Scheduler,
  'atlas-intelligence': AtlasIntelligence,
} satisfies Record<FigureId, ComponentType>

export const FIGURES: Record<string, ComponentType> = REGISTRY
