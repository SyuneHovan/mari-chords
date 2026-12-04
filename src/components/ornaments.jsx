// Leaves and petals from the site's first song card, used as floating decoration.

// The dark leafy branch.
export const LeafBranch = ({ className = "", color = "#242424" }) => (
  <svg className={`ornament leaf-branch ${className}`} viewBox="18 194 84 116" fill={color} aria-hidden="true">
    <path d="M92 198.5C93.6667 207.167 91.4 225.2 69 228C66.8333 219 68.4 200.5 92 198.5Z" />
    <path d="M98 237C90 232.167 71.6 228.1 62 250.5C70.8333 255.5 90.4 259.8 98 237Z" />
    <path d="M53.5 211.5C51.5 215.5 43 229 58.5 237C62.6667 231.833 67.5 219.5 53.5 211.5Z" />
    <path d="M24.5 222C21 235.167 21.7 262.3 52.5 265.5C55.1667 252.167 53.3 224.8 24.5 222Z" />
    <path d="M71 225C59.6667 241.167 41 280.1 57 306.5" fill="none" stroke={color} strokeWidth="2" />
  </svg>
);

// The small brown petals, each one floating on its own.
const PETALS = [
  "M236 60.5C234.4 63.7 227.333 63.5 224 63C223.333 62.1667 222.7 59 225.5 53C229 45.5 244.5 51.5 240.5 53C236.5 54.5 238 56.5 236 60.5Z",
  "M225.5 40.5C226.167 42.5 229.2 45.9 236 43.5C236.667 41 235.5 36.9 225.5 40.5Z",
  "M218.5 62.5C218.167 59 215.4 52.8 207 56C205.667 59.1667 206.1 64.9 218.5 62.5Z",
  "M246 37C245.333 40.8333 247.1 47.9 259.5 45.5C259.5 41.3333 256.8 33.8 246 37Z",
  "M245 58.5C248 53.1667 256.1 45.7 264.5 58.5C261.5 63.3489 253.4 70.1373 245 58.5Z",
  "M267.5 46.5C269.5 50.6667 276.3 57.1 287.5 49.5C285.5 45.5 278.7 39.3 267.5 46.5Z",
  "M284.5 66.5C274.5 69.3 272.333 63.3333 272.5 60C272.667 60.5 274.3 61.7 279.5 62.5C284.7 63.3 285 65.5 284.5 66.5Z",
];

export const Petals = ({ className = "", color = "#8C5B3B" }) => (
  <svg className={`ornament petals ${className}`} viewBox="202 32 90 40" fill={color} aria-hidden="true">
    {PETALS.map((d, i) => (
      <path key={i} d={d} className="petal" style={{ "--p": i }} />
    ))}
  </svg>
);

// The spiral from the guitar's head in the logo.
const SPIRAL =
  "M312 190 C278 196 254 222 256 254 C258 286 290 302 322 296 C350 288 360 256 346 234 C334 216 306 214 294 232 C284 248 296 268 314 264 C326 260 326 246 318 244";

export const Spiral = ({ className = "", color = "currentColor", width = 10, style }) => (
  <svg className={`ornament spiral ${className}`} viewBox="244 180 124 126" style={style} aria-hidden="true">
    <path d={SPIRAL} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" pathLength="1" />
  </svg>
);

// The whole guitar line from the logo.
const GUITAR =
  "M262 0 V178 C262 192 240 196 222 210 C196 230 192 268 212 290 C222 300 238 304 240 312 C210 340 174 380 172 440 C170 520 240 572 320 572 C410 572 468 520 468 452 C468 400 430 360 380 340 C376 332 384 326 392 318 C412 294 418 250 400 220 C382 192 346 186 312 190 " +
  SPIRAL.slice(SPIRAL.indexOf("C"));

export const GuitarLine = ({ className = "", color = "currentColor", width = 10 }) => (
  <svg className={`ornament guitar-line ${className}`} viewBox="150 -10 340 600" aria-hidden="true">
    <path d={GUITAR} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" pathLength="1" />
  </svg>
);
