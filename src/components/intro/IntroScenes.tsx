/**
 * Hand-drawn style scenes for the home intro: field → harvest → mill → sieve → dough → oven → bread.
 * Every scene is a `<g data-scene>` stacked in one 320×320 viewBox; HomeIntro.tsx cross-fades them with GSAP.
 * A light turbulence filter wobbles the outlines so the drawing reads as sketched, not vector-perfect.
 */

const LINE = '#6b4226';
const WHEAT = '#e2a93b';
const WHEAT_LIGHT = '#f2c96b';
const FLOUR = '#fffaf0';
const DOUGH = '#f5deb3';
const WOOD = '#a06a3a';
const LEAF = '#7d8b3a';

const stroke = { stroke: LINE, strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const STALKS = [
  { x: 48, h: 112 },
  { x: 82, h: 130 },
  { x: 114, h: 120 },
  { x: 148, h: 138 },
  { x: 182, h: 124 },
  { x: 214, h: 134 },
  { x: 246, h: 116 },
  { x: 278, h: 126 },
] as const;

function Stalk({ x, h }: { x: number; h: number }) {
  const top = 252 - h;
  return (
    <g className="nm-stalk">
      <path d={`M${x} 254 Q${x - 4} ${252 - h / 2} ${x + 2} ${top + 30}`} fill="none" {...stroke} />
      <path d={`M${x - 1} ${252 - h * 0.42} q-16 -4 -20 -20 q14 2 20 14`} fill={LEAF} {...stroke} strokeWidth={1.8} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <ellipse cx={x - 3} cy={top + 26 - i * 8} rx={4} ry={6.5} transform={`rotate(-24 ${x - 3} ${top + 26 - i * 8})`} fill={WHEAT} {...stroke} strokeWidth={1.6} />
          <ellipse cx={x + 7} cy={top + 22 - i * 8} rx={4} ry={6.5} transform={`rotate(24 ${x + 7} ${top + 22 - i * 8})`} fill={WHEAT_LIGHT} {...stroke} strokeWidth={1.6} />
        </g>
      ))}
      <path d={`M${x + 2} ${top - 6} l-2 -14 M${x - 4} ${top} l-8 -12 M${x + 8} ${top - 2} l7 -12`} fill="none" {...stroke} strokeWidth={1.4} />
    </g>
  );
}

const FLOUR_DOTS = [100, 118, 132, 146, 160, 172, 186, 198, 212, 226, 124, 154, 180, 206];

