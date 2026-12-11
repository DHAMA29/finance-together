/**
 * Kumpulan ilustrasi SVG inline: lucu, unik, tapi tetap clean.
 * Semua animasi memakai CSS (transform/opacity) sehingga sangat ringan.
 */

export function ArtPiggy({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <ellipse cx="60" cy="66" rx="38" ry="30" fill="#10b981" />
      <ellipse cx="60" cy="66" rx="38" ry="30" fill="url(#pgG)" opacity="0.25" />
      <defs>
        <linearGradient id="pgG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#0d9488" />
        </linearGradient>
      </defs>
      <circle cx="38" cy="60" r="3.2" fill="#064e3b" className="anim-blink" />
      <circle cx="56" cy="60" r="3.2" fill="#064e3b" className="anim-blink" />
      <path d="M44 72 Q47 76 51 72" stroke="#064e3b" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle cx="34" cy="69" r="3.6" fill="#fb7185" opacity="0.55" />
      <circle cx="62" cy="69" r="3.6" fill="#fb7185" opacity="0.55" />
      <rect x="44" y="30" width="14" height="5" rx="2.5" fill="#065f46" />
      <path d="M98 60 q10 -2 8 8 q-1 6 -8 5" fill="#059669" />
      <ellipse cx="30" cy="90" rx="9" ry="4.5" fill="#047857" />
      <ellipse cx="90" cy="90" rx="9" ry="4.5" fill="#047857" />
      <circle cx="60" cy="24" r="7" fill="#fbbf24" className="anim-floaty" />
      <text x="60" y="28.5" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#92400e">R</text>
    </svg>
  );
}

export function ArtSuccess({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      {/* confetti */}
      <rect x="18" y="14" width="6" height="6" rx="1.5" fill="#34d399" className="anim-confetti" />
      <rect x="96" y="20" width="6" height="6" rx="3" fill="#fbbf24" className="anim-confetti stagger-2" />
      <rect x="30" y="6" width="5" height="5" rx="2.5" fill="#38bdf8" className="anim-confetti stagger-4" />
      <rect x="86" y="8" width="5" height="5" rx="1" fill="#fb7185" className="anim-confetti stagger-3" />
      {/* coin jatuh ke celah */}
      <g className="anim-coin">
        <circle cx="58" cy="26" r="8" fill="#fbbf24" />
        <text x="58" y="30" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#92400e">R</text>
      </g>
      {/* celah slot */}
      <rect x="46" y="38" width="26" height="6" rx="3" fill="#065f46" />
      {/* badan celeng */}
      <ellipse cx="60" cy="72" rx="36" ry="28" fill="#10b981" />
      <circle cx="46" cy="66" r="3.4" fill="#064e3b" />
      <circle cx="64" cy="66" r="3.4" fill="#064e3b" />
      <path d="M50 77 Q54 82 59 77 Q61 82 66 78" stroke="#064e3b" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle cx="40" cy="75" r="4" fill="#fb7185" opacity="0.5" />
      <circle cx="70" cy="75" r="4" fill="#fb7185" opacity="0.5" />
      <path d="M96 66 q10 -2 8 8 q-1 6 -8 5" fill="#059669" />
      <ellipse cx="36" cy="96" rx="9" ry="4.5" fill="#047857" />
      <ellipse cx="84" cy="96" rx="9" ry="4.5" fill="#047857" />
    </svg>
  );
}

export function ArtError({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <circle cx="60" cy="70" r="34" fill="#fb7185" />
      <path d="M46 62 L54 70 M54 62 L46 70" stroke="#7f1d1d" strokeWidth="4" strokeLinecap="round" />
      <path d="M66 62 L74 70 M74 62 L66 70" stroke="#7f1d1d" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="60" cy="84" rx="8" ry="9" fill="#7f1d1d" />
      <g className="anim-wiggle">
        <line x1="96" y1="10" x2="96" y2="30" stroke="#f59e0b" strokeWidth="7" strokeLinecap="round" />
        <circle cx="96" cy="40" r="4.5" fill="#f59e0b" />
      </g>
      <circle cx="24" cy="26" r="4" fill="#fda4af" className="anim-floaty" />
      <circle cx="102" cy="60" r="3" fill="#fda4af" className="anim-floaty stagger-3" />
    </svg>
  );
}

export function ArtWait({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <circle cx="60" cy="64" r="34" fill="#38bdf8" />
      <circle cx="60" cy="64" r="26" fill="#e0f2fe" />
      <g className="anim-swing">
        <line x1="60" y1="64" x2="60" y2="46" stroke="#0284c7" strokeWidth="4" strokeLinecap="round" />
      </g>
      <line x1="60" y1="64" x2="72" y2="72" stroke="#0284c7" strokeWidth="4" strokeLinecap="round" />
      <circle cx="60" cy="64" r="3.5" fill="#0369a1" />
      <circle cx="52" cy="60" r="2.6" fill="#0369a1" className="anim-blink" />
      <circle cx="68" cy="60" r="2.6" fill="#0369a1" className="anim-blink" />
      <path d="M54 68 Q60 72 66 68" stroke="#0369a1" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="97" cy="30" r="7" fill="#fbbf24" className="anim-floaty" />
      <text x="97" y="34" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#92400e">?</text>
    </svg>
  );
}

