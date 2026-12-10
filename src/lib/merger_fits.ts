// The numbers of a merger's ringing that numerical relativity fixes, as SEOBNRv5HM fits them (Pompili et al.
// 2023, arXiv:2303.18039, the model LIGO, Virgo and KAGRA read their signals with): what each of its seven
// modes, (2,2), (2,1), (3,3), (3,2), (4,4), (4,3) and (5,5), is at the moment it is matched to its ringing,
// and the free coefficients of the ringing's ansatz (merger_ring.ts, eqs. 50-55). A merger is the heavier
// hole of mass m1 and the lighter of m2, q = m1 / m2 >= 1, their spins along the orbit's axis chi1 and chi2.
//
// The input values (Appendix C, eqs. 158-199) are each mode's amplitude |h_lm| / nu at t_match, its rate,
// and its frequency, the rate of its phase, which runs back (negative) for m > 0: numerical relativity's, to
// which the model's inspiral is held there by its non-quasicircular corrections. The free coefficients
// (Appendix D, eqs. 200-227) shape each mode's amplitude and phase from t_match to its tone. t_match is the
// peak of |h22| for every mode but (5,5), matched 10 M before (eq. 23). Each mode's phase there, which the
// model takes from its inspiral and no paper gives in closed form, is read from a table of the model's own
// run (attachModel).
//
// The fits are transcribed from pyseobnr 0.3.7, the model's own code (eob/fits/IV_fits.py and MR_fits.py),
// by its Python syntax tree: no coefficient or expression was retyped, and each is grouped as the Python
// groups it. scripts/laws/merger.mjs holds them against pyseobnr's own evaluation at points of the plane.
//
// The remnant's mass is Jimenez-Forteza et al.'s fit (2017, arXiv:1611.00332, UIB2016, eq. 28 with the
// coefficients of its v2), which the model uses; its spin is the scene's (mergeSpins, Hofmann, Barausse and
// Rezzolla 2016). The mixing of a spinning hole's tones between the harmonics of l (eq. 61) is Berti and
// Klein's fit (2014, arXiv:1408.1860, eq. 11), with the model's signs (Mehta et al. 2019, footnote 4).

import {
  AMPLITUDE_STEP, C_P_STEP, C_R_STEP, CROSSING, G_SCALE, K_FROM, K_STEP, MAIN_CHI1, MAIN_CHI2, MAIN_EXTENDED, MAIN_EXTENSION, MAIN_Q, MAIN_STRIP,
  MAIN_STRIPPED, MAIN_TABLE, NEAR_CHI1, NEAR_CHI2, NEAR_EXTENDED, NEAR_EXTENSION, NEAR_FROM, NEAR_Q, NEAR_STRIP,
  NEAR_STRIPPED, NEAR_TABLE, PLUNGE_STEP, SLOPE_STEP, SPAN, STEP, STRIP, SWITCH, SWITCHED, T_B_STEP
} from './merger_phases'

// The modes, in the order of every array here: l, then m
export const MERGER_MODES = 7
export const MERGER_L = [2, 2, 3, 3, 4, 4, 5] as const
export const MERGER_M = [2, 1, 3, 2, 4, 3, 5] as const
// The two modes the model builds from the spheroidal tones (eq. 61c, d): (3,2) on (2,2), (4,3) on (3,3)
export const MIXED_32 = 3
export const MIXED_43 = 5
export const MODE_22 = 0
export const MODE_33 = 2
export const MODE_55 = 6
// (5,5) is matched this many M before the peak of |h22| (eq. 23)
export const EARLY_55 = 10

export interface MergerFits {
  // The binary the fits were evaluated for: q = m1 / m2 >= 1, the heavier's and the lighter's spin along the
  // orbit's axis, and nu = m1 m2 / M^2
  q: number
  chi1: number
  chi2: number
  nu: number
  // Each mode at its t_match: |h_lm| / nu, d|h_lm| / dt / nu (per M), the rate of its phase (per M, below 0
  // for m > 0), and its phase (attachModel, which also sets (5,5)'s amplitude and slope to the model's)
  amplitude: Float64Array
  slope: Float64Array
  frequency: Float64Array
  phase: Float64Array
  // The ansatz's free coefficients of each mode (eqs. 51, 52)
  c1f: Float64Array
  c2f: Float64Array
  d1f: Float64Array
  d2f: Float64Array
  // The remnant's mass, in the binary's
  finalMass: number
}

export function createMergerFits (): MergerFits {
  return {
    q: 1, chi1: 0, chi2: 0, nu: 0.25,
    amplitude: new Float64Array(MERGER_MODES), slope: new Float64Array(MERGER_MODES),
    frequency: new Float64Array(MERGER_MODES), phase: new Float64Array(MERGER_MODES),
    c1f: new Float64Array(MERGER_MODES), c2f: new Float64Array(MERGER_MODES),
    d1f: new Float64Array(MERGER_MODES), d2f: new Float64Array(MERGER_MODES),
    finalMass: 1
  }
}

/**
 * Evaluates every fit for a merger of mass ratio `q` (m1 / m2, at least 1) and the heavier's and the lighter's
 * spins along the orbit's axis, into `out`.
 */
export function fitMerger (q: number, chi1: number, chi2: number, out: MergerFits) {
  const nu = q / ((1 + q) * (1 + q))
  const dm = (q - 1) / (q + 1)
  const chiAS = (chi1 - chi2) / 2
  const chiS = (chi1 + chi2) / 2
  const chi = chiS + chiAS * dm / (1 - 2 * nu)
  const chi33 = chiS * dm + chiAS
  const chi21D = chiS * dm / (1 - 2 * nu) + chiAS
  const chi44D = (1 - 7 * nu) * chiS + chiAS * dm
  out.q = q
  out.chi1 = chi1
  out.chi2 = chi2
  out.nu = nu
  amplitudesAt(q, chi1, chi2, out.amplitude)
  slopeFits(nu, chi, dm, chi33, chi21D, chi44D, out.slope)
  frequencyFits(nu, chi, out.frequency)
  c1fFits(nu, chi, out.c1f)
  c2fFits(nu, chi, out.c2f)
  d1fFits(nu, chi, out.d1f)
  d2fFits(nu, chi, out.d2f)
  out.finalMass = finalMass(q, chi1, chi2)
  attachModel(out)
  return out
}

const peakScratch = new Float64Array(MERGER_MODES)

/**
 * The strain of (2,2) at the peak of a merger of mass ratio `q` and spins `chi1` and `chi2` along the orbit's
 * axis, |h22| at t_match in r h / M (nu times its fit): how strongly a pair of them rings, against two others.
 */
export function peakStrain (q: number, chi1: number, chi2: number) {
  amplitudesAt(q, chi1, chi2, peakScratch)
  return q / ((1 + q) * (1 + q)) * peakScratch[MODE_22]
}

/**
 * Each mode's amplitude at t_match over nu for a merger of mass ratio `q` and spins `chi1` and `chi2` along the
 * orbit's axis, into `out`; from the variables of the fits (IV_fits.py, MR_fits.py): nu, delta (dm), and the
 * spin combinations that make the odd-m modes vanish for two equal holes of equal spin.
 */
function amplitudesAt (q: number, chi1: number, chi2: number, out: Float64Array) {
  const nu = q / ((1 + q) * (1 + q))
  const dm = (q - 1) / (q + 1)
  const chiAS = (chi1 - chi2) / 2
  const chiS = (chi1 + chi2) / 2
  const chi = chiS + chiAS * dm / (1 - 2 * nu)
  const chi33 = chiS * dm + chiAS
  const chi21A = chiS * dm / (1 - 1.3 * nu) + chiAS
  const chi44A = (1 - 5 * nu) * chiS + chiAS * dm
  amplitudeFits(nu, chi, dm, chi33, chi21A, chi44A, out)
  return out
}

