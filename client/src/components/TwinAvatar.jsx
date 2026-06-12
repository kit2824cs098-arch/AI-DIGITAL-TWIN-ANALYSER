import { useMemo } from 'react';

/**
 * TwinAvatar — A dynamic SVG avatar that reflects the user's Digital Twin state.
 *
 * States:
 *  - ascended : streak >= 7 AND points >= 200
 *  - normal   : default healthy state
 *  - tired    : streak <= 1 OR avg actual < avg planned
 *  - glitchy  : points === 0 OR no activity logged at all
 *
 * Persona:
 *  - "Ruthless Analyst" → monochrome / red accents / sharp geometry
 *  - "Supportive Mentor" → warm amber-green / rounded
 */
export default function TwinAvatar({ userProfile, activities = [], size = 56 }) {
  const state = useMemo(() => {
    const streak = userProfile?.currentStreak ?? 0;
    const points = userProfile?.points ?? 0;

    if (streak >= 7 && points >= 200) return 'ascended';
    if (points === 0 && activities.length === 0) return 'glitchy';

    if (activities.length >= 2) {
      const recent = activities.slice(-5);
      const avgActual = recent.reduce((s, a) => s + (a.actualHours || 0), 0) / recent.length;
      const avgPlanned = recent.reduce((s, a) => s + (a.plannedHours || 1), 0) / recent.length;
      if (streak <= 1 || avgActual < avgPlanned * 0.6) return 'tired';
    } else if (streak <= 1) {
      return 'tired';
    }

    return 'normal';
  }, [userProfile, activities]);

  const isRuthless = userProfile?.aiPersona === 'Ruthless Analyst';

  // ── Palette ────────────────────────────────────────────────────────────────
  const palettes = {
    ascended: {
      body: isRuthless ? '#e2e8f0' : '#a7f3d0',
      core: isRuthless ? '#ef4444' : '#00ff9d',
      ring: isRuthless ? '#f87171' : '#34d399',
      glow: isRuthless ? 'rgba(239,68,68,0.4)' : 'rgba(0,255,157,0.35)',
      eye: isRuthless ? '#ff0000' : '#00ff9d',
      helmet: isRuthless ? '#1e293b' : '#0d1f1a',
    },
    normal: {
      body: isRuthless ? '#94a3b8' : '#7dd3fc',
      core: isRuthless ? '#ef4444' : '#00b8ff',
      ring: isRuthless ? '#dc2626' : '#0ea5e9',
      glow: 'rgba(0,184,255,0.2)',
      eye: isRuthless ? '#f87171' : '#bae6fd',
      helmet: isRuthless ? '#0f172a' : '#0c1a2e',
    },
    tired: {
      body: '#6b7280',
      core: '#4b5563',
      ring: '#374151',
      glow: 'rgba(107,114,128,0.15)',
      eye: '#9ca3af',
      helmet: '#111827',
    },
    glitchy: {
      body: '#7c3aed',
      core: '#8b5cf6',
      ring: '#a78bfa',
      glow: 'rgba(139,92,246,0.3)',
      eye: '#c4b5fd',
      helmet: '#1a0533',
    },
  };

  const p = palettes[state];
  const s = size;
  const cx = s / 2;

  // ── Glitch animation for glitchy state ─────────────────────────────────
  const glitchStyle = state === 'glitchy' ? {
    animation: 'glitch 1.2s infinite',
  } : {};

  const ascendedStyle = state === 'ascended' ? {
    animation: 'pulse-glow 2s ease-in-out infinite',
  } : {};

  return (
    <>
      <style>{`
        @keyframes glitch {
          0%   { transform: translate(0); filter: hue-rotate(0deg); }
          20%  { transform: translate(-2px, 1px); filter: hue-rotate(90deg); }
          40%  { transform: translate(2px, -1px); filter: hue-rotate(180deg); }
          60%  { transform: translate(-1px, 2px); filter: hue-rotate(270deg); }
          80%  { transform: translate(1px, -2px); filter: hue-rotate(360deg); }
          100% { transform: translate(0); filter: hue-rotate(0deg); }
        }
        @keyframes pulse-glow {
          0%, 100% { filter: drop-shadow(0 0 ${s * 0.12}px ${p.glow}); }
          50%       { filter: drop-shadow(0 0 ${s * 0.22}px ${p.glow}); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50%       { transform: translateY(-2px); }
        }
      `}</style>

      <svg
        width={s}
        height={s}
        viewBox={`0 0 ${s} ${s}`}
        xmlns="http://www.w3.org/2000/svg"
        style={{
          flexShrink: 0,
          borderRadius: isRuthless ? '4px' : '50%',
          transition: 'filter 0.8s ease',
          animation: state === 'ascended' ? 'float 3s ease-in-out infinite' : undefined,
          ...glitchStyle,
          ...ascendedStyle,
        }}
      >
        <defs>
          <radialGradient id={`bg-${state}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={p.glow} />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
          <radialGradient id={`body-grad-${state}`} cx="40%" cy="35%" r="60%">
            <stop offset="0%" stopColor={p.body} stopOpacity="0.9" />
            <stop offset="100%" stopColor={p.helmet} />
          </radialGradient>
        </defs>

        {/* Ambient glow background */}
        <circle cx={cx} cy={cx} r={cx} fill={`url(#bg-${state})`} />

        {/* Outer ring (ascended only) */}
        {state === 'ascended' && (
          <circle cx={cx} cy={cx} r={cx - 2} fill="none" stroke={p.ring} strokeWidth="1.5" strokeDasharray="4 3" opacity="0.7" />
        )}

        {/* Helmet / head shell */}
        <ellipse
          cx={cx} cy={s * 0.38}
          rx={s * 0.26} ry={s * 0.28}
          fill={`url(#body-grad-${state})`}
          stroke={p.core} strokeWidth="1"
          opacity={state === 'tired' ? 0.7 : 1}
        />

        {/* Visor */}
        <ellipse
          cx={cx} cy={s * 0.36}
          rx={s * 0.17} ry={s * 0.1}
          fill={p.helmet}
          opacity="0.9"
        />

        {/* Eyes */}
        {state === 'tired' ? (
          // Half-closed tired eyes
          <>
            <ellipse cx={cx - s * 0.07} cy={s * 0.35} rx={s * 0.045} ry={s * 0.025} fill={p.eye} opacity="0.5" />
            <ellipse cx={cx + s * 0.07} cy={s * 0.35} rx={s * 0.045} ry={s * 0.025} fill={p.eye} opacity="0.5" />
          </>
        ) : state === 'glitchy' ? (
          // Glitchy broken-X eyes
          <>
            <text x={cx - s * 0.1} y={s * 0.375} fontSize={s * 0.12} fill={p.eye} fontWeight="bold">✕</text>
            <text x={cx + s * 0.03} y={s * 0.375} fontSize={s * 0.12} fill={p.eye} fontWeight="bold">✕</text>
          </>
        ) : (
          // Normal / ascended bright eyes
          <>
            <circle cx={cx - s * 0.07} cy={s * 0.355} r={s * 0.04} fill={p.eye} />
            <circle cx={cx + s * 0.07} cy={s * 0.355} r={s * 0.04} fill={p.eye} />
            {state === 'ascended' && (
              <>
                <circle cx={cx - s * 0.07} cy={s * 0.355} r={s * 0.02} fill="white" opacity="0.8" />
                <circle cx={cx + s * 0.07} cy={s * 0.355} r={s * 0.02} fill="white" opacity="0.8" />
              </>
            )}
          </>
        )}

        {/* Body / chest plate */}
        <rect
          x={cx - s * 0.2} y={s * 0.6}
          width={s * 0.4} height={s * 0.25}
          rx={isRuthless ? 2 : s * 0.06}
          fill={`url(#body-grad-${state})`}
          stroke={p.core} strokeWidth="0.8"
          opacity={state === 'tired' ? 0.6 : 0.9}
        />

        {/* Core reactor dot */}
        <circle cx={cx} cy={s * 0.69} r={s * 0.055} fill={p.core} opacity={state === 'tired' ? 0.4 : 0.9} />
        {state === 'ascended' && (
          <circle cx={cx} cy={s * 0.69} r={s * 0.08} fill={p.core} opacity="0.25" />
        )}

        {/* Crown for ascended */}
        {state === 'ascended' && (
          <g transform={`translate(${cx - s * 0.14}, ${s * 0.075})`}>
            <polygon points={`0,${s*0.06} ${s*0.06},0 ${s*0.12},${s*0.06} ${s*0.18},0 ${s*0.24},${s*0.06} ${s*0.24},${s*0.1} 0,${s*0.1}`} fill={p.ring} opacity="0.9" />
          </g>
        )}

        {/* Tired droop indicators */}
        {state === 'tired' && (
          <>
            <line x1={cx - s * 0.1} y1={s * 0.32} x2={cx - s * 0.16} y2={s * 0.28} stroke={p.eye} strokeWidth="1" opacity="0.5" />
            <line x1={cx + s * 0.1} y1={s * 0.32} x2={cx + s * 0.16} y2={s * 0.28} stroke={p.eye} strokeWidth="1" opacity="0.5" />
          </>
        )}
      </svg>
    </>
  );
}
