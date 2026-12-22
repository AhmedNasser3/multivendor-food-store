import { useId, type InputHTMLAttributes } from "react";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    error?: string;
    hint?: string;
}

const lbl = {
    display: "block",
    fontSize: 13,
    color: "var(--mu)",
    marginTop: 10,
} as const;

/** حقل نصي بنفس شكل الفورمات الحالية (label + input.f) مع رسالة خطأ تحته */
export default function Field({ label, error, hint, ...input }: Props) {
    const uid = useId();
    const msgId = `${uid}-msg`;

    return (
        <>
            <label style={lbl}>
                {label}
                <input
                    className="f"
                    aria-invalid={!!error}
                    aria-describedby={error || hint ? msgId : undefined}
                    {...input}
                />
            </label>
            {(error || hint) && (
                <p
                    id={msgId}
                    role={error ? "alert" : undefined}
                    style={{
                        margin: "4px 0 0",
                        fontSize: 12.5,
                        color: error ? "#D62A18" : "var(--mu)",
                    }}
                >
                    {error || hint}
                </p>
            )}
        </>
    );
}
