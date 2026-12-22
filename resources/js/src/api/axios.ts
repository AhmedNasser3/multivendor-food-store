import axios, { type InternalAxiosRequestConfig } from "axios";

axios.defaults.baseURL = "/";

axios.defaults.withCredentials = true;
axios.defaults.withXSRFToken = true;

axios.defaults.headers.common["Accept"] = "application/json";
axios.defaults.headers.common["X-Requested-With"] = "XMLHttpRequest";

/** لازم تتنادى قبل أول POST (login/register) عشان Sanctum يرمي كوكي XSRF-TOKEN */
export const ensureCsrf = () => axios.get("/sanctum/csrf-cookie");

// اللغة الحالية بتتبعت للباك اند عشان رسائل الأخطاء تيجي بنفس لغة الواجهة
axios.interceptors.request.use((config) => {
    try {
        config.headers.set(
            "Accept-Language",
            localStorage.getItem("sfra-lang") === "en" ? "en" : "ar",
        );
    } catch {
        /* التخزين غير متاح */
    }
    return config;
});

type Retriable = InternalAxiosRequestConfig & { _csrfRetried?: boolean };

// 419 = انتهت صلاحية توكن CSRF: نجدده ونعيد الطلب مرة واحدة
axios.interceptors.response.use(
    (r) => r,
    async (error) => {
        const cfg = error.config as Retriable | undefined;
        if (error.response?.status === 419 && cfg && !cfg._csrfRetried) {
            cfg._csrfRetried = true;
            await ensureCsrf();
            return axios(cfg);
        }
        return Promise.reject(error);
    },
);

export default axios;
