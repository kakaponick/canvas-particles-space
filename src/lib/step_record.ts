// A particle's record in the field's two buffers (field_feedback.ts), which the step reads and writes
// (field_step.ts) and the strokes and the ring's light are drawn from: its size and where its parts lie;
// its kind read off a record on the main thread (fieldKind); the block that names a kind in the shader and holds
// every test and write of it, of a shape's claim and of the signs the stroke and the ring's light carry (KINDS_GLSL,
// one text for the step, the censuses and the ring's pass); and the record in the step's shader (RECORD_GLSL),
// with what a loop hands on for the stroke and the rebirth (Stepped)

// A particle's record in the buffer, in floats: its state (place and speed multiplier; kept speed and
// alpha; pulse phase, the claim a shape has on it and colour), then what it draws this frame (the stroke's ends, its width,
// its opacity, whose sign is the side of the black holes its start is on: below 0 in front of them, the
// share of the way along it crosses to the other side, 0 when it does not, and how far its light is shifted,
// the doublings of its frequency times Doppler Tint), the light it leaves in the ring (where round the
// hole, how much), how much of the frame its pieces ran out before (rushed), its second image's stroke,
// its ends, its light, which lies in front of the holes (docs/scene/front.md, "The image"), its colour
// (its own ray's shift: the heat it is seen at for a disc's gas, else its turn by Doppler Tint) and its width, the heat
// a disc's gas is seen at, kelvin (0: none), and when the light of each image the camera saw at the step's end
// left it (lightLeft, step_retarded.ts). The speed share of a particle born in orbit is 0 (it does not
// fly), and of one torn from a star below 0; while a past run in passes carries the flight's matter its share
// rides a mark, a power of two times it (STREAM_WAITS, STREAM_KEPT below), which the past's last step takes
// away
export const FIELD_FLOATS = 35
export const FIELD_STRIDE = FIELD_FLOATS * 4

// Where in the record the colour's four bytes, the stroke, its style, the ring's light, the second image's
// stroke, its light, colour and width, the heat seen and when each image's light left lie, in bytes
export const FIELD_COLOR_OFFSET = 40
export const FIELD_SEGMENT_OFFSET = 44
export const FIELD_STYLE_OFFSET = 60
export const FIELD_DEPOSIT_OFFSET = 76
export const FIELD_SECOND_OFFSET = 92
export const FIELD_SECOND_LIGHT_OFFSET = 108
export const FIELD_HEAT_OFFSET = 120
export const FIELD_LIGHT_LEFT_OFFSET = 124
// The step's programs write their records and draw nothing: their fragment shader
export const fieldStepFragmentShaderSource = `#version 300 es
  precision lowp float;
  out vec4 color;
  void main () {
    color = vec4(0.0);
  }
`
// What the feedback writes, in the record's order
export const FIELD_VARYINGS = ['v_place', 'v_drift', 'v_look', 'v_segment', 'v_style', 'v_deposit', 'v_rushed', 'v_secondStroke', 'v_secondLight', 'v_heat', 'v_lightLeft']
// A colour's bytes are kept in a float; this byte on top keeps that float an ordinary number, which a card
// passes on bit for bit
export const COLOR_KEPT = 0x40000000

// Where in the record a particle's state lies, in floats: its place (x, y, z), its share of the flight
// speed, the speed it keeps (x, y, z) and the claim a shape has on it; and what its last step left past
// the pieces it may take (rushed). For what reads records on the main thread (scene_measure.ts): the step's
// shader takes the state as a_place, a_drift and a_look
export const FIELD_PLACE_FLOAT = 0
export const FIELD_SHARE_FLOAT = 3
export const FIELD_DRIFT_FLOAT = 4
export const FIELD_CLAIM_FLOAT = 9
export const FIELD_RUSHED_FLOAT = 22

