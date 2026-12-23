import { useId } from "react";
import { cn } from "@/utils/cn";

/**
 * One small scene per destination, all framed by the km stone's outline.
 * Drawing rules, so the set stays one set:
 * - 120 × 144 grid, arch frame, ground or water line at y = 104.
 * - Distance is tone, never outline: pale cham far away, deeper up close.
 * - Only the subject in front gets the thin 1.6 line.
 * - Yellow for light, at most one touch of red.
 */
const FAR = "var(--color-primary-100)";
const MID = "var(--color-primary-200)";
const NEAR = "var(--color-primary-300)";
const CHAM = "var(--color-brand-600)";
const LINE = "var(--color-brand-800)";
const SKY = "var(--color-brand-50)";
const PALE = "var(--color-brand-200)";
const SUN = "var(--color-brand-500)";
const RED = "var(--color-dropoff)";
const ARCH = "M4 140V60a56 56 0 0 1 112 0v80z";

function Sun({ x, y, r = 11 }) {
  return <circle cx={x} cy={y} r={r} fill={SUN} />;
}

function Cloud({ x, y, s = 1 }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 12a5 5 0 0 1 1-9.900A9 9 0 0 1 17.500 0 7 7 0 0 1 28 4a4 4 0 0 1 2 8z"
      fill="#fff"
    />
  );
}

/** Conical hat with someone under it; the origin is the seat. */
function Rower({ x, y, body = CHAM }) {
  return (
    <g transform={`translate(${x} ${y})`} {...FRONT}>
      <path d="M-5 0c0-7 1.500-10 5-10s5 3 5 10z" fill={body} />
      <path d="M-8.500-9.500 0-16.500l8.500 7q-8.500 3-17 0Z" fill="#fff" />
    </g>
  );
}