// Appendix C, eqs. 165-171: each mode's amplitude at t_match over nu (IV_fits.py, habs), (2,2), (2,1), (3,3), (3,2), (4,4), (4,3), (5,5)
function amplitudeFits (nu: number, chi: number, dm: number, chi33: number, chi21A: number, chi44A: number, out: Float64Array) {
  out[0] = Math.abs(71.97969776036882 * nu ** 4 - 13.357614022313522 * nu ** 3 * chi - 46.87585958426211 * nu ** 3 + 0.6198894451782566 * nu ** 2 * chi ** 2 + 7.194264161892297 * nu ** 2 * chi + 12.440404909323101 * nu ** 2 + 0.4301467306907815 * nu * chi ** 3 - 1.743135467834136 * nu * chi - 0.868289357632428 * nu - 0.08493901280736431 * chi ** 3 - 0.020826214295672954 * chi ** 2 + 0.1869399114678491 * chi + 1.4670966347991181)
  out[1] = Math.abs(-(dm * (-0.43142624218620174 + 0.18934641483478895 * nu + -1.0679206708714077 * nu ** 2 + -0.012705592101243156 * chi21A + 0.049896513254659894 * chi21A ** 2 + -0.08635569747750282 * nu * chi21A ** 2) + chi21A * (0.28559662955708426 + -0.16866785018894728 * nu) + dm * 0.03317471960170524 * chi21A ** 3))
  out[2] = Math.abs((0.099543396526939 + -0.46670888251595877 * nu + 1.0577311276498613 * nu ** 2) * chi33 + dm * (0.5588076974614219 + 0.02783297472862914 * nu + 1.9626700856890176 * nu ** 2 + 0.03625826927683684 * chi33 ** 2 + -0.08837148267661124 * nu * chi33 ** 2))
  out[3] = Math.abs(8.917771132713618 * nu ** 3 - 2.194505909702829 * nu ** 2 + 0.30780289195595495 * nu * chi - 0.3879114027855852 * nu + 0.02259757283590252 * chi ** 2 - 0.020771043731582367 * chi + 0.15544608707074264)
  out[4] = Math.abs(6.239418168307178 * nu ** 3 - 1.9474728964067174 * nu ** 2 - 0.18016517494646497 * nu * chi44A - 0.6153074342232259 * nu + 0.03148314926385718 * chi44A ** 2 + 0.06393079490813787 * chi44A + 0.2625332427750191)
  out[5] = Math.abs((-0.02008083115201138 + 0.4365758586949771 * nu + -1.7380786308289482 * nu ** 2) * chi33 + dm * (0.07442005213498969 + -0.27336437808312125 * nu + 0.80961534629319 * nu ** 2 + 0.021931530607089078 * chi33 ** 2 + -0.07155397153630519 * nu * chi33 ** 2))
  out[6] = Math.abs(0.12546778737729275 * dm + -0.46214165382986366 * dm * nu + 1.0938116770996684 * dm * nu ** 2 + 0.06275728238909935 * chi33 + -0.7627762053397953 * chi33 * nu + 3.965851967106404 * chi33 * nu ** 2 + -7.402839191483687 * chi33 * nu ** 3)
}

// Appendix C, eqs. 172-178: the rate of each mode's amplitude at t_match over nu (IV_fits.py, hdot), (2,2), (2,1), (3,3), (3,2), (4,4), (4,3), (5,5)
function slopeFits (nu: number, chi: number, dm: number, chi33: number, chi21D: number, chi44D: number, out: Float64Array) {
  out[0] = 0.0
  out[1] = dm * (0.006742551578105149 + -0.029700111038235357 * nu) + 0.008255672129873798 * Math.abs(-dm * (0.8154821332503585 + 1.2355885773365995 * nu + 5.471011368680218 * nu ** 2) + chi21D) + dm * (-0.00806371942464999 + 0.023534029208221174 * nu) * chi21D
  out[2] = dm * (-0.002094284130247092 + 0.004941495533145558 * nu) * chi33 ** 2 + 0.0017812020483270674 * Math.sqrt(Math.abs(dm ** 2 * (4.6379056832649805 + 85.17330624004674 * nu) + dm * (-2.9868894742025103 + 39.24753775747886 * nu) * chi33 + chi33 ** 2))
  out[3] = 1.6934227866529576 * nu ** 3 - 0.1408699848654685 * nu ** 2 * chi - 0.5109992732091522 * nu ** 2 - 0.011027156709103666 * nu * chi ** 2 + 0.06321099954186578 * nu * chi + 0.020607098401370427 * nu - 0.0008056890294201272 * chi ** 3 + 0.0029993217316946932 * chi ** 2 - 0.006782917327766047 * chi + 0.003673602514422881
  out[4] = 1.1346791592322916 * nu ** 3 - 0.03430787888412303 * nu ** 2 * chi44D - 0.4170564677435393 * nu ** 2 + 0.006387418697002777 * nu * chi44D ** 2 + 0.014372770081232382 * nu * chi44D + 0.024004129596374258 * nu - 0.0012509022516679984 * chi44D ** 3 - 0.0012225300736803887 * chi44D ** 2 - 0.0006814467652173324 * chi44D + 0.00349811401956392
  out[5] = dm * (-0.0010672733086415792 + 0.012043361744214906 * nu) + dm * (-0.004294799496844335 + 0.02224853600148107 * nu) * chi33 + dm * (0.0017733467790543556 + -0.012158578417141666 * nu) * chi33 ** 2 + 0.0008201113714950076 * Math.abs(dm * (3.880171117982288 + -20.015435772594394 * nu) + chi33)
  out[6] = dm * (0.0025632997344277133 + -0.01089093602552064 * nu) + dm * (-0.0010152258656818667 + 0.0027051050828588116 * nu) * chi33 + dm * (-0.0015501645601281979 + 0.008567787712297322 * nu) * chi33 ** 2 + 0.00028375156670324764 * Math.abs(dm * (0.16533625857048248 + 32.45972485477316 * nu) + chi33)
}

// Appendix C, eqs. 186-192: the rate of each mode's phase at t_match (IV_fits.py, omega), (2,2), (2,1), (3,3), (3,2), (4,4), (4,3), (5,5)
function frequencyFits (nu: number, chi: number, out: Float64Array) {
  out[0] = 5.893523296177077 * nu ** 4 + 3.7514558049196545 * nu ** 3 * chi - 3.3493053620947255 * nu ** 3 - 0.9714093262519423 * nu ** 2 * chi ** 2 - 1.6973430239436997 * nu ** 2 * chi + 0.28539204856044564 * nu ** 2 + 0.24194837236629313 * nu * chi ** 3 + 0.5180142701805208 * nu * chi ** 2 + 0.25096450064948544 * nu * chi - 0.31709602351033533 * nu - 0.01525897668158244 * chi ** 4 - 0.06692658483513916 * chi ** 3 - 0.0871517604568457 * chi ** 2 - 0.09133931944098934 * chi - 0.2685414392185026
  out[1] = -1.9651574559990794 * nu ** 3 - 0.16885361554827885 * nu ** 2 * chi + 0.5308504174695993 * nu ** 2 + 0.07734281111269736 * nu * chi ** 2 + 0.15938183067714695 * nu * chi - 0.23790378797676692 * nu - 0.010090167495054826 * chi ** 3 - 0.0241095708601797 * chi ** 2 - 0.04763491663090872 * chi - 0.17652608750683202
  out[2] = 8.887162880874037 * nu ** 3 - 0.7459237822974994 * nu ** 2 * chi - 4.226831341594698 * nu ** 2 + 0.3466748232940921 * nu * chi ** 2 + 0.47891458680445653 * nu * chi - 0.04514088822512543 * chi ** 3 - 0.11941861972305316 * chi ** 2 - 0.17467027880037503 * chi - 0.42716659841853366
  out[3] = -2.3460239438132735 * nu ** 3 - 2.758634542068992 * nu ** 2 * chi + 1.579859930222751 * nu ** 2 + 0.8113531474773903 * nu * chi - 0.3177559147903547 * nu - 0.045647456212345776 * chi ** 2 - 0.11247674297883319 * chi - 0.3311412882588706
  out[4] = 13.651334891766714 * nu ** 3 - 0.7687118403825642 * nu ** 2 * chi - 5.490329339041329 * nu ** 2 + 0.4158639192986713 * nu * chi ** 2 + 0.5925675710398275 * nu * chi - 0.0425292414678512 * chi ** 3 - 0.1552216774031634 * chi ** 2 - 0.24450814728556428 * chi - 0.574041005930642
  out[5] = -55.53410548228862 * nu ** 3 - 0.9059191293589165 * nu ** 2 * chi + 23.913277197740374 * nu ** 2 + 0.22690304977596568 * nu * chi ** 2 + 0.2910917462100453 * nu * chi - 3.487985898485952 * nu - 0.03791925178976837 * chi ** 3 - 0.08728803069834669 * chi ** 2 - 0.11979971300165934 * chi - 0.343060259027615
  out[6] = 13.813860020624064 * nu ** 3 - 3.0457597325553762 * nu ** 2 * chi - 6.616110197718984 * nu ** 2 + 0.8027592725668853 * nu * chi ** 2 + 1.4347099559410412 * nu * chi + 0.47247403131411786 * nu - 0.09162925213075371 * chi ** 3 - 0.24664558041625298 * chi ** 2 - 0.3295906846524437 * chi - 0.5893411326439466
}