// What a particle is, which is the loop of the step that moves it: the flight, matter in orbit, a torn
// star's debris, what lives on the sheet, what the jets' field holds ('line'), what a shape
// holds. fieldKind tells which from a record
export const FIELD_KINDS = ['flight', 'orbit', 'debris', 'sheet', 'line', 'shape'] as const
export type FieldKind = typeof FIELD_KINDS[number]

// The marks the step's shader tells a kind by, as it writes them into the record: the speed share of what
// lives on the sheet and the most of what the magnetic field holds, and the least claim of a shape
// (SHEET_PLACE, LINE_PLACE and CLAIMED of KINDS_GLSL below, written from these)
export const SHEET_SHARE = -2
const LINE_SHARE = -3
const CLAIMED = 1

// The marks of a past run in passes (redrawStands in step_birth.ts) on the speed share of the flight's matter, which is 1 at least
// and 301 at most (rebirth, at Speed Variance's far end): a power of two times it keeps every bit of it. A share
// below STREAM_WAITS_BELOW waits for its step of a pass, one from STREAM_KEPT_FROM on is kept
export const STREAM_WAITS = 2 ** -20
export const STREAM_KEPT = 2 ** 20
export const STREAM_WAITS_BELOW = 2 ** -5
export const STREAM_KEPT_FROM = 2 ** 15

/**
 * The kind of the particle whose record holds the speed share `share` and the claim `claim`: the one
 * reading of a kind off a record outside the shader. A shape's claim comes first (it holds flight and orbit
 * alike, their speed share kept); above 0 the share is the flight's, 0 is matter born in orbit, at
 * SHEET_SHARE it lives on the sheet, at LINE_SHARE and below the magnetic field holds it (matter in orbit or
 * debris, lowered by that much), and what is left below 0 is debris.
 */
export function fieldKind (share: number, claim: number): FieldKind {
  if (claim >= CLAIMED) return 'shape'
  if (share > 0) return 'flight'
  if (share === 0) return 'orbit'
  if (share === SHEET_SHARE) return 'sheet'
  if (share <= LINE_SHARE) return 'line'
  return 'debris'
}

