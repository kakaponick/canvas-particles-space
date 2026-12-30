// A particle's two records on the card, each in a pair of buffers of its own (field_feedback.ts), their layouts, a
// particle's kind (fieldKind; KINDS_GLSL) and the step's two programs' side of them.
// - The matter's (RECORD_GLSL): what the particle is and does, which the step's first program reads and writes. It knows
//   no camera.
// - A picture's (PICTURE_RECORD_GLSL): what one camera sees of it, which the second program writes from the matter's
//   records before and after the step; the strokes and the ring's light are drawn from it. A second view has one of its own.

// The matter's record, in floats.
// - Place and speed multiplier; kept speed and alpha; pulse phase, the claim a shape has on it, colour, and its age.
// - What this step leaves for the pictures beside those, by the age's mark: where a horizon met it, from the hole's middle
//   (told), or round a pair that moves or spins its speed u in the coordinates (told) and less its dt / dtau (rushed).
// - How much of the frame its pieces ran out before (rushed, above 0).
export const FIELD_FLOATS = 16
export const FIELD_STRIDE = FIELD_FLOATS * 4
// A picture's record, in floats.
// - The stroke: its ends, its width, its opacity (sign: the side of the black holes its start is on, below 0 in front of
//   them), the share of the way along it crosses to the other side (0 when it does not), and how far its light is shifted
//   (the doublings of its frequency times Doppler Tint).
// - Its second image's stroke, ends and light, which lies in front of the holes (docs/scene/front.md, "The image"), its
//   colour (its own ray's shift: the heat it is seen at for a disc's gas, else its turn by Doppler Tint) and its width.
// - The heat a disc's gas is seen at, kelvin (0: none).
// - The light it leaves in the ring (where round the hole, how much).
// - Where the light of each image left it, in the camera's frame (leftAt, secondLeftAt): the place its stroke ends at before
//   the rays bend it, which the trails drawn anew keep (steady_shaders.ts) and a star system's bodies order it by.
// - When the light of each image the camera saw at the step's end left it (lightLeft, step_retarded.ts), the one part the
//   next step's picture reads back.
export const PICTURE_FLOATS = 29
export const PICTURE_STRIDE = PICTURE_FLOATS * 4

// Offsets in the matter's record, bytes
export const FIELD_DRIFT_OFFSET = 16
export const FIELD_LOOK_OFFSET = 32
export const FIELD_COLOR_OFFSET = 40
export const FIELD_TOLD_OFFSET = 48
// and in a picture's
export const PICTURE_SEGMENT_OFFSET = 0
export const PICTURE_STYLE_OFFSET = 16
export const PICTURE_SECOND_OFFSET = 32
export const PICTURE_SECOND_LIGHT_OFFSET = 48
export const PICTURE_HEAT_OFFSET = 60
export const PICTURE_DEPOSIT_OFFSET = 64
export const PICTURE_LEFT_AT_OFFSET = 76
export const PICTURE_SECOND_LEFT_AT_OFFSET = 88
export const PICTURE_LIGHT_LEFT_OFFSET = 100
// The step's programs write their records and draw nothing: their fragment shader
export const fieldStepFragmentShaderSource = `#version 300 es
  precision lowp float;
  out vec4 color;
  void main () {
    color = vec4(0.0);
  }
`
// What each program's feedback writes, in its record's order
export const FIELD_VARYINGS = ['v_place', 'v_drift', 'v_look', 'v_told']
export const PICTURE_VARYINGS = ['v_segment', 'v_style', 'v_secondStroke', 'v_secondLight', 'v_heat', 'v_deposit', 'v_leftAt', 'v_secondLeftAt', 'v_lightLeft']
// A colour's bytes are kept in a float; this byte on top keeps that float an ordinary number, which a card
// passes on bit for bit
export const COLOR_KEPT = 0x40000000

// Float offsets of a particle's state in the record, for what reads records on the main thread (scene_measure.ts); the
// step's shader takes the state as a_place, a_drift and a_look. RUSHED: what its last step left past the pieces it may
// take
export const FIELD_PLACE_FLOAT = 0
export const FIELD_SHARE_FLOAT = 3
export const FIELD_DRIFT_FLOAT = 4
export const FIELD_CLAIM_FLOAT = 9
export const FIELD_AGE_FLOAT = 11
export const FIELD_RUSHED_FLOAT = 15

