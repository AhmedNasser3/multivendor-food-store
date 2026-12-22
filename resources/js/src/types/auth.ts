export type Portal = "customer" | "store" | "admin";

export interface StoreMembership {
    id: number;
    name: string;
    slug: string;
    status: "pending" | "active" | "suspended" | "closed";
    role: string;
    role_name: string;
    permissions: string[];
}

export interface AuthUser {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    locale: string;
    is_admin: boolean;
    is_super_admin: boolean;
    platform_roles: string[];
    platform_permissions: string[];
    stores: StoreMembership[];
}

export interface StoreSummary {
    id: number;
    name: string;
    slug: string;
    status: StoreMembership["status"];
    store_type?: { id: number; name: string; name_en: string | null } | null;
    city: string | null;
    area: string | null;
    address_line: string | null;
    phone: string | null;
    email: string | null;
    supports_pickup: boolean;
    supports_delivery: boolean;
    supports_dine_in: boolean;
    is_accepting_orders: boolean;
    suspension_reason: string | null;
    approved_at: string | null;
    created_at: string | null;
    owner?: { id: number; name: string; email: string | null; phone: string | null };
}

export interface StoreWorkspace {
    store: StoreSummary;
    my_role: string;
    permissions: string[];
}

export interface Paginated<T> {
    data: T[];
    meta: { current_page: number; last_page: number; total: number };
}

/* ---------- Payloads ---------- */
export interface CustomerRegisterPayload {
    name: string;
    phone: string;
    email: string;
    password: string;
    confirm: string;
    terms: boolean;
}

export interface StoreRegisterPayload {
    owner_name: string;
    phone: string;
    email: string;
    password: string;
    confirm: string;
    store_name: string;
    store_type_id: number | null;
    store_phone: string;
    city: string;
    area: string;
    address_line: string;
    supports_delivery: boolean;
    terms: boolean;
}

export interface AdminRegisterPayload {
    name: string;
    email: string;
    phone: string;
    password: string;
    confirm: string;
    registration_key: string;
}
