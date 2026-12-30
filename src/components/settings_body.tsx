import { memo } from 'react'
import { useParticleStore } from '../store/particle_store'
import { HAND, HAND_PACE, useWorkspace } from '../store/workspace_store'
import { PALETTE_ROW } from '../store/setting_changes'
import { FLOW_KEYS } from '../lib/flows'
import { HAND_NAMES, formatPace } from '../lib/hand_names'
import { lifeLine, lifeOf } from '../lib/life_size'
import { PLAIN_SETTING_NAMES } from '../lib/simulation_specs'
import { FacedBodies } from './controls/faced_bodies'
import BackgroundControl from './controls/background_control'
import ColorPalette from './controls/color_palette'
import LoopsRow from './controls/loops_row'
import SettingSlider from './controls/setting_slider'
import SettingColor from './controls/setting_color'
import SettingShape, { SettingText } from './controls/setting_shape'
import SettingSwitch from './controls/setting_switch'
import { SettingSystem } from './controls/setting_system'
import SettingsSection, { SettingsFine, SettingsGroup, SettingsBlock, SettingsRow, SettingsSwitch } from './controls/settings_section'
import FrameRateControl, { MeasuredFps } from './controls/frame_rate_control'
import RenderScaleControl from './controls/render_scale_control'
import SliderControl from './controls/slider_control'
import PresetControl from './controls/preset_control'
import StartControls from './controls/start_controls'
import { TitlePlayer, TitleTime } from './controls/title_player'

// Every row below is its own small component bound to its own setting, so moving one (or a click on the
// scene, which switches Follow Pointer) re-renders that row and not the rows around it

// A setting, not a transport, so this one is a switch like the others; it is no part of a preset, so it
// carries no mark
function MotionRow () {
  const isPaused = useParticleStore(state => state.isPaused)
  const togglePause = useParticleStore(state => state.togglePause)

  return (
    <SettingsRow label="Scene Motion" help="OFF pauses the scene where it is">
      {(describedBy) => <SettingsSwitch on={!isPaused} onToggle={togglePause} label="Scene motion" describedBy={describedBy} />}
    </SettingsRow>
  )
}

// The mouse turning the camera as in a game, and how fast (particle_canvas.tsx, takeMouse): the user's own hand,
// kept with the deck and in no preset
function MouseLookRows () {
  const mouseLook = useWorkspace(state => state.hand.mouseLook)
  const mouse = useWorkspace(state => state.hand.mouse)
  const { setHand } = useWorkspace.getState()

  return (
    <>
      <SettingsRow label="Mouse Look" help="Mouse turns the camera; a click frees it">
        {(describedBy) => <SettingsSwitch on={mouseLook} onToggle={() => setHand({ mouseLook: !mouseLook })} label="Mouse Look" describedBy={describedBy} />}
      </SettingsRow>
      <SliderControl
        id="hand-mouse"
        label={HAND_NAMES.mouse}
        undoes
        value={mouse}
        min={HAND_PACE.min}
        max={HAND_PACE.max}
        step={HAND_PACE.step}
        curve="log"
        formatValue={formatPace}
        resetValue={HAND.mouse}
        description="How far the mouse turns the camera"
        idle={mouseLook ? undefined : 'Mouse Look is off'}
        onChange={value => setHand({ mouse: value })}
      />
    </>
  )
}

// What the scene's lengths and times are in life, under the mass that says it
function HoleLife () {
  const line = useParticleStore(state => lifeLine(lifeOf(state)).line)
  return <p title={lifeLine(lifeOf(useParticleStore.getState())).says} className="min-h-4 truncate px-[1.625rem] pb-1 pt-0.5 text-micro leading-4 text-muted-foreground">{line}</p>
}

