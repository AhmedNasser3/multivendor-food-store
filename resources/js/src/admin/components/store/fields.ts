export type Row = Record<string, any>;
export type Opt = [string | number, string];
export type FieldType =
    | "text"
    | "area"
    | "number"
    | "money"
    | "amount"
    | "bool"
    | "select"
    | "multi"
    | "date"
    | "datetime"
    | "time"
    | "image"
    | "password";

export interface Field {
    name: string;
    label: string;
    type?: FieldType;
    options?: Opt[];
    from?: string; // اختيارات من مورد تاني في نفس المتجر
    def?: unknown;
    createOnly?: boolean;
}

export interface Resource {
    title: string;
    fields: Field[];
    columns: (r: Row) => [string, string]; // [السطر الأساسي، التفاصيل]
    child?: { key: string; fk: string; label: string };
    search?: boolean;
    noCreate?: boolean;
    readOnly?: boolean;
}

export const money = (v: unknown) => `${(Number(v ?? 0) / 100).toFixed(2)} ج.م`;

const on = (v: unknown) => (v ? "متاح" : "متوقف");
const join = (...v: unknown[]) =>
    v.filter((x) => x !== null && x !== undefined && x !== "").join("، ");
const f = (
    name: string,
    label: string,
    type: FieldType = "text",
    extra: Partial<Field> = {},
): Field => ({ name, label, type, ...extra });
const sel = (
    name: string,
    label: string,
    options: Opt[],
    def?: unknown,
): Field => ({
    name,
    label,
    type: "select",
    options,
    def: def ?? options[0]?.[0],
});
const flag = (name: string, label: string, def = true) =>
    f(name, label, "bool", { def });
const order = f("sort_order", "الترتيب", "number");

export const DAYS: Opt[] = [
    "الأحد",
    "الاثنين",
    "الثلاثاء",
    "الأربعاء",
    "الخميس",
    "الجمعة",
    "السبت",
].map((d, i) => [i, d]);

export const storeFields = (types: Opt[]): [string, Field[]][] => [
    [
        "البيانات الأساسية",
        [
            f("name", "اسم المتجر"),
            f("description", "الوصف", "area"),
            ...(types.length
                ? [
                      {
                          name: "store_type_id",
                          label: "النشاط",
                          type: "select" as const,
                          options: types,
                      },
                  ]
                : []),
            f("logo_path", "اللوجو", "image"),
            f("cover_path", "صورة الغلاف", "image"),
            f("owner_login", "نقل الملكية (جوال أو إيميل المالك الجديد)"),
        ],
    ],
    [
        "التواصل والعنوان",
        [
            f("phone", "الجوال"),
            f("phone2", "جوال تاني"),
            f("whatsapp", "واتساب"),
            f("email", "البريد"),
            f("city", "المدينة"),
            f("area", "المنطقة"),
            f("address_line", "العنوان"),
            f("latitude", "خط العرض", "number"),
            f("longitude", "خط الطول", "number"),
            f("facebook_url", "فيسبوك"),
            f("instagram_url", "إنستجرام"),
            f("tiktok_url", "تيك توك"),
            f("website_url", "الموقع"),
        ],
    ],
    [
        "الإعدادات التجارية",
        [
            flag("is_accepting_orders", "بيستقبل طلبات"),
            flag("supports_pickup", "استلام من المتجر"),
            flag("supports_delivery", "توصيل", false),
            flag("supports_dine_in", "أكل في المكان", false),
            f("commission_rate", "العمولة (%)", "number"),
            f("tax_rate", "الضريبة (%)", "number"),
            f("min_order_amount", "أقل طلب", "money"),
            f("delivery_fee", "رسوم التوصيل", "money"),
            f("delivery_radius_km", "نطاق التوصيل (كم)", "number"),
            f("avg_prep_minutes", "مدة التحضير (دقيقة)", "number"),
            f("currency", "العملة"),
            f("timezone", "المنطقة الزمنية"),
        ],
    ],
];