const FRONT = {
  stroke: LINE,
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

function Lantern({ x, y, rx, ry, top, fill }) {
  return (
    <g {...FRONT}>
      <path d={`M${x} ${top}V${y - ry - 3}M${x} ${y + ry + 3}v11M${x - 3} ${y + ry + 3}v7M${x + 3} ${y + ry + 3}v7`} fill="none" />
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={fill} />
      <ellipse cx={x} cy={y} rx={rx * 0.62} ry={ry} fill="none" strokeWidth="1" />
      <ellipse cx={x} cy={y} rx={rx * 0.22} ry={ry} fill="none" strokeWidth="1" />
      <path
        d={`M${x - rx * 0.38} ${y - ry - 3}h${rx * 0.76}v4h-${rx * 0.76}zM${x - rx * 0.38} ${y + ry - 1}h${rx * 0.76}v4h-${rx * 0.76}z`}
        fill={LINE}
        stroke="none"
      />
    </g>
  );
}

const SCENES = {
  // Phin coffee dripping over condensed milk, Old Quarter roofs behind
  ha_noi: (
    <>
      <path d="M0 104V78h12V66l9-6 9 6v18h12V70h16v-8h14v14h12V64l10-7 10 7v14h16v26z" fill={FAR} />
      <path d="M0 116h120v28H0z" fill={MID} />
      <g {...FRONT}>
        <path d="M55 38q-3-4 0-7.500t0-7.500M65 38q-3-4 0-7.500t0-7.500" fill="none" strokeWidth="1.3" />
        <ellipse cx="60" cy="121" rx="31" ry="5" fill="#fff" />
        <path d="M43 77h34l-3 38q-.5 5-6 5H52q-5.500 0-6-5z" fill="#fff" />
        <path d="M44.500 92h31L74 115q-.5 5-6 5H52q-5.500 0-6-5z" fill={CHAM} />
        <path d="M45.700 107h28.600L74 115q-.5 5-6 5H52q-5.500 0-6-5z" fill={PALE} />
        <path d="M60 78v9" strokeDasharray="2 3" />
        <path d="M36 73h48q0 4-5 4H41q-5 0-5-4Z" fill="#fff" />
        <path d="M46 51h28l-2 22H48z" fill="#fff" />
        <path d="M51 56l1 12" fill="none" strokeWidth="1" />
        <path d="M74 55q9 0 8 6t-9 6" fill="none" />
        <path d="M43 47h34v4H43z" fill={SUN} />
        <path d="M57 47q0-4 3-4t3 4" fill={SUN} />
      </g>
    </>
  ),
  // Terraces in harvest season, clouds lying in the valley
  sapa: (
    <>
      <Sun x={82} y={42} />
      <path d="M0 96 24 62q4-5 8 0l10 12 20-29q4-5 8 0l24 31 8-9q3-3 6 0l12 13v24H0z" fill={FAR} />
      <path d="M0 98q18-20 36-13t34 5 50-9v30H0z" fill={MID} />
      <Cloud x={8} y={76} s={1.1} />
      <Cloud x={72} y={80} s={1.35} />
      <Cloud x={40} y={86} s={0.85} />
      <g {...FRONT}>
        <path d="M-2 106c22-13 42-9 62-2s44 7 62-3v45H-2z" fill={PALE} />
        <path d="M-2 114c22-12 41-8 60-1s46 7 64-3v36H-2z" fill={SUN} />
        <path d="M-2 122c21-11 40-7 58 0s48 7 66-2v26H-2z" fill={PALE} />
        <path d="M-2 130c20-10 38-6 56 0s50 7 68-1v17H-2z" fill={SUN} />
        <path d="M31 101v-8h13v8M29 93l4-6h9l4 6z" fill="#fff" />
        <path d="M36 101v-5h3v5" fill={CHAM} strokeWidth="1" />
      </g>
    </>
  ),
  // Sampan on the river between limestone peaks
  ninh_binh: (
    <>
      <Sun x={84} y={42} />
      <path d="M-4 106V74c2-14 9-20 16-18s11 10 13 22l5 28zM70 106c1-22 5-34 13-34s10 7 12 14c2-20 7-28 14-27s12 14 13 47z" fill={FAR} />
      <path d="M20 106c1-40 8-66 21-66 9 0 11 12 14 24 2 9 8 12 10 20 2 7 3 14 3 22z" fill={MID} />
      <path d="M33 62c2-9 5-14 8-15M30 78c1-5 2-7 3-9M50 80c-1-6-3-9-5-13M56 94c0-5-2-8-3-10" fill="none" stroke={NEAR} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M0 104h120v40H0z" fill={MID} />
      <path d="M8 111h16M88 109h22M12 134h20M84 135h16M100 124h12" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M78 104 98 131" {...FRONT} />
      <Rower x={48} y={120} body={SUN} />
      <Rower x={72} y={119} body={CHAM} />
      <path d="M22 114c14 7 58 7 76-2-3 10-11 15-23 15H45c-12 0-19-4-23-13Z" fill="#fff" {...FRONT} />
      <path d="M28 120c18 4 46 4 63-1" fill="none" {...FRONT} strokeWidth="1" />
    </>
  ),
  // The pass road and the flag on the summit
  ha_giang: (
    <>
      <Sun x={32} y={52} />
      <path d="M0 104V84l16-18q4-4 8 1l14 17 18-24 30 34 18-22q3-3 6 0l10 12v20z" fill={FAR} />
      <path d="M-2 144V108L22 92l14 6 32-48q4-5 8 0l22 34 10-5 14 13v52z" fill={MID} />
      <path d="M72 47l7 18-6 11 5 14-8 14" fill="none" stroke={NEAR} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-2 144v-22c18-10 34-10 52-4s46 6 72-8v34z" fill={NEAR} />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 146c8-10 74-6 76-17S38 120 38 109s46-3 47-12-24-6-25-13" stroke={LINE} strokeWidth="8.2" />
        <path d="M18 146c8-10 74-6 76-17S38 120 38 109s46-3 47-12-24-6-25-13" stroke="#fff" strokeWidth="5.4" />
        <path d="M18 146c8-10 74-6 76-17S38 120 38 109s46-3 47-12-24-6-25-13" stroke={SUN} strokeWidth="1.2" strokeDasharray="4 4" />
      </g>
      <g {...FRONT}>
        <path d="M72 48V22" />
        <path d="M72 23c6-3 9 2 16-1v11c-7 3-10-2-16 1z" fill={RED} />
      </g>
    </>
  ),
  // Ngọ Môn gate across the lotus pond
  hue: (
    <>
      <Sun x={60} y={38} r={13} />
      <path d="M0 106V88q8-12 18-6 8-10 18 0h48q10-10 18 0 10-6 18 6v18z" fill={FAR} />
      <g {...FRONT}>
        <path d="M34 78h52v13H34z" fill="#fff" />
        <path d="M40 78v13M50 78v13M60 78v13M70 78v13M80 78v13" stroke={RED} strokeWidth="2.4" />
        <path d="M46 60h28v8H46z" fill="#fff" />
        <path d="M53 60v8M60 60v8M67 60v8" strokeWidth="1" />
        <path d="M24 77c7-1 11-4 13-10h46c2 6 6 9 13 10l-1 3H25z" fill={SUN} />
        <path d="M36 59c6-1 9-4 11-10h26c2 6 5 9 11 10l-1 3H37z" fill={SUN} />
        <path d="M45 49h30M57 49l3-4 3 4" fill={SUN} />
        <path d="M46 53l-3 5M53 52l-1 7M60 52v7M67 52l1 7M74 53l3 5M41 71l-4 6M51 70l-2 7M60 70v7M69 70l2 7M79 71l4 6" strokeWidth=".9" />
        <path d="M16 91h88v18H16z" fill="#fff" />
        <path d="M16 95h88" strokeWidth="1" />
        <path d="M54 109v-6a6 6 0 0 1 12 0v6zM37 109v-5a4 4 0 0 1 8 0v5zM75 109v-5a4 4 0 0 1 8 0v5zM24 109v-4a3 3 0 0 1 6 0v4zM90 109v-4a3 3 0 0 1 6 0v4z" fill={CHAM} />
      </g>
      <path d="M0 109h120v35H0z" fill={MID} />
      <path d="M44 114h32M50 119h20M12 117h14M94 116h14" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <g {...FRONT}>
        <ellipse cx="30" cy="131" rx="13" ry="4" fill={NEAR} />
        <ellipse cx="88" cy="133" rx="15" ry="4.500" fill={NEAR} />
        <path d="M80 131q-7-4-6-10 5 0 7 4 0-6 4-9 4 3 4 9 2-4 7-4 1 6-6 10-5 2-10 0Z" fill="#fff" />
        <path d="M81 125q0 4 4 6.500 4-2.500 4-6.500" fill="none" strokeWidth="1" />
      </g>
    </>
  ),
  // Lanterns over the Hoài river
  hoi_an: (
    <>
      <path d="M0 106V92l6-8h22l6 8h4l7-10h26l7 10h5l6-9h20l11 11v12z" fill={FAR} />
      <path d="M4 106V94h26v12zM42 106V93h32v13zM86 106V94h26v12z" fill={MID} />
      <path d="M12 106v-7h5v7zM54 106v-8h8v8zM94 106v-7h5v7z" fill={PALE} />
      <path d="M0 106h120v38H0z" fill={MID} />
      <path d="M22 112h14M54 114h14M88 112h12M48 121h26M20 122h10M90 122h16M56 129h12M34 135h16M76 135h14" stroke={SUN} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M0 26q60 16 120 0" fill="none" {...FRONT} />
      <Lantern x={60} y={62} rx={17} ry={14} top={34} fill={SUN} />
      <Lantern x={29} y={56} rx={11} ry={12} top={31.500} fill={RED} />
      <Lantern x={91} y={58} rx={11} ry={12} top={31.500} fill="#fff" />
    </>
  ),
  // Junk boat in Lan Hạ bay
  cat_ba: (
    <>
      <Sun x={34} y={44} />
      <path d="M-4 106V84c4-12 12-14 18-6 4 6 6 16 8 28zM64 106c2-26 8-40 16-40s9 8 12 16c4-10 8-14 14-12 9 3 14 18 14 36z" fill={FAR} />
      <path d="M92 106c1-14 5-22 11-22s15 8 17 22zM0 106c1-8 4-13 9-13s9 5 11 13z" fill={MID} />
      <path d="M0 104h120v40H0z" fill={MID} />
      <g {...FRONT}>
        <path d="M58 110V34M40 110V52" />
        <path d="M59 40c14 4 26 22 28 58q-14 5-28 5z" fill={SUN} />
        <path d="M59 53q9 0 17 3M59 67q12 1 23 2M59 81q14 1 26 0M59 93q14 0 27-3" fill="none" strokeWidth="1" />
        <path d="M39 55c-9 6-15 20-16 42q8 5 16 5z" fill={PALE} />
        <path d="M39 67q-6 1-10 3M39 79q-8 1-14 2M39 91q-8 0-15-1" fill="none" strokeWidth="1" />
        <path d="M58 34l9 3-9 3z" fill={RED} />
        <path d="M18 106c22 5 56 5 82-3-1 10-5 18-10 22H32c-7-4-12-11-14-19Z" fill="#fff" />
        <path d="M21 113c22 4 50 4 75-1" fill="none" strokeWidth="1" />
      </g>
      <path d="M0 126q7.500-5 15 0t15 0 15 0 15 0 15 0 15 0 15 0 15 0v18H0z" fill={NEAR} />
      <path d="M14 134h16M52 133h20M90 135h14" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  // Out of the river cave into the light
  phong_nha: (
    <>
      <path d="M0 0h120v144H0z" fill={NEAR} />
      <path d="M10 112C8 60 22 34 34 32l4 12 5-15 8 22 6-26 7 18 6-14 7 19 5-12c16 6 30 28 28 76z" fill={MID} />
      <path d="M26 110c-2-34 8-50 16-50l4 9 6-13 7 11 6-10 6 13 5-7c12 4 20 20 18 47z" fill={SKY} />
      <Sun x={62} y={86} r={9} />
      <path d="M26 110c2-10 8-16 14-14 6-5 12 4 14 8 8-8 14-5 18-1 6-8 20-4 22 7z" fill={FAR} />
      <path d="M0 108h120v36H0z" fill={MID} />
      <path d="M44 113h36M50 118h22M12 120h14M92 122h16M20 136h18M82 137h20" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M74 112 90 135" {...FRONT} />
      <Rower x={48} y={125} body={SUN} />
      <Rower x={69} y={124} body={CHAM} />
      <path d="M28 120c12 5 46 5 62-2-3 9-9 13-19 13H47c-10 0-16-3-19-11Z" fill="#fff" {...FRONT} />
    </>
  ),
  // Round basket boat off Mỹ Khê beach, Sơn Trà across the bay
  da_nang: (
    <>
      <Sun x={42} y={46} r={12} />
      <path d="M36 92c14-6 20-18 34-20s18 6 28 8 16 6 24 12z" fill={FAR} />
      <Cloud x={72} y={48} s={0.9} />
      <path d="M0 90h120v54H0z" fill={MID} />
      <path d="M8 97h16M36 95h12M92 97h18M4 124h14M100 110h14" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <g {...FRONT}>
        <ellipse cx="56" cy="106" rx="30" ry="6.500" fill={CHAM} />
        <path d="M44 109c0-15 4-21 12-21s12 6 12 21z" fill="#fff" />
        <path d="M37 88 56 73l19 15q-19 7-38 0Z" fill={SUN} />
        <path d="M45 82q11 4 22 0" fill="none" strokeWidth="1" />
        <path d="M49 97q8 6 21 1M66 95l4 3" fill="none" />
        <path d="M66 90 93 119" strokeWidth="2.4" />
        <path d="M26 106q30 13 60 0c0 14-12 23-30 23s-30-9-30-23Z" fill={PALE} />
        <path d="M31 119 42 111M38 125l17-13M49 128l21-17M62 129l19-15M81 119l-10-8M74 125l-17-13M63 128 42 111M50 129 31 114" strokeWidth=".9" />
        <path d="M91 114q6 1 8 7t-1 8q-6-1-8-7t1-8Z" fill={SUN} />
      </g>
      <path d="M0 134q15-7 30-1t30 0 30 0 30 0v12H0z" fill="#fff" />
      <path d="M0 138q15-7 30-1t30 0 30 0 30 0v12H0z" fill={PALE} />
    </>
  ),
};

/** Decorative by default: the text next to it already names the place. */
export function TravelArt({ name, className }) {
  const clipId = useId();
  const scene = SCENES[name];
  if (!scene) return null;
  return (
    <svg
      viewBox="0 0 120 144"
      aria-hidden="true"
      className={cn("h-auto w-28 shrink-0", className)}
      fill="none"
    >
      <clipPath id={clipId}>
        <path d={ARCH} />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <path d={ARCH} fill={SKY} />
        {scene}
      </g>
      <path d={ARCH} stroke={LINE} strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}

/** The sleeper bus, facing right. Plain enough to read at 28px wide. */
export function BusArt({ className }) {
  return (
    <svg viewBox="0 0 112 56" aria-hidden="true" className={cn("shrink-0", className)} fill="none">
      <path d="M4 46V10q0-6 6-6h84q7 0 9 7l5 21v14z" fill={SUN} />
      <path d="M10 10h66v9H10zM10 23h66v9H10z" fill={LINE} />
      <path d="M82 10h11q3 0 4 3l4 16q.6 3-2 3H82z" fill={LINE} />
      <path d="M31 10v22M53 10v22" stroke={SUN} strokeWidth="2.5" />
      <circle cx="26" cy="46" r="8" fill={LINE} />
      <circle cx="86" cy="46" r="8" fill={LINE} />
      <circle cx="26" cy="46" r="3" fill="#fff" />
      <circle cx="86" cy="46" r="3" fill="#fff" />
    </svg>
  );
}

// Places without a scene of their own borrow the one that looks like them.
const PLACE_ART = {
  hanoi: "ha_noi",
  sapa: "sapa",
  laocai: "sapa",
  maichau: "sapa",
  puluong: "sapa",
  ninhbinh: "ninh_binh",
  hagiang: "ha_giang",
  catba: "cat_ba",
  halong: "cat_ba",
  tuanchau: "cat_ba",
  phongnha: "phong_nha",
  hue: "hue",
  danang: "da_nang",
  hoian: "hoi_an",
};

/** Scene for a route name's last place ("Hà Nội - Huế" → hue), if there is one. */
export function artForRoute(name = "") {
  const key = name
    .split(/\s+-\s+/)
    .pop()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .replace(/[^a-z]/gi, "")
    .toLowerCase();
  return PLACE_ART[key];
}
