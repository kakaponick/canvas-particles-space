import { memo, type ReactNode } from 'react'
import { useParticleStore } from '../store/particle_store'
import { hexToRgb, rgbToHex } from '../lib/utils'
import { FLOW_KEYS } from '../lib/flows'
import ColorPalette from './controls/color_palette'
import SettingSlider from './controls/setting_slider'
import SettingColor from './controls/setting_color'
import SettingShape, { SettingText } from './controls/setting_shape'
import ColorPickerInput from './controls/color_picker_input'
import SettingsSection, { SettingsFine, SettingsGroup, SettingsRow, SettingsSearchable, SettingsSwitch } from './controls/settings_section'
import SettingsRail, { CategoryPicker } from './controls/settings_rail'
import { SettingsPane } from './controls/settings_pane'
import FrameRateControl, { MeasuredFps } from './controls/frame_rate_control'
import PresetControl, { ActivePresetName } from './controls/preset_control'

// Every toggle below is its own small component bound to its own setting, so switching one (or a click on
// the scene, which switches Follow Cursor) re-renders that switch and not the sliders around it

function BackgroundColorControl () {
  const backgroundR = useParticleStore(state => state.backgroundR)
  const backgroundG = useParticleStore(state => state.backgroundG)
  const backgroundB = useParticleStore(state => state.backgroundB)
  const setBackgroundColor = useParticleStore(state => state.setBackgroundColor)

  return (
    <ColorPickerInput
      label="Background"
      description="Color behind the scene"
      value={rgbToHex(backgroundR, backgroundG, backgroundB)}
      onChange={(hex) => {
        const rgb = hexToRgb(hex)
        if (rgb) setBackgroundColor(rgb.r, rgb.g, rgb.b)
      }}
    />
  )
}

// A setting, not a transport, so this one reads ON/OFF like the others
function MotionRow () {
  const isPaused = useParticleStore(state => state.isPaused)
  const togglePause = useParticleStore(state => state.togglePause)

  return (
    <SettingsRow label="Scene Motion" help="OFF pauses the scene where it is">
      {(describedBy) => <SettingsSwitch on={!isPaused} onToggle={togglePause} label="Scene motion" describedBy={describedBy} />}
    </SettingsRow>
  )
}

function FollowCursorRow () {
  const following = useParticleStore(state => state.blackHoleFollowing)
  const toggle = useParticleStore(state => state.toggleBlackHoleFollowing)

  return (
    <SettingsRow
      label="Follow Cursor"
      help="Hole tracks the cursor; a click toggles it"
    >
      {(describedBy) => <SettingsSwitch on={following} onToggle={toggle} label="Follow cursor" describedBy={describedBy} />}
    </SettingsRow>
  )
}

function InfallFeedRow () {
  const on = useParticleStore(state => state.ringFeedEnabled)
  const toggle = useParticleStore(state => state.toggleRingFeed)

  return (
    <SettingsRow label="Infall Light" help="Infalling particles light up the ring">
      {(describedBy) => <SettingsSwitch on={on} onToggle={toggle} label="Infall light" describedBy={describedBy} />}
    </SettingsRow>
  )
}

function PhotonRingSection ({ children }: { children: ReactNode }) {
  const on = useParticleStore(state => state.ringEnabled)
  const toggle = useParticleStore(state => state.toggleRing)
  return (
    <SettingsSection id="photon-ring" action={<SettingsSwitch on={on} onToggle={toggle} label="Photon ring" />}>
      {children}
    </SettingsSection>
  )
}

function LensingSection ({ children }: { children: ReactNode }) {
  const on = useParticleStore(state => state.lensingEnabled)
  const toggle = useParticleStore(state => state.toggleLensing)
  return (
    <SettingsSection id="lensing" action={<SettingsSwitch on={on} onToggle={toggle} label="Gravitational lensing" />}>
      {children}
    </SettingsSection>
  )
}

function RayTracedRow () {
  const on = useParticleStore(state => state.lensingTraced)
  const toggle = useParticleStore(state => state.toggleLensingTraced)

  return (
    <SettingsRow label="Ray Traced" help="Exact light paths of a still black hole">
      {(describedBy) => <SettingsSwitch on={on} onToggle={toggle} label="Ray traced lens" describedBy={describedBy} />}
    </SettingsRow>
  )
}

// The settings only the stylized lens reads, a group of their own. Under Ray Traced they say so in words, as
// a switched-off category does, once per category (`repeat` marks the second, in Fine Tuning), and stay
// editable for when it is turned off
function StylizedLens ({ children, repeat = false }: { children: ReactNode, repeat?: boolean }) {
  const traced = useParticleStore(state => state.lensingTraced)
  return (
    <SettingsGroup label="Stylized Lens">
      {traced && !repeat && <p data-settings-note="" className="pl-3 font-mono text-[0.6875rem] leading-5 text-text-light/80">RAY TRACED · these have no effect</p>}
      {children}
    </SettingsGroup>
  )
}

function ParticlesSection ({ children }: { children: ReactNode }) {
  const on = useParticleStore(state => state.fieldEnabled)
  const toggle = useParticleStore(state => state.toggleField)
  return (
    <SettingsSection id="particles" action={<SettingsSwitch on={on} onToggle={toggle} label="Particle field" />}>
      {children}
    </SettingsSection>
  )
}

// The 3D switch heads its section: the camera's sliders below it only matter while it is on
function ThreeDSection ({ children }: { children: ReactNode }) {
  const on = useParticleStore(state => state.threeD)
  const toggle = useParticleStore(state => state.toggleThreeD)
  return (
    <SettingsSection
      id="three-d"
      action={<SettingsSwitch on={on} onToggle={toggle} label="3D view" />}
    >
      {children}
    </SettingsSection>
  )
}