// Every setting, a category at a time. It is built once with the page, each category into an element of its
// own that a card takes in (deck/hosts.ts), so opening a category builds nothing
function SettingsBody () {
  return (
    // Nothing stands here: each category goes to its own element. Two levels deep, as its rows are written
    <>
      <>
        <SettingsSection id="presets" plain>
          <PresetControl />
        </SettingsSection>

        <SettingsSection id="playback" action={<MeasuredFps />}>
          <MotionRow />
          <LoopsRow />
          <FrameRateControl />
          <SettingSwitch field="settleField" />
          {/* How the picture is drawn for this screen: the device's, in no preset and no film */}
          <SettingsGroup label="Graphics">
            <RenderScaleControl />
            <SettingSwitch field="antialiasing" />
            <SettingSwitch field="cameraTrails" />
          </SettingsGroup>
        </SettingsSection>

        <SettingsSection id="camera">
          {/* What the hand on the scene moves: where the camera stands on its circle round the hole and how far off
            the circle it is moved; then the frame: its zoom and pan, which of a pair it follows, its size in metres */}
          <SettingSlider field="cameraYaw" />
          <SettingSlider field="cameraPitch" />
          <SettingSlider field="cameraSpin" />
          <MouseLookRows />
          <SettingsGroup label="Move">
            <SettingSlider field="cameraMoveRight" />
            <SettingSlider field="cameraMoveUp" />
            <SettingSlider field="cameraMoveIn" />
          </SettingsGroup>
          {/* The camera that goes straight down to the hole, and into it in free fall */}
          <SettingsGroup label="Descent">
            <SettingSlider field="cameraFall" />
            <SettingSlider field="cameraFallFree" />
            <SettingSlider field="cameraFallLook" />
            <SettingSlider field="cameraFallTurn" />
            <SettingSlider field="cameraFallExposure" />
            <SettingSlider field="cosmicBackground" />
          </SettingsGroup>
          <SettingsGroup label="Frame">
            <SettingSlider field="cameraZoom" />
            <SettingSlider field="cameraX" />
            <SettingSlider field="cameraY" />
            <SettingSlider field="cameraPair" />
            <SettingSlider field="cameraOwnSpeed" />
            <SettingSlider field="frameMetres" />
          </SettingsGroup>
          <SettingsFine>
            {/* The turn of the camera's head, how far it may jump in a frame before the trails start afresh, and
              its sway */}
            <SettingsGroup label="Look">
              <SettingSlider field="cameraLookYaw" />
              <SettingSlider field="cameraLookPitch" />
              <SettingSlider field="cameraRoll" />
            </SettingsGroup>
            <SettingsGroup label="Trail Cuts">
              <SettingSlider field="cameraCutZoom" />
              <SettingSlider field="cameraCutShift" />
              <SettingSlider field="cameraCutTurn" />
            </SettingsGroup>
            <SettingsGroup label="Sway">
              <SettingSlider field="cameraFloat" />
              <SettingSlider field="cameraFloatRate" />
              <SettingSlider field="cameraFloatAside" />
              <SettingSlider field="cameraFloatUp" />
              <SettingSlider field="cameraFloatTremor" />
              <SettingSlider field="cameraBank" />
              <SettingSlider field="cameraBankLag" />
              <SettingSlider field="cameraBankMax" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="particles">
          {/* The field, then its motion, then the look of a particle and the colors it is drawn in */}
          <SettingSlider field="numParticles" />
          <SettingSlider field="farZ" />
          {/* Where the flight begins: the disc's middle and its size, by the rows or on the scene itself */}
          <SettingsGroup label="Start">
            <SettingSlider field="spawnX" />
            <SettingSlider field="spawnY" />
            <SettingSlider field="spawnRadius" />
            <StartControls />
          </SettingsGroup>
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
            <SettingsBlock label={PLAIN_SETTING_NAMES[PALETTE_ROW] ?? PALETTE_ROW} hint="Palette of particle colors and how often each" rowKey={PALETTE_ROW}>
              <ColorPalette />
            </SettingsBlock>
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
          <SettingsFine>
            <SettingSlider field="fieldAtHole" />
            <SettingSlider field="threeDEndFade" />
            <SettingSlider field="scaleFlight" />
            <SettingSlider field="speedVarianceTail" />
            <SettingSlider field="expansionRedshift" />
            <SettingSlider field="particleSizeMin" />
            <SettingsGroup label="Orbiting Matter">
              <SettingSlider field="fieldOrbitThick" />
              <SettingSlider field="fieldOrbitScatter" />
              <SettingSlider field="fieldOrbitSecond" />
              <SettingSlider field="orbitReach" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="shape">
          {/* What it is, how much of the field it holds and its way to the second shape, then where it stands,
            then how fast it gathers, how it stays lit and whether a morph melts or swarms */}
          <SettingsGroup>
            <SettingShape field="shapeA" />
            <SettingShape field="shapeB" />
          </SettingsGroup>
          <SettingsGroup label="Amount">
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
              circles are and how a morph moves, then how it stands in depth and toward the camera and its true size */}
            <SettingSlider field="shapeBounce" />
            <SettingSlider field="shapeCore" />
            <SettingSlider field="shapeSpread" />
            <SettingSlider field="shapeStirSpread" />
            <SettingSlider field="shapeStirRateSpread" />
            <SettingSlider field="shapeStirClockwise" />
            <SettingSlider field="shapeStagger" />
            <SettingsGroup label="In Space">
              <SettingSlider field="shapeDepth" />
              <SettingSlider field="shapeFace" />
              <SettingSlider field="shapeMetres" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="lighting">
          {/* Brightness and the light each particle gives off, then the shift of light by gravity and by speed,
            the opacity range and the pulse */}
          <SettingSlider field="baseBrightness" />
          <SettingSlider field="lightEnergy" />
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
            <SettingSlider field="particleGlowLeast" />
            <SettingsGroup label="Shift">
              <SettingSlider field="particleBeam" />
              <SettingSlider field="particleDopplerTint" />
              <SettingSlider field="discKelvin" />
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
          <SettingSlider field="blackHoleMass" />
          <HoleLife />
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
            <SettingSwitch field="blackHoleFollowing" />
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
              the holes is laid over the shadow, the lens and the ring */}
            <SettingsGroup label="Spin">
              <SettingSlider field="frameDragFalloff" />
              <SettingSlider field="orbitalSpinFollow" />
              <SettingSlider field="orbitalSpinFollowCurve" />
            </SettingsGroup>
            <SettingsGroup label="Gravity">
              <SettingSlider field="gravityFalloff" />
              <SettingSlider field="orbitalSwirlSpeed" />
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
              <SettingSlider field="threeDFrontWaves" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="neutron-star">
          {/* The look of the list's neutron stars, one for all: which they are, each leading to its row; the heat of the crust under
            the dipole and the turn; the radio beams; the dipole's loops; then how the light leaves the surface */}
          <FacedBodies face="neutron" />
          <SettingSlider field="neutronHeat" />
          <SettingSlider field="neutronCaps" />
          <SettingSlider field="neutronTilt" />
          <SettingSlider field="neutronSpot" />
          <SettingSlider field="neutronSpotSize" />
          <SettingSlider field="neutronTurn" />
          <SettingSlider field="neutronPhase" />
          <SettingsGroup label="Radio Beams">
            <SettingSlider field="neutronBeam" />
            <SettingSlider field="neutronPeriod" />
            <SettingSlider field="neutronBeamHeight" />
            <SettingSlider field="neutronBeamReach" />
            <SettingColor field="neutronBeamColor" />
          </SettingsGroup>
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
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="planet">
          {/* The look of the list's mapped planets, one for all: which they are, each leading to its row; how they turn, the place of
            the map that faces the camera, the sun of a list with no star; then the roll and swing, and the night and air */}
          <FacedBodies face="planet" />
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
              <SettingSlider field="planetTwilightFrom" />
              <SettingSlider field="planetTwilightFull" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="earth">
          {/* The look of the list's real Earth: whose camera sees it, whose maps it wears, how fast it flies; where the camera is and looks,
            the sun, what stands over the ground; then the flight's round, the lens, and how its camera prints the light */}
          <SettingSlider field="earthFlight" />
          <SettingSlider field="earthPlace" />
          <SettingSlider field="earthTime" />
          <SettingsGroup label="Camera">
            <SettingSlider field="earthLatitude" />
            <SettingSlider field="earthLongitude" />
            <SettingSlider field="earthHeight" />
            <SettingSlider field="earthHeading" />
            <SettingSlider field="earthDown" />
            <SettingSlider field="earthLens" />
          </SettingsGroup>
          <SettingsGroup label="Sun">
            <SettingSlider field="earthSunAt" />
            <SettingSlider field="earthSunUp" />
          </SettingsGroup>
          <SettingsGroup label="Sky and Sea">
            <SettingSlider field="earthClouds" />
            <SettingSlider field="earthAir" />
            <SettingSlider field="earthWind" />
          </SettingsGroup>
          <SettingsFine>
            <SettingsGroup label="Flight">
              <SettingSlider field="earthCourse" />
              <SettingSlider field="earthStretch" />
              <SettingSlider field="earthDissolve" />
              <SettingSlider field="earthRoll" />
            </SettingsGroup>
            <SettingsGroup label="Print">
              <SettingSlider field="earthExposure" />
              <SettingSlider field="earthContrast" />
              <SettingSlider field="earthColor" />
              <SettingSlider field="earthWhite" />
              <SettingSlider field="earthClear" />
              <SettingSlider field="earthFalloff" />
            </SettingsGroup>
            <SettingsGroup label="Light">
              <SettingSlider field="earthPhoto" />
              <SettingSlider field="earthOzone" />
              <SettingSlider field="earthNight" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="sun">
          {/* The look of the list's near stars, one for all: which they are, each leading to its row; what they are seen in, their
            turn; the place that faces the camera, the surface, the field and the gas on it; then the clocks and the limb, the far
            ultraviolet and the white corona, a giant */}
          <FacedBodies face="sun" />
          <SettingSlider field="sunSeen" />
          <SettingSlider field="sunTint" />
          <SettingSlider field="sunPace" />
          <SettingsGroup label="Facing">
            <SettingSlider field="sunLongitude" />
            <SettingSlider field="sunTilt" />
          </SettingsGroup>
          <SettingsGroup label="Surface">
            <SettingSlider field="sunGranules" />
            <SettingSlider field="sunCells" />
          </SettingsGroup>
          <SettingsGroup label="Field">
            <SettingSlider field="sunActivity" />
            <SettingSlider field="sunSpots" />
            <SettingSlider field="sunFieldLines" />
            <SettingSlider field="sunPolarity" />
            <SettingSlider field="sunLoops" />
            <SettingSlider field="sunCorona" />
            <SettingSlider field="sunFilaments" />
          </SettingsGroup>
          <SettingsFine>
            <SettingsGroup label="Facing">
              <SettingSlider field="sunRoll" />
              <SettingSlider field="sunClock" />
              <SettingSlider field="sunSeed" />
            </SettingsGroup>
            <SettingsGroup label="Surface">
              <SettingSlider field="sunLimb" />
              <SettingSlider field="sunLife" />
              <SettingSlider field="sunAge" />
              <SettingSlider field="sunPenumbra" />
              <SettingSlider field="sunFlow" />
              <SettingSlider field="sunWaves" />
              <SettingSlider field="sunShed" />
              <SettingSlider field="sunFaculae" />
            </SettingsGroup>
            <SettingsGroup label="Field">
              <SettingSlider field="sunFieldCount" />
              <SettingSlider field="sunFieldWaves" />
              <SettingSlider field="sunFieldReflection" />
              <SettingSlider field="sunFieldSway" />
              <SettingSlider field="sunFieldUnder" />
            </SettingsGroup>
            <SettingsGroup label="Ultraviolet">
              <SettingSlider field="sunNetwork" />
              <SettingSlider field="sunHoles" />
              <SettingSlider field="sunStir" />
              <SettingSlider field="sunSparks" />
              <SettingSlider field="sunLoopWaves" />
            </SettingsGroup>
            <SettingsGroup label="Corona">
              <SettingSlider field="sunSource" />
              <SettingSlider field="sunStrands" />
              <SettingSlider field="sunCoronaHeight" />
              <SettingSlider field="sunRange" />
              <SettingSlider field="sunRays" />
            </SettingsGroup>
            <SettingsGroup label="Giant">
              <SettingSlider field="sunSoft" />
              <SettingSlider field="sunUneven" />
              <SettingSlider field="sunAir" />
              <SettingSlider field="sunBands" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="companion">
          <SettingSlider field="companionSize" />
          <SettingSlider field="companionDistance" />
          <SettingSlider field="companionInspiral" />
          <SettingSlider field="merger" />
          <SettingSlider field="companionSpeed" />
          <SettingSlider field="companionWaves" />
          <SettingsFine>
            {/* Where the orbit starts, its plane and its last turns, what the merger leaves, the second hole's own spin, its
              ring, how deep behind the other a ring is hidden and how far the nearer takes what stands between them,
              then the plane a hole alone rings in */}
            <SettingsGroup label="Orbit">
              <SettingSlider field="companionPhase" />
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
            <SettingsGroup label="Ring">
              <SettingSlider field="companionRingFeed" />
              <SettingSlider field="companionRingSides" />
            </SettingsGroup>
            <SettingsGroup label="Depth">
              <SettingSlider field="companionHideDepth" />
              <SettingSlider field="threeDFrontReach" />
              <SettingSlider field="threeDFrontReachBare" />
            </SettingsGroup>
            <SettingsGroup label="Lone Hole">
              <SettingSlider field="loneTilt" />
              <SettingSlider field="loneNode" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="photon-ring">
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
            <SettingSwitch field="ringFeedEnabled" />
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
        </SettingsSection>

        <SettingsSection id="lensing">
          {/* The lens's ring and shape, the light it takes round the shadow, then matter near a hole drawn where the hole's rays
            show it; the lens's camera is the scene's own */}
          <SettingSlider field="lensingRing" />
          <SettingSlider field="lensingFalloff" />
          <SettingSlider field="lensingTwist" />
          <SettingSlider field="lensingAbsorption" />
          <SettingSlider field="threeDImage" />
          <SettingsFine>
            <SettingSlider field="lensingFormed" />
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="free-lens">
          {/* How much it bends, how large and where, then the mass that bends */}
          <SettingSlider field="freeLens" />
          <SettingSlider field="freeLensRadius" />
          <SettingSlider field="freeLensX" />
          <SettingSlider field="freeLensY" />
          <SettingsGroup label="Mass">
            <SettingSlider field="freeLensFalloff" />
            <SettingSlider field="freeLensCore" />
            <SettingSlider field="freeLensStretch" />
            <SettingSlider field="freeLensAngle" />
            <SettingSlider field="freeLensTwist" />
          </SettingsGroup>
        </SettingsSection>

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
            {/* How the orbits are made and swung, how a star lights up, then the star the tides tear and what it leaves */}
            <SettingsGroup label="Orbits">
              <SettingSlider field="orbitSizeSpread" />
              <SettingSlider field="orbitEccentricitySpread" />
              <SettingSlider field="orbitInclination" />
              <SettingSlider field="orbitTiltSky" />
              <SettingSlider field="orbitNodeSpread" />
              <SettingSlider field="orbitRetrograde" />
              <SettingSlider field="orbitClosest" />
              <SettingSlider field="orbitEscape" />
            </SettingsGroup>
            <SettingsGroup label="Look">
              <SettingSlider field="orbitFadeIn" />
            </SettingsGroup>
            <SettingsGroup label="Tides">
              <SettingSlider field="orbitStarRadius" />
              <SettingSlider field="orbitStarMass" />
              <SettingSlider field="orbitStarIndex" />
              <SettingSlider field="orbitTidalShare" />
              <SettingSlider field="orbitTidalSpread" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="star-system">
          {/* The bodies, edited one at a time (system_editor.tsx), then what all of them share */}
          <SettingSystem field="starSystem" />
          <SettingsGroup label="All Bodies">
            <SettingSlider field="systemSpeed" />
            <SettingSlider field="systemBrightness" />
            <SettingSlider field="systemFill" />
            <SettingSlider field="systemDetail" />
          </SettingsGroup>
        </SettingsSection>

        <SettingsSection id="neighbour-star">
          {/* The look of the list's neighbour stars, one for all: which they are, each leading to its row; the star; the gas it loses; the disc that makes */}
          <FacedBodies face="donor" />
          <SettingSlider field="donorHeated" />
          <SettingSlider field="donorSpots" />
          <SettingsGroup label="Falling Gas">
            <SettingSlider field="donorStream" />
            <SettingSlider field="donorFed" />
            <SettingSlider field="donorDisc" />
            <SettingSlider field="donorFall" />
            <SettingSlider field="donorFlow" />
          </SettingsGroup>
          <SettingsGroup label="Disc">
            <SettingSlider field="donorDiscInner" />
            <SettingSlider field="donorDiscHeat" />
            <SettingSlider field="donorDiscThick" />
            <SettingSlider field="donorDiscDrag" />
            <SettingSlider field="donorDiscLumps" />
          </SettingsGroup>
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
            <SettingSlider field="flowViscosity" />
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
              fades, brightness and trail with the near fade; then how the traced disc hides and shifts */}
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
              <SettingSlider field="flowTraceTint" />
              <SettingSlider field="flowTraceHeat" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="supernova">
          {/* Its clock and the star before it, then the blast drawn as it is, then each part of its show in the order it happens: the star, the glare, the light front and the dust it lights, the matter behind it, the core left, the camera's jolt */}
          <SettingSlider field="blast" />
          <SettingSlider field="star" />
          <SettingSlider field="supernova" />
          <SettingsGroup label="Exploding Star">
            <SettingSlider field="supernovaSize" />
            <SettingSlider field="supernovaGrowth" />
            <SettingSlider field="supernovaPace" />
            <SettingSlider field="supernovaRush" />
            <SettingSlider field="supernovaLopsided" />
            <SettingSlider field="supernovaSeed" />
          </SettingsGroup>
          <SettingsGroup label="Ejecta">
            <SettingSlider field="supernovaKnotLight" />
            <SettingSlider field="supernovaKnots" />
            <SettingSlider field="supernovaKnotSize" />
            <SettingSlider field="supernovaHairs" />
            <SettingSlider field="supernovaLumps" />
            <SettingSlider field="supernovaHaze" />
          </SettingsGroup>
          <SettingsGroup label="Line Colors">
            <SettingSlider field="supernovaFilter" />
            <SettingColor field="supernovaHydrogenColor" />
            <SettingColor field="supernovaOxygenColor" />
            <SettingColor field="supernovaSulphurColor" />
            <SettingColor field="supernovaHazeColor" />
          </SettingsGroup>
          <SettingsGroup label="Shock">
            <SettingSlider field="supernovaSheets" />
            <SettingSlider field="supernovaFolds" />
          </SettingsGroup>
          <SettingsGroup label="Old Shock Threads">
            <SettingSlider field="supernovaRipples" />
            <SettingSlider field="supernovaRippleSize" />
            <SettingSlider field="supernovaDrawn" />
            <SettingSlider field="supernovaThread" />
            <SettingSlider field="supernovaCover" />
            <SettingSlider field="supernovaTorn" />
            <SettingSlider field="supernovaNetSize" />
            <SettingSlider field="supernovaNetDepth" />
          </SettingsGroup>
          <SettingsGroup label="Old Shock Light">
            <SettingSlider field="supernovaVeil" />
            <SettingSlider field="supernovaCooled" />
            <SettingSlider field="supernovaCooling" />
            <SettingSlider field="supernovaBare" />
            <SettingSlider field="supernovaNetLight" />
            <SettingSlider field="supernovaStretch" />
          </SettingsGroup>
          <SettingsGroup label="Old Ring">
            <SettingSlider field="supernovaRing" />
            <SettingSlider field="supernovaRingSize" />
            <SettingSlider field="supernovaRingTilt" />
            <SettingSlider field="supernovaRingTurn" />
          </SettingsGroup>
          <SettingsGroup label="Pulsar Wind">
            <SettingSlider field="supernovaWind" />
            <SettingSlider field="supernovaWindSize" />
          </SettingsGroup>
          <SettingsGroup label="Explosion">
            <SettingSlider field="supernovaMass" />
            <SettingSlider field="supernovaEnergy" />
            <SettingSlider field="supernovaGas" />
            <SettingSlider field="supernovaNickel" />
            <SettingSlider field="supernovaKick" />
          </SettingsGroup>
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
            <SettingSlider field="dustDepth" />
          </SettingsGroup>
          <SettingsGroup label="Dust Clouds">
            <SettingSlider field="dustVolume" />
            <SettingSlider field="dustShell" />
            <SettingSlider field="dustShellDepth" />
            <SettingSlider field="dustSeed" />
            <SettingSlider field="dustThreads" />
            <SettingSlider field="dustHollows" />
            <SettingSlider field="dustHaze" />
          </SettingsGroup>
          <SettingsGroup label="Light in Clouds">
            <SettingSlider field="dustCore" />
            <SettingSlider field="dustForward" />
            <SettingSlider field="dustDims" />
            <SettingSlider field="dustStarlight" />
          </SettingsGroup>
          <SettingsGroup label="Matter Wave">
            <SettingSlider field="matterSpeed" />
            <SettingSlider field="matterPush" />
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
          {/* Its clock, the wobble's size, pitch and length and the ring's flicker */}
          <SettingSlider field="ringing" />
          <SettingSlider field="ringdownAmplitude" />
          <SettingSlider field="ringdownPitch" />
          <SettingSlider field="ringdownLength" />
          <SettingSlider field="ringFlicker" />
        </SettingsSection>

        <SettingsSection id="title">
          {/* Its words; then how they arrive, stand and leave, with the press that plays it; then its type and its light. What shapes
              one way alone stands under Fine Tuning, dim while neither In nor Out is set to it */}
          <SettingText field="titleText" />
          <SettingsGroup label="Animation">
            <TitlePlayer />
            <SettingSlider field="titleEntrance" />
            <TitleTime of="arrive" label="In Takes" spoken="Title in takes" />
            <TitleTime of="stand" label="Stands" spoken="Title stands" />
            <SettingSlider field="titleExit" />
            <TitleTime of="leave" label="Out Takes" spoken="Title out takes" />
          </SettingsGroup>
          <SettingsGroup label="Type">
            <SettingSlider field="titleFont" />
            <SettingSlider field="titleUppercase" />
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
          <SettingsFine>
            <SettingsGroup label="By Hand">
              <SettingSlider field="title" />
              <SettingSlider field="titleLeave" />
            </SettingsGroup>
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
              <SettingSlider field="titleRiseLitEase" />
            </SettingsGroup>
            <SettingsGroup label="Leaving">
              <SettingSlider field="titleFlyGrowth" />
              <SettingSlider field="titleFlyEase" />
              <SettingSlider field="titleFlyFadeAt" />
              <SettingSlider field="titleOutGrowth" />
              <SettingSlider field="titleOutEase" />
            </SettingsGroup>
            <SettingsGroup label="Fall">
              <SettingSlider field="titleGrain" />
              <SettingSlider field="titleFallEase" />
              <SettingSlider field="titleFallFadeAt" />
              <SettingSlider field="titleDrift" />
              <SettingSlider field="titleTidal" />
              <SettingSlider field="titlePullLimit" />
              <SettingSlider field="titleBeyondSpeed" />
              <SettingSlider field="titleCaptureEdge" />
              <SettingSlider field="titleReachFade" />
            </SettingsGroup>
            <SettingsGroup label="Specks">
              <SettingSlider field="titleSpeckSize" />
              <SettingSlider field="titleSpread" />
              <SettingSlider field="titleStream" />
              <SettingSlider field="titleCurrentSize" />
              <SettingSlider field="titleCurrentContrast" />
              <SettingSlider field="titleOrder" />
              <SettingSlider field="titleOrderReach" />
              <SettingSlider field="titleWink" />
            </SettingsGroup>
            <SettingsGroup label="Spiral">
              <SettingSlider field="titleSwirl" />
              <SettingSlider field="titleSpiral" />
              <SettingSlider field="titleSpiralRadius" />
              <SettingSlider field="titleSpiralMin" />
              <SettingSlider field="titleSpiralMax" />
            </SettingsGroup>
            <SettingsGroup label="Fall Light">
              <SettingSlider field="titleTrail" />
              <SettingSlider field="titleTrailCopies" />
              <SettingSlider field="titleTrailLag" />
              <SettingSlider field="titleHeat" />
              <SettingSlider field="titleRedshift" />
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
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="space-grid">
          {/* The sheet and its shape, the share of the field that lives on it, the lattice, the grid behind the
            lens and the grid on the horizon, then the colour and the cell they share */}
          <SettingSlider field="gridSheet" />
          <SettingSlider field="gridDepth" />
          <SettingSlider field="gridRings" />
          <SettingSlider field="gridThroatGlow" />
          <SettingsGroup label="Particles on Sheet" quiet>
            <SettingSlider field="gridRide" />
            <SettingSlider field="gridRideOrbit" />
            <SettingSlider field="gridRideReach" />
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
          <SettingsGroup label="All Grids">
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
            </SettingsGroup>
            {/* The medium all the light on the sheet runs in: Light Front, Photons and Light Path */}
            <SettingsGroup label="Light Field" quiet>
              <SettingSlider field="gridFrontField" />
              <SettingSlider field="gridFrontStrength" />
              <SettingSlider field="gridFrontFieldEven" />
              <SettingSlider field="gridFrontFieldLine" />
              <SettingSlider field="gridFrontFieldWidth" />
              <SettingSlider field="gridFrontFieldDashes" />
              <SettingSlider field="gridFrontFieldDash" />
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
            <SettingColor field="fieldLineColor" />
          </SettingsGroup>
          <SettingsFine>
            <SettingsGroup label="Light Path">
              <SettingSlider field="lightPathSide" />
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
              <SettingSlider field="fieldLineWidth" />
              <SettingSlider field="fieldLineDash" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="stars">
          {/* The color of the sky itself first, which shows with the stars off too */}
          <BackgroundControl />
          <SettingSlider field="starTelescope" />
          <SettingSlider field="starsBrightness" />
          <SettingSlider field="starCount" />
          <SettingSlider field="starDensity" />
          <SettingSlider field="starCell" />
          <SettingsFine>
            {/* A star's tints, its size and spread of brightness, then its twinkle; what a telescope draws round it, how a photographed sky's stars are dealt and colored; how stars fill their cells; the sky's centre, its sphere and its light */}
            <SettingsGroup label="Tints">
              <SettingColor field="starsColorWarm" />
              <SettingColor field="starsColorCool" />
            </SettingsGroup>
            <SettingsGroup label="Stars">
              <SettingSlider field="starsSize" />
              <SettingSlider field="starsFaintest" />
              <SettingSlider field="starBright" />
              <SettingSlider field="starsTwinkle" />
              <SettingSlider field="starsTwinkleSpeed" />
              <SettingSlider field="starFlare" />
              <SettingSlider field="starFlareDecay" />
            </SettingsGroup>
            <SettingsGroup label="Rays and Halo">
              <SettingSlider field="starHalo" />
              <SettingSlider field="starNeedles" />
              <SettingSlider field="starSpikes" />
              <SettingSlider field="starSpikeTurn" />
              <SettingSlider field="starGhost" />
              <SettingSlider field="starGhostSize" />
              <SettingSlider field="starGhostShift" />
            </SettingsGroup>
            <SettingsGroup label="Photographed Stars">
              <SettingSlider field="starSteep" />
              <SettingSlider field="starGiants" />
              <SettingSlider field="starGiantLight" />
              <SettingSlider field="starPairs" />
              <SettingSlider field="starClumps" />
              <SettingSlider field="starClumpSize" />
              <SettingSlider field="starHaze" />
              <SettingSlider field="starGalaxies" />
            </SettingsGroup>
            <SettingsGroup label="Photographed Colors">
              <SettingSlider field="starHeat" />
              <SettingSlider field="starHeatSpread" />
              <SettingSlider field="starHeatRise" />
              <SettingSlider field="starTint" />
              <SettingSlider field="starWhite" />
              <SettingSlider field="starGreen" />
              <SettingSlider field="starMap" />
            </SettingsGroup>
            <SettingsGroup label="Placement">
              <SettingSlider field="starsPlacement" />
              <SettingSlider field="starsPerCell" />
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
          {/* How bright, the clouds' size and fill, what lights and darkens them, then the colours of its three lights */}
          <SettingSlider field="nebula" />
          <SettingSlider field="nebulaSize" />
          <SettingSlider field="nebulaSparseness" />
          <SettingsGroup label="Light">
            <SettingSlider field="nebulaLit" />
            <SettingSlider field="nebulaReach" />
            <SettingSlider field="nebulaDust" />
          </SettingsGroup>
          <SettingsGroup label="Colors">
            <SettingColor field="nebulaHydrogen" />
            <SettingColor field="nebulaOxygen" />
            <SettingColor field="nebulaStarlight" />
          </SettingsGroup>
          <SettingsFine>
            {/* The gas's turbulence, the light of its dust and of its stars, how deep the clouds lie, their drift, then a blast's light in them */}
            <SettingsGroup label="Gas">
              <SettingSlider field="nebulaMach" />
              <SettingSlider field="nebulaFilaments" />
              <SettingSlider field="nebulaRoughness" />
            </SettingsGroup>
            <SettingsGroup label="Light">
              <SettingSlider field="nebulaScatter" />
              <SettingSlider field="nebulaStars" />
            </SettingsGroup>
            <SettingsGroup label="Drift">
              <SettingSlider field="nebulaDepth" />
              <SettingSlider field="nebulaDrift" />
              <SettingSlider field="nebulaDriftAngle" />
              <SettingSlider field="nebulaDriftFollow" />
            </SettingsGroup>
            <SettingsGroup label="Blast">
              <SettingSlider field="nebulaFlash" />
              <SettingSlider field="nebulaFlashDecay" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="galaxy">
          {/* How bright and how large, how it lies, how it turns, its arms, its light and its dust, then its colours */}
          <SettingSlider field="galaxy" />
          <SettingSlider field="galaxySize" />
          <SettingSlider field="galaxyTilt" />
          <SettingSlider field="galaxyPace" />
          <SettingsGroup label="Arms">
            <SettingSlider field="galaxyArms" />
            <SettingSlider field="galaxyPitch" />
            <SettingSlider field="galaxyWave" />
            <SettingSlider field="galaxyRagged" />
          </SettingsGroup>
          <SettingsGroup label="Light">
            <SettingSlider field="galaxyCore" />
            <SettingSlider field="galaxyYoungLight" />
            <SettingSlider field="galaxyHydrogenLight" />
            <SettingSlider field="galaxyDust" />
          </SettingsGroup>
          <SettingsGroup label="Colors">
            <SettingColor field="galaxyOld" />
            <SettingColor field="galaxyYoung" />
            <SettingColor field="galaxyHydrogen" />
          </SettingsGroup>
          <SettingsFine>
            {/* How it lies and its time, its middle, its gas, its stars, the picture's range, then a flash's light across it */}
            <SettingsGroup label="Place">
              <SettingSlider field="galaxyNode" />
              <SettingSlider field="galaxyAcross" />
              <SettingSlider field="galaxyDown" />
              <SettingSlider field="galaxyAway" />
              <SettingSlider field="galaxyTurn" />
              <SettingSlider field="galaxyClock" />
              <SettingSlider field="galaxySeed" />
            </SettingsGroup>
            <SettingsGroup label="Middle">
              <SettingSlider field="galaxyBulge" />
              <SettingSlider field="galaxyBar" />
              <SettingSlider field="galaxyBarLength" />
              <SettingSlider field="galaxyThick" />
            </SettingsGroup>
            <SettingsGroup label="Gas">
              <SettingSlider field="galaxyScatter" />
              <SettingSlider field="galaxyRedden" />
              <SettingSlider field="galaxyMach" />
              <SettingSlider field="galaxyFilaments" />
              <SettingSlider field="galaxyRoughness" />
            </SettingsGroup>
            <SettingsGroup label="Stars">
              <SettingSlider field="galaxyStars" />
              <SettingSlider field="galaxyStarLight" />
              <SettingSlider field="galaxyContrast" />
            </SettingsGroup>
            <SettingsGroup label="Light Front">
              <SettingSlider field="galaxyFront" />
              <SettingSlider field="galaxyFrontDepth" />
              <SettingSlider field="galaxyFrontLight" />
              <SettingSlider field="galaxyFrontDelay" />
              <SettingSlider field="galaxyFrontDim" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="galaxies">
          {/* How bright, when and how large; what makes their way; then the picture's own terms */}
          <SettingSlider field="meet" />
          <SettingSlider field="meetClock" />
          <SettingSlider field="meetPace" />
          <SettingSlider field="meetSpan" />
          <SettingsGroup label="Way">
            <SettingSlider field="meetAside" />
            <SettingSlider field="meetMass" />
          </SettingsGroup>
          <SettingsFine>
            <SettingsGroup label="Stars">
              <SettingSlider field="meetArms" />
              <SettingSlider field="meetStars" />
              <SettingSlider field="meetPoint" />
              <SettingSlider field="meetRange" />
              <SettingSlider field="meetSeed" />
            </SettingsGroup>
            <SettingsGroup label="Colors">
              <SettingColor field="meetOld" />
              <SettingColor field="meetYoung" />
              <SettingColor field="meetHydrogen" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="star-cluster">
          {/* How bright and how large, what its stars are and how they stand, its dust, then the photograph's own terms */}
          <SettingSlider field="cluster" />
          <SettingSlider field="clusterSize" />
          <SettingSlider field="clusterStars" />
          <SettingSlider field="clusterAge" />
          <SettingsGroup label="Crowd">
            <SettingSlider field="clusterConcentration" />
            <SettingSlider field="clusterClumps" />
          </SettingsGroup>
          <SettingsGroup label="Dust">
            <SettingSlider field="clusterDust" />
            <SettingSlider field="clusterDustLight" />
            <SettingSlider field="clusterStreaks" />
            <SettingSlider field="clusterPace" />
          </SettingsGroup>
          <SettingsGroup label="Photograph">
            <SettingSlider field="clusterDepth" />
            <SettingSlider field="clusterRange" />
            <SettingSlider field="clusterColor" />
            <SettingSlider field="clusterPoint" />
          </SettingsGroup>
          <SettingsFine>
            {/* What it is made of, how it has settled, its dust's shape, how it is exposed */}
            <SettingsGroup label="Stars">
              <SettingSlider field="clusterMetals" />
              <SettingSlider field="clusterGiants" />
              <SettingSlider field="clusterStragglers" />
              <SettingSlider field="clusterSegregation" />
              <SettingSlider field="clusterSeed" />
            </SettingsGroup>
            <SettingsGroup label="Dust">
              <SettingSlider field="clusterDustSize" />
              <SettingSlider field="clusterDustColor" />
              <SettingSlider field="clusterClock" />
            </SettingsGroup>
            <SettingsGroup label="Exposure">
              <SettingSlider field="clusterWhite" />
              <SettingSlider field="clusterFollows" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>

        <SettingsSection id="web">
          {/* How bright and how large the web is, its filaments, its galaxies and their colour, and the age it is seen at */}
          <SettingSlider field="cosmicWeb" />
          <SettingSlider field="cosmicWebCell" />
          <SettingSlider field="cosmicWebWidth" />
          <SettingColor field="cosmicWebColor" />
          <SettingSlider field="cosmicWebAge" />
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
          {/* The bars, the dark corners, the grain and the fringe; then a photograph's detector and filters; where the corners darken, how the fringe spreads and where highlights roll off */}
          <SettingSlider field="letterbox" />
          <SettingSlider field="vignette" />
          <SettingSlider field="filmGrain" />
          <SettingSlider field="lensFringe" />
          <SettingsFine>
            <SettingsGroup label="Telescope's Photograph">
              <SettingSlider field="photoNoise" />
              <SettingSlider field="photoReadNoise" />
              <SettingSlider field="photoFringe" />
            </SettingsGroup>
            <SettingsGroup label="Lens and Film">
              <SettingSlider field="vignetteStart" />
              <SettingSlider field="vignetteEnd" />
              <SettingSlider field="lensFringeEase" />
              <SettingSlider field="filmKnee" />
            </SettingsGroup>
          </SettingsFine>
        </SettingsSection>
      </>
    </>
  )
}

// The deck re-renders as its cards open and close; the settings, built once, do not
export default memo(SettingsBody)