// Appendix D: c_{1,f} of each mode (MR_fits.py), (2,2), (2,1), (3,3), (3,2), (4,4), (4,3), (5,5)
function c1fFits (nu: number, chi: number, out: Float64Array) {
  out[0] = -4.238246400992723 * nu ** 4 + 1.867977656306456 * nu ** 3 * chi + 2.04371156181773 * nu ** 3 + 0.01316051994812337 * nu ** 2 * chi ** 2 - 0.7024881299879675 * nu ** 2 * chi - 0.4069922465325372 * nu ** 2 + 0.06284152952186423 * nu * chi ** 3 + 0.049387912397301066 * nu * chi ** 2 + 0.0338852775814739 * nu * chi + 0.05358902726316703 * nu - 0.0017767400411303719 * chi ** 4 - 0.018908151134871907 * chi ** 3 - 0.01931426101231131 * chi ** 2 - 0.011611501267732778 * chi + 0.08625435880606085
  out[1] = -2.9347351464018456 * nu ** 3 + 0.1974668864922419 * nu ** 2 * chi + 1.0091061288226486 * nu ** 2 + 0.17346184748365778 * nu * chi ** 2 - 0.11272119541174477 * nu - 0.028873368834477026 * chi ** 2 - 0.02613896776381971 * chi + 0.09988905108470733
  out[2] = -5.847417307736239 * nu ** 3 - 0.49452398211101195 * nu ** 2 * chi + 1.957462168747067 * nu ** 2 + 0.029459010569905252 * nu * chi ** 2 + 0.1694628236926821 * nu * chi - 0.1716818793223982 * nu - 0.009559738292894967 * chi ** 3 - 0.020264406691764558 * chi ** 2 - 0.026285487557164266 * chi + 0.09353927839792019
  out[3] = -26.99180579320306 * nu ** 3 + 8.987763105419937 * nu ** 2 * chi + 13.716800550484226 * nu ** 2 + 0.6416810328361418 * nu * chi ** 2 - 1.5822588157563267 * nu * chi - 1.63082958579054 * nu - 0.133035314606448 * chi ** 3 - 0.11186538668494711 * chi ** 2 + 0.09560378719809307 * chi + 0.15754298343757323
  out[4] = -1656.0654387532272 * nu ** 4 + 817.8357264462189 * nu ** 3 + 4.5195036226464325 * nu ** 2 * chi - 127.05537902659793 * nu ** 2 - 1.489036280964468 * nu * chi + 6.921967658407238 * nu + 0.06840293918557057 * chi + 0.009386479855476165
  out[5] = 44.311947668515764 * nu ** 3 + 4.188907906146984 * nu ** 2 * chi - 22.11417740300709 * nu ** 2 - 1.3657315089496036 * nu * chi + 3.3860819854010833 * nu + 0.0415847487543668 * chi ** 3 + 0.05890807806783742 * chi - 0.035314507651004176
  out[6] = -5.966891054564529 * nu ** 3 - 0.2068113905304722 * nu ** 2 * chi + 1.76927984136388 * nu ** 2 + 0.059747882691951144 * nu * chi ** 2 + 0.055077702507980546 * nu * chi - 0.05527152193316976 * nu - 0.009957319037455583 * chi ** 3 - 0.021459675861597406 * chi ** 2 - 0.01452795510255428 * chi + 0.08036815955900285
}

// Appendix D: c_{2,f} of each mode (MR_fits.py), (2,2), (2,1), (3,3), (3,2), (4,4), (4,3), (5,5)
function c2fFits (nu: number, chi: number, out: Float64Array) {
  out[0] = -63.28645899089733 * nu ** 4 + 2.0029472530346792 * nu ** 3 * chi + 44.33138899436394 * nu ** 3 - 3.556172939223886 * nu ** 2 * chi ** 2 - 5.585850576543833 * nu ** 2 * chi - 9.529573272831332 * nu ** 2 + 1.0218751845428895 * nu * chi ** 3 + 1.970081881218345 * nu * chi ** 2 + 1.8377244838900464 * nu * chi + 1.155695225252354 * nu - 0.2034803251432791 * chi ** 3 - 0.26429701927331617 * chi ** 2 - 0.2707603718756142 * chi - 0.5287627954830512
  out[1] = -54.917584651609246 * nu ** 3 - 20.79282498761616 * nu ** 2 * chi + 16.466311844058264 * nu ** 2 + 6.867745607266905 * nu * chi + 0.42631595523344307 * nu + 0.18348940531384578 * chi ** 3 + 0.10572967980814535 * chi ** 2 - 0.4849479136829399 * chi - 0.9220803867797247
  out[2] = 14.801915718372463 * nu ** 3 - 4.250608579934126 * nu ** 2 * chi - 7.060581448625813 * nu ** 2 + 0.23710749614144122 * nu * chi ** 2 + 1.7631048513797487 * nu * chi + 1.1586271594235802 * nu - 0.05734634823328856 * chi ** 3 - 0.09428487098033955 * chi ** 2 - 0.3158256737240791 * chi - 0.6468878607792096
  out[3] = -51.46977309098926 * nu ** 3 - 25.544931445330892 * nu ** 2 * chi + 46.209833309538325 * nu ** 2 - 1.5906229705917376 * nu * chi ** 2 + 10.127967911152554 * nu * chi - 6.484570688807318 * nu + 0.1216077452187798 * chi ** 3 + 0.1672308163595429 * chi ** 2 - 0.999062052839787 * chi - 0.7168833336937894
  out[4] = -393.727701771182 * nu ** 4 - 254.71955194900522 * nu ** 3 * chi + 145.32787996648793 * nu ** 3 - 12.647814208202506 * nu ** 2 * chi ** 2 + 105.69879137093592 * nu ** 2 * chi - 15.556221972617527 * nu ** 2 + 0.9648614387443324 * nu * chi ** 3 + 5.264969043372973 * nu * chi ** 2 - 12.107281207293132 * nu * chi + 1.5924490053415166 * nu - 0.1852258551837598 * chi ** 3 - 0.539720906309424 * chi ** 2 + 0.2243995208133549 * chi - 0.6776642974599897
  out[5] = -57.96882060761312 * nu ** 3 - 9.803186681221796 * nu ** 2 * chi + 7.820929067621418 * nu ** 2 + 0.33723535549437705 * nu * chi ** 2 + 3.9951985799433136 * nu * chi + 3.3647406419365073 * nu + 0.12576369978108004 * chi ** 3 + 0.14620175946137692 * chi ** 2 - 0.24097631369535655 * chi - 1.12171578415525
  out[6] = -1887.5911018770275 * nu ** 4 - 28.49927819685527 * nu ** 3 * chi + 794.1347113664942 * nu ** 3 + 1.638344846838309 * nu ** 2 * chi ** 2 + 3.7303398348716437 * nu ** 2 * chi - 107.01082409113081 * nu ** 2 + 1.8537225608870858 * nu * chi + 6.321169579978304 * nu + 0.11970254052165903 * chi ** 4 - 0.06472473552861609 * chi ** 2 - 0.2252833941361597 * chi - 1.5074828160951323
}

