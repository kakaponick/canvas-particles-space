// Where a pixel of the screen looks: through the zoomed and jolted camera, turned back to a camera at rest where it moves
// (camera_motion.ts) or stands in a ringing hole's field (camera_wave.ts), and through the Free Lens (free_lens.ts). One text for the composite and for the pass that
// follows a pair's rays before it (pair_rays_pass.ts), so both read one direction. It takes `fc`, the pixel, and gives
// `screen`, `frag`, and outside the falling camera's variant `restLook` and `wider`
import { CAMERA_WAVE_VECTORS } from './camera_wave'

export const SEEN_MAIN = `    vec2 screen = vec2(fc.x, u_resolution.y - fc.y);
    vec2 frag = u_zoomCenter + (screen - u_zoomCenter) / u_cameraZoom + u_shake;
    // The Free Lens stands on the screen, before the zoom and all the picture holds (free_lens.ts)
    if (u_freeLens_share > 0.0) frag = u_zoomCenter + (freeLensSeen(screen) - u_zoomCenter) / u_cameraZoom + u_shake;
#ifndef FALLING
    // A camera in motion sees each direction where one at rest sees another (camera_motion.ts): the whole picture is read
    // from there. "wider": how many pixels of that one's picture lie under one of this
    float wider = 1.0;
    vec3 restLook = vec3(0.0, 0.0, 1.0);
    seenTone = 0.0;
    if (u_cameraMotion_rest > 0.0) {
      vec3 seenLook = normalize(vec3(frag / u_pixelRatio - u_motionEye_centre, u_motionEye_focal));
      restLook = motionRest(seenLook);
      seenTone = motionBluer(restLook);
      float leans = seenLook.z / max(restLook.z, 1.0 / TRACE_FAR);
      wider = exp2(seenTone) * leans * sqrt(leans);
      frag = (u_motionEye_centre + restLook.xy * (u_motionEye_focal / max(restLook.z, length(restLook.xy) / TRACE_FAR))) * u_pixelRatio;
    }
    // A camera that stands in a ringing hole's field sees each direction where one with no ring would see the
    // light it gets there (camera_wave.ts, F46): the whole picture is read from there
    if (u_cameraWave[${CAMERA_WAVE_VECTORS - 1}].w > 0.0) {
      vec3 seen = cameraWaveSeen(normalize(cameraRay(frag)), u_holeAhead);
      frag = (u_skyLens_centre + u_skyLens_focal * seen.xy / max(seen.z, 0.000001)) * u_pixelRatio;
    }
#endif`
