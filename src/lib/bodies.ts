// The bodies drawn by passes of their own, a row each: what the frame hands the pass, the programs of its parts, and the pass
// (BodyPass of body_layer.ts). The renderer walks the rows and names none of them; a new body joins by its file, its row here and
// its line in scene_programs.ts, which tells a film's programs from its settings.
//
// The order of the rows is the order bodies whose nearest places are as near are laid in.
import type { BodyPass } from './body_layer'
import { createDonorBody } from './donor_pass'
import type { SystemFrame } from './system_light'
import type { StepSettings } from './particle_simulation'
import { createEarthBody } from './earth_pass'
import type { EarthFrame } from './earth'
import { createGalaxyBody } from './galaxy_pass'
import type { GalaxyFrame } from './galaxy'
import { createMeetBody } from './galaxies_meet_pass'
import type { MeetingFrame } from './galaxies_meet'
import { createClusterBody } from './star_cluster_pass'
import type { ClusterFrame } from './star_cluster'
import { createSupernovaBody, type SupernovaInput } from './supernova_pass'
import { hazeShown, threadsShown } from './supernova'

/** What the bodies' passes read of a frame, each its own */
export interface BodiesInput extends SupernovaInput {
  // A spiral galaxy (layGalaxy in galaxy.ts) and a star cluster (layCluster in star_cluster.ts) at the holes' place or off it
  galaxy: GalaxyFrame
  cluster: ClusterFrame
  // Two galaxies that meet, the middle of both there (layMeeting in galaxies_meet.ts)
  meeting: MeetingFrame
  // The Earth seen from a spacecraft (layEarth in earth.ts)
  earth: EarthFrame
  // A star system's bodies, among them the neighbour stars that feed what they go round (layDonors in donor.ts), and the step's camera
  system: SystemFrame
  step: StepSettings
}

export interface BodyPart {
  /** How many programs it is made of */
  programs: number
  /** Whether a frame that shows the body takes it: its first part, every one */
  taken: (frame: BodiesInput) => boolean
}

interface BodyRow {
  /** Whether a frame shows it, by the numbers the scene laid it in */
  asked: (frame: BodiesInput) => boolean
  parts: Readonly<Record<string, BodyPart>>
  /** Whether a camera falling into the hole sees it still: what stands at the centre it does not */
  falls: boolean
  create: (gl: WebGL2RenderingContext, parallel: KHR_parallel_shader_compile | null) => BodyPass<BodiesInput>
}

const always = () => true

export const BODIES = {
  galaxy: { asked: ({ galaxy }) => galaxy.brightness > 0, parts: { galaxy: { programs: 6, taken: always } }, falls: true, create: createGalaxyBody },
  cluster: { asked: ({ cluster }) => cluster.brightness > 0, parts: { cluster: { programs: 4, taken: always } }, falls: true, create: createClusterBody },
  meet: { asked: ({ meeting }) => meeting.brightness > 0, parts: { meet: { programs: 4, taken: always } }, falls: true, create: createMeetBody },
  earth: { asked: ({ earth }) => earth.light > 0, parts: { earth: { programs: 1, taken: always } }, falls: false, create: createEarthBody },
  // (four of its programs step and tell its gas: donor_gas_pass.ts; one, the ground, is the star system's hand's: system_pass.ts)
  donor: { asked: ({ system }) => system.donors.count > 0, parts: { donor: { programs: 7, taken: always } }, falls: false, create: createDonorBody },
  // The blast's first part is the dust's too (PARTS of supernova_pass.ts)
  supernova: {
    asked: ({ supernova, dust }) => supernova.frame.stage !== 0 || dust.on !== 0,
    parts: {
      supernova: { programs: 5, taken: always },
      supernovaHaze: { programs: 2, taken: ({ supernova }) => hazeShown(supernova.look, supernova.frame) },
      supernovaThreads: { programs: 2, taken: ({ supernova }) => threadsShown(supernova.look, supernova.frame) },
      supernovaDust: { programs: 4, taken: ({ dust }) => dust.on !== 0 }
    },
    falls: false,
    create: createSupernovaBody
  }
} as const satisfies Record<string, BodyRow>

type PartsOf<Row> = Row extends { parts: infer Parts } ? keyof Parts : never
export type BodyPartName = PartsOf<typeof BODIES[keyof typeof BODIES]> & string

/** Each body's parts by name, with the count of their programs */
export const BODY_PARTS = Object.fromEntries(Object.values(BODIES).flatMap(({ parts }) =>
  Object.entries(parts as Record<string, BodyPart>).map(([name, part]) => [name, part.programs]))) as Record<BodyPartName, number>