// Appendix D: d_{1,f} of each mode (MR_fits.py), (2,2), (2,1), (3,3), (3,2), (4,4), (4,3), (5,5)
function d1fFits (nu: number, chi: number, out: Float64Array) {
  out[0] = -28.423701011399217 * nu ** 4 + 4.113462898396891 * nu ** 3 * chi + 20.719873620220245 * nu ** 3 + 1.0333521503065528 * nu ** 2 * chi ** 2 - 1.6529243035877552 * nu ** 2 * chi - 6.0756786851136395 * nu ** 2 + 0.047305244882219835 * nu * chi ** 3 - 0.25435086099337345 * nu * chi ** 2 + 0.0908341098771731 * nu * chi + 0.7800925945392806 * nu - 0.013320569794516407 * chi ** 4 - 0.024203355614948303 * chi ** 3 - 0.007846822453462764 * chi ** 2 + 0.13575780102779125
  out[1] = 42.71553360276344 * nu ** 4 - 10.648526424352202 * nu ** 3 * chi - 18.28060258075289 * nu ** 3 - 0.8772007974020078 * nu ** 2 * chi ** 2 + 4.104918010138249 * nu ** 2 * chi + 2.236592079090343 * nu ** 2 + 0.3986214709129438 * nu * chi ** 3 + 0.4145528504178446 * nu * chi ** 2 - 0.7235761457204345 * nu * chi - 0.048094020928385425 * nu + 0.01846697992790377 * chi ** 4 - 0.050498834127342254 * chi ** 3 - 0.06827724811631768 * chi ** 2 + 0.039226730167777404 * chi + 0.16335041746961707
  out[2] = 2.3164341819207808 * nu ** 3 + 0.6784422940058892 * nu ** 2 * chi - 2.1922269548974653 * nu ** 2 + 0.22146624271406207 * nu * chi ** 2 - 0.2612644106136195 * nu * chi + 0.4245821405225917 * nu - 0.016524487705034778 * chi ** 3 - 0.06632282156738195 * chi ** 2 + 0.006664490688799227 * chi + 0.16157693147048388
  out[3] = Math.exp(81.22217466619477 * nu ** 3 - 0.5182913861758351 * nu ** 2 * chi - 18.040529171410146 * nu ** 2 - 8.684722467895982 * nu * chi ** 2 - 1.4079340568922918 * nu * chi + 2.216406258166653 * nu - 0.7640149698849937 * chi ** 3 + 0.6919458591588402 * chi ** 2 + 0.23642724410018603 * chi - 1.8794549999294707)
  out[4] = -44.28081499590252 * nu ** 3 + 4.297985281368234 * nu ** 2 * chi + 11.021482128469287 * nu ** 2 + 0.49422079003244096 * nu * chi ** 2 - 1.284385571193479 * nu * chi - 0.16294342992143146 * nu - 0.020644204961005705 * chi ** 3 - 0.1270739837696943 * chi ** 2 + 0.06268399269769617 * chi + 0.1660179266910936
  out[5] = Math.exp(366.64564526161473 * nu ** 3 - 14.823390761766381 * nu ** 2 * chi - 161.73251327983667 * nu ** 2 + 3.9786897816820757 * nu * chi ** 2 + 6.940856046913501 * nu * chi + 19.564698788600158 * nu - 0.8882858673045514 * chi ** 3 - 1.0471811244900402 * chi ** 2 - 0.36780123953143395 * chi - 2.2957800696841435)
  out[6] = 9.018545641404403 * nu ** 3 + 0.8717989103437405 * nu ** 2 * chi - 5.00948762747146 * nu ** 2 + 0.16807146230986744 * nu * chi ** 2 - 0.23005664661285466 * nu * chi + 0.6063125875447843 * nu - 0.02153736690702942 * chi ** 3 - 0.05026259943312909 * chi ** 2 + 0.1506221813322409
}

// Appendix D: d_{2,f} of each mode (MR_fits.py), (2,2), (2,1), (3,3), (3,2), (4,4), (4,3), (5,5)
function d2fFits (nu: number, chi: number, out: Float64Array) {
  out[0] = Math.exp(-352.24938296898455 * nu ** 4 + 9.057306357310214 * nu ** 3 * chi + 275.8434992020998 * nu ** 3 + 23.975132253988164 * nu ** 2 * chi ** 2 - 5.268296189081326 * nu ** 2 * chi - 81.48331396357356 * nu ** 2 - 3.3988576649127644 * nu * chi ** 3 - 10.06495407151063 * nu * chi ** 2 + 0.4645532269228004 * nu * chi + 11.184575858893105 * nu - 0.16311291088251592 * chi ** 4 + 0.7288163703575561 * chi ** 3 + 1.2114999080794129 * chi ** 2 + 0.562690343727276 * chi + 0.03570970180918431)
  out[1] = Math.exp(91.26918293911697 * nu ** 3 + 6.446670349040129 * nu ** 2 * chi - 27.32975068389123 * nu ** 2 - 1.1973628344851963 * nu * chi ** 2 - 5.630562768658024 * nu * chi + 1.1012623382235784 * nu + 0.8140850522101709 * chi ** 3 + 0.5606223745755893 * chi ** 2 + 0.949585688442855 * chi + 1.0407612827305277)
  out[2] = Math.exp(324.3102229406237 * nu ** 3 + 29.072514860433312 * nu ** 2 * chi - 124.68188129288633 * nu ** 2 - 1.8306947619559588 * nu * chi ** 2 - 10.581319254892627 * nu * chi + 13.200425659394217 * nu + 0.27599881348329014 * chi ** 3 + 0.5127340270514777 * chi ** 2 + 1.3106433015203012 * chi + 0.41085534754131986)
  out[3] = Math.exp(-215.37239883246164 * nu ** 3 - 39.32457858880396 * nu ** 2 * chi + 136.2093599792217 * nu ** 2 - 24.501503268529156 * nu * chi ** 2 + 14.379900776126824 * nu * chi - 16.842816016817324 * nu - 1.8198216679619081 * chi ** 3 + 3.2878823266757293 * chi ** 2 + 1.4634853718654663)
  out[4] = Math.exp(-528.3689153777615 * nu ** 3 + 37.735115798343315 * nu ** 2 * chi + 155.1151957545641 * nu ** 2 - 12.516668976743526 * nu * chi - 6.612448485346737 * nu + 1.3098680328606807 * chi + 0.7877261722240194)
  out[5] = Math.exp(730.4229595271996 * nu ** 3 + 39.21795990563292 * nu ** 2 * chi - 312.96059813044457 * nu ** 2 - 10.651166807732286 * nu * chi + 37.402566718106215 * nu - 0.9506762235294199 * chi ** 3 - 0.3142804032633628 * chi ** 2 + 1.3397321206542385 * chi - 0.06189359885595325)
  out[6] = Math.exp(143.7452077254704 * nu ** 3 + 28.839034967098193 * nu ** 2 * chi - 64.47822669258478 * nu ** 2 - 9.726025034705279 * nu * chi + 6.2238327927521375 * nu + 0.9014227504791495 * chi + 2.058138807950299)
}

/**
 * NR_deltaT: the model's fit of how far before the remnant's ISCO its attachment stands, in M, at mass ratio `q`
 * and the spins `chi1` and `chi2` along the orbit's axis (below 0 after it): the non-spinning part and the
 * spinning one, NR_deltaT_NS(nu) + NR_deltaT(nu, ap, am) of pyseobnr's fits_Hamiltonian.py (eqs. 89 and 90 of
 * the SEOBNRv5HM notes), ap = m1 chi1 + m2 chi2 and am = m1 chi1 - m2 chi2 in the binary's mass, as
 * SEOBNRv5HM.__call__ adds them. It grows as nu^(-1/5).
 */