// Every setting of the panel, a category at a time. It is built once with the page, so opening the panel or
// choosing a category builds nothing
function SettingsBody () {
  return (
    // The rail of categories beside the pane that shows one of them; on a narrow screen the list of them that
    // a category's name opens
    <div className="relative flex h-full min-h-0">
      <SettingsRail />
      <CategoryPicker />
      <SettingsPane>
        <SettingsSection id="presets" action={<ActivePresetName />}>
          <SettingsSearchable label="Presets" hint="Saved setups: apply, update, delete, save as">
            <PresetControl />
          </SettingsSearchable>
        </SettingsSection>

        <SettingsSection id="playback" action={<MeasuredFps />}>
          <MotionRow />
          <FrameRateControl />
        </SettingsSection>

        <SettingsSection id="camera">
          {/* Where the picture looks in either view: its zoom and pan; then which of a pair it follows, the
            frame's size in metres, and how far it may jump in a frame before the trails start afresh */}
          <SettingSlider field="cameraZoom" />
          <SettingSlider field="cameraX" />
          <SettingSlider field="cameraY" />
          <SettingsFine>
            <SettingSlider field="cameraPair" />
            <SettingSlider field="frameMetres" />
            <SettingsGroup label="Trail Cuts">
              <SettingSlider field="cameraCutZoom" />
              <SettingSlider field="cameraCutShift" />
              <SettingSlider field="cameraCutTurn" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <ThreeDSection>
          <SettingSlider field="cameraYaw" />
          <SettingSlider field="cameraPitch" />
          <SettingSlider field="cameraSpin" />
          <SettingsFine>
            {/* How the column of the field fades at its ends, then where the camera looks and stands beyond its
              circle and how it sways */}
            <SettingSlider field="threeDEndFade" />
            <SettingsGroup label="Look">
              <SettingSlider field="cameraLookYaw" />
              <SettingSlider field="cameraLookPitch" />
              <SettingSlider field="cameraRoll" />
            </SettingsGroup>
            <SettingsGroup label="Move">
              <SettingSlider field="cameraMoveRight" />
              <SettingSlider field="cameraMoveUp" />
              <SettingSlider field="cameraMoveIn" />
            </SettingsGroup>
            <SettingsGroup label="Sway">
              <SettingSlider field="cameraFloat" />
              <SettingSlider field="cameraFloatRate" />
              <SettingSlider field="cameraBank" />
              <SettingSlider field="cameraBankLag" />
              <SettingSlider field="cameraBankMax" />
            </SettingsGroup>
          </SettingsFine>
        </ThreeDSection>

        <ParticlesSection>
          {/* The field, then its motion, then the look of a particle and the colors it is drawn in */}
          <SettingSlider field="numParticles" />
          <SettingSlider field="farZ" />
          <SettingSlider field="spawnRadius" />
          <SettingsGroup label="Motion">
            <SettingSlider field="baseSpeed" />
            <SettingSlider field="flightDirection" />
            <SettingSlider field="expansion" />
            <SettingSlider field="speedVariance" />
            <SettingSlider field="scrollSpeedStep" />
          </SettingsGroup>
          <SettingsGroup label="Look">
            <SettingSlider field="particleSize" />
            <SettingSlider field="particleSizeSpread" />
            <SettingSlider field="trailIntensity" />
          </SettingsGroup>
          <SettingsGroup label="Colors">
            <SettingsSearchable label="Particle Colors" hint="Palette of particle colors and how often each">
              <ColorPalette />
            </SettingsSearchable>
          </SettingsGroup>
          {/* The share of the field born in orbit round the hole, which gravity alone moves */}
          <SettingsGroup label="Orbiting Matter">
            <SettingSlider field="fieldOrbit" />
            <SettingSlider field="fieldOrbitRadius" />
            <SettingSlider field="fieldOrbitSpread" />
            <SettingSlider field="fieldViscosity" />
            <SettingSlider field="fieldCollisions" />
            <SettingSlider field="fieldPressure" />
            <SettingSlider field="fieldOrbitHeat" />
          </SettingsGroup>
          {/* The field that lifts gas off that disc and throws it out along the axis in jets */}
          <SettingsGroup label="Magnetic Field" quiet>
            <SettingSlider field="magnet" />
            <SettingSlider field="magnetReach" />
            <SettingSlider field="magnetLever" />
          </SettingsGroup>
          <SettingsFine>
            <SettingSlider field="fieldAtHole" />
            <SettingSlider field="scaleFlight" />
            <SettingSlider field="expansionRedshift" />
            <SettingSlider field="particleSizeMin" />
            <SettingsGroup label="Orbiting Matter">
              <SettingSlider field="fieldOrbitThick" />
              <SettingSlider field="fieldOrbitScatter" />
              <SettingSlider field="fieldOrbitSecond" />
            </SettingsGroup>
            <SettingsGroup label="Magnetic Field">
              <SettingSlider field="magnetShape" />
              <SettingSlider field="magnetHeight" />
              <SettingSlider field="jetLength" />
            </SettingsGroup>
          </SettingsFine>
        </ParticlesSection>

        <SettingsSection id="shape">
          {/* What it is, how much of the field it holds and its way to the second shape, then where it stands,
            then how fast it gathers, how it stays lit and whether a morph melts or swarms */}
          <SettingsGroup>
            <SettingShape field="shapeA" />
            <SettingShape field="shapeB" />
          </SettingsGroup>
          <SettingsGroup label="Gather">
            <SettingSlider field="shape" />
            <SettingSlider field="shapeShare" />
            <SettingSlider field="shapeReach" />
            <SettingSlider field="shapeMorph" />
          </SettingsGroup>
          <SettingsGroup label="Place">
            <SettingSlider field="shapeX" />
            <SettingSlider field="shapeY" />
            <SettingSlider field="shapeSize" />
            <SettingSlider field="shapeTurn" />
          </SettingsGroup>
          <SettingsGroup label="Motion">
            <SettingSlider field="shapeGather" />
            <SettingSlider field="shapeStir" />
            <SettingSlider field="shapeStirRate" />
            <SettingSlider field="shapeShuffle" />
          </SettingsGroup>
          <SettingsFine>
            {/* How a particle settles and where the pull turns into the spring, how unlike one another the
              circles are, how a morph moves, and how it stands in depth and in 3D */}
            <SettingSlider field="shapeBounce" />
            <SettingSlider field="shapeCore" />
            <SettingSlider field="shapeSpread" />
            <SettingSlider field="shapeStirSpread" />
            <SettingSlider field="shapeStirRateSpread" />
            <SettingSlider field="shapeStirClockwise" />
            <SettingSlider field="shapeStagger" />
            <SettingSlider field="shapeDepth" />
            <SettingSlider field="shapeFace" />
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="lighting">
          {/* Brightness, then the shift of light by gravity and by speed, the opacity range and the pulse */}
          <SettingSlider field="baseBrightness" />
          <SettingSlider field="speedGlow" />
          <SettingSlider field="particleLightSpread" />
          <SettingSlider field="depthFade" />
          <SettingsGroup label="Shift">
            <SettingSlider field="gravityRedshift" />
            <SettingSlider field="particleDoppler" />
          </SettingsGroup>
          <SettingsGroup label="Opacity">
            <SettingSlider field="minOpacity" />
            <SettingSlider field="maxOpacity" />
          </SettingsGroup>
          <SettingsGroup label="Pulse">
            <SettingSlider field="pulseIntensity" />
            <SettingSlider field="pulseSpeedMultiplier" />
          </SettingsGroup>
          <SettingsFine>
            <SettingSlider field="speedGlowKnee" />
            <SettingsGroup label="Shift">
              <SettingSlider field="particleBeam" />
              <SettingSlider field="particleDopplerTint" />
            </SettingsGroup>
            {/* The tint of a fast flight, the same shift seen over the whole field: its colors, then where and
              when it shows */}
            <SettingsGroup label="Flight Tint">
              <SettingColor field="flightTintAhead" />
              <SettingColor field="flightTintEdge" />
              <SettingColor field="flightTintBehind" />
              <SettingSlider field="flightTintGradient" />
              <SettingSlider field="flightTintLimit" />
              <SettingSlider field="flightTintFrom" />
              <SettingSlider field="flightTintFull" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="black-hole">
          {/* The hole itself, then its spin, its pull, where it sits, and its shadow lit as a white hole's */}
          <SettingSlider field="blackHoleSize" />
          <SettingSlider field="horizonScale" />
          <SettingSlider field="blackHoleDepth" />
          <SettingsGroup label="Spin" quiet>
            <SettingSlider field="blackHoleSpin" />
            <SettingSlider field="spinTilt" />
            <SettingSlider field="spinAxis" />
            <SettingSlider field="frameDrag" />
          </SettingsGroup>
          <SettingsGroup label="Gravity" quiet>
            <SettingSlider field="gravityStrength" />
            <SettingSlider field="gravityReach" />
            <SettingSlider field="gravityInertia" />
            <SettingSlider field="orbitalStrength" />
          </SettingsGroup>
          <SettingsGroup label="Position">
            <FollowCursorRow />
            <SettingSlider field="blackHoleX" setter="setBlackHoleX" />
            <SettingSlider field="blackHoleY" setter="setBlackHoleY" />
          </SettingsGroup>
          <SettingsGroup label="White Hole" quiet>
            <SettingSlider field="whiteHole" />
            <SettingColor field="whiteHoleColor" />
          </SettingsGroup>
          <SettingsFine>
            <SettingSlider field="blackHoleFormed" />
            <SettingSlider field="threeDNearest" />
            {/* The groups above, each continued: the spin's drag (its fall, the axis it gives the swirl), how
              the pull falls, then how the hole follows the cursor; then how what stands between the camera and
              the holes is laid over the shadow, the lens and the ring, in either view */}
            <SettingsGroup label="Spin">
              <SettingSlider field="frameDragFalloff" />
              <SettingSlider field="orbitalSpinFollow" />
              <SettingSlider field="orbitalSpinFollowCurve" />
            </SettingsGroup>
            <SettingsGroup label="Gravity">
              <SettingSlider field="gravityFalloff" />
              <SettingSlider field="gravityRelativity" />
              <SettingSlider field="gravityFarClock" />
            </SettingsGroup>
            <SettingsGroup label="Position">
              <SettingSlider field="followFrequency" />
              <SettingSlider field="followDamping" />
            </SettingsGroup>
            <SettingsGroup label="Front Layers">
              <SettingSlider field="threeDFrontDepth" />
              <SettingSlider field="threeDFrontCurve" />
              <SettingSlider field="threeDFrontLetGo" />
              <SettingSlider field="threeDFrontAdd" />
              <SettingSlider field="threeDFrontWaves" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="neutron-star">
          {/* A star in the hole's stead: its light, its surface, the heat of its crust under its dipole and its
            turn; then how its light leaves it, and the shows nature does not draw: veins, a lit rim, a glow */}
          <SettingSlider field="neutronStar" />
          <SettingSlider field="neutronSurface" />
          <SettingSlider field="neutronHeat" />
          <SettingSlider field="neutronCaps" />
          <SettingSlider field="neutronTilt" />
          <SettingSlider field="neutronSpot" />
          <SettingSlider field="neutronSpotSize" />
          <SettingSlider field="neutronTurn" />
          <SettingsGroup label="Magnetosphere">
            <SettingSlider field="neutronTwist" />
            <SettingSlider field="neutronLoopLight" />
            <SettingSlider field="neutronField" />
            <SettingSlider field="neutronLoopWidth" />
          </SettingsGroup>
          <SettingsFine>
            <SettingsGroup label="Light">
              <SettingSlider field="neutronBend" />
              <SettingSlider field="neutronShade" />
              <SettingSlider field="neutronDoppler" />
            </SettingsGroup>
            <SettingsGroup label="Veins">
              <SettingSlider field="neutronVeinLight" />
              <SettingSlider field="neutronVeins" />
              <SettingSlider field="neutronVeinSharp" />
              <SettingColor field="neutronVeinColor" />
              <SettingSlider field="neutronWarp" />
              <SettingSlider field="neutronLayers" />
              <SettingSlider field="neutronBranch" />
              <SettingSlider field="neutronCore" />
              <SettingColor field="neutronCoreColor" />
            </SettingsGroup>
            <SettingsGroup label="Plasma">
              <SettingSlider field="neutronStir" />
              <SettingSlider field="neutronFlow" />
              <SettingSlider field="neutronCross" />
            </SettingsGroup>
            <SettingsGroup label="Rim &amp; Glow">
              <SettingSlider field="neutronLimb" />
              <SettingSlider field="neutronGlowLight" />
              <SettingSlider field="neutronGlow" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="planet">
          {/* A planet in the hole's stead: its light, its surface, its mass and its turn, the place of its map that faces
            the camera, its sun; then its roll and swing, and its night and air */}
          <SettingSlider field="planet" />
          <SettingSlider field="planetSurface" />
          <SettingSlider field="planetMass" />
          <SettingSlider field="planetSpin" />
          <SettingsGroup label="Facing">
            <SettingSlider field="planetLatitude" />
            <SettingSlider field="planetLongitude" />
          </SettingsGroup>
          <SettingsGroup label="Sun">
            <SettingSlider field="planetSunX" />
            <SettingSlider field="planetSunY" />
          </SettingsGroup>
          <SettingsFine>
            <SettingsGroup label="Facing">
              <SettingSlider field="planetRoll" />
              <SettingSlider field="planetParallax" />
            </SettingsGroup>
            <SettingsGroup label="Night &amp; Air">
              <SettingSlider field="planetNight" />
              <SettingSlider field="planetHaze" />
              <SettingColor field="planetHazeColor" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="companion">
          <SettingSlider field="companionSize" />
          <SettingSlider field="companionDistance" />
          <SettingSlider field="companionInspiral" />
          <SettingSlider field="companionSpeed" />
          <SettingSlider field="companionWaves" />
          <SettingsFine>
            {/* The plane of the orbit and its last turns, what the merger leaves, the second hole's own spin, its
              ring and lens, how two at different depths see each other and how far the nearer takes what stands
              between them, then the plane a hole alone rings in */}
            <SettingsGroup label="Orbit">
              <SettingSlider field="companionTilt" />
              <SettingSlider field="companionNode" />
              <SettingSlider field="companionClosest" />
            </SettingsGroup>
            <SettingsGroup label="Merger">
              <SettingSlider field="companionSpin" />
              <SettingSlider field="companionOval" />
              <SettingSlider field="companionHandover" />
            </SettingsGroup>
            <SettingsGroup label="Own Spin" quiet>
              <SettingSlider field="companionOwnSpin" />
              <SettingSlider field="companionSpinTilt" />
              <SettingSlider field="companionSpinAxis" />
              <SettingSlider field="companionPrecession" />
            </SettingsGroup>
            <SettingsGroup label="Ring &amp; Lens">
              <SettingSlider field="companionRingFeed" />
              <SettingSlider field="companionRingSides" />
              <SettingSlider field="companionLensCore" />
              <SettingSlider field="companionLensStyle" />
            </SettingsGroup>
            <SettingsGroup label="Depth">
              <SettingSlider field="companionLensDepth" />
              <SettingSlider field="companionHideDepth" />
              <SettingSlider field="companionWaveLens" />
              <SettingSlider field="threeDFrontReach" />
              <SettingSlider field="threeDFrontReachBare" />
            </SettingsGroup>
            <SettingsGroup label="Lone Hole">
              <SettingSlider field="loneTilt" />
              <SettingSlider field="loneNode" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <PhotonRingSection>
          {/* The ring's light, colour and line, its bright side with the tints of its two sides, then what
            lights it */}
          <SettingSlider field="ringBrightness" />
          <SettingColor field="ringColor" />
          <SettingSlider field="ringGlow" />
          <SettingSlider field="ringWidth" />
          <SettingsGroup label="Bright Side">
            <SettingSlider field="ringDoppler" />
            <SettingSlider field="ringSide" />
            <SettingSlider field="ringSpinFollow" />
            <SettingColor field="ringColorApproaching" />
            <SettingColor field="ringColorReceding" />
          </SettingsGroup>
          <SettingsGroup label="Infall" quiet>
            <InfallFeedRow />
            <SettingSlider field="ringBase" />
            <SettingSlider field="ringFeed" />
            <SettingSlider field="ringAfterglow" />
            <SettingSlider field="ringFlowSpeed" />
          </SettingsGroup>
          <SettingsFine>
            <SettingSlider field="ringFormed" />
            {/* The line, the glow's shape, then what each thing that falls in leaves: a particle of the field,
              an orbiting star, a flow */}
            <SettingsGroup label="Line">
              <SettingSlider field="ringWidthMin" />
              <SettingSlider field="ringOffset" />
              <SettingSlider field="ringSoftness" />
            </SettingsGroup>
            <SettingsGroup label="Glow">
              <SettingSlider field="ringGlowCore" />
              <SettingSlider field="ringGlowCoreShare" />
              <SettingSlider field="ringGlowSkirt" />
              <SettingSlider field="ringGlowSkirtShare" />
            </SettingsGroup>
            <SettingsGroup label="Infall">
              <SettingSlider field="ringFeedCapture" />
              <SettingSlider field="ringFeedSkim" />
              <SettingSlider field="ringFeedReach" />
              <SettingSlider field="ringStarFlare" />
              <SettingSlider field="ringStarSpread" />
              <SettingSlider field="ringStarSides" />
              <SettingSlider field="flowRingFeed" />
              <SettingSlider field="flowRingFlicker" />
            </SettingsGroup>
          </SettingsFine>
        </PhotonRingSection>

        <LensingSection>
          {/* The mode, what both modes read (matter drawn where the rays show it among it), then what only the
            stylized lens reads: reach, the falloff, the twist and the limits near the hole */}
          <RayTracedRow />
          <SettingSlider field="lensingRadius" />
          <SettingSlider field="lensingFromCamera" />
          <SettingSlider field="lensingAbsorption" />
          {/* Matter near a hole drawn where the hole's rays show it */}
          <SettingSlider field="threeDImage" />
          <StylizedLens>
            <SettingSlider field="lensingReach" />
            <SettingsGroup label="Falloff" quiet>
              <SettingSlider field="lensingFalloff" />
              <SettingSlider field="lensingPivot" />
            </SettingsGroup>
            <SettingsGroup label="Twist" quiet>
              <SettingSlider field="lensingRotation" />
              <SettingSlider field="lensingTwistLimit" />
            </SettingsGroup>
            <SettingsGroup label="Limits">
              <SettingSlider field="lensingMaxBend" />
              <SettingSlider field="lensingCore" />
            </SettingsGroup>
          </StylizedLens>
          <SettingsFine>
            <SettingSlider field="lensingFormed" />
            <SettingSlider field="threeDImageReach" />
            <StylizedLens repeat>
              <SettingSlider field="lensingBubble" />
            </StylizedLens>
          </SettingsFine>
        </LensingSection>

        <SettingsSection id="orbiting-stars">
          {/* How many and on what orbits, their pace, where the hole tears them, then their look */}
          <SettingSlider field="orbitCount" />
          <SettingSlider field="orbitSize" />
          <SettingSlider field="orbitEccentricity" />
          <SettingSlider field="orbitSpeed" />
          <SettingSlider field="orbitTidal" />
          <SettingsGroup label="Look">
            <SettingSlider field="orbitTrail" />
            <SettingSlider field="orbitStarSize" />
            <SettingSlider field="orbitBrightness" />
          </SettingsGroup>
          <SettingsFine>
            {/* How the orbits are made and swung, how a star lights up, then what a torn star leaves */}
            <SettingsGroup label="Orbits">
              <SettingSlider field="orbitSizeSpread" />
              <SettingSlider field="orbitEccentricitySpread" />
              <SettingSlider field="orbitInclination" />
              <SettingSlider field="orbitTiltSky" />
              <SettingSlider field="orbitNodeSpread" />
              <SettingSlider field="orbitRetrograde" />
              <SettingSlider field="orbitClosest" />
              <SettingSlider field="orbitEscape" />
              <SettingSlider field="orbitDrag" />
            </SettingsGroup>
            <SettingsGroup label="Look">
              <SettingSlider field="orbitFadeIn" />
            </SettingsGroup>
            <SettingsGroup label="Tidal Debris">
              <SettingSlider field="orbitTidalShare" />
              <SettingSlider field="orbitTidalSpread" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="flows">
          {/* Three bands of matter told where to go: each its brightness, its count, its path and its colour */}
          {/* Each led by its own amount, Flow A to C, so it needs no name above it */}
          {FLOW_KEYS.map((keys) => (
            <SettingsGroup key={keys.slot} label={`Flow ${keys.slot}`} quiet>
              <SettingSlider field={keys.brightness} />
              <SettingSlider field={keys.count} />
              <SettingSlider field={keys.from} />
              <SettingSlider field={keys.to} />
              <SettingSlider field={keys.swirl} />
              <SettingSlider field={keys.life} />
              <SettingSlider field={keys.tilt} />
              <SettingColor field={keys.color} />
            </SettingsGroup>
          ))}
          <SettingsGroup label="All Flows">
            <SettingSlider field="flowTrace" />
            <SettingSlider field="flowGravity" />
            <SettingSlider field="flowArmTurn" />
          </SettingsGroup>
          <SettingsFine>
            {/* Each flow: its true size, then its path's law and the band it starts in, its stroke, the plane it
              turns in, the disc's shape and its spiral arms */}
            {FLOW_KEYS.map((keys) => (
              <SettingsGroup key={keys.slot} label={`Flow ${keys.slot}`}>
                <SettingSlider field={keys.metres} />
                <SettingsGroup label="Path">
                  <SettingSlider field={keys.spread} />
                  <SettingSlider field={keys.fall} />
                  <SettingSlider field={keys.falloff} />
                </SettingsGroup>
                <SettingsGroup label="Stroke">
                  <SettingSlider field={keys.trail} />
                  <SettingSlider field={keys.size} />
                </SettingsGroup>
                <SettingsGroup label="Plane">
                  <SettingSlider field={keys.pair} />
                  <SettingSlider field={keys.node} />
                  <SettingSlider field={keys.face} />
                </SettingsGroup>
                <SettingsGroup label="Disc">
                  <SettingSlider field={keys.thick} />
                  <SettingSlider field={keys.flare} />
                  <SettingSlider field={keys.bell} />
                </SettingsGroup>
                <SettingsGroup label="Arms">
                  <SettingSlider field={keys.arms} />
                  <SettingSlider field={keys.armWidth} />
                  <SettingSlider field={keys.armPitch} />
                </SettingsGroup>
              </SettingsGroup>
            ))}
            {/* What every flow shares: the plane round a pair, the draws of a disc's heights and the seed, the
              fades, brightness and trail with the 3D near fade; then how the traced disc hides and shifts */}
            <SettingsGroup label="All Flows">
              <SettingSlider field="flowPairPlane" />
              <SettingSlider field="flowLiftPower" />
              <SettingSlider field="flowPhaseSpread" />
              <SettingSlider field="flowLiftRenew" />
              <SettingSlider field="flowSeed" />
            </SettingsGroup>
            <SettingsGroup label="Fades">
              <SettingSlider field="flowFadeIn" />
              <SettingSlider field="flowFadeOut" />
              <SettingSlider field="flowDimmest" />
              <SettingSlider field="flowTrailFade" />
              <SettingSlider field="flowNearFade" />
              <SettingSlider field="flowNearGone" />
            </SettingsGroup>
            <SettingsGroup label="Traced Disc">
              <SettingSlider field="flowTraceHide" />
              <SettingSlider field="flowTraceDoppler" />
              <SettingSlider field="flowTraceBeam" />
              <SettingSlider field="flowTraceTint" />
              <SettingSlider field="flowTraceHeat" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="supernova">
          {/* Its clock and the star before it, then each part of the blast in the order it happens: the star, the glare, the light front and the dust it lights, the matter behind it, the core left, the camera's jolt */}
          <SettingSlider field="blast" />
          <SettingSlider field="star" />
          <SettingsGroup label="Star">
            <SettingSlider field="starPeakGlow" />
            <SettingSlider field="starRadiusStart" />
            <SettingSlider field="starRadiusGrowth" />
            <SettingColor field="colorFlash" />
          </SettingsGroup>
          <SettingsGroup label="Glare">
            <SettingSlider field="glarePeak" />
            <SettingSlider field="glareRise" />
            <SettingSlider field="glareDecay" />
            <SettingSlider field="glareRadius" />
            <SettingSlider field="exposureDip" />
          </SettingsGroup>
          <SettingsGroup label="Light Front">
            <SettingSlider field="lightPower" />
            <SettingSlider field="lightCrossTime" />
            <SettingSlider field="lightPowerDecay" />
            <SettingSlider field="lightWidth" />
            <SettingSlider field="lightDustContrast" />
            <SettingColor field="colorLight" />
          </SettingsGroup>
          <SettingsGroup label="Dust Echo">
            <SettingSlider field="echoPower" />
            <SettingSlider field="echoPowerDecay" />
            <SettingSlider field="echoDecay" />
            <SettingSlider field="echoFloor" />
            <SettingColor field="colorDust" />
          </SettingsGroup>
          <SettingsGroup label="Dust">
            <SettingSlider field="dustScale" />
            <SettingSlider field="dustThreshold" />
            <SettingSlider field="dustShock" />
            <SettingSlider field="dustBlow" />
            <SettingSlider field="dustDrift" />
            <SettingSlider field="dustSweep" />
          </SettingsGroup>
          <SettingsGroup label="Matter Wave">
            <SettingSlider field="matterSpeed" />
            <SettingSlider field="waveRefraction" />
            <SettingSlider field="waveWidth" />
            <SettingSlider field="burstPeak" />
            <SettingSlider field="burstCurve" />
            <SettingSlider field="blastBirth" />
            <SettingSlider field="revealFeather" />
          </SettingsGroup>
          <SettingsGroup label="Core">
            <SettingSlider field="remnantAt" />
            <SettingSlider field="remnantDecay" />
            <SettingSlider field="redshiftDuration" />
            <SettingSlider field="remnantRadius" />
            <SettingColor field="colorEmber" />
          </SettingsGroup>
          <SettingsGroup label="Camera Jolt">
            <SettingSlider field="cameraKick" />
            <SettingSlider field="shakeAmount" />
            <SettingSlider field="shakeDecay" />
          </SettingsGroup>
          <SettingsFine>
            <SettingsGroup label="Star">
              <SettingSlider field="starChargeEase" />
            </SettingsGroup>
            <SettingsGroup label="Light Front">
              <SettingSlider field="lightReach" />
            </SettingsGroup>
            <SettingsGroup label="Dust Echo">
              <SettingSlider field="echoHoldThin" />
              <SettingSlider field="echoHoldThick" />
              <SettingSlider field="echoSwell" />
              <SettingSlider field="echoSwellMin" />
              <SettingSlider field="echoReach" />
              <SettingSlider field="echoTintEase" />
            </SettingsGroup>
            <SettingsGroup label="Dust">
              <SettingSlider field="dustBlowTime" />
              <SettingSlider field="dustDriftAngle" />
              <SettingSlider field="dustShockOffset" />
              <SettingSlider field="dustShockSharpness" />
              <SettingSlider field="dustShockTint" />
            </SettingsGroup>
            <SettingsGroup label="Dust Clouds">
              <SettingSlider field="dustLayers" />
              <SettingSlider field="dustFineness" />
              <SettingSlider field="dustRoughness" />
              <SettingSlider field="dustWarp" />
              <SettingSlider field="dustWarpScale" />
              <SettingSlider field="dustEdge" />
              <SettingSlider field="dustContrast" />
              <SettingSlider field="dustGrain" />
              <SettingSlider field="dustGrainSize" />
            </SettingsGroup>
            <SettingsGroup label="Core">
              <SettingSlider field="remnantEmberAt" />
              <SettingSlider field="remnantWhiteness" />
              <SettingSlider field="remnantDeep" />
              <SettingSlider field="remnantDim" />
            </SettingsGroup>
            <SettingsGroup label="Camera Jolt">
              <SettingSlider field="cameraKickDecay" />
              <SettingSlider field="shakeRate" />
              <SettingSlider field="shakeSecond" />
              <SettingSlider field="shakeSecondRate" />
              <SettingSlider field="shakeVertical" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="ringdown">
          {/* Its clock, the wobble's size, pitch and length, the ring's flicker and the wave it sends out */}
          <SettingSlider field="ringing" />
          <SettingSlider field="ringdownAmplitude" />
          <SettingSlider field="ringdownPitch" />
          <SettingSlider field="ringdownLength" />
          <SettingSlider field="ringFlicker" />
          <SettingSlider field="gravityWaveGain" />
        </SettingsSection>

        <SettingsSection id="title">
          {/* Its words and face, how far it has arrived and left and the ways it does, then its type, its light and its fall into the hole */}
          <SettingText field="titleText" />
          <SettingSlider field="titleFont" />
          <SettingSlider field="titleUppercase" />
          <SettingSlider field="title" />
          <SettingSlider field="titleLeave" />
          <SettingSlider field="titleEntrance" />
          <SettingSlider field="titleExit" />
          <SettingsGroup label="Type">
            <SettingSlider field="titleOffset" />
            <SettingSlider field="titleSize" />
            <SettingSlider field="titleWeight" />
            <SettingSlider field="titleTracking" />
            <SettingColor field="colorTitle" />
          </SettingsGroup>
          <SettingsGroup label="Light">
            <SettingSlider field="titleGlow" />
            <SettingSlider field="titleFlash" />
            <SettingSlider field="titleCooling" />
            <SettingSlider field="titleDust" />
            <SettingSlider field="titlePush" />
            <SettingSlider field="titleHalo" />
            <SettingSlider field="titleHaloRadius" />
            <SettingSlider field="titleStreak" />
            <SettingSlider field="titleFringe" />
          </SettingsGroup>
          <SettingsGroup label="Fall">
            <SettingSlider field="titleGrain" />
            <SettingSlider field="titleFallEase" />
            <SettingSlider field="titleDrift" />
            <SettingSlider field="titleTidal" />
            <SettingSlider field="titleSwirl" />
            <SettingSlider field="titleSpiral" />
            <SettingSlider field="titleSpread" />
            <SettingSlider field="titleStream" />
            <SettingSlider field="titleOrder" />
          </SettingsGroup>
          <SettingsGroup label="Fall Light">
            <SettingSlider field="titleTrail" />
            <SettingSlider field="titleHeat" />
            <SettingSlider field="titleRedshift" />
          </SettingsGroup>
          <SettingsFine>
            <SettingsGroup label="Type">
              <SettingSlider field="titleLineHeight" />
              <SettingSlider field="titleMaxWidth" />
              <SettingSlider field="titleMargin" />
            </SettingsGroup>
            <SettingsGroup label="Arriving">
              <SettingSlider field="titleInOversize" />
              <SettingSlider field="titleInEase" />
              <SettingSlider field="titleRiseEase" />
              <SettingSlider field="titleRiseLitBy" />
            </SettingsGroup>
            <SettingsGroup label="Leaving">
              <SettingSlider field="titleFlyGrowth" />
              <SettingSlider field="titleFlyEase" />
              <SettingSlider field="titleFlyFadeAt" />
              <SettingSlider field="titleOutGrowth" />
              <SettingSlider field="titleOutEase" />
              <SettingSlider field="titleFallFadeAt" />
            </SettingsGroup>
            <SettingsGroup label="Fall">
              <SettingSlider field="titlePullLimit" />
              <SettingSlider field="titleSpeckSize" />
              <SettingSlider field="titleCurrentSize" />
              <SettingSlider field="titleCurrentContrast" />
              <SettingSlider field="titleBeyondSpeed" />
              <SettingSlider field="titleWink" />
              <SettingSlider field="titleOrderReach" />
              <SettingSlider field="titleCaptureEdge" />
              <SettingSlider field="titleReachFade" />
            </SettingsGroup>
            <SettingsGroup label="Spiral">
              <SettingSlider field="titleSpiralRadius" />
              <SettingSlider field="titleSpiralMin" />
              <SettingSlider field="titleSpiralMax" />
            </SettingsGroup>
            <SettingsGroup label="Burn">
              <SettingSlider field="titleBurnGrain" />
              <SettingSlider field="titleBurnFine" />
              <SettingSlider field="titleBurnEnds" />
              <SettingSlider field="titleBurnRim" />
              <SettingSlider field="titleBurnRimWidth" />
              <SettingSlider field="titleBurnMix" />
              <SettingSlider field="titleBurnEdge" />
            </SettingsGroup>
            <SettingsGroup label="Dust">
              <SettingSlider field="titleDustSize" />
              <SettingSlider field="titleDustClumps" />
              <SettingSlider field="titleDustLow" />
              <SettingSlider field="titleDustHigh" />
            </SettingsGroup>
            <SettingsGroup label="Fall Light">
              <SettingSlider field="titleTrailCopies" />
              <SettingSlider field="titleTrailLag" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="space-grid">
          {/* The sheet and its shape, the share of the field that lives on it, the lattice, the grid behind the
            lens and the grid on the horizon, then the colour and the cell they share */}
          <SettingSlider field="gridSheet" />
          <SettingSlider field="gridTilt" />
          <SettingSlider field="gridDepth" />
          <SettingSlider field="gridRings" />
          <SettingSlider field="gridThroatGlow" />
          <SettingsGroup label="Particles on Sheet" quiet>
            <SettingSlider field="gridRide" />
            <SettingSlider field="gridRideOrbit" />
          </SettingsGroup>
          <SettingsGroup label="Lattice" quiet>
            <SettingSlider field="gridLattice" />
            <SettingSlider field="gridLatticeCell" />
            <SettingSlider field="gridLatticeWarp" />
          </SettingsGroup>
          <SettingsGroup label="Lensed Grid" quiet>
            <SettingSlider field="gridSky" />
            <SettingSlider field="gridSkyPull" />
          </SettingsGroup>
          <SettingsGroup label="Horizon Grid" quiet>
            <SettingSlider field="gridHorizon" />
            <SettingSlider field="gridHorizonCells" />
          </SettingsGroup>
          <SettingsGroup label="Shared">
            <SettingColor field="gridColor" />
            <SettingSlider field="gridCell" />
          </SettingsGroup>
          <SettingsFine>
            {/* The sheet's lines, how far it reaches and how it is seen, its well and the waves on it, how the
              particles ride it; then the lattice, the grid behind the lens and the grid on the horizon */}
            <SettingsGroup label="Sheet Lines">
              <SettingSlider field="gridSpokes" />
              <SettingSlider field="gridRingSpacing" />
              <SettingSlider field="gridLine" />
              <SettingSlider field="gridLineNear" />
              <SettingSlider field="gridClearing" />
              <SettingSlider field="gridClearingEdge" />
              <SettingSlider field="gridThroatCurve" />
            </SettingsGroup>
            <SettingsGroup label="Sheet Extent">
              <SettingSlider field="gridSpan" />
              <SettingSlider field="gridFade" />
              <SettingSlider field="gridLensed" />
            </SettingsGroup>
            <SettingsGroup label="Well">
              <SettingSlider field="gridWellWidth" />
              <SettingSlider field="gridWellShape" />
              <SettingSlider field="gridWell2Bottom" />
              <SettingSlider field="gridLift" />
              <SettingSlider field="gridWaveLift" />
              <SettingSlider field="gridWaveOrbit" />
            </SettingsGroup>
            <SettingsGroup label="Particles on Sheet">
              <SettingSlider field="gridRideDepth" />
              <SettingSlider field="gridRideFar" />
              <SettingSlider field="gridRideSoft" />
              <SettingSlider field="gridRideStretch" />
              <SettingSlider field="gridRideWave" />
              <SettingSlider field="gridRideCut" />
            </SettingsGroup>
            <SettingsGroup label="Lattice">
              <SettingSlider field="gridLatticeLine" />
              <SettingSlider field="gridLatticeGain" />
              <SettingSlider field="gridLatticeReach" />
              <SettingSlider field="gridLatticeFade" />
              <SettingSlider field="gridLatticeNear" />
              <SettingSlider field="gridLatticeFar" />
              <SettingSlider field="gridLatticeNearEdge" />
              <SettingSlider field="gridLatticeUnit" />
            </SettingsGroup>
            <SettingsGroup label="Lensed Grid">
              <SettingSlider field="gridSkyLine" />
              <SettingSlider field="gridSkyHaze" />
              <SettingSlider field="gridSkyHazeSpan" />
              <SettingSlider field="gridSkySphere" />
              <SettingSlider field="gridSkySlant" />
              <SettingSlider field="gridSkyDecades" />
              <SettingSlider field="gridSkyZoom" />
            </SettingsGroup>
            <SettingsGroup label="Horizon Grid">
              <SettingSlider field="gridHorizonPace" />
              <SettingSlider field="gridHorizonLine" />
              <SettingSlider field="gridHorizonHaze" />
              <SettingSlider field="gridHorizonHazeFrom" />
              <SettingSlider field="gridHorizonHazeTo" />
              <SettingSlider field="gridHorizonCellsAround" />
              <SettingSlider field="gridHorizonShift" />
              <SettingSlider field="gridHorizonCompanion" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="sheet-light">
          {/* Light on the sheet: the holes' own, the flash that runs over it, the flash as photons, and two
            beams; each with its colour, then its rarely moved numbers */}
          <SettingSlider field="gridLight" />
          <SettingColor field="gridLightColor" />
          <SettingsGroup label="Light Front" quiet>
            <SettingSlider field="gridFront" />
            <SettingColor field="gridFrontColor" />
            <SettingSlider field="gridFrontRun" />
            <SettingSlider field="gridFrontX" />
            <SettingSlider field="gridFrontY" />
          </SettingsGroup>
          <SettingsGroup label="Photons" quiet>
            <SettingSlider field="gridFrontPhotons" />
            <SettingColor field="gridPhotonColor" />
          </SettingsGroup>
          <SettingsGroup label="Beams" quiet>
            <SettingSlider field="gridBeams" />
            <SettingColor field="gridBeamColor" />
            <SettingSlider field="gridBeamRun" />
          </SettingsGroup>
          <SettingsFine>
            <SettingSlider field="gridLightReach" />
            <SettingsGroup label="Light Front">
              <SettingSlider field="gridFrontWidth" />
              <SettingSlider field="gridFrontLead" />
              <SettingSlider field="gridFrontGhost" />
              <SettingColor field="gridFrontGhostColor" />
              <SettingSlider field="gridFrontPulses" />
              <SettingSlider field="gridFrontPulseGap" />
              <SettingSlider field="gridFrontStrength" />
            </SettingsGroup>
            <SettingsGroup label="Front Field" quiet>
              <SettingSlider field="gridFrontField" />
              <SettingSlider field="gridFrontFieldEven" />
              <SettingSlider field="gridFrontFieldLine" />
              <SettingSlider field="gridFrontFieldWidth" />
              <SettingColor field="gridFrontFieldColor" />
            </SettingsGroup>
            <SettingsGroup label="Photons">
              <SettingSlider field="gridPhotonCount" />
              <SettingSlider field="gridPhotonTrail" />
              <SettingSlider field="gridPhotonWidth" />
              <SettingSlider field="gridPhotonFade" />
            </SettingsGroup>
            <SettingsGroup label="Beams">
              <SettingSlider field="gridBeamX" />
              <SettingSlider field="gridBeamNear" />
              <SettingSlider field="gridBeamFar" />
              <SettingSlider field="gridBeamTrail" />
              <SettingSlider field="gridBeamWidth" />
              <SettingSlider field="gridBeamFade" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="sheet-marks">
          {/* The marks drawn in the sheet's space: the traced path of light and its straight twin, the spin's
            axis, the drag's rings; each with its colour, then its strokes and layout */}
          <SettingsGroup label="Light Path" quiet>
            <SettingSlider field="lightPath" />
            <SettingColor field="lightPathColor" />
            <SettingSlider field="lightPathRun" />
            <SettingSlider field="lightPathSourceX" />
            <SettingSlider field="lightPathSourceY" />
            <SettingSlider field="lightPathObserverX" />
            <SettingSlider field="lightPathObserverY" />
          </SettingsGroup>
          <SettingsGroup label="Straight Path" quiet>
            <SettingSlider field="lightPathStraight" />
            <SettingColor field="lightPathStraightColor" />
          </SettingsGroup>
          <SettingsGroup label="Spin Axis" quiet>
            <SettingSlider field="spinAxisLine" />
            <SettingColor field="spinAxisColor" />
          </SettingsGroup>
          <SettingsGroup label="Drag Rings" quiet>
            <SettingSlider field="dragRings" />
            <SettingColor field="dragRingColor" />
          </SettingsGroup>
          <SettingsGroup label="Field Lines" quiet>
            <SettingSlider field="fieldLines" />
            <SettingSlider field="fieldKind" />
            <SettingColor field="fieldLineColor" />
          </SettingsGroup>
          <SettingsFine>
            <SettingsGroup label="Light Path">
              <SettingSlider field="lightPathSide" />
              <SettingSlider field="lightPathStrength" />
              <SettingSlider field="lightPathWidth" />
              <SettingSlider field="lightPathArrow" />
            </SettingsGroup>
            <SettingsGroup label="Straight Path">
              <SettingSlider field="lightPathStraightWidth" />
              <SettingSlider field="lightPathDash" />
            </SettingsGroup>
            <SettingsGroup label="Spin Axis">
              <SettingSlider field="spinAxisLength" />
              <SettingSlider field="spinAxisWidth" />
              <SettingSlider field="spinAxisDash" />
              <SettingSlider field="spinAxisTurn" />
              <SettingSlider field="spinAxisTurnAt" />
              <SettingSlider field="spinAxisTurnArc" />
              <SettingSlider field="spinAxisHead" />
            </SettingsGroup>
            <SettingsGroup label="Drag Rings">
              <SettingSlider field="dragRingCount" />
              <SettingSlider field="dragRingInner" />
              <SettingSlider field="dragRingGap" />
              <SettingSlider field="dragRingPace" />
              <SettingSlider field="dragRingArcs" />
              <SettingSlider field="dragRingArc" />
              <SettingSlider field="dragRingWidth" />
              <SettingSlider field="dragRingHead" />
            </SettingsGroup>
            <SettingsGroup label="Field Lines">
              <SettingSlider field="fieldLineFeet" />
              <SettingSlider field="fieldLineCount" />
              <SettingSlider field="fieldLineLength" />
              <SettingSlider field="fieldLinePace" />
              <SettingSlider field="fieldLineTwist" />
              <SettingSlider field="fieldLineWidth" />
              <SettingSlider field="fieldLineDash" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="stars">
          {/* The color of the sky itself first, which shows with the stars off too */}
          <BackgroundColorControl />
          <SettingSlider field="starsBrightness" />
          <SettingSlider field="starDensity" />
          <SettingSlider field="starCell" />
          <SettingsFine>
            {/* A star's tints, its size and spread of brightness, then its twinkle; how stars fill their cells; the sky's centre, its sphere and its light */}
            <SettingsGroup label="Tints">
              <SettingColor field="starsColorWarm" />
              <SettingColor field="starsColorCool" />
            </SettingsGroup>
            <SettingsGroup label="Stars">
              <SettingSlider field="starsSize" />
              <SettingSlider field="starsFaintest" />
              <SettingSlider field="starsTwinkle" />
              <SettingSlider field="starsTwinkleSpeed" />
              <SettingSlider field="starFlare" />
              <SettingSlider field="starFlareDecay" />
            </SettingsGroup>
            <SettingsGroup label="Placement">
              <SettingSlider field="starsPlacement" />
              <SettingSlider field="starsPerCell" />
              <SettingSlider field="starsNeighbors" />
              <SettingSlider field="starsCellWarp" />
              <SettingSlider field="starsSkyEven" />
            </SettingsGroup>
            <SettingsGroup label="Sky">
              <SettingSlider field="skyCenter" />
              <SettingSlider field="skySize" />
              <SettingSlider field="skyLight" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="nebula">
          {/* How bright, the clouds' size and fill, then its colours and how far the thickest cloud takes the third */}
          <SettingSlider field="nebula" />
          <SettingSlider field="nebulaScale" />
          <SettingSlider field="nebulaSparseness" />
          <SettingsGroup label="Colors">
            <SettingColor field="nebulaColor" />
            <SettingColor field="nebulaColorDeep" />
            <SettingColor field="nebulaColorCore" />
            <SettingSlider field="nebulaCore" />
          </SettingsGroup>
          <SettingsFine>
            {/* The second colour's patches and where the core colour starts, the clouds' look, their drift, then the layers of noise they are made of */}
            <SettingsGroup label="Colors">
              <SettingSlider field="nebulaPatch" />
              <SettingSlider field="nebulaPatchShare" />
              <SettingSlider field="nebulaPatchSoftness" />
              <SettingSlider field="nebulaCoreFrom" />
            </SettingsGroup>
            <SettingsGroup label="Clouds">
              <SettingSlider field="nebulaEdge" />
              <SettingSlider field="nebulaWarp" />
              <SettingSlider field="nebulaContrast" />
              <SettingSlider field="nebulaGrain" />
            </SettingsGroup>
            <SettingsGroup label="Drift">
              <SettingSlider field="nebulaDrift" />
              <SettingSlider field="nebulaDriftAngle" />
              <SettingSlider field="nebulaDriftFollow" />
            </SettingsGroup>
            <SettingsGroup label="Noise">
              <SettingSlider field="nebulaDetail" />
              <SettingSlider field="nebulaLacunarity" />
              <SettingSlider field="nebulaRoughness" />
              <SettingSlider field="nebulaCurlSize" />
              <SettingSlider field="nebulaGrainSize" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="web">
          {/* How bright and how large the web is, its filaments, its galaxies and their colour */}
          <SettingSlider field="cosmicWeb" />
          <SettingSlider field="cosmicWebCell" />
          <SettingSlider field="cosmicWebWidth" />
          <SettingColor field="cosmicWebColor" />
          <SettingsFine>
            {/* Its galaxies and how many of their places are filled, the room in the middle, then what is dense and
              what is empty, and the superclusters over it */}
            <SettingSlider field="cosmicWebGalaxies" />
            <SettingSlider field="cosmicWebSize" />
            <SettingSlider field="cosmicWebFill" />
            <SettingSlider field="cosmicWebHole" />
            <SettingsGroup label="Density">
              <SettingSlider field="cosmicWebClusters" />
              <SettingSlider field="cosmicWebVoids" />
            </SettingsGroup>
            <SettingsGroup label="Superclusters">
              <SettingSlider field="cosmicWebSuper" />
              <SettingSlider field="cosmicWebSuperContrast" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="plasma">
          {/* The young universe's glowing wall beyond the cosmic web: how bright, where, how hot, how mottled */}
          <SettingSlider field="plasma" />
          <SettingSlider field="plasmaRadius" />
          <SettingSlider field="plasmaDepth" />
          <SettingColor field="plasmaColor" />
          <SettingColor field="plasmaHotColor" />
          <SettingsFine>
            <SettingSlider field="plasmaGrain" />
            <SettingSlider field="plasmaMottle" />
            <SettingSlider field="plasmaBoil" />
            <SettingSlider field="plasmaWall" />
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="bloom">
          {/* How bright the halo is, what is bright enough for it and how far it spreads; then the threshold's edge, the halo's skirt and its tint */}
          <SettingSlider field="bloom" />
          <SettingSlider field="bloomThreshold" />
          <SettingSlider field="bloomReach" />
          <SettingsFine>
            <SettingSlider field="bloomKnee" />
            <SettingSlider field="bloomTail" />
            <SettingColor field="bloomColor" />
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="grade">
          {/* The frame's light, then its colour: how much of it, the white it stands under, what its light and its black are tinted */}
          <SettingSlider field="gradeExposure" />
          <SettingSlider field="gradeContrast" />
          <SettingSlider field="gradeSaturation" />
          <SettingSlider field="gradeTemperature" />
          <SettingColor field="gradeTint" />
          <SettingColor field="gradeShadows" />
          <SettingsFine>
            <SettingSlider field="gradePivot" />
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="film">
          {/* The bars, the dark corners, the grain and the fringe; then where the corners darken, how the fringe spreads and where highlights roll off */}
          <SettingSlider field="letterbox" />
          <SettingSlider field="vignette" />
          <SettingSlider field="filmGrain" />
          <SettingSlider field="lensFringe" />
          <SettingsFine>
            <SettingSlider field="vignetteStart" />
            <SettingSlider field="vignetteEnd" />
            <SettingSlider field="lensFringeEase" />
            <SettingSlider field="filmKnee" />
          </SettingsFine>
        </SettingsSection>
      </SettingsPane>
    </div>
  )
}

// The panel re-renders as it opens and closes; the settings it holds, built once, do not
export default memo(SettingsBody)
