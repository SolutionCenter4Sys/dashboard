export function WaveDecoration() {
    return (
        <div className="absolute top-0 left-0 w-full h-32 overflow-hidden pointer-events-none z-0">
            <svg
                className="absolute top-0 -left-[10%] w-[120%] h-full animate-wave transform-gpu"
                viewBox="0 0 1440 140"
                preserveAspectRatio="xMidYMid slice"
                shapeRendering="geometricPrecision"
                aria-hidden="true"
            >
                <defs>
                    <linearGradient id="qa-wave-1" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#FF8A2A" />
                        <stop offset="52%" stopColor="#FF4FA3" />
                        <stop offset="100%" stopColor="#F069C8" />
                    </linearGradient>
                    <linearGradient id="qa-wave-2" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#FFA24A" />
                        <stop offset="52%" stopColor="#FF6AB1" />
                        <stop offset="100%" stopColor="#F48ED0" />
                    </linearGradient>
                </defs>

                <path
                    d="M0,0 L0,72 Q240,112 470,82 T920,94 T1440,76 L1440,0 Z"
                    fill="url(#qa-wave-2)"
                    className="opacity-45"
                />
                <path
                    d="M0,0 L0,54 Q210,92 410,62 T840,78 T1440,58 L1440,0 Z"
                    fill="url(#qa-wave-1)"
                    className="opacity-72"
                />
            </svg>

            <svg
                className="absolute top-0 -left-[10%] w-[120%] h-full animate-wave-slow transform-gpu"
                viewBox="0 0 1440 140"
                preserveAspectRatio="xMidYMid slice"
                shapeRendering="geometricPrecision"
                aria-hidden="true"
            >
                <defs>
                    <linearGradient id="qa-wave-4" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#FFB368" />
                        <stop offset="60%" stopColor="#FF89BF" />
                        <stop offset="100%" stopColor="#F7A3D9" />
                    </linearGradient>
                </defs>
                <path
                    d="M0,0 L0,34 Q280,70 560,48 T1120,58 T1440,42 L1440,0 Z"
                    fill="url(#qa-wave-4)"
                    className="opacity-34"
                />
            </svg>
        </div>
    );
}