export function attachDelay (q: number, chi1: number, chi2: number) {
  const m1 = q / (1 + q)
  const m2 = 1 / (1 + q)
  const nu = m1 * m2
  const ap = m1 * chi1 + m2 * chi2
  const am = m1 * chi1 - m2 * chi2
  const spinless = nu ** (-1.0 / 5 + 10.0513217 * nu) * (-59.62318 + -1056.87385 * nu + -9793.17619 * nu ** 2 + 55565.2392 * nu ** 3)
  const spinning = nu ** (-1.0 / 5 + 0 * nu) * (8.39238879807543 * am ** 2 * ap - 16.9056858928167 * am ** 2 * nu + 7.23410583477034 * am ** 2 + 6.38975598319936 * am * ap ** 2 + 179.569824846781 * am * ap * nu - 40.6063653476775 * am * ap + 144.253395844761 * am * nu ** 2 - 90.1929138487509 * am * nu + 14.2203101910927 * am - 6.78913884987037 * ap ** 4 + 5.39962303470497 * ap ** 3 - 132.224950777226 * ap ** 2 * nu + 49.8016443361381 * ap ** 2 + 384.201018794943 * ap * nu ** 2 - 141.253181790353 * ap * nu + 17.5710132409988 * ap)
  return spinless + spinning
}

/**
 * The remnant's mass in the binary's: 1 - E_rad, the energy radiated by Jimenez-Forteza et al.'s fit (2017,
 * arXiv:1611.00332, eq. 28, coefficients of its v2: Tables VII-X of LIGO-P1600270-v4), as pyseobnr evaluates
 * it (bbh_final_mass_non_precessing_UIB2016). Symmetric under exchanging the holes with their spins.
 */
export function finalMass (q: number, chi1: number, chi2: number) {
  const m1 = q / (1 + q)
  const m2 = 1 / (1 + q)
  const eta = Math.min(m1 * m2, 0.25)
  const eta2 = eta * eta
  const eta3 = eta2 * eta
  const eta4 = eta2 * eta2
  const m1sq = m1 * m1
  const m2sq = m2 * m2
  const shat = (chi1 * m1sq + chi2 * m2sq) / (m1sq + m2sq)
  const shat2 = shat * shat
  const shat3 = shat2 * shat
  const chidiff = m2 > m1 ? -(chi1 - chi2) : chi1 - chi2
  const chidiff2 = chidiff * chidiff
  const sqrt1m4eta = Math.sqrt(1 - 4 * eta)
  const b10 = 0.346
  const b20 = 0.211
  const b30 = 0.128
  const b50 = -0.212
  const a2 = 0.5609904135313374
  const a3 = -0.84667563764404
  const a4 = 3.145145224278187
  const b1 = -0.2091189048177395
  const b2 = -0.19709136361080587
  const b3 = -0.1588185739358418
  const b5 = 2.9852925538232014
  const f20 = 4.271313308472851
  const f30 = 31.08987570280556
  const f50 = 1.5673498395263061
  const f10 = 1.8083565298668276
  const f21 = 0
  const d10 = -0.09803730445895877
  const d11 = -3.2283713377939134
  const d20 = 0.01118530335431078
  const d30 = -0.01978238971523653
  const d31 = -4.91667749015812
  const f11 = 15.738082204419655
  const f31 = -243.6299258830685
  const f51 = -0.5808669012986468
  const radiated =
    ((1 - 2 / 3 * Math.SQRT2) * eta + a2 * eta2 + a3 * eta3 + a4 * eta4) *
    (1 + b10 * b1 * shat * (f10 + f11 * eta + (16 - 16 * f10 - 4 * f11) * eta2) +
      b20 * b2 * shat2 * (f20 + f21 * eta + (16 - 16 * f20 - 4 * f21) * eta2) +
      b30 * b3 * shat3 * (f30 + f31 * eta + (16 - 16 * f30 - 4 * f31) * eta2)) /
    (1 + b50 * b5 * shat * (f50 + f51 * eta + (16 - 16 * f50 - 4 * f51) * eta2)) +
    d10 * sqrt1m4eta * eta2 * (1 + d11 * eta) * chidiff +
    d30 * shat * sqrt1m4eta * eta * (1 + d31 * eta) * chidiff +
    d20 * eta3 * chidiff2
  return 1 - radiated
}

// Berti and Klein's fit of a mixing coefficient's part (2014, eq. 11): p1 |j|^p2 + p3 |j|^p4
function mixingFit (j: number, p1: number, p2: number, p3: number, p4: number) {
  const a = Math.abs(j)
  return p1 * a ** p2 + p3 * a ** p4
}

/**
 * The mixing coefficient mu_{m l l'} of a hole of spin `spin`, its real and imaginary parts into `out`: how
 * much of the spheroidal tone of l' rings in the spherical harmonic of l (eq. 57), for the four the model
 * reads, m = 2 (l, l' of 2 and 3) and m = 3 (3 and 4); Berti and Klein's fit with the coefficients of their
 * tables (pyseobnr's auxiliary_functions_modemixing.py), mu_{232} and mu_{343} with the model's sign.
 */
export function mixing (m: number, l: number, lp: number, spin: number, out: Float64Array) {
  const j = spin
  if (m === 2 && l === 2 && lp === 2) {
    out[0] = 1 + mixingFit(j, -7.39789e-03, 2.88933, -6.61369e-03, 17.1287)
    out[1] = mixingFit(j, 1.53046e-02, 1.21928, -9.34293e-03, 24.9915)
  } else if (m === 2 && l === 3 && lp === 2) {
    out[0] = -mixingFit(j, -1.03512e-01, 1.22285, -5.74989e-02, 8.70536)
    out[1] = -mixingFit(j, -1.60040e-02, 0.953385, 1.00344e-02, 14.7550)
  } else if (m === 2 && l === 3 && lp === 3) {
    out[0] = 1 + mixingFit(j, -2.51626e-02, 2.43323, -1.30029e-02, 10.9648)
    out[1] = mixingFit(j, -3.23812e-02, 0.921248, 1.88165e-02, 10.6988)
  } else if (m === 3 && l === 3 && lp === 3) {
    out[0] = 1 + mixingFit(j, -1.20858e-02, 2.94266, -1.12402e-02, 17.2866)
    out[1] = mixingFit(j, -1.72988e-02, 0.851080, 1.43925e-02, 5.98677)
  } else if (m === 3 && l === 4 && lp === 3) {
    out[0] = -mixingFit(j, -1.32724e-01, 1.24145, -7.34932e-02, 8.51670)
    out[1] = -mixingFit(j, -1.15656e-02, 0.901101, 7.32291e-03, 11.7007)
  } else if (m === 3 && l === 4 && lp === 4) {
    out[0] = 1 + mixingFit(j, -3.42425e-02, 2.59986, -2.12509e-02, 12.5368)
    out[1] = mixingFit(j, -4.54823e-02, 0.925823, 2.84355e-02, 11.4204)
  } else {
    throw new Error(`No mixing coefficient for m ${m}, l ${l}, l' ${lp}`)
  }
  return out
}

// The tables of the model's run (merger_phases.ts gives the bytes), the main one below NEAR_FROM and the near one
// from it on: at each point, q slowest, then chi1, then chi2, the phase of each mode but (2,2) where the model
// attaches there, as a signed byte of pi / 128; at the points its EXTENDED names, in its EXTENSION, the plunge D,
// 16 bits of PLUNGE_STEP, then in the near table each mode's phase attached at the end, STEP M earlier and STEP
// later, and in the main one (5,5)'s at the end; at the points its STRIPPED names, in its STRIP, (5,5) in its
// strip; ln q and the spins the coordinates the cubic runs in
const KEPT = MERGER_MODES - 1
const STRIP_BYTES = STRIP.length * 3
const decode = (text: string) => Int8Array.from(atob(text), c => (c.charCodeAt(0) << 24) >> 24)

