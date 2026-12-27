import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useSettings } from "../../context/SettingsContext";

export const ICONS = {
    phone: "M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM11 18h2",
    user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0",
    lock: "M6 11h12v10H6ZM8 11V7a4 4 0 0 1 8 0v4",
    eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
    eyeOff: "M3 3l18 18M10 5.2A10 10 0 0 1 12 5c6 0 10 7 10 7a18 18 0 0 1-3 3.6M6.5 6.8C3.8 8.700 2 12 2 12s4 7 10 7a10 10 0 0 0 4-.8",
    close: "M6 6l12 12M18 6L6 18",
    alert: "M12 8v5M12 16h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z",
};

export const Ico = ({ d }: { d: string }) => (
    <svg className="au-ico" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
);

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; icon: string; error?: string; end?: ReactNode };

export function AuthField({ label, icon, error, end, dir, ...input }: FieldProps) {
    const id = useId();
    return (
        <div className="au-field">
            <label htmlFor={id}>{label}</label>
            <div className={`au-box ${error ? "bad" : ""}`} dir={dir}>
                <Ico d={icon} />
                <input id={id} aria-invalid={!!error} {...input} />
                {end}
            </div>
            {error && <small role="alert">{error}</small>}
        </div>
    );
}

export function AuthPassword(props: Omit<FieldProps, "icon" | "end" | "type">) {
    const { t } = useSettings();
    const [show, setShow] = useState(false);
    return (
        <AuthField {...props} dir="ltr" icon={ICONS.lock} type={show ? "text" : "password"}
            end={
                <button type="button" className="au-eye" onClick={() => setShow(!show)} aria-label={t("showPassword")} aria-pressed={show}>
                    <Ico d={show ? ICONS.eyeOff : ICONS.eye} />
                </button>
            }
        />
    );
}

export function RememberRow({ label, checked, onChange, forgotTo, forgot }: { label: string; checked: boolean; onChange: (v: boolean) => void; forgotTo: string; forgot: string }) {
    return (
        <div className="au-row">
            <label className="au-check">
                <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
                <span />
                {label}
            </label>
            <Link className="au-link" to={forgotTo}>{forgot}</Link>
        </div>
    );
}