export const RESOURCES: Record<string, Resource> = {
    products: {
        title: "المنتجات",
        search: true,
        child: { key: "product_variants", fk: "product_id", label: "الأحجام" },
        columns: (r) => [r.name, join(money(r.base_price), on(r.is_available))],
        fields: [
            f("name", "الاسم"),
            {
                name: "category_id",
                label: "الصنف",
                type: "select",
                from: "categories",
            },
            f("base_price", "السعر", "money"),
            f("description", "الوصف", "area"),
            f("image_path", "الصورة", "image"),
            flag("is_available", "متاح"),
            flag("is_featured", "مميز", false),
            f("prep_minutes", "مدة التحضير", "number"),
            f("calories", "السعرات", "number"),
            order,
            f("option_group_ids", "مجموعات الإضافات", "multi", {
                from: "option_groups",
            }),
        ],
    },
    product_variants: {
        title: "الأحجام",
        columns: (r) => [
            r.name,
            join(money(r.price), on(r.is_available), r.is_default && "افتراضي"),
        ],
        fields: [
            f("name", "الحجم"),
            f("price", "السعر", "money"),
            f("sku", "SKU"),
            flag("is_default", "افتراضي", false),
            flag("is_available", "متاح"),
            order,
        ],
    },
    categories: {
        title: "الأصناف",
        search: true,
        columns: (r) => [r.name, on(r.is_active)],
        fields: [
            f("name", "الاسم"),
            f("description", "الوصف", "area"),
            f("image_path", "الصورة", "image"),
            flag("is_active", "ظاهر"),
            order,
        ],
    },
    option_groups: {
        title: "الإضافات",
        search: true,
        child: { key: "options", fk: "option_group_id", label: "الاختيارات" },
        columns: (r) => [
            r.name,
            join(
                `من ${r.min_select} إلى ${r.max_select}`,
                r.is_required && "إجباري",
            ),
        ],
        fields: [
            f("name", "اسم المجموعة"),
            f("min_select", "أقل اختيار", "number"),
            f("max_select", "أقصى اختيار", "number", { def: 1 }),
            flag("is_required", "إجباري", false),
            order,
        ],
    },
    options: {
        title: "الاختيارات",
        columns: (r) => [
            r.name,
            join(money(r.price_delta), on(r.is_available)),
        ],
        fields: [
            f("name", "الاسم"),
            f("price_delta", "فرق السعر", "money"),
            flag("is_available", "متاح"),
            order,
        ],
    },
    members: {
        title: "العمال",
        columns: (r) => [
            r.user_name,
            join(
                r.role_name,
                r.user_phone ?? r.user_email,
                r.status === "active" ? "نشط" : "موقوف",
            ),
        ],
        fields: [
            f("login", "الجوال أو الإيميل", "text", { createOnly: true }),
            f("name", "الاسم (لو حساب جديد)", "text", { createOnly: true }),
            f("password", "كلمة المرور (لو حساب جديد)", "password", {
                createOnly: true,
            }),
            { name: "role_id", label: "الدور", type: "select", from: "roles" },
            sel("status", "الحالة", [
                ["active", "نشط"],
                ["suspended", "موقوف"],
            ]),
        ],
    },
    invitations: {
        title: "الدعوات",
        columns: (r) => [
            r.email,
            join(
                r.accepted_at ? "مقبولة" : "في الانتظار",
                `تنتهي ${String(r.expires_at).slice(0, 10)}`,
            ),
        ],
        fields: [
            f("email", "البريد"),
            { name: "role_id", label: "الدور", type: "select", from: "roles" },
            f("expires_at", "تنتهي في", "datetime"),
        ],
    },
    hours: {
        title: "مواعيد العمل",
        columns: (r) => [
            DAYS[r.day_of_week][1],
            r.is_closed
                ? "إجازة"
                : `${String(r.opens_at ?? "").slice(0, 5)} - ${String(r.closes_at ?? "").slice(0, 5)}`,
        ],
        fields: [
            sel("day_of_week", "اليوم", DAYS),
            f("opens_at", "يفتح", "time"),
            f("closes_at", "يقفل", "time"),
            flag("is_closed", "إجازة", false),
        ],
    },
    tables: {
        title: "الترابيزات",
        columns: (r) => [
            r.label,
            join(`${r.seats} كراسي`, r.area, on(r.is_active)),
        ],
        fields: [
            f("label", "الرقم أو الاسم"),
            f("seats", "عدد الكراسي", "number", { def: 4 }),
            f("area", "المكان"),
            flag("is_active", "متاحة"),
        ],
    },
    offers: {
        title: "العروض",
        search: true,
        child: { key: "offer_items", fk: "offer_id", label: "أصناف العرض" },
        columns: (r) => [
            r.name,
            join(
                r.discount_type === "percent" ? `${r.value}%` : money(r.value),
                on(r.is_active),
            ),
        ],
        fields: [
            f("name", "الاسم"),
            f("description", "الوصف", "area"),
            f("image_path", "الصورة", "image"),
            sel("type", "النوع", [
                ["discount", "خصم على صنف"],
                ["bundle", "عرض مجمّع"],
            ]),
            sel("discount_type", "طريقة الخصم", [
                ["percent", "نسبة"],
                ["price", "سعر جديد"],
            ]),
            f("value", "القيمة", "amount"),
            f("starts_at", "يبدأ", "datetime"),
            f("ends_at", "ينتهي", "datetime"),
            flag("is_active", "مفعّل"),
        ],
    },
    offer_items: {
        title: "أصناف العرض",
        columns: (r) => [
            r.custom_name ?? r.product_name ?? "",
            `الكمية ${r.quantity}`,
        ],
        fields: [
            {
                name: "product_id",
                label: "المنتج",
                type: "select",
                from: "products",
            },
            {
                name: "product_variant_id",
                label: "الحجم",
                type: "select",
                from: "product_variants",
            },
            f("custom_name", "أو صنف مش في المنيو"),
            f("quantity", "الكمية", "number", { def: 1 }),
        ],
    },
    coupons: {
        title: "الكوبونات",
        search: true,
        columns: (r) => [
            r.code,
            join(
                r.name,
                r.discount_type === "percent"
                    ? `${r.discount_value}%`
                    : money(r.discount_value),
                `استُخدم ${r.used_count}`,
                on(r.is_active),
            ),
        ],
        fields: [
            f("code", "الكود"),
            f("name", "الاسم"),
            sel("discount_type", "نوع الخصم", [
                ["percent", "نسبة"],
                ["fixed", "مبلغ"],
            ]),
            f("discount_value", "قيمة الخصم", "amount"),
            f("max_discount_amount", "أقصى خصم", "money"),
            f("min_order_amount", "أقل طلب", "money"),
            f("usage_limit", "حد الاستخدام", "number"),
            f("usage_limit_per_user", "حد كل عميل", "number"),
            f("starts_at", "يبدأ", "datetime"),
            f("expires_at", "ينتهي", "datetime"),
            flag("is_active", "مفعّل"),
        ],
    },
    reviews: {
        title: "التقييمات",
        search: true,
        noCreate: true,
        columns: (r) => [
            `${r.user_name}: ${r.rating} من 5`,
            join(
                r.comment,
                r.reply && `الرد: ${r.reply}`,
                !r.is_visible && "مخفي",
            ),
        ],
        fields: [f("reply", "الرد", "area"), flag("is_visible", "ظاهر")],
    },
    payouts: {
        title: "التسويات",
        columns: (r) => [
            money(r.net_amount),
            join(
                `${String(r.period_start).slice(0, 10)} إلى ${String(r.period_end).slice(0, 10)}`,
                r.status,
            ),
        ],
        fields: [
            f("period_start", "من", "date"),
            f("period_end", "إلى", "date"),
            f("gross_amount", "الإجمالي", "money"),
            f("commission_amount", "العمولة", "money"),
            sel("status", "الحالة", [
                ["pending", "منتظرة"],
                ["processing", "جاري التحويل"],
                ["paid", "مدفوعة"],
                ["failed", "فشلت"],
            ]),
            f("reference", "رقم المرجع"),
        ],
    },
    images: {
        title: "الصور",
        columns: (r) => [`صورة ${r.id}`, ""],
        fields: [f("path", "الصورة", "image")],
    },
    logs: {
        title: "سجل النشاط",
        readOnly: true,
        search: true,
        fields: [],
        columns: (r) => [r.action, join(String(r.created_at), r.ip_address)],
    },
};