export function ArtReject({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <ellipse cx="60" cy="66" rx="36" ry="26" fill="#94a3b8" />
      <path d="M40 60 Q44 56 48 60" stroke="#1e293b" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M72 60 Q76 56 80 60" stroke="#1e293b" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M50 78 Q60 72 70 78" stroke="#1e293b" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="94" cy="34" r="13" fill="#fb7185" className="anim-floaty" />
      <path d="M89 29 L99 39 M99 29 L89 39" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
      <ellipse cx="30" cy="92" rx="7" ry="3" fill="#cbd5e1" className="anim-floaty" />
      <ellipse cx="88" cy="94" rx="7" ry="3" fill="#cbd5e1" className="anim-floaty stagger-2" />
    </svg>
  );
}

export function ArtConfirm({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <circle cx="56" cy="66" r="30" fill="#a78bfa" />
      <circle cx="47" cy="62" r="3.4" fill="#312e81" className="anim-blink" />
      <circle cx="65" cy="62" r="3.4" fill="#312e81" className="anim-blink" />
      <path d="M50 76 Q56 80 62 76" stroke="#312e81" strokeWidth="2.8" fill="none" strokeLinecap="round" />
      <circle cx="42" cy="72" r="4" fill="#c4b5fd" />
      <circle cx="70" cy="72" r="4" fill="#c4b5fd" />
      <g className="anim-floaty">
        <circle cx="96" cy="26" r="12" fill="#fbbf24" />
        <text x="96" y="32" textAnchor="middle" fontSize="15" fontWeight="bold" fill="#78350f">?</text>
      </g>
    </svg>
  );
}

export function ArtInfo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <path d="M60 14 a26 26 0 0 1 14 47 v8 h-28 v-8 a26 26 0 0 1 14 -47z" fill="#38bdf8" />
      <rect x="46" y="74" width="28" height="9" rx="4" fill="#0284c7" />
      <rect x="50" y="88" width="20" height="7" rx="3.5" fill="#0369a1" />
      <circle cx="60" cy="40" r="3.6" fill="#0c4a6e" />
      <path d="M60 50 v14" stroke="#0c4a6e" strokeWidth="5" strokeLinecap="round" />
      <line x1="26" y1="44" x2="36" y2="44" stroke="#7dd3fc" strokeWidth="4" strokeLinecap="round" className="anim-floaty" />
      <line x1="84" y1="44" x2="94" y2="44" stroke="#7dd3fc" strokeWidth="4" strokeLinecap="round" className="anim-floaty stagger-3" />
    </svg>
  );
}

export function ArtParty({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <rect x="18" y="12" width="7" height="7" rx="2" fill="#fbbf24" className="anim-confetti" />
      <rect x="94" y="18" width="7" height="7" rx="3.5" fill="#34d399" className="anim-confetti stagger-2" />
      <rect x="34" y="4" width="6" height="6" rx="3" fill="#fb7185" className="anim-confetti stagger-4" />
      <rect x="80" y="6" width="6" height="6" rx="1.5" fill="#38bdf8" className="anim-confetti stagger-3" />
      <path d="M38 40 h44 v14 a22 16 0 0 1 -44 0 z" fill="#fbbf24" />
      <path d="M38 44 h-8 a10 10 0 0 0 10 12 M82 44 h8 a10 10 0 0 1 -10 12" stroke="#fbbf24" strokeWidth="6" fill="none" strokeLinecap="round" />
      <rect x="52" y="68" width="16" height="10" fill="#d97706" />
      <rect x="42" y="78" width="36" height="9" rx="4" fill="#92400e" />
      <circle cx="60" cy="52" r="4" fill="#fff7ed" opacity="0.85" />
      <text x="60" y="55" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#92400e">1</text>
    </svg>
  );
}

export function ArtMaintenance({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <rect x="36" y="46" width="48" height="40" rx="10" fill="#64748b" />
      <rect x="44" y="56" width="32" height="16" rx="5" fill="#e2e8f0" />
      <circle cx="52" cy="64" r="2.8" fill="#334155" className="anim-blink" />
      <circle cx="68" cy="64" r="2.8" fill="#334155" className="anim-blink" />
      <path d="M50 76 h20" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
      <line x1="60" y1="36" x2="60" y2="46" stroke="#475569" strokeWidth="4" />
      <circle cx="60" cy="32" r="6" fill="#475569" />
      <path d="M26 62 q-8 8 0 16 M94 62 q8 8 0 16" stroke="#94a3b8" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <g className="anim-spin-slow" style={{ transformOrigin: "100px 84px" }}>
        <circle cx="100" cy="84" r="9" fill="none" stroke="#f59e0b" strokeWidth="4" strokeDasharray="6 5" />
      </g>
      <g className="anim-spin-slow" style={{ transformOrigin: "22px 88px" }}>
        <circle cx="22" cy="88" r="7" fill="none" stroke="#38bdf8" strokeWidth="4" strokeDasharray="5 4" />
      </g>
      <g className="anim-wiggle">
        <path d="M84 30 l8 8 M92 30 l-8 8" stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" />
        <circle cx="88" cy="29" r="7" fill="#f59e0b" />
      </g>
    </svg>
  );
}