// A particle's kind, named: one block of the step that holds every test and every write of what the record's
// numbers mean beside their value, one text for the step, the censuses that read the records before it and the
// pass that adds the ring's light. Its speed share (place.w) is above 0 for the flight, 0 for matter born in orbit
// and -1 for a torn star's debris, and the marks below stand under those, the stream's marks of a past in passes
// times the flight's; a shape's claim rides in its look (look.y); the sign of a stroke's opacity (style.y) is
// the side of the holes its start is on, and the sign of the light it leaves in a ring (deposit.z) the hole.
// Each function is handed the record's vector, the step's global or a census's attribute, so no other text of
// the step reads those numbers for what they mark
export const KINDS_GLSL = `  // The speed share of matter born in orbit, and of a torn star's debris: neither flies
  const float ORBIT_PLACE = 0.0;
  const float DEBRIS_PLACE = -1.0;
  // The speed share that marks a particle living on the sheet (stepSheet): its place is then where it stands
  // in the main hole's equator, in the hole's radii, and its speed is in those radii per 60 Hz frame
  const float SHEET_PLACE = ${SHEET_SHARE.toFixed(1)};
  // What the speed share of matter in orbit or from a torn star is lowered by while the jets' field holds
  // it (jetHolds, where the simulation's flow carries it), so each stays what it was when the field lets it
  // go: at or below this, the field holds it. It is made anew past Jet Length
  const float LINE_PLACE = ${LINE_SHARE.toFixed(1)};
  // The speed shares of the gas lie above this and up to 0: 0 is matter born in orbit and -1 a torn star's
  // debris; below it are what lives on the sheet and what the jets' field holds
  const float GAS_LEAST = -1.5;
  // A claim a shape has on a particle is this plus its rank along the shape's curve, which lies in [0, 1):
  // the field's particles hold NO_CLAIM there
  const float CLAIMED = ${CLAIMED.toFixed(1)};
  const float NO_CLAIM = 0.0;
  // The marks of a past run in passes on the flight's speed share (redrawStands in step_birth.ts)
  const float STREAM_WAITS = 1.0 / ${STREAM_KEPT.toFixed(1)};
  const float STREAM_KEPT = ${STREAM_KEPT.toFixed(1)};
  const float STREAM_WAITS_BELOW = 1.0 / ${(1 / STREAM_WAITS_BELOW).toFixed(1)};
  const float STREAM_KEPT_FROM = ${STREAM_KEPT_FROM.toFixed(1)};

  // The kinds, by the speed share: the flight (above 0, its own share of the flight speed), matter born in orbit,
  // a torn star's debris (below 0 and above the line's, not the sheet's), what lives on the sheet, what the jets'
  // field holds (matter in orbit or debris lowered by LINE_PLACE), and the gas, which Collisions and Pressure
  // move: what was born in orbit or torn from a star while the jets' field does not hold it
  bool isFlight (vec4 place) {
    return place.w > 0.0;
  }
  bool isOrbit (vec4 place) {
    return place.w == ORBIT_PLACE;
  }
  bool isDebris (vec4 place) {
    return place.w < 0.0 && place.w > LINE_PLACE && place.w != SHEET_PLACE;
  }
  bool isSheet (vec4 place) {
    return place.w == SHEET_PLACE;
  }
  bool onLine (vec4 place) {
    return place.w <= LINE_PLACE;
  }
  bool isGas (vec4 place) {
    return place.w <= 0.0 && place.w > GAS_LEAST;
  }
  // The share of the flight speed it flies at: its own for the flight, 0 for what does not fly
  float flightShare (vec4 place) {
    return max(place.w, 0.0);
  }
  // What the jets' field took hold of ("tied") or let go: its speed share lowered by LINE_PLACE while held,
  // given back as it lets go, so it is again what it was
  void holdOnLine (inout vec4 place, bool tied) {
    if (tied != onLine(place)) place.w += tied ? LINE_PLACE : -LINE_PLACE;
  }

  // The flight's matter in a past run in passes: what goes its cycle (unmarked), what is kept (STREAM_KEPT times
  // its share), and a mark set or taken away (times STREAM_KEPT or STREAM_WAITS); what waits is the flight's
  // share below STREAM_WAITS_BELOW, neither of these
  bool streamGoes (vec4 place) {
    return place.w >= STREAM_WAITS_BELOW && place.w < STREAM_KEPT_FROM;
  }
  bool streamKept (vec4 place) {
    return place.w >= STREAM_KEPT_FROM;
  }
  void markStream (inout vec4 place, float mark) {
    place.w *= mark;
  }

  // A shape's claim on a particle: whether one holds it, its rank along the shape's curve, a claim at a rank
  // and the claim taken away
  bool isClaimed (vec3 look) {
    return look.y >= CLAIMED;
  }
  float rankOf (vec3 look) {
    return look.y - CLAIMED;
  }
  void claim (inout vec3 look, float rank) {
    look.y = CLAIMED + clamp(rank, 0.0, 0.9999);
  }
  void unclaim (inout vec3 look) {
    look.y = NO_CLAIM;
  }

  // The opacity a stroke writes, below 0 when its start is in front of the holes ("front"), as the stroke's
  // program reads it
  float sided (float opacity, bool front) {
    return front ? -opacity : opacity;
  }
  // The light a particle leaves in a hole's ring: where round it, how much, below 0 for the second hole's; and
  // what the ring's pass reads of it
  vec3 ringLight (vec2 at, float amount, bool second) {
    return vec3(at, second ? -amount : amount);
  }
  float ringAmount (vec3 deposit) {
    return abs(deposit.z);
  }
  bool ofSecond (vec3 deposit) {
    return deposit.z < 0.0;
  }
`