export function IntroScenes() {
  return (
    <svg viewBox="0 0 320 320" className="h-auto w-full" aria-hidden focusable="false">
      <defs>
        <filter id="nm-intro-sketch" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves={2} seed={7} />
          <feDisplacementMap in="SourceGraphic" scale={2.2} />
        </filter>
        <clipPath id="nm-intro-sieve">
          <ellipse cx={160} cy={118} rx={84} ry={18} />
        </clipPath>
      </defs>

      <g filter="url(#nm-intro-sketch)">
        {/* 1 · Wheat field swaying, then harvested */}
        <g data-scene="field">
          <circle cx={258} cy={64} r={24} fill="#fcd34d" {...stroke} strokeWidth={2} />
          <path d="M14 256 Q84 236 160 248 T306 250 Q318 272 296 280 H32 Q6 276 14 256 Z" fill="#ecd59a" {...stroke} />
          {STALKS.map((s) => (
            <Stalk key={s.x} x={s.x} h={s.h} />
          ))}
          <g transform="translate(-90 196)">
            <g className="nm-sickle">
              <path d="M0 0 C20 -40 72 -34 82 4 C64 -14 28 -16 10 10 Z" fill="#d6cfc4" {...stroke} />
              <path d="M6 8 L-14 36" fill="none" stroke={WOOD} strokeWidth={8} strokeLinecap="round" />
            </g>
          </g>
        </g>

        {/* 2 · Windmill grinding the grain */}
        <g data-scene="mill">
          <path d="M40 262 Q160 248 280 262 Q290 276 270 280 H50 Q30 276 40 262 Z" fill="#e3d2a8" {...stroke} />
          <path d="M130 264 L142 150 H178 L190 264 Z" fill="#f1e2c6" {...stroke} />
          <path d="M134 152 L160 118 L186 152 Z" fill="#b45309" {...stroke} />
          <path d="M150 264 V236 Q160 224 170 236 V264" fill="#8a5a3b" {...stroke} />
          <rect x={154} y={180} width={12} height={14} rx={3} fill="#fcd34d" {...stroke} strokeWidth={2} />
          <g className="nm-sails">
            {[0, 90, 180, 270].map((r) => (
              <g key={r} transform={`rotate(${r} 160 134)`}>
                <path d="M158 134 V58" fill="none" stroke={WOOD} strokeWidth={5} strokeLinecap="round" />
                <path d="M162 62 H184 V124 H162 Z M162 83 H184 M162 104 H184" fill="#fff6e6" {...stroke} strokeWidth={2} />
              </g>
            ))}
            <circle cx={160} cy={134} r={7} fill={WOOD} {...stroke} strokeWidth={2} />
          </g>
          <path d="M66 264 Q60 226 78 214 L96 210 Q112 222 108 264 Z" fill="#d8b98a" {...stroke} />
          <path d="M76 214 Q86 204 96 210" fill="none" {...stroke} strokeWidth={2} />
          <ellipse cx={87} cy={208} rx={11} ry={4} fill={WHEAT} {...stroke} strokeWidth={1.6} />
          {[0, 1, 2].map((i) => (
            <circle key={i} className="nm-puff" cx={222 + i * 16} cy={252 - i * 6} r={6 + i * 2} fill={FLOUR} {...stroke} strokeWidth={1.6} />
          ))}
        </g>

        {/* 3 · Sifting the flour */}
        <g data-scene="sieve">
          <path d="M84 232 Q160 300 236 232 Z" fill="#d9c3a1" {...stroke} />
          <ellipse className="nm-pile" cx={160} cy={232} rx={62} ry={12} fill={FLOUR} {...stroke} strokeWidth={2} />
          {FLOUR_DOTS.map((x, i) => (
            <circle key={i} className="nm-flour" cx={x} cy={134 + (i % 3) * 4} r={i % 2 ? 2.6 : 3.4} fill={FLOUR} stroke={LINE} strokeWidth={1} />
          ))}
          <g className="nm-sieve">
            <ellipse cx={160} cy={118} rx={84} ry={18} fill="#f6ead3" />
            <g clipPath="url(#nm-intro-sieve)" stroke={LINE} strokeWidth={1} opacity={0.55}>
              {Array.from({ length: 16 }, (_, i) => (
                <path key={i} d={`M${70 + i * 12} 96 l-24 44 M${70 + i * 12} 96 l24 44`} />
              ))}
            </g>
            <ellipse cx={160} cy={112} rx={46} ry={9} fill={FLOUR} {...stroke} strokeWidth={1.8} />
            <ellipse cx={160} cy={118} rx={84} ry={18} fill="none" stroke={WOOD} strokeWidth={8} />
            <ellipse cx={160} cy={118} rx={88} ry={21} fill="none" {...stroke} strokeWidth={1.6} />
          </g>
        </g>

        {/* 4 · Kneading, then the dough rises */}
        <g data-scene="dough">
          <path d="M66 218 Q160 322 254 218 Z" fill="#c2703a" {...stroke} />
          <path d="M96 248 Q160 290 224 248" fill="none" stroke="#e8a46e" strokeWidth={4} strokeLinecap="round" />
          <g className="nm-dough">
            <path d="M92 220 C96 164 224 164 228 220 Z" fill={DOUGH} {...stroke} />
            <path d="M120 188 Q140 176 160 180" fill="none" stroke="#fff4dc" strokeWidth={4} strokeLinecap="round" />
            <circle cx={182} cy={196} r={3} fill="none" {...stroke} strokeWidth={1.4} />
            <circle cx={140} cy={204} r={2.4} fill="none" {...stroke} strokeWidth={1.4} />
          </g>
          <ellipse cx={160} cy={219} rx={94} ry={10} fill="#a85d2c" {...stroke} />
          <g className="nm-hands">
            <path d="M118 120 C104 122 102 150 116 156 C128 160 140 150 138 134 C136 122 128 118 118 120 Z" fill="#e8b48a" {...stroke} />
            <path d="M202 120 C216 122 218 150 204 156 C192 160 180 150 182 134 C184 122 192 118 202 120 Z" fill="#e8b48a" {...stroke} />
            <path d="M120 120 V96 M200 120 V96" fill="none" stroke="#f1e2c6" strokeWidth={16} strokeLinecap="round" />
          </g>
        </g>

        {/* 5 · Baking in the wood oven */}
        <g data-scene="oven">
          <rect x={188} y={86} width={22} height={44} fill="#9a4f2a" {...stroke} />
          {[0, 1, 2].map((i) => (
            <circle key={i} className="nm-smoke" cx={199 + i * 6} cy={72 - i * 16} r={7 + i * 3} fill="#efe6da" {...stroke} strokeWidth={1.4} />
          ))}
          <path d="M60 262 V176 Q160 72 260 176 V262 Z" fill="#b8653a" {...stroke} />
          <path d="M60 210 H260 M60 236 H260 M100 176 V210 M160 210 V236 M220 176 V210 M128 236 V262 M196 236 V262" fill="none" stroke="#8f4a26" strokeWidth={2} strokeLinecap="round" />
          <path d="M112 262 V212 Q160 164 208 212 V262 Z" fill="#3a2418" {...stroke} />
          <ellipse className="nm-glow" cx={160} cy={246} rx={42} ry={16} fill="#ee8005" />
          <g className="nm-flames">
            <path d="M130 262 C122 244 134 232 136 220 C144 236 150 244 146 262 Z" fill="#f59e0b" />
            <path d="M184 262 C178 246 188 232 190 222 C198 238 202 248 196 262 Z" fill="#f59e0b" />
            <path d="M150 262 C146 248 156 238 160 228 C166 240 170 250 168 262 Z" fill="#fcd34d" />
          </g>
          <path d="M144 228 C144 214 176 214 176 228 Z" fill="#c9772e" {...stroke} strokeWidth={1.8} />
          <path d="M40 262 H280" {...stroke} />
        </g>

        {/* 6 · Steaming bread (the final frame) */}
        <g data-scene="final">
          <ellipse cx={160} cy={250} rx={122} ry={16} fill={WOOD} {...stroke} />
          <g className="nm-bread">
            <path d="M64 244 C60 170 110 150 160 150 C210 150 260 170 256 244 Z" fill="#c9772e" {...stroke} />
            <path d="M84 230 C84 186 116 166 158 164" fill="none" stroke="#e0a256" strokeWidth={6} strokeLinecap="round" />
            <path d="M108 204 Q122 182 140 176 M146 198 Q160 176 178 172 M184 200 Q198 180 214 178" fill="none" stroke="#f3d19c" strokeWidth={5} strokeLinecap="round" />
          </g>
          <g className="text-muted" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
            <path className="nm-steam" d="M128 136 c-10 -12 10 -20 0 -32 c-10 -12 10 -20 0 -32" />
            <path className="nm-steam" d="M160 130 c-10 -12 10 -20 0 -32 c-10 -12 10 -20 0 -32" />
            <path className="nm-steam" d="M192 136 c-10 -12 10 -20 0 -32 c-10 -12 10 -20 0 -32" />
          </g>
          <path d="M262 248 Q276 214 296 196" fill="none" {...stroke} strokeWidth={2} />
          <ellipse cx={286} cy={212} rx={4} ry={7} transform="rotate(40 286 212)" fill={WHEAT} {...stroke} strokeWidth={1.4} />
          <ellipse cx={294} cy={202} rx={4} ry={7} transform="rotate(40 294 202)" fill={WHEAT_LIGHT} {...stroke} strokeWidth={1.4} />
        </g>
      </g>
    </svg>
  );
}
