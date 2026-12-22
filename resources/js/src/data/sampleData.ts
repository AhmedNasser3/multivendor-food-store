import type { L } from "../i18n";

/**
 * بيانات تجريبية للواجهة فقط.
 * كلها هتيجي من الـ API بتاع Laravel بعدين، والحقول المترجمة (L) بتيجي بالعربي والإنجليزي.
 */

export interface HotDish {
    n: L;
    price: number;
    icon: string;
}
export interface Place {
    id: string;
    n: L;
    cat: string;
    icon: string;
    col: [string, string];
    city: L;
    rating: number;
    hours: L;
    fee: number;
    hot: HotDish[];
}
export interface Offer {
    icon: string;
    title: L;
    desc: L;
    place: string;
    end: string;
}
export interface Code {
    code: string;
    value: L;
    desc: L;
}

export const CATS: Record<string, { n: L; icon: string }> = {
    all: { n: { ar: "الكل", en: "All" }, icon: "utensils" },
    coffee: { n: { ar: "مقاهي", en: "Cafés" }, icon: "cup" },
    grills: { n: { ar: "مشويات", en: "Grills" }, icon: "flame" },
    mandi: { n: { ar: "مندي", en: "Mandi" }, icon: "meat" },
    shaabi: { n: { ar: "كبسة وشعبي", en: "Kabsa & traditional" }, icon: "rice" },
    fast: { n: { ar: "وجبات سريعة", en: "Fast food" }, icon: "burger" },
    sweets: { n: { ar: "حلويات", en: "Sweets" }, icon: "cake" },
};

export const PLACES: Place[] = [
    {
        id: "half-million", n: { ar: "هاف مليون", en: "Half Million" }, cat: "coffee", icon: "cup", col: ["#9A5226", "#3D1A08"],
        city: { ar: "الرياض", en: "Riyadh" }, rating: 4.8, hours: { ar: "7 ص – 1 ص", en: "7 AM – 1 AM" }, fee: 8,
        hot: [
            { n: { ar: "V60 إثيوبي", en: "Ethiopian V60" }, price: 24, icon: "cup" },
            { n: { ar: "قهوة سعودية بالهيل", en: "Saudi cardamom coffee" }, price: 16, icon: "cup" },
            { n: { ar: "لقيمات بدبس التمر", en: "Luqaimat with date molasses" }, price: 20, icon: "drop" },
        ],
    },
    {
        id: "dr-cafe", n: { ar: "كوفي دكتور", en: "Dr. Cafe" }, cat: "coffee", icon: "cup", col: ["#C2621C", "#5A2A0C"],
        city: { ar: "جدة", en: "Jeddah" }, rating: 4.7, hours: { ar: "8 ص – 12 م", en: "8 AM – 12 AM" }, fee: 7,
        hot: [
            { n: { ar: "لاتيه الزعفران", en: "Saffron latte" }, price: 23, icon: "cup" },
            { n: { ar: "براوني دافئ", en: "Warm brownie" }, price: 21, icon: "cookie" },
        ],
    },
    {
        id: "tazaj", n: { ar: "الطازج", en: "Al Tazaj" }, cat: "grills", icon: "drum", col: ["#F26A1B", "#8E2A08"],
        city: { ar: "الرياض", en: "Riyadh" }, rating: 4.7, hours: { ar: "11 ص – 1 ص", en: "11 AM – 1 AM" }, fee: 10,
        hot: [{ n: { ar: "دجاجة كاملة", en: "Whole chicken" }, price: 39, icon: "drum" }],
    },
    {
        id: "diwan", n: { ar: "مشويات الديوان", en: "Al Diwan Grills" }, cat: "grills", icon: "meat", col: ["#C92A16", "#5C0F08"],
        city: { ar: "جدة", en: "Jeddah" }, rating: 4.5, hours: { ar: "1 م – 1 ص", en: "1 PM – 1 AM" }, fee: 12,
        hot: [{ n: { ar: "مشكل مشاوي للشخصين", en: "Mixed grill for two" }, price: 129, icon: "meat" }],
    },
    {
        id: "mandi-deira", n: { ar: "مندي الديرة", en: "Mandi Al Deira" }, cat: "mandi", icon: "meat", col: ["#D99200", "#6B3A05"],
        city: { ar: "الرياض", en: "Riyadh" }, rating: 4.8, hours: { ar: "12 م – 12 ص", en: "12 PM – 12 AM" }, fee: 12,
        hot: [{ n: { ar: "مندي لحم نعيمي", en: "Naimi lamb mandi" }, price: 65, icon: "meat" }],
    },
    {
        id: "najd", n: { ar: "نجد فيلج", en: "Najd Village" }, cat: "shaabi", icon: "rice", col: ["#E8A200", "#7A3E08"],
        city: { ar: "الرياض", en: "Riyadh" }, rating: 4.7, hours: { ar: "12 م – 12 ص", en: "12 PM – 12 AM" }, fee: 11,
        hot: [
            { n: { ar: "جريش", en: "Jareesh" }, price: 38, icon: "bowl" },
            { n: { ar: "كبسة لحم", en: "Lamb kabsa" }, price: 48, icon: "rice" },
        ],
    },
    {
        id: "albaik", n: { ar: "البيك", en: "Albaik" }, cat: "fast", icon: "drum", col: ["#D62A18", "#6A0C08"],
        city: { ar: "جدة", en: "Jeddah" }, rating: 4.9, hours: { ar: "10 ص – 2 ص", en: "10 AM – 2 AM" }, fee: 6,
        hot: [
            { n: { ar: "وجبة دجاج 8 قطع", en: "8-piece chicken meal" }, price: 23, icon: "drum" },
            { n: { ar: "صوص ثوم", en: "Garlic sauce" }, price: 2, icon: "drop" },
        ],
    },
    {
        id: "kudu", n: { ar: "كودو", en: "Kudu" }, cat: "fast", icon: "wrap", col: ["#F5920B", "#9A3A06"],
        city: { ar: "جدة", en: "Jeddah" }, rating: 4.5, hours: { ar: "10 ص – 1 ص", en: "10 AM – 1 AM" }, fee: 8,
        hot: [{ n: { ar: "ساندوتش كودو", en: "Kudu sandwich" }, price: 23, icon: "wrap" }],
    },
    {
        id: "kunafa", n: { ar: "عالم الكنافة", en: "Kunafa World" }, cat: "sweets", icon: "cake", col: ["#E58A00", "#6B2F08"],
        city: { ar: "الدمام", en: "Dammam" }, rating: 4.6, hours: { ar: "2 م – 2 ص", en: "2 PM – 2 AM" }, fee: 9,
        hot: [{ n: { ar: "كنافة نابلسية", en: "Nabulsi kunafa" }, price: 22, icon: "cake" }],
    },
];