interface PhaseTable {
  q: readonly number[]
  logQ: number[]
  chi1: readonly number[]
  chi2: readonly number[]
  core: Int8Array
  extension: Int8Array
  // Each point's place in the extension, or -1 where it keeps none
  extended: Int32Array
  // Where each point's (5,5) in its strip stands in `strip`, or -1
  strip: Int8Array
  stripAt: Int32Array
  // Whether the table's points keep their phases at the end, STEP later and STEP earlier (the near one), or
  // (5,5)'s alone (the main one)
  moves: boolean
  // Each point's place in SWITCH, or -1 (the main table's all -1)
  switchAt: Int32Array
}

// Each point's place among the records of `size` bytes kept at the points `bits` sets, or -1
function placesOf (bits: string, count: number, size: number) {
  const set = Uint8Array.from(atob(bits), c => c.charCodeAt(0))
  const at = new Int32Array(count).fill(-1)
  let next = 0
  for (let index = 0; index < count; index++) if (set[index >> 3] & (1 << (index & 7))) at[index] = size * next++
  return at
}

function phaseTable (q: readonly number[], chi1: readonly number[], chi2: readonly number[], table: string, bits: string,
  extension: string, stripped: string, strip: string, moves: boolean): PhaseTable {
  const count = q.length * chi1.length * chi2.length
  return {
    q, logQ: q.map(Math.log), chi1, chi2, core: decode(table), moves,
    extension: decode(extension), extended: placesOf(bits, count, moves ? 2 + 3 * KEPT : 3),
    strip: decode(strip), stripAt: placesOf(stripped, count, STRIP_BYTES),
    switchAt: moves ? placesOf(SWITCHED, count, SWITCH_BYTES) : new Int32Array(count).fill(-1)
  }
}
// The near table's switch, at the points SWITCHED sets: where the model's dynamics would end by each stop that ends
// them there, from the orbital frequency's peak t_omega (merger_phases.ts)
const SWITCH_BYTES = 6
const SWITCHES = decode(SWITCH)
const MAIN = phaseTable(MAIN_Q, MAIN_CHI1, MAIN_CHI2, MAIN_TABLE, MAIN_EXTENDED, MAIN_EXTENSION, MAIN_STRIPPED, MAIN_STRIP, false)
const NEAR = phaseTable(NEAR_Q, NEAR_CHI1, NEAR_CHI2, NEAR_TABLE, NEAR_EXTENDED, NEAR_EXTENSION, NEAR_STRIPPED, NEAR_STRIP, true)
// A point's switch, at its place in SWITCHES, from t_omega in M: dp_r/dt about its most, F ~ g_b - (t - t_b)^2 / K^2,
// its time t_b, its height g_b and its width K, or at a crossing point the least itself; and the least radius's time
const switchCrossing = (at: number) => (SWITCHES[at] & 0xff) === CROSSING
const switchTop = (at: number) => -(SWITCHES[at] & 0xff) * T_B_STEP
const switchHeight = (at: number) => {
  const g = (SWITCHES[at + 1] & 0xff) | (SWITCHES[at + 2] << 8)
  return Math.sign(g) * (g / 32767) ** 2 * G_SCALE
}
const switchWidth = (at: number) => Math.exp(K_FROM + ((SWITCHES[at + 3] & 0xff) | ((SWITCHES[at + 4] & 0xff) << 8)) * K_STEP)
const switchRadius = (at: number) => SWITCHES[at + 5] * C_R_STEP
const switchCrossed = (at: number) => ((SWITCHES[at + 3] & 0xff) | (SWITCHES[at + 4] << 8)) * C_P_STEP
// The radial momentum's least, F's first root, where g_b > 0; where it is not, t_b, where the least first appears
// as g_b passes 0: the end of the dynamics by that stop. The least moves as a root of g_b there (q 46.8, 0.9956,
// -0.227: from 1.7 M before t_omega to 2.8 at q 47.0 and 5.1 at q 49), which no cubic follows, while t_b, g_b and K
// are smooth, so the query's is read from theirs (E20's runs of 10.12.2026: at q 50.3 the end read from the cubic of
// the points' leasts missed the model's by 1.0 M, (4,3)'s phase by 0.19 rad)
const leastOf = (top: number, height: number, width: number) => height > 0 ? top - Math.sqrt(height) * width : top
// Where the least comes in through t_omega instead, dp_r/dt rising on steeply through the peak (q 44.5, 0.471, 0.38:
// no top of it within SWITCH_SPAN, its least after t_omega where the frequency's peak comes first), the least moves
// smoothly itself, and a point there keeps it (CROSSING); a query reads the least by the cubic of the points' leasts
// wherever one of them crosses
const pointLeast = (at: number) => switchCrossing(at) ? switchCrossed(at) : leastOf(switchTop(at), switchHeight(at), switchWidth(at))
// Where the dynamics end, from t_omega: the first of its peak, the radial momentum's least where it comes, and the
// least radius
const endOf = (least: number, radius: number, height: number) => Math.min(0, height > 0 ? least : Infinity, radius)
// From this q on a near point is moved to the query's own u, not to where it would attach by the query's branch:
// there the end of the dynamics is the peak of the orbital frequency, smooth in q and the spins, so u is; below it
// the end jumps between the dynamics' stop conditions as q and the spins change (5.5 M at q 1.43), while the plunge
// from the ISCO and the delay do not, and a point taken to the query's branch with its own plunge lands where the
// model would attach it (the run of 10.12.2026: (4,3) missed by 0.21 rad at q 50 moved to u, 0.05 by the branch,
// and the other way past q 150)
const U_FROM = 150
// A point's phase in u is read through its runs no nearer each other than GAP (but its own and the one at the end),
// the run at the end only where its own stands END_GAP or more before it: the phases are a byte of pi / 128, and a
// polynomial through two runs 0.03 M apart turns its rounding into 0.4 rad a M (E20's tables: (3,3) missed by 0.50
// rad at q 293, where a point weighing 0.57 attaches 0.03 M before the end; 0.059 with END_GAP). It runs through
// the three runs nearest where the point is taken: within a M or two of the end every mode bends fast ((4,4) from
// -0.87 rad a M before it to +1.90 at it, at q 214, 0.625, 0), which a cubic through the run at the end carries 15 M
// away ((4,4) missed by 0.085 rad at q 227; 0.068 through the nearest three)
const GAP = 4
const END_GAP = 1

// Scratch, laid once: each coordinate's four points and their weights, a point's amplitudes, the sums, the table
// the last query read and whether it reads the rule, and a point's runs in u
const qAt = new Int32Array(4)
const qWeight = new Float64Array(4)
const aAt = new Int32Array(4)
const aWeight = new Float64Array(4)
const bAt = new Int32Array(4)
const bWeight = new Float64Array(4)
const pointAmplitude = new Float64Array(MERGER_MODES)
const sumRe = new Float64Array(MERGER_MODES)
const sumIm = new Float64Array(MERGER_MODES)
// The query's place: its table, its plunge, and where every point the cubic reads keeps its switch, the stop its
// dynamics end by (0 the frequency's peak, 1 the radial momentum's least, 2 the least radius) and that end from t_omega
const placed = { table: MAIN, plunge: 0, switching: false, stop: 0, end: 0 }
const sampleU = new Float64Array(4)
const samplePhase = new Float64Array(4)