// A particle's age: the 60 Hz frames since it was made, counted by the steps after the one that made it, or a mark below 0.
// - GROWN: older than any light of it on its way, as the main thread sends a newborn up.
// - What the step just made anew carries through that step alone, by why (MADE_GLSL): what left (MADE), and what a
//   horizon took, the main hole's and the second's (MADE_BY_MAIN, MADE_BY_SECOND). A picture draws nothing of it, and the light a horizon's take leaves
//   in its ring.
export const GROWN = -1
const MADE = -2
const MADE_BY_MAIN = -3
const MADE_BY_SECOND = -4

// A particle's kind: the loop of the step that moves it. fieldKind reads it off a record
export const FIELD_KINDS = ['flight', 'orbit', 'debris', 'sheet', 'shape'] as const
export type FieldKind = typeof FIELD_KINDS[number]

// The marks the step's shader writes into the record and tells a kind by: the sheet's speed share and a shape's least
// claim (SHEET_PLACE and CLAIMED of KINDS_GLSL are written from these)
export const SHEET_SHARE = -2
const CLAIMED = 1

// Marks of a past run in passes (redrawStands in step_birth.ts) on the speed share of the flight's matter, which the
// past's last step takes away. The share is 1 at least and 301 at most (rebirth, at Speed Variance's far end): a power
// of two times it keeps every bit of it. A share below STREAM_WAITS_BELOW waits for its step of a pass, one from
// STREAM_KEPT_FROM on is kept
export const STREAM_WAITS = 2 ** -20
export const STREAM_KEPT = 2 ** 20
export const STREAM_WAITS_BELOW = 2 ** -5
export const STREAM_KEPT_FROM = 2 ** 15

/**
 * The one reading of a kind off a record outside the shader. A shape's claim comes first: it holds flight and orbit
 * alike, their speed share kept.
 */
export function fieldKind (share: number, claim: number): FieldKind {
  if (claim >= CLAIMED) return 'shape'
  if (share > 0) return 'flight'
  if (share === 0) return 'orbit'
  if (share === SHEET_SHARE) return 'sheet'
  return 'debris'
}

// Every test and write of what a record's numbers mean beside their value, one text for the step's programs and the
// censuses that read the records before it (SIDES_GLSL: a picture's, for its program and the pass that adds the ring's
// light); no other text of the step reads those numbers for what they mark.
// - place.w, the speed share: above 0 the flight, 0 matter born in orbit, -1 a torn star's debris; the marks below
//   stand under those, a past's stream marks are times the flight's.
// - look.y: a shape's claim.
// - The sign of style.y, a stroke's opacity: the side of the holes its start is on. The sign of deposit.z, the light
//   left in a ring: the hole.
// Each function is handed the record's vector, the step's global or a census's attribute.
export const KINDS_GLSL = `  // The speed share of matter born in orbit, and of a torn star's debris: neither flies
  const float ORBIT_PLACE = 0.0;
  const float DEBRIS_PLACE = -1.0;
  // The speed share that marks a particle living on the sheet (stepSheet): its place is then where it stands
  // in the main hole's equator, in the hole's radii, and its speed is in those radii per 60 Hz frame
  const float SHEET_PLACE = ${SHEET_SHARE.toFixed(1)};
  // The gas's speed shares lie above this and up to 0 (born in orbit, or a torn star's debris); below it is what lives
  // on the sheet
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

  // The kinds, by the speed share. The gas, which Collisions and Pressure move, is what was born in orbit or torn from
  // a star
  bool isFlight (vec4 place) {
    return place.w > 0.0;
  }
  bool isOrbit (vec4 place) {
    return place.w == ORBIT_PLACE;
  }
  bool isDebris (vec4 place) {
    return place.w < 0.0 && place.w != SHEET_PLACE;
  }
  bool isSheet (vec4 place) {
    return place.w == SHEET_PLACE;
  }
  bool isGas (vec4 place) {
    return place.w <= 0.0 && place.w > GAS_LEAST;
  }
  // The share of the flight speed it flies at: its own for the flight, 0 for what does not fly
  float flightShare (vec4 place) {
    return max(place.w, 0.0);
  }

  // The flight's matter in a past run in passes: what goes its cycle is unmarked, what waits (below STREAM_WAITS_BELOW)
  // is neither this nor kept; a mark is set or taken away by times STREAM_KEPT or STREAM_WAITS
  bool streamGoes (vec4 place) {
    return place.w >= STREAM_WAITS_BELOW && place.w < STREAM_KEPT_FROM;
  }
  bool streamKept (vec4 place) {
    return place.w >= STREAM_KEPT_FROM;
  }
  void markStream (inout vec4 place, float mark) {
    place.w *= mark;
  }

  // A shape's claim on a particle
  bool isClaimed (vec3 look) {
    return look.y >= CLAIMED;
  }
  float rankOf (vec3 look) {
    return look.y - CLAIMED;
  }
  void claim (inout vec3 look, float rank) {
    look.y = CLAIMED + clamp(rank, 0.0, 0.9999);
  }
  // A claim on one place of a shape in space, at the middle of the place's own share of the ranks: kept whole, since
  // held under 0.9999 the last places of a full file would fall together
  void claimPlace (inout vec3 look, float rank) {
    look.y = CLAIMED + rank;
  }
  void unclaim (inout vec3 look) {
    look.y = NO_CLAIM;
  }
`

