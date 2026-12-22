interface Props {
    phase: "in" | "out";
    message: string;
}

/**
 * شاشة الريلود اللي بتظهر لما تبدّل الوضع (ليلي/نهاري) أو اللغة.
 * بتغطي الصفحة بدايرة متوسعة، التغيير بيحصل من تحتها، وبعدين بتتقفل لتكشف الصفحة الجديدة.
 */
export default function Reloader({ phase, message }: Props) {
    return (
        <div className={`rld ${phase}`} role="status" aria-live="polite">
            <div className="rld-card">
                <div className="rld-plate">
                    <span className="rld-ring" />
                    <i className="rld-logo">
                        <b className="rld-steam s1" />
                        <b className="rld-steam s2" />
                        <b className="rld-steam s3" />
                        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M3 2v7a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6a2 2 0 0 0 2 2h3Zm0 0v7" />
                        </svg>
                    </i>
                </div>
                <p className="rld-msg">{message}</p>
                <div className="rld-bar">
                    <i />
                </div>
            </div>
        </div>
    );
}