export function ArtEmpty({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <path d="M28 62 h64 l-6 36 a6 6 0 0 1 -6 5 h-40 a6 6 0 0 1 -6 -5 z" fill="#fcd34d" />
      <path d="M28 62 h64 l-2 12 h-60 z" fill="#fbbf24" />
      <path d="M28 62 l-8 -14 44 -10 36 10 -8 14" fill="#fde68a" />
      <path d="M20 48 l44 -10 8 12 -44 10 z" fill="#fef3c7" />
      <path d="M64 50 l36 -12 8 12 -36 12 z" fill="#fde68a" />
      <path d="M50 76 q6 6 12 0" stroke="#b45309" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="44" cy="70" r="2.8" fill="#b45309" />
      <circle cx="70" cy="70" r="2.8" fill="#b45309" />
      <path d="M96 30 l2.4 5 5 2.4 -5 2.4 -2.4 5 -2.4 -5 -5 -2.4 5 -2.4z" fill="#fbbf24" className="anim-floaty" />
      <path d="M18 36 l1.8 3.6 3.6 1.8 -3.6 1.8 -1.8 3.6 -1.8 -3.6 -3.6 -1.8 3.6 -1.8z" fill="#38bdf8" className="anim-floaty stagger-3" />
    </svg>
  );
}

export function ArtDenied({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <rect x="34" y="52" width="52" height="40" rx="10" fill="#94a3b8" />
      <path d="M44 52 v-8 a16 16 0 0 1 32 0 v8" fill="none" stroke="#64748b" strokeWidth="7" strokeLinecap="round" />
      <circle cx="60" cy="70" r="8" fill="#334155" />
      <path d="M60 74 v8" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
      <circle cx="22" cy="30" r="3.4" fill="#cbd5e1" className="anim-floaty" />
      <circle cx="100" cy="26" r="2.8" fill="#cbd5e1" className="anim-floaty stagger-3" />
    </svg>
  );
}

export function ArtSetup({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <circle cx="60" cy="64" r="32" fill="#34d399" />
      <circle cx="50" cy="60" r="3.4" fill="#065f46" className="anim-blink" />
      <circle cx="68" cy="60" r="3.4" fill="#065f46" className="anim-blink" />
      <path d="M52 74 Q60 80 68 74" stroke="#065f46" strokeWidth="2.8" fill="none" strokeLinecap="round" />
      <g className="anim-wiggle">
        <path d="M88 22 l14 14" stroke="#f59e0b" strokeWidth="7" strokeLinecap="round" />
        <circle cx="90" cy="20" r="8" fill="#f59e0b" />
        <circle cx="90" cy="20" r="3.4" fill="#fffbeb" />
      </g>
      <path d="M22 34 l1.8 3.6 3.6 1.8 -3.6 1.8 -1.8 3.6 -1.8 -3.6 -3.6 -1.8 3.6 -1.8z" fill="#a5f3fc" className="anim-floaty stagger-2" />
    </svg>
  );
}

export function ArtUnconfigured({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <rect x="30" y="40" width="60" height="44" rx="10" fill="#fbbf24" />
      <rect x="42" y="30" width="36" height="16" rx="6" fill="#fde68a" />
      <path d="M42 58 h36 M42 68 h24" stroke="#92400e" strokeWidth="5" strokeLinecap="round" />
      <g className="anim-wiggle">
        <circle cx="96" cy="30" r="10" fill="#fb7185" />
        <text x="96" y="35" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#fff">!</text>
      </g>
    </svg>
  );
}

export type FunArt =
  | "success"
  | "error"
  | "wait"
  | "reject"
  | "confirm"
  | "info"
  | "party"
  | "maintenance"
  | "empty"
  | "denied"
  | "setup"
  | "unconfigured";

export function FunArtSvg({ art, className = "" }: { art: FunArt; className?: string }) {
  switch (art) {
    case "success":
      return <ArtSuccess className={className} />;
    case "error":
      return <ArtError className={className} />;
    case "wait":
      return <ArtWait className={className} />;
    case "reject":
      return <ArtReject className={className} />;
    case "confirm":
      return <ArtConfirm className={className} />;
    case "info":
      return <ArtInfo className={className} />;
    case "party":
      return <ArtParty className={className} />;
    case "maintenance":
      return <ArtMaintenance className={className} />;
    case "empty":
      return <ArtEmpty className={className} />;
    case "denied":
      return <ArtDenied className={className} />;
    case "setup":
      return <ArtSetup className={className} />;
    case "unconfigured":
      return <ArtUnconfigured className={className} />;
  }
}