export const OFFERS: Offer[] = [
    { icon: "snow", title: { ar: "عروض الشتاء", en: "Winter deals" }, desc: { ar: "خصم يصل 25% على وجبات مختارة", en: "Up to 25% off selected meals" }, place: "albaik", end: "2026-12-24" },
    { icon: "moon", title: { ar: "عروض بعد منتصف الليل", en: "After-midnight deals" }, desc: { ar: "من 12 إلى 3 الفجر", en: "From 12 to 3 AM" }, place: "kudu", end: "2026-12-20" },
    { icon: "meat", title: { ar: "وجبة المندي العائلية", en: "Family mandi meal" }, desc: { ar: "وفّر على الطلبات الكبيرة", en: "Save on big orders" }, place: "mandi-deira", end: "2027-01-01" },
    { icon: "cup", title: { ar: "كوب وكيك بسعر خاص", en: "Cup & cake special" }, desc: { ar: "للمقاهي المشاركة", en: "At participating cafés" }, place: "half-million", end: "2026-12-30" },
    { icon: "cake", title: { ar: "حلّي سهرتك", en: "Sweeten your night" }, desc: { ar: "كنافة وقطايف", en: "Kunafa & qatayef" }, place: "kunafa", end: "2026-12-28" },
];

export const CODES: Code[] = [
    { code: "SAFRA10", value: { ar: "10%", en: "10%" }, desc: { ar: "خصم حتى 20 ر.س", en: "Up to 20 SAR off" } },
    { code: "CASH5", value: { ar: "5 ر.س", en: "5 SAR" }, desc: { ar: "خصم على أي طلب", en: "Off any order" } },
    { code: "FREEDEL", value: { ar: "توصيل", en: "Delivery" }, desc: { ar: "توصيل مجاني", en: "Free delivery" } },
    { code: "WINTER15", value: { ar: "15%", en: "15%" }, desc: { ar: "للطلبات فوق 80 ر.س", en: "On orders over 80 SAR" } },
];