// The cubic between the points `nodes` (rising, unevenly spaced) at x, held at the ends: Hermite's, with each
// point's slope from its neighbours (Catmull and Rom's on even spacing), as weights on four points
function cubicWeights (nodes: readonly number[], x: number, at: Int32Array, weight: Float64Array) {
  const last = nodes.length - 1
  const v = Math.min(Math.max(x, nodes[0]), nodes[last])
  let i = 0
  while (i < last - 1 && v > nodes[i + 1]) i++
  const h = nodes[i + 1] - nodes[i]
  const f = (v - nodes[i]) / h
  const f2 = f * f
  const f3 = f2 * f
  const before = Math.max(i - 1, 0)
  const after = Math.min(i + 2, last)
  // The slopes at i and i + 1 as the differences across them, times their Hermite basis
  const s0 = h * (f3 - 2 * f2 + f) / (nodes[i + 1] - nodes[before])
  const s1 = h * (f3 - f2) / (nodes[after] - nodes[i])
  at[0] = before
  at[1] = i
  at[2] = i + 1
  at[3] = after
  weight[0] = -s0
  weight[1] = 2 * f3 - 3 * f2 + 1 - s1
  weight[2] = -2 * f3 + 3 * f2 + s0
  weight[3] = s1
}

const wrapAngle = (angle: number) => angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI))

// The quadratic through (x0, y0), (x1, y1), (x2, y2) at x
function quadraticAt (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x: number) {
  return y0 * (x - x1) * (x - x2) / ((x0 - x1) * (x0 - x2)) + y1 * (x - x0) * (x - x2) / ((x1 - x0) * (x1 - x2)) +
    y2 * (x - x0) * (x - x1) / ((x2 - x0) * (x2 - x1))
}

// Lagrange's polynomial through the first `count` of sampleU and samplePhase, at u, the three nearest u where there
// are four
function samplesAt (count: number, u: number) {
  if (count > 3) {
    let far = 0
    for (let i = 1; i < count; i++) if (Math.abs(sampleU[i] - u) > Math.abs(sampleU[far] - u)) far = i
    count--
    sampleU[far] = sampleU[count]
    samplePhase[far] = samplePhase[count]
  }
  let total = 0
  for (let i = 0; i < count; i++) {
    let weight = 1
    for (let j = 0; j < count; j++) if (j !== i) weight *= (u - sampleU[j]) / (sampleU[i] - sampleU[j])
    total += weight * samplePhase[i]
  }
  return total
}

// Adds a run at u to the samples unless it stands within GAP of the end or of the point's own attachment `own`
function sample (count: number, u: number, phase: number, own: number) {
  if (Math.abs(u) < GAP || Math.abs(u - own) < GAP) return count
  sampleU[count] = u
  samplePhase[count] = phase
  return count + 1
}

// A point's plunge, in M, at its place in the extension
const plungeAt = (table: PhaseTable, at: number) => ((table.extension[at] & 0xff) | (table.extension[at + 1] << 8)) * PLUNGE_STEP
const byteAngle = (value: number) => value * Math.PI / 128

/**
 * Where SEOBNRv5HM attaches its merger-ringdown, how far before the end of its dynamics (the orbital frequency's
 * peak), in M, for a binary whose plunge from the remnant's ISCO to that end is `plunge` and whose delay fit is
 * `delay` (attachDelay): p = min(D, SPAN) + NR_deltaT, below 0 where its prediction overshoots the end. The rule
 * of SEOBNRv5HM._evaluate_model: it predicts t_ISCO - NR_deltaT, looks for t_ISCO only in its fine dynamics, the
 * last SPAN M (held at their start where the plunge is longer, at the end where the ISCO is never reached), and
 * attaches at the end where the prediction overshoots it, u = max(0, p).
 */
export function attachBefore (plunge: number, delay: number) {
  return Math.min(Math.max(plunge, 0), SPAN) + delay
}

/**
 * How far before the end of its dynamics SEOBNRv5HM attaches at mass ratio `q` and the spins `chi1` and `chi2`
 * along the orbit's axis, in M (attachBefore): the plunge read by the cubic from the table, the delay from the
 * model's fit; NaN where a point the cubic reads keeps no plunge, away from where the rule changes, where the
 * phases are read without it. Leaves the cubic's weights in the scratch, for attachModel.
 */
export function attachPlace (q: number, chi1: number, chi2: number) {
  const table = q < NEAR_FROM ? MAIN : NEAR
  const chi1s = table.chi1.length
  const chi2s = table.chi2.length
  cubicWeights(table.logQ, Math.log(q), qAt, qWeight)
  cubicWeights(table.chi1, chi1, aAt, aWeight)
  cubicWeights(table.chi2, chi2, bAt, bWeight)
  placed.table = table
  // The plunge to each point's own end; where every point keeps its switch, the shift of that end to t_omega, each
  // stop's end from it, by the cubic: dp_r/dt about its most, or the least itself where a point crosses, and the
  // least radius
  let switching = true
  let crossing = false
  let plunge = 0
  let shift = 0
  let least = 0
  let top = 0
  let height = 0
  let width = 0
  let radius = 0
  for (let x = 0; x < 4; x++) {
    for (let y = 0; y < 4; y++) {
      for (let z = 0; z < 4; z++) {
        const weight = qWeight[x] * aWeight[y] * bWeight[z]
        if (weight === 0) continue
        const index = (qAt[x] * chi1s + aAt[y]) * chi2s + bAt[z]
        const at = table.extended[index]
        if (at < 0) return NaN
        plunge += weight * plungeAt(table, at)
        const s = table.switchAt[index]
        if (s < 0) {
          switching = false
          continue
        }
        const pointHeight = switchHeight(s)
        const pointRadius = switchRadius(s)
        const point = pointLeast(s)
        crossing ||= switchCrossing(s)
        least += weight * point
        top += weight * switchTop(s)
        height += weight * pointHeight
        width += weight * switchWidth(s)
        radius += weight * pointRadius
        // The point's own end stands -endOf before t_omega
        shift -= weight * endOf(point, pointRadius, pointHeight)
      }
    }
  }
  placed.switching = switching
  if (switching) {
    // The query's end, the first of the stops as the cubic reads them, and its plunge to that end: the plunge to
    // t_omega, smooth where the end jumps, less the end
    if (!crossing) least = leastOf(top, height, width)
    const end = endOf(least, radius, height)
    placed.stop = end === 0 ? 0 : height > 0 && end === least ? 1 : 2
    placed.end = end
    plunge += shift + end
  }
  placed.plunge = plunge
  return attachBefore(plunge, attachDelay(q, chi1, chi2))
}

