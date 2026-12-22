// مكان واحد للتحقق (كان متكرر في صفحتين). لو غيرت صيغة الجوال غيّرها كمان في app/Support/Phone.php
export const phoneOk = (v: string) => /^0?5\d{8}$/.test(v.replace(/\s/g, ""));
export const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
/** جوال أو إيميل (بوابات المتجر والأدمن) */
export const loginOk = (v: string) => emailOk(v.trim()) || phoneOk(v);
