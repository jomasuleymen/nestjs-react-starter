export function LoginArtwork() {
  return (
    <div
      aria-hidden="true"
      className="relative m-4 ml-0 hidden overflow-hidden rounded-3xl bg-indigo-700 lg:block"
    >
      <svg
        className="absolute inset-0 size-full"
        viewBox="0 0 640 840"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <linearGradient id="sky" x2=".45" y2="1">
            <stop stopColor="#a7caff" />
            <stop offset=".45" stopColor="#666af7" />
            <stop offset="1" stopColor="#251ca2" />
          </linearGradient>
          <linearGradient id="glass" x2=".95" y2=".45">
            <stop stopColor="#94f3ff" stopOpacity=".9" />
            <stop offset=".32" stopColor="#a3aaff" stopOpacity=".55" />
            <stop offset=".72" stopColor="#5149ea" stopOpacity=".4" />
            <stop offset="1" stopColor="#dabaff" stopOpacity=".9" />
          </linearGradient>
          <linearGradient id="edge">
            <stop stopColor="#cffbff" />
            <stop offset=".42" stopColor="#6ea1ff" />
            <stop offset=".5" stopColor="#fff" />
            <stop offset=".62" stopColor="#adaeff" />
            <stop offset="1" stopColor="#f3ddff" />
          </linearGradient>
          <path
            id="plate"
            d="M102 408 299 302Q320 291 341 302L538 408Q560 420 538 432L341 538Q320 549 299 538L102 432Q80 420 102 408Z"
          />
          <pattern id="grid" width="160" height="86" patternUnits="userSpaceOnUse">
            <path d="m0 0 160 86m0-86L0 86" stroke="white" strokeOpacity=".16" />
          </pattern>
        </defs>
        <path fill="url(#sky)" d="M0 0h640v840H0z" />
        <path fill="url(#grid)" d="M0 0h640v840H0z" />
        <g stroke="url(#edge)" strokeLinejoin="round">
          {[120, 0, -120].map((offset) => (
            <g key={offset} transform={`translate(0 ${offset})`}>
              <use href="#plate" y="20" fill="#2a2cc5" fillOpacity=".65" />
              {[16, 12, 8, 4].map((y) => (
                <use key={y} href="#plate" y={y} strokeOpacity=".55" />
              ))}
              <use href="#plate" fill="url(#glass)" strokeWidth="2" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
