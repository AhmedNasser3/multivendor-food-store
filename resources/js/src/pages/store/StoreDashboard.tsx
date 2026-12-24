import { useState } from "react";
import { useNavigate } from "react-router-dom";
import StoreHeader from "../../components/store/StoreHeader";
import StoreSidebar, {
    type StorePage,
} from "../../components/store/StoreSidebar";
import StoreOverview from "../../components/store/StoreOverview";
import StoreMenu from "../../components/store/StoreMenu";
import StoreOffers from "../../components/store/StoreOffers";
import StoreOperations from "../../components/store/StoreOperations";
import StoreProfileForm from "../../components/store/StoreProfileForm";
import StoreOrders from "../../components/store/StoreOrders";
import StoreCustomers from "../../components/store/StoreCustomers";
import { useAuth } from "../../context/AuthContext";
import { useStoreProfile } from "../../hooks/useStoreProfile";
import { AUTH_ROUTES } from "../../routes.auth";
import "../../components/store/StoreProfile.css";

const TITLES: Record<StorePage, string> = {
    overview: "الرئيسية",
    orders: "الطلبات",
    customers: "العملاء",
    profile: "بيانات المتجر",
    hours: "المواعيد وطرق الطلب",
    menu: "المنيو",
    offers: "العروض",
};

export default function StoreDashboard() {
    const s = useStoreProfile();
    const { logout } = useAuth();
    const navigate = useNavigate();
    const [page, setPage] = useState<StorePage>("overview");
    const [drawer, setDrawer] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    // العميل اللي بنعرض طلباته (لما تدوس "طلباته" من صفحة العملاء)
    const [customer, setCustomer] = useState<{
        id: number;
        name: string;
    } | null>(null);

    const go = (next: StorePage) => {
        setCustomer(null);
        setPage(next);
        setDrawer(false);
    };

    const signOut = async () => {
        try {
            await logout("store");
            navigate(AUTH_ROUTES.storeLogin, { replace: true });
        } catch {
            /* AuthContext بيسجل الخطأ، والمستخدم بيفضل داخل */
        }
    };

    return (
        <div className={`app ${drawer ? "dr" : ""} ${collapsed ? "col" : ""}`}>
            <StoreSidebar
                name={s.profile?.name ?? "متجري"}
                logo={s.profile?.logo_url ?? null}
                page={page}
                onNavigate={go}
            />
            <div className="ov" onClick={() => setDrawer(false)} />
            <div className="mw">
                <StoreHeader
                    title={TITLES[page]}
                    onDrawer={() => setDrawer(true)}
                    onCollapse={() => setCollapsed((c) => !c)}
                    onLogout={signOut}
                />
                <main className="pg">
                    {page === "overview" && <StoreOverview onNavigate={go} />}
                    {page === "orders" && (
                        <StoreOrders
                            customer={customer}
                            onClearCustomer={() => setCustomer(null)}
                        />
                    )}
                    {page === "customers" && (
                        <StoreCustomers
                            onOrders={(c) => {
                                setCustomer({ id: c.id, name: c.name });
                                setPage("orders");
                            }}
                        />
                    )}
                    <div className="sp-page" hidden={page !== "menu"}>
                        <StoreMenu />
                    </div>
                    {/* بيتحمل كل مرة تفتحه عشان يشوف آخر تعديلات المنيو */}
                    {page === "offers" && (
                        <div className="sp-page">
                            <StoreOffers />
                        </div>
                    )}
                    <div className="sp-page" hidden={page !== "hours"}>
                        <StoreOperations />
                    </div>
                    <div className="sp-page" hidden={page !== "profile"}>
                        {s.status === "loading" && (
                            <p className="hint">جاري التحميل…</p>
                        )}
                        {s.status === "error" && (
                            <div className="card">
                                <p>تعذر تحميل بيانات المتجر.</p>
                                <button type="button" className="btn" onClick={s.reload}>
                                    إعادة المحاولة
                                </button>
                            </div>
                        )}
                        {s.status === "ready" && s.profile && (
                            <>
                                {s.profile.status === "pending" && (
                                    <p className="card">
                                        متجرك قيد مراجعة الإدارة. كمّل بياناتك
                                        لحد الموافقة.
                                    </p>
                                )}
                                {s.profile.status === "suspended" && (
                                    <p className="card">المتجر موقوف حاليًا.</p>
                                )}
                                <StoreProfileForm s={s} />
                            </>
                        )}
                    </div>
                </main>
            </div>
            {s.message && (
                <div className="toast" role="status">
                    {s.message}
                </div>
            )}
        </div>
    );
}
