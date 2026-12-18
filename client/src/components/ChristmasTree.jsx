export default function ChristmasTree({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 140 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Tree Shadow */}
      <ellipse cx="70" cy="170" rx="44" ry="7" fill="rgba(20, 40, 29, 0.14)" />

      {/* Trunk */}
      <rect x="59" y="142" width="22" height="26" rx="4" fill="#7c4a2d" />

      {/* Bottom Tier */}
      <path d="M70 68L18 146H122L70 68Z" fill="#14532d" />
      <path d="M70 68L22 146H70V68Z" fill="#166534" />

      {/* Middle Tier */}
      <path d="M70 42L27 110H113L70 42Z" fill="#15803d" />
      <path d="M70 42L31 110H70V42Z" fill="#16a34a" />

      {/* Top Tier */}
      <path d="M70 18L38 74H102L70 18Z" fill="#16a34a" />
      <path d="M70 18L42 74H70V18Z" fill="#22c55e" />

      {/* Garland Ribbons */}
      <path
        d="M44 65C56 73 84 73 96 65"
        stroke="#fef08a"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="4 4"
      />
      <path
        d="M33 101C50 112 90 112 107 101"
        stroke="#fef08a"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeDasharray="4 4"
      />
      <path
        d="M24 136C46 148 94 148 116 136"
        stroke="#fef08a"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray="4 4"
      />

      {/* Ornaments */}
      <circle cx="62" cy="54" r="5" fill="#ef233c" />
      <circle cx="80" cy="60" r="4.5" fill="#ffffff" />
      <circle cx="52" cy="92" r="5.5" fill="#f59e0b" />
      <circle cx="72" cy="84" r="5" fill="#ef233c" />
      <circle cx="89" cy="96" r="5.5" fill="#ffffff" />
      <circle cx="42" cy="128" r="6" fill="#ef233c" />
      <circle cx="66" cy="122" r="5.5" fill="#ffffff" />
      <circle cx="86" cy="130" r="6" fill="#f59e0b" />
      <circle cx="102" cy="126" r="5" fill="#ef233c" />

      {/* Golden Star Topper */}
      <path
        d="M70 4L74.3 12.8L84 14.2L77 21L78.6 30.6L70 26L61.4 30.6L63 21L56 14.2L65.7 12.8L70 4Z"
        fill="#facc15"
        stroke="#ca8a04"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
