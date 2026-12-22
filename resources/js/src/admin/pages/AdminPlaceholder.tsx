import { useAdminLang } from "../../i18n/AdminLang";

/** صفحة مؤقتة لحد ما نبني الصفحة الفعلية. */
export default function AdminPlaceholder({
    title,
    subtitle,
}: {
    title: string;
    subtitle?: string;
}) {
    const { t } = useAdminLang();
    return (
        <>
            <div className="ph">
                <h1>{t(title)}</h1>
                {subtitle && <p>{t(subtitle)}</p>}
            </div>
            <div className="empty">{t("الصفحة دي لسه تحت الإنشاء")}</div>
        </>
    );
}
