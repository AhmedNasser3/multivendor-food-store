import { useState, type InputHTMLAttributes } from "react";
import { useSettings } from "../../context/SettingsContext";
import Field from "./Field";

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
    label: string;
    error?: string;
    hint?: string;
    /** إظهار خانة "إظهار كلمة المرور" */
    toggle?: boolean;
}

export default function PasswordField({ toggle = false, ...props }: Props) {
    const { t } = useSettings();
    const [show, setShow] = useState(false);

    return (
        <>
            <Field {...props} type={show ? "text" : "password"} dir="ltr" placeholder="••••••••" />
            {toggle && (
                <label
                    style={{
                        display: "flex",
                        gap: 6,
                        alignItems: "center",
                        fontSize: 13,
                        marginTop: 8,
                    }}
                >
                    <input
                        type="checkbox"
                        checked={show}
                        onChange={(e) => setShow(e.target.checked)}
                    />
                    {t("showPassword")}
                </label>
            )}
        </>
    );
}
