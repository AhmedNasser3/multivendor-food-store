import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import "./ui.css";

/** نفس شريط التصميم القديم: جانبي على الكمبيوتر، ومن تحت (3/4 الشاشة) على الموبايل */
export default function Drawer({
    label,
    onClose,
    children,
}: {
    label: string;
    onClose: () => void;
    children: ReactNode;
}) {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    return createPortal(
        <div
            id="ov"
            className="on"
            onClick={(e) => {
                // عشان سكريبت الرئيسية القديم ما يلقطش الضغطات دي
                e.stopPropagation();
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div id="sh" role="dialog" aria-modal="true" aria-label={label}>
                {children}
            </div>
        </div>,
        document.body,
    );
}
