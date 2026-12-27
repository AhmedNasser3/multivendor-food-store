interface Props {
    phase: "in" | "out";
    message: string;
}

/** شاشة التحميل (المندوب على الموتوسيكل) وقت تبديل اللغة أو الوضع. الأنيميشن من customer.css */
export default function Reloader({ phase, message }: Props) {
    return (
        <div
            id="load"
            role="status"
            aria-live="polite"
            // بنلغي أنيميشن الـ fade الثابت (1.5 ثانية) ونمشي على phase
            style={{
                animation: "none",
                opacity: phase === "out" ? 0 : 1,
                transition: "opacity .35s",
            }}
        >
            <svg
                viewBox="0 0 240 150"
                fill="none"
                strokeLinecap="round"
                aria-hidden="true"
            >
                <path
                    className="wind"
                    d="M4 60h60M0 82h48M14 104h40"
                    stroke="#ffb627"
                    strokeWidth="5"
                />
                <g className="ride">
                    <path
                        className="steam"
                        d="M82 34q-8-8 0-16M100 34q-8-8 0-16"
                        stroke="#ff8a3d"
                        strokeWidth="4"
                    />
                    <rect
                        x="66"
                        y="42"
                        width="52"
                        height="44"
                        rx="9"
                        fill="#e2330f"
                    />
                    <path
                        d="M80 56v14q8 6 8-6M104 54v22"
                        stroke="#fff"
                        strokeWidth="3"
                    />
                    <path
                        d="M70 112q4-24 32-22h24l14 20h24l12-42"
                        stroke="#ff6a1a"
                        strokeWidth="13"
                    />
                    <path d="M178 68h16" stroke="#2a1a14" strokeWidth="7" />
                    <path
                        d="M132 46l24 24 24 2M134 50l-4 36 22 8v18"
                        stroke="#2a1a14"
                        strokeWidth="11"
                    />
                    <circle cx="134" cy="30" r="14" fill="#ffb627" />
                    <path d="M134 26h16" stroke="#2a1a14" strokeWidth="5" />
                </g>
                <g stroke="#2a1a14" strokeWidth="7">
                    <g className="wh">
                        <circle cx="86" cy="120" r="17" />
                        <path d="M86 106v28M72 120h28" strokeWidth="3" />
                    </g>
                    <g className="wh">
                        <circle cx="184" cy="120" r="17" />
                        <path d="M184 106v28M170 120h28" strokeWidth="3" />
                    </g>
                </g>
                <path
                    className="wind"
                    d="M20 142h200"
                    stroke="#8a8a8f66"
                    strokeWidth="3"
                />
            </svg>
            <b>سفرة</b>
            <p>{message}</p>
        </div>
    );
}