// The record in the step's shader: what it reads, what the feedback writes, the particle as the step works
// on it, and what a loop hands on
export const RECORD_GLSL = `  in vec4 a_place;   // x, y, z in scene units, the particle's own share of the flight speed
  in vec4 a_drift;   // the sideways speed the holes gave it (x, y, z per 60 Hz frame), its alpha (-1 - alpha: that speed in a hole's own frame, a still hole's static one in a growing space or round a pair a moving hole's (E67); alpha + ROOT_WORD round a pair: its clock on the other root of the coordinates' (E49); STILL_WORD more in a pair's static frame (E38); alphaOf)
  in vec3 a_look;    // pulse phase, the shape's claim on it (CLAIMED plus its rank, 0 the field's), its colour's bytes
  in vec4 a_lightLeft;   // when the light of each image the camera saw at the last step's end left it, as that step solved it (lightLeft)
  out vec4 v_place;
  out vec4 v_drift;
  out vec3 v_look;
  out vec4 v_segment;   // the stroke: where it starts and ends, CSS pixels
  out vec4 v_style;     // its width in CSS pixels, its opacity (0 draws nothing, below 0 its start is in front of the holes), the share of the way along it crosses to the other side (0: it does not), its light's shift (above 0 toward the approaching colour)
  out vec3 v_deposit;   // light for the photon ring: where round the hole it lands, how much
  out float v_rushed;   // the 60 Hz frames the last of its pieces took past its bound (stepSpace, sheetFall), 0 when the pieces were enough
  out vec4 v_secondStroke;    // its second image's stroke, the ray the other way round a hole (Ray Image): where it starts and ends, CSS pixels
  out vec3 v_secondLight;   // that stroke's light, drawn in front of the holes as the stroke's is (0 draws nothing), its colour: shifted along its own ray, the heat it is seen at for a disc's gas (kelvin), else its shift times Doppler Tint, as v_style's; and its width, CSS pixels, the image's own (imageShape)
  out float v_heat;     // the heat its light is seen at, kelvin, when it is a disc's gas (both strokes' colour); 0 when it has none
  out vec4 v_lightLeft;   // when the light of each image the camera sees at this step's end left it (lightLeft)

${KINDS_GLSL}
  // The particle as the step works on it: main reads its record in, its loop moves it, stroke writes what it
  // draws, and main writes the record out
  vec4 place;
  vec4 drift;
  vec3 look;
  vec4 segment;
  vec4 style;
  vec3 deposit;
  float rushed;
  vec4 secondStroke;
  vec3 secondLight;
  float heat;
  // When the light of each image the camera sees at the step's end left the particle, as retardedDelay solves it
  // (step_retarded.ts): the primary image's delay, 60 Hz frames before the step's end, and its ray's b, then the
  // second image's; read in as the last step left them, the seed of this one's solve, and written out as this
  // one leaves them. A b of 0 seeds nothing: a newborn's, one made anew, one no image of which was solved. A body
  // born in place (in orbit, a torn star's) keeps its age in the primary's b while it is young, -1 less the frames
  // since its birth, and its primary image is solved unseeded till then (seenStroke)
  vec4 lightLeft;

  // What a loop hands on: main hands the loop one to fill, then makes the particle anew by it (rebirth) or
  // draws its stroke (stroke)
  struct Stepped {
    // What became of the particle this step: 0 it flies on, 1 it left the field and is made anew, 2 a horizon
    // took it and it is made anew outside that horizon. The horizon is a sphere, in scene units
    int reborn;
    vec3 horizonAt;
    float horizonRadius;
    // The stroke a particle seen on the picture is to draw, its disc where it stood still: its ends on the
    // screen and how far each is from the camera (x its start's, y its end's), CSS pixels seen straight on,
    // below 0 behind the camera, its ends then the picture's points opposite, for its second image alone (seenStroke)
    bool drawn;
    vec2 start;
    vec2 end;
    vec2 away;
    // The share of the move the camera sees in front of its near plane, which is the share of the particle's
    // light the stroke lays
    float kept;
    // Its disc as footprint gives it: the width drawn, CSS pixels, the share of its light its depth gives
    // each pixel of it (Depth Fade's), and the share a disc drawn wider than it is spreads it by
    vec3 disc;
    // Its two places round the main hole in the hole's equator, along its two directions and the height off
    // it, CSS pixels seen straight on, for the sheet
    vec3 rideFrom;
    vec3 rideTo;
    // How far to the far end of the field it is, and the share of its light it is shown at
    float farShare;
    float shown;
    // Its distance from the blast, in CSS pixels
    float fromBlast;
    // The particle lives on the sheet (stepSheet): its stroke lies on the surface whole
    bool sheetLaid;
    // The doublings of the frequency the particle's light is seen shifted by this step (log2 g)
    float shift;
    // Its motion as the observer at rest beside it counts it (heldStill; round a spinning hole the one who
    // turns with space, kerrSeen), u in light's speed in the camera's frame, that observer's own speed against
    // the far camera's frame (kerrSeen's "frame"; 0 with no spin), and the doublings both added to "shift"
    // along the straight line to the camera (Doppler's power with them), which the stroke turns onto the ray
    // of each image (0: none)
    vec3 motion;
    vec3 frame;
    float doppler;
    // A disc's gas has a heat (hot, heated): its heat, in doublings of Disc Temperature, before the shift
    bool hot;
    float heat;
    // The world line it came along (lineOf, step_retarded.ts), whose places each image is drawn at where its
    // light left: whether it has one, its place where the frame ends (the camera's measure, which seenStroke
    // writes), its speed there, the pull there and the pull's rate along its motion, in the scene's frame as the
    // loop writes them and the camera's measure once seenStroke has seen it, and the frame's length in 60 Hz
    // frames; the speed it keeps by its own clock and the holes where the frame ends, in the scene's frame, from
    // which its geodesic is stepped back (step_past.ts); and while a body born in place is young (in orbit, a torn
    // star's), the frames since its birth, below 0 for none (seenStroke reads it from lightLeft's b)
    bool retarded;
    vec3 lineAt;
    vec3 lineSpeed;
    vec3 linePull;
    vec3 lineRate;
    float lineSpan;
    vec3 lineKept;
    vec3 lineFirst;
    vec3 lineSecond;
    float lineAge;
    // The second image's ends as seenStroke solves them beside the primary's, in the one call of the retarded solve
    // (retardedEnds): whether they were solved, the hole whose image it is (1 the second hole), where the light the
    // camera sees and the one it saw a frame before left, and the solve the record keeps (lightLeft's zw), which the
    // stroke takes where it draws the image. And where the past is stepped each image's motion when its light left
    // and its observer's turn (pastSeen), the primary's, then the second's; where it stood then, the cursor's place
    // (pastAt, the camera's measure), the primary's and the second's, which the light block climbs each image's light
    // from; and the doublings the second image's light climbs by past the primary's, which the stroke adds to it
    bool secondSolved;
    int secondHole;
    vec3 secondTo;
    vec3 secondBack;
    vec2 secondKept;
    vec3 pastMotion;
    vec3 pastFrame;
    vec3 secondMotion;
    vec3 secondFrame;
    vec3 pastPlace;
    vec3 secondPlace;
    float secondClimb;
  };

  // What a loop is handed: a particle that flies on and draws nothing yet
  Stepped stood () {
    return Stepped(0, vec3(0.0), 0.0, false, vec2(0.0), vec2(0.0), vec2(1.0), 1.0, vec3(0.0, 1.0, 1.0), vec3(0.0), vec3(0.0), 0.0, 0.0, 0.0, false, 0.0, vec3(0.0), vec3(0.0), 0.0, false, 0.0, false, vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0), 0.0,
      vec3(0.0), vec3(0.0), vec3(0.0), -1.0, false, 0, vec3(0.0), vec3(0.0), vec2(0.0), vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0),
      vec3(0.0), 0.0);
  }
`
