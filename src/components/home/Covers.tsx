/** Small animated illustrations, one per project. Each plays once when its card becomes current. */

function Dropout() {
  const flagged = new Set([9, 22, 37, 41, 58]);
  return (
    <svg viewBox="0 0 400 300" className="hp-cover-dropout">
      {Array.from({ length: 70 }, (_, i) => (
        <circle
          key={i}
          cx={47 + (i % 10) * 34}
          cy={48 + Math.floor(i / 10) * 34}
          r={9}
          className={flagged.has(i) ? "is-flagged" : undefined}
          style={flagged.has(i) ? { animationDelay: `${(i % 7) * 0.22}s` } : undefined}
        />
      ))}
      <rect x="30" y="31" width="340" height="238" rx="20" className="hp-sweep" />
    </svg>
  );
}

function Invoices() {
  return (
    <svg viewBox="0 0 400 300">
      <rect x="70" y="34" width="260" height="232" rx="22" className="c-paper" />
      {[0, 1, 2, 3].map((row) => (
        <g key={row} transform={`translate(94 ${62 + row * 48})`}>
          <circle cx="15" cy="15" r="15" className="c-mist" />
          <rect x="44" y="4" width={[92, 70, 104, 80][row]} height="8" rx="4" className="c-ink" />
          <rect x="44" y="19" width="54" height="6" rx="3" className="c-mist" />
          <g className="hp-paid" style={{ animationDelay: `${0.25 + row * 0.3}s` }}>
            <circle cx="196" cy="15" r="14" className="c-blue" />
            <path d="m190 15 4.5 4.5L203 11" className="s-paper" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
      ))}
    </svg>
  );
}

function Receipt() {
  return (
    <svg viewBox="0 0 400 300">
      <clipPath id="hp-slot"><rect x="0" y="92" width="400" height="208" /></clipPath>
      <g clipPath="url(#hp-slot)">
        <g className="hp-receipt">
          <path d="M126 92h148v164l-12.3-10-12.4 10-12.3-10-12.4 10-12.3-10-12.3 10-12.4-10-12.3 10-12.4-10-12.3 10-12.3-10-12.4 10z" className="c-paper" />
          {[116, 138, 160].map((y) => (
            <g key={y} className="c-mist">
              <rect x="144" y={y} width="58" height="7" rx="3.5" />
              <rect x="230" y={y} width="26" height="7" rx="3.5" />
            </g>
          ))}
          <rect x="144" y="192" width="40" height="10" rx="5" className="c-ink" />
          <rect x="214" y="192" width="42" height="10" rx="5" className="c-blue" />
        </g>
      </g>
      <rect x="92" y="50" width="216" height="50" rx="18" className="c-ink" />
      <rect x="114" y="82" width="172" height="8" rx="4" className="c-deep" />
      <circle cx="120" cy="67" r="5" className="c-sky" />
    </svg>
  );
}

function Elevator() {
  return (
    <svg viewBox="0 0 400 300">
      <rect x="112" y="24" width="96" height="252" rx="14" className="c-deep" />
      {[0, 1, 2, 3].map((floor) => (
        <g key={floor}>
          <path d={`M88 ${84 + floor * 62}h144`} className="s-line" strokeWidth="3" strokeLinecap="round" />
          <circle cx="272" cy={56 + floor * 62} r="17" className="c-deep s-line" strokeWidth="3" />
          <circle cx="272" cy={56 + floor * 62} r="8" className={`hp-floor hp-floor-${floor}`} />
        </g>
      ))}
      <g className="hp-car">
        <rect x="122" y="34" width="76" height="48" rx="9" className="c-sky" />
        <path d="M160 34v48" className="s-deep" strokeWidth="3" />
      </g>
    </svg>
  );
}

const COVERS = [
  { Art: Dropout, tone: "blue" },
  { Art: Invoices, tone: "sky" },
  { Art: Receipt, tone: "pale" },
  { Art: Elevator, tone: "night" },
];

export function Cover({ index }: { index: number }) {
  const { Art, tone } = COVERS[index % COVERS.length];
  return (
    <div className={`hp-cover hp-cover-${tone}`} aria-hidden="true">
      <Art />
    </div>
  );
}
