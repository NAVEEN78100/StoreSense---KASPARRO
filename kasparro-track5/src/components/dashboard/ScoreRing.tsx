'use client'
export default function ScoreRing({ score }: { score: number }) {
  const radius = 36
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference
  const color = score < 40 ? '#ef4444' : score < 65 ? '#f59e0b' : '#00ff87'

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-4 flex items-center gap-4">
      <svg width="88" height="88" viewBox="0 0 88 88">
        <circle cx="44" cy="44" r={radius} fill="none" stroke="#1f1f1f" strokeWidth="8" />
        <circle
          cx="44" cy="44" r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 44 44)"
          style={{ transition: 'stroke-dashoffset 1s ease' }}
        />
        <text
          x="44" y="49"
          textAnchor="middle"
          fill="white"
          fontSize="18"
          fontWeight="bold"
          fontFamily="monospace"
        >
          {score}
        </text>
      </svg>
      <div>
        <div className="text-xs text-neutral-500 font-mono uppercase tracking-wider">Eligibility</div>
        <div className="text-xs text-neutral-500 font-mono uppercase tracking-wider">Score</div>
      </div>
    </div>
  )
}