// The marks of a picture's record: the picture's program writes them, the pass that adds the ring's light reads them
export const SIDES_GLSL = `  // The opacity, as the stroke's program reads it
  float sided (float opacity, bool front) {
    return front ? -opacity : opacity;
  }
  // The light a particle leaves in a hole's ring: where round it, how much (below 0: the second hole's)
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

// The marks of an age (GROWN, MADE), for both programs
const MADE_GLSL = `  const float GROWN = ${GROWN.toFixed(1)};
  const float MADE = ${MADE.toFixed(1)};
  const float MADE_BY_MAIN = ${MADE_BY_MAIN.toFixed(1)};
  const float MADE_BY_SECOND = ${MADE_BY_SECOND.toFixed(1)};
`

// The matter's record in the step's first program
export const RECORD_GLSL = `  in vec4 a_place;   // x, y, z in scene units, the particle's own share of the flight speed
  in vec4 a_drift;   // the sideways speed the holes gave it (x, y, z per 60 Hz frame), its alpha (-1 - alpha: that speed in a hole's own frame, a still hole's static one in a growing space or round a pair a moving hole's (E67); alpha + ROOT_WORD round a pair: its clock on the other root of the coordinates' (E49); STILL_WORD more in a pair's static frame (E38); alphaOf)
  in vec4 a_look;    // pulse phase, the shape's claim on it (CLAIMED plus its rank, 0 the field's), its colour's bytes, its age (step_record.ts)
  out vec4 v_place;
  out vec4 v_drift;
  out vec4 v_look;
  out vec4 v_told;   // what the pictures read of this step beside those (told), and the 60 Hz frames the last of its pieces took past its bound (stepSpace, sheetFall; 0 when the pieces were enough), or less its dt / dtau round a pair (rushed)

${KINDS_GLSL}
${MADE_GLSL}
  // The particle as the step works on it: main reads its record in, its loop moves it, and main writes the record out
  vec4 place;
  vec4 drift;
  vec3 look;
  float age;
  vec3 told;
  float rushed;

  // What became of a particle, which its loop writes into the one main hands it, and by which main has it made anew
  // (rebirth): it flies on (FLIES), it left the field (LEFT), or a horizon took it, the main hole's or the second's
  // ("horizonAt", "horizonRadius": the sphere it is made anew outside of, in scene units)
  const int FLIES = 0;
  const int LEFT = 1;
  const int TAKEN_BY_MAIN = 2;
  const int TAKEN_BY_SECOND = 3;
  struct Fate {
    int reborn;
    vec3 horizonAt;
    float horizonRadius;
  };
`

// Joined after the step's numbers, which it reads
export const AGED_GLSL = `  // An age a step on: what the step before made is then a step old
  float aged (float since) {
    return since == GROWN ? GROWN : max(since, 0.0) + s_frameScale;
  }