/**
 * Each mode's phase at its t_match, into `fits.phase`, and (5,5)'s amplitude and slope there, into its fits:
 * SEOBNRv5HM's own, in the frame where (2,2) stands at pi at the peak of |h22| and whose x runs from the
 * lighter hole to the heavier, the end of (2,2)'s axis that was the heavier body's while the orbit led the wave
 * (the (2,2) at pi is the quadrupole of two holes on a line, which the scene's pair drew until then). The one
 * place the merger's ringing takes its phases from.
 *
 * The model starts each mode's ringing at the phase its inspiral has at t_match, which no paper gives in closed
 * form, and from its inspiral's amplitude and slope there, which its NQC corrections hold to the fits wherever
 * they are solved where the mode is matched. scripts/ringdown/v5_attach.py ran pyseobnr 0.3.7 over the scene's
 * whole range, q 1 to 1100 and both spins along the orbit's axis from -0.998 to 0.998 (10.12.2026), its dynamics
 * solved to convergence (as the model solves them, its integrator's steps put up to 0.39 rad of noise into (5,5)
 * between spins 0.001 apart, through its NQC corrections, E20), following
 * (2,2)'s phase from the inspiral's start to the peak, where it has fallen up to 15 rad behind the orbit's (so
 * the end of its axis is told by following it, not by the orbit there), and v5_table.mjs keeps each mode's
 * phase against (2,2)'s (merger_phases.ts).
 *
 * Where the model attaches follows its own rule (attachBefore), which changes along q and the spins: past q 100
 * with the heavier spinning against the orbit, and in corners at small q, its t_ISCO is held at the start of its
 * fine dynamics, and its attachment at the end of its dynamics. The phases are smooth in q, the spins and the
 * attachment's distance u before the end, but u has a kink at each change, which a cubic in q and the spins alone
 * rounds. So where every point the cubic reads stands within its reach of such a change (attachPlace), the
 * attachment is read by the rule, the plunge D by the cubic and the delay from the model's fit, and each point of
 * the near table is moved in u to where the model would attach it by the query's branch of the rule (from U_FROM
 * on, to the query's u), by Lagrange's polynomial through the three nearest of the model's runs at its own
 * attachment, at the end, STEP M earlier and STEP later (GAP and END_GAP say which).
 *
 * The end of the model's dynamics is the first of its stops: the orbital frequency's peak t_omega, the radial
 * momentum's least and the least radius. Where the ISCO is never reached or the model clips its attachment, it
 * attaches from that end, so every phase jumps or bends where the first stop changes (q some 47 with the heavier
 * near 0.998, some 32 to 45 at moderate spins), and the plunge D to the end bends wherever it does. Near such a change
 * each point of the near table keeps where its dynamics would end by each stop (its switch, from runs of the model
 * with the other stops held off): the query's end is the first of its stops as the cubic reads them, its plunge the
 * cubic's to t_omega less that end, and each point is moved to where the model would attach it from the query's end
 * (to the query's own time before t_omega where it attaches from the end, which the phases follow smoothly: at q
 * 50.3, 0.9956, -0.227, (4,3) 0.671 rad against the model's 0.681). (5,5) is matched 10 M before the end where the
 * model clips its attachment, and its NQC
 * corrections are solved at the prediction less 10 M, held to 10 M before the end: where the prediction overshoots
 * the end by less than 10 M (its strip) they stand b = p + 10 before the end while the mode is matched 10 M before
 * it, which moves its phase by up to 0.75 rad and its amplitude and slope off the fits; there each point that
 * keeps it gives (5,5) by its quadratic in b, through the model's runs with its corrections 0.5, 5 and 10 M before
 * the end. At the run's 2324 check points, q 1 to 1100, every mode's phase holds the model's within the bounds
 * scripts/laws/merger.mjs gives ((4,3) 0.076 rad at most) and the attachment's place from q 30 within 0.06 M. Between the points each mode is read as its phasor, its amplitude from the fits
 * (amplitudeFits) times e^{i phase}, by the cubic in ln q and the spins, which passes through a mode's zero where
 * its phase turns half a turn.
 */
export function attachModel (fits: MergerFits) {
  const before = attachPlace(fits.q, fits.chi1, fits.chi2)
  const table = placed.table
  const chi1s = table.chi1.length
  const chi2s = table.chi2.length
  const rule = !Number.isNaN(before)
  const plunge = placed.plunge
  // The branch of the rule the query attaches by: clipped to the end, or counted from its t_ISCO, which is the
  // end where the ISCO is never reached, the ISCO, or the fine dynamics' start where the plunge is longer
  const clipped = before < 0
  const branch = plunge < 0 ? 0 : plunge <= SPAN ? 1 : 2
  const strip = before >= -EARLY_55 && before < 0
  const b = before + EARLY_55
  const toU = fits.q >= U_FROM
  const u = Math.max(0, before)
  const switching = rule && placed.switching
  const stop = placed.stop
  sumRe.fill(0)
  sumIm.fill(0)
  let amplitude = 0
  let slope = 0
  for (let x = 0; x < 4; x++) {
    for (let y = 0; y < 4; y++) {
      for (let z = 0; z < 4; z++) {
        const weight = qWeight[x] * aWeight[y] * bWeight[z]
        if (weight === 0) continue
        const q = table.q[qAt[x]]
        const chi1 = table.chi1[aAt[y]]
        const chi2 = table.chi2[bAt[z]]
        const index = (qAt[x] * chi1s + aAt[y]) * chi2s + bAt[z]
        amplitudesAt(q, chi1, chi2, pointAmplitude)
        const at = index * KEPT
        // Where the point attaches by its own branch (u before the end of its dynamics), and where it would by the
        // query's: a point of the query's branch keeps its own phases
        let own = 0
        let target = 0
        const extra = rule ? table.extended[index] : -1
        if (extra >= 0 && table.moves) {
          const pointPlunge = plungeAt(table, extra)
          const delay = attachDelay(q, chi1, chi2)
          own = Math.max(0, attachBefore(pointPlunge, delay))
          if (switching) {
            // The point's dynamics ended by the query's stop: its end from t_omega there, and from its own end; its
            // plunge to it; where it would attach before it by the query's branch, and so before its own end. Where
            // the query attaches from its end (from U_FROM on, clipped, or the ISCO never reached), at the query's own
            // time before t_omega: there the attachment moves with the end, and the phases follow it smoothly
            const s = table.switchAt[index]
            const pointHeight = switchHeight(s)
            const point = pointLeast(s)
            const pointRadius = switchRadius(s)
            const ownEnd = endOf(point, pointRadius, pointHeight)
            const end = stop === 0 ? 0 : stop === 1 ? point : pointRadius
            const fromEnd = toU || clipped || branch === 0
            const there = fromEnd ? u : Math.max(0, (branch === 1 ? pointPlunge - ownEnd + end : SPAN) + delay)
            target = Math.max(0, there + ownEnd - (fromEnd ? placed.end : end))
          } else {
            target = toU ? u : clipped ? 0 : Math.max(0, (branch === 0 ? 0 : branch === 1 ? pointPlunge : SPAN) + delay)
          }
        }
        const moved = Math.abs(target - own) > 1e-9
        const down = own >= STEP ? own - STEP : own + 2 * STEP
        const s = rule ? table.stripAt[index] : -1
        for (let mode = 1; mode < MERGER_MODES; mode++) {
          let phase = byteAngle(table.core[at + mode - 1])
          if (mode === MODE_55 && strip && s >= 0) {
            // (5,5) in its strip: its corrections b = p + 10 before the end, matched 10 M before it, by the quadratic
            // through its phases there and 10 M before the end, each in the turn nearest the last
            const deep = byteAngle(table.extension[extra + (table.moves ? 2 + MODE_55 - 1 : 2)])
            const first = deep + wrapAngle(byteAngle(table.strip[s]) - deep)
            const second = deep + wrapAngle(byteAngle(table.strip[s + 1]) - deep)
            phase = quadraticAt(STRIP[0], first, STRIP[1], second, EARLY_55, deep, b)
            amplitude += weight * quadraticAt(STRIP[0], table.strip[s + 2] * AMPLITUDE_STEP, STRIP[1], table.strip[s + 3] * AMPLITUDE_STEP, EARLY_55, 0, b)
            slope += weight * quadraticAt(STRIP[0], table.strip[s + 4] * SLOPE_STEP, STRIP[1], table.strip[s + 5] * SLOPE_STEP, EARLY_55, 0, b)
          } else if (moved) {
            // The point's phase moved to `target` through its runs at its own attachment, at the end (u = 0), STEP
            // M earlier and STEP later (2 STEP earlier where it stands less than STEP before the end), each in the
            // turn nearest its own
            sampleU[0] = own
            samplePhase[0] = phase
            let count = 1
            if (own >= END_GAP) {
              sampleU[1] = 0
              samplePhase[1] = phase + wrapAngle(byteAngle(table.extension[extra + 2 + mode - 1]) - phase)
              count = 2
            }
            count = sample(count, own + STEP, phase + wrapAngle(byteAngle(table.extension[extra + 2 + KEPT + mode - 1]) - phase), own)
            count = sample(count, down, phase + wrapAngle(byteAngle(table.extension[extra + 2 + 2 * KEPT + mode - 1]) - phase), own)
            phase = samplesAt(count, target)
          }
          const size = weight * pointAmplitude[mode]
          sumRe[mode] += size * Math.cos(phase)
          sumIm[mode] += size * Math.sin(phase)
        }
      }
    }
  }
  fits.phase[MODE_22] = Math.PI
  for (let mode = 1; mode < MERGER_MODES; mode++) fits.phase[mode] = Math.atan2(sumIm[mode], sumRe[mode])
  fits.amplitude[MODE_55] += amplitude * fits.amplitude[MODE_22]
  fits.slope[MODE_55] += slope * fits.amplitude[MODE_22]
  return fits
}
