import SafraApp from "../pages/SafraApp";
import "./site-header.css";

/** هيدر الرئيسية نفسه (من legacy) من غير محتوى الصفحة */
export default function SiteHeader() {
    return (
        <div className="only-header">
            <SafraApp />
        </div>
    );
}