`

// What a picture's program works out of a particle: the numbers of its record, and what its parts hand on
export const PICTURE_SEEN_GLSL = `  // What this camera sees of the particle
  vec4 segment;
  vec4 style;
  vec3 deposit;
  vec4 secondStroke;
  vec3 secondLight;
  float heat;
  // When the light of each image the camera sees at the step's end left the particle, as retardedDelay solves it
  // (step_retarded.ts): the primary image's delay, 60 Hz frames before the step's end, and its ray's b, then the second
  // image's. Read in as the seed of this step's solve, written out as it leaves them.
  // - A b of 0 seeds nothing: a newborn's, one made anew, one no image of which was solved.
  // - A body born in place (in orbit, a torn star's) is young while the light the camera sees may have left before its
  //   birth: its primary's b is kept 0 till then, so it is solved unseeded, by its age (seenStroke).
  vec4 lightLeft;
  // Where the light of each image left it, in the camera's frame, scene units, the near plane's cut taken: where it stands
  // now for an image no light of which was solved
  vec3 leftAt;
  vec3 secondLeftAt;

  // What the picture's parts hand on: seenParticle (step_picture.ts) fills one, and main draws its stroke by it (stroke)
  struct Stepped {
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
    // writes), its speed there, the pull there and the pull's rate along its motion, in the scene's frame as
    // lineOf writes them and the camera's measure once seenStroke has seen it, and the frame's length in 60 Hz
    // frames; the speed it keeps by its own clock and the holes where the frame ends, in the scene's frame, from
    // which its geodesic is stepped back (step_past.ts); and while a body born in place is young (in orbit, a torn
    // star's), the frames since its birth, below 0 for none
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

  // A particle that draws nothing yet
  Stepped stood () {
    return Stepped(false, vec2(0.0), vec2(0.0), vec2(1.0), 1.0, vec3(0.0, 1.0, 1.0), vec3(0.0), vec3(0.0), 0.0, 0.0, 0.0, false, 0.0, vec3(0.0), vec3(0.0), 0.0, false, 0.0, false, vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0), 0.0,
      vec3(0.0), vec3(0.0), vec3(0.0), -1.0, false, 0, vec3(0.0), vec3(0.0), vec2(0.0), vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0),
      vec3(0.0), 0.0);
  }
`

// What a picture's program reads beside the matter's record after the step
export const PICTURE_READS_GLSL = `  in vec4 a_was;     // the particle's place and speed share before the step
  in vec4 a_told;    // what the step told beside the record (told, rushed)
  in vec4 a_lightLeft;   // when the light of each image this camera saw at the last step's end left it, as that step's picture solved it (lightLeft)
  uniform uint u_afresh;   // the particles numbered from here on have no such solve: none of their steps was seen yet
`

// A picture's record in the second program, and the matter's two it reads
export const PICTURE_RECORD_GLSL = `${PICTURE_READS_GLSL}  in vec4 a_place;   // its record after the step (RECORD_GLSL): where it stands, its share of the flight speed
  in vec4 a_drift;   // the speed it keeps, its alpha
  in vec4 a_look;    // pulse phase, a shape's claim, its colour's bytes, its age
  out vec4 v_segment;   // the stroke: where it starts and ends, CSS pixels
  out vec4 v_style;     // its width in CSS pixels, its opacity (0 draws nothing, below 0 its start is in front of the holes), the share of the way along it crosses to the other side (0: it does not), its light's shift (above 0 toward the approaching colour)
  out vec4 v_secondStroke;    // its second image's stroke, the ray the other way round a hole (Ray Image): where it starts and ends, CSS pixels
  out vec3 v_secondLight;   // that stroke's light, drawn in front of the holes as the stroke's is (0 draws nothing), its colour: shifted along its own ray, the heat it is seen at for a disc's gas (kelvin), else its shift times Doppler Tint, as v_style's; and its width, CSS pixels, the image's own (imageShape)
  out float v_heat;     // the heat its light is seen at, kelvin, when it is a disc's gas (both strokes' colour); 0 when it has none
  out vec3 v_deposit;   // light for the photon ring: where round the hole it lands, how much
  out vec3 v_leftAt;    // where the light of its image left it, in the camera's frame, scene units (leftAt)
  out vec3 v_secondLeftAt;   // and where its second image's did
  out vec4 v_lightLeft;   // when the light of each image the camera sees at this step's end left it (lightLeft)

${KINDS_GLSL}${SIDES_GLSL}
${MADE_GLSL}
  // The particle as the step left it, read in by main and never changed
  vec4 place;
  vec4 drift;
  vec3 look;
${PICTURE_SEEN_GLSL}`
