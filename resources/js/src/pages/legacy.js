/* مولّد من ملف الـ HTML الأصلي */
const MARKUP =
    '\n\n<header><div class="bar">\n<button class="ib mob" data-side aria-label="القائمة"><i data-lucide="menu"></i></button>\n<span class="logo">سفرة</span>\n<label class="search"><i data-lucide="search"></i><input id="q" placeholder="ابحث عن مطعم أو أكلة أو منطقة"></label>\n<button class="ib en" id="lang">EN</button>\n<button class="ib" id="theme" aria-label="الوضع الليلي"><i data-lucide="moon"></i></button>\n<button class="ib" id="wish" aria-label="المفضلة"><i data-lucide="heart"></i><span class="badge en" id="wn">0</span></button><button class="ib" id="cart" aria-label="السلة"><i data-lucide="shopping-bag"></i><span class="badge en" id="count">0</span></button>\n<button class="ib" id="login"><i data-lucide="log-in"></i><span>تسجيل الدخول</span></button><button class="btn reg" data-reg><i data-lucide="store"></i><span>سجّل متجرك</span></button><div class="drop desk" id="user" hidden><button class="ib" data-drop><span class="ic en">A</span>Ahmed<i data-lucide="chevron-down"></i></button><div class="menu"></div></div>\n</div></header>\n<div class="wrap">\n<div class="scrim"></div><nav class="side" id="side"></nav>\n<main>\n<section class="hero">\n<div class="ban"><h1>جوعان؟ أول طلب توصيله علينا</h1><p>من مطاعم ومقاهي حيّك لين بابك</p><button class="btn" data-go="الكل">اطلب الآن<i data-lucide="arrow-left"></i></button></div>\n<div class="ban c"><h2>خصومات لحد 25%</h2><p id="left"></p><button class="btn" data-jump="offers">شوف العروض</button></div>\n</section>\n<div class="row" id="catRow" style="margin-top:22px"></div>\n<div class="head"><h2>مطاعم ومتاجر مميزة</h2></div><div class="row" id="feat"></div>\n<div class="head"><h2>الأكثر رواجاً</h2></div><div class="row" id="trend"></div>\n<div class="head" id="places"><h2>مطاعم ومقاهي قريبة منك</h2></div>\n<div class="chips" id="chips"></div><div class="grid" id="grid"></div>\n<div class="head"><h2>عروض توفّر لك</h2></div><div class="row" id="offers"></div>\n<div class="head"><h2>ترشيحات من كل مطعم</h2></div><div class="row" id="picks"></div>\n<div class="head"><h2>اكتشف على ذوقك</h2></div><div class="row" id="rand"></div>\n<div class="reward">\n<div><span class="ic"><i data-lucide="wallet"></i></span><p><b>كاش باك على كل طلب</b><br>٥٪ نقاط ترجع لك</p></div>\n<div><span class="ic"><i data-lucide="gift"></i></span><p style="flex:1"><b><span id="pts">0</span> نقطة</b><br>رصيدك الحالي</p><button class="btn" id="play">العب واكسب</button></div>\n</div>\n</main></div>\n<footer><div class="cols">\n<div><span class="logo">سفرة</span><p>مطاعم ومقاهي ومتاجر حيّك في مكان واحد.</p></div>\n<div><h4>انضم إلينا</h4><ul><li>سجّل متجرك</li><li>كن مندوب توصيل</li></ul></div>\n<div><h4>المساعدة</h4><ul><li>تواصل معنا</li><li>الأسئلة الشائعة</li><li>الخصوصية والشروط</li></ul></div>\n</div><p style="margin-top:24px">© <span class="en">2026</span> سفرة</p></footer>\n<div class="tabs"><button data-top><i data-lucide="home"></i>الرئيسية</button><button data-go="الكل"><i data-lucide="store"></i>المتاجر</button><button data-x="cart"><i data-lucide="shopping-bag"></i>السلة</button><button data-jump="offers"><i data-lucide="percent"></i>العروض</button><button data-side><i data-lucide="user"></i>حسابي</button></div>\n<div id="toast" role="status"></div>\n';
export function mountSafra(root) {
    const ctrl = new AbortController(),
        timers = [],
        observers = [];
    const __on = (el, type, fn, capture) =>
        el.addEventListener(type, fn, {
            capture: !!capture,
            signal: ctrl.signal,
        });
    const setTimeout = (f, ms) => {
        const id = window.setTimeout(f, ms);
        timers.push(id);
        return id;
    };
    const setInterval = (f, ms) => {
        const id = window.setInterval(f, ms);
        timers.push(id);
        return id;
    };
    const MutationObserver = class extends window.MutationObserver {
        constructor(f) {
            super(f);
            observers.push(this);
        }
    };
    root.innerHTML = MARKUP;
    let live = null,
        api = null;
    const items = [];

    const $ = (s) => document.querySelector(s),
        ic = (n) => `<i data-lucide="${n}"></i>`;
    const C = [
        ["#ff6a1a", "#e2230f"],
        ["#ff9f0a", "#ff5a1f"],
        ["#c81e0e", "#7a1208"],
        ["#ffb627", "#f2700f"],
        ["#3a2a24", "#1c1c1e"],
    ];
    const col = (i) => `--a:${C[i % 5][0]};--b:${C[i % 5][1]}`;
    const cats = [
        ["مطعم", "utensils"],
        ["مقهى", "coffee"],
        ["مشويات", "flame"],
        ["مندي", "cooking-pot"],
        ["أكل شعبي", "soup"],
        ["وجبات سريعة", "sandwich"],
        ["حلويات", "cake-slice"],
        ["سوبر ماركت", "shopping-cart"],
        ["صيدلية", "pill"],
        ["خدمات", "wrench"],
    ];
    const offers =
        "صنايعي سريع,68.85,81,wrench|خدمات البيت,60,80,house|صيدلية العافية,23.8,28,pill|صيدلية الشفاء,20.25,27,pill|ماركت الحي,17,20,shopping-basket|أسواق الخير,14.25,19,shopping-cart|حلويات الشام,14.45,17,cake-slice|كنافة وأكثر,12,16,cake-slice|سريع ولذيذ,16.15,19,sandwich|برجر الحارة,13.5,18,sandwich|طيبات البيت,26.35,31,soup|مطبخ جدتي,22.5,30,cooking-pot|بيت المندي,56.1,66,cooking-pot|مندي الأصالة,48.75,65,cooking-pot|مشويات الديرة,33.15,39,flame|مشويات الجمر,28.5,38,flame|قهوة الصباح,16.15,19,coffee|مقهى الهيل,13.5,18,coffee|مطعم دار الضيافة,39.1,46,utensils|مطعم السفرة,33.75,45,utensils"
            .split("|")
            .map((x) => x.split(","));
    const trend = [];
    [
        ["محمصة المزاج", 29, 22],
        ["مقهى رواق", 28, 21],
        ["قهوة الصباح", 27, 20],
        ["مقهى الهيل", 26, 19],
    ].forEach(([v, a, b]) =>
        trend.push(["تشيز كيك", v, a, "cake-slice"], ["لاتيه", v, b, "coffee"]),
    );
    [
        ["براوني", 22, "cookie"],
        ["كيك التمر", 25, "cake"],
        ["كولد برو", 24, "cup-soda"],
        ["قهوة سعودية", 19, "coffee"],
    ].forEach(([n, p, i]) => trend.push([n, "محمصة المزاج", p, i]));
    const P = [
        ["مطعم السفرة", "مطعم", 4.8, "الرياض", 20],
        ["مطعم المائدة", "مطعم", 4.6, "الخبر", 35],
        ["مطعم دار الضيافة", "مطعم", 4.5, "جدة", 25],
        ["مطعم ليالي نجد", "مطعم", 4.2, "الدمام", 30],
        ["مقهى الهيل", "مقهى", 4.8, "الرياض", 20],
        ["محمصة المزاج", "مقهى", 4.6, "الخبر", 35],
        ["قهوة الصباح", "مقهى", 4.5, "جدة", 25],
        ["مقهى رواق", "مقهى", 4.2, "الدمام", 30],
        ["متجر سعود", "متجر", null, "الرياض", 15],
    ];
    const BR = {};
    "مطعم السفرة,#7a1208,#ffd77a,utensils,0|مطعم المائدة,#0f4c3a,#f6e7c1,cooking-pot,1|مطعم دار الضيافة,#1f2a52,#f3c969,concierge-bell,2|مطعم ليالي نجد,#2b1b47,#ffd9a0,moon-star,0|مقهى الهيل,#3b2418,#f4d3a1,coffee,1|محمصة المزاج,#f2e6d3,#5a3320,bean,0|قهوة الصباح,#ffb627,#3a2206,sunrise,2|مقهى رواق,#1d5c63,#eafaf6,cup-soda,1|متجر سعود,#1c1c1e,#ff8a3d,store,2|بيت المندي,#8c2f0d,#ffe7bd,flame,1|برجر الحارة,#ffcf33,#8a1c05,sandwich,0|حلويات الشام,#8e1d4f,#ffe3ee,cake-slice,2|أسواق الخير,#146c43,#e9ffe9,shopping-cart,0|مشويات الجمر,#1b1412,#ff7a2a,flame,0|مشويات الديرة,#4a1d10,#ffc27a,beef,2|مطبخ جدتي,#b5523b,#fff1dc,chef-hat,1|صيدلية الشفاء,#0b6e8a,#e6fbff,cross,2|صيدلية العافية,#0f766e,#ecfdf5,heart-pulse,1|ماركت الحي,#2f5d1e,#f1ffd9,shopping-basket,1|كنافة وأكثر,#c2650a,#fff3d6,cake,0|خدمات البيت,#24476b,#e8f2ff,house,2|صنايعي سريع,#37404a,#ffd34d,wrench,0|سريع ولذيذ,#e2330f,#fff,zap,1|طيبات البيت,#6b4226,#ffe9cc,soup,2|مندي الأصالة,#5b3a12,#ffe2a6,crown,1"
        .split("|")
        .forEach((x) => {
            const [n, ...v] = x.split(",");
            BR[n] = v;
        });
    const brandOf = (n) =>
        BR[n] ? n : Object.keys(BR).find((k) => en(k) == n) || "متجر سعود";
    const logo = (n) => {
        const [bg, fg, i, v] = BR[n];
        return `<span class="lgo v${v}" style="--bg:${bg};--fg:${fg}"><span class="em">${ic(i)}</span><b>${n.replace(/^(مطعم|مقهى) /, "")}</b></span>`;
    };
    const links = (a) =>
        a
            .map(
                ([t, i]) =>
                    `<a href="#places" data-link="${t}">${ic(i)}${t}</a>`,
            )
            .join("");
    const account = [
        ["حسابي", "user"],
        ["طلباتي", "receipt"],
        ["المفضلة", "heart"],
        ["عناويني", "map-pin"],
        ["المحفظة والنقاط", "wallet"],
        ["تسجيل الخروج", "log-out"],
    ];
    $("#user .menu").innerHTML = links(account);
    $("#side").innerHTML =
        `<div class="sh-top"><span class="logo">سفرة</span><button class="ib" data-side aria-label="إغلاق">${ic("x")}</button></div><small id="who">أهلاً بك، زائر</small>` +
        links(account);
    $("#catRow").innerHTML = cats
        .map(
            ([n, i], k) =>
                `<button class="cat${k > 1 ? " lk" : ""}" data-link="${n}" style="${col(k)}"><div class="arch">${ic(i)}${k > 1 ? `<span class="lock">${ic("lock")}</span>` : ""}</div><b>${n}</b>${k > 1 ? '<div class="soon">قريباً</div>' : ""}</button>`,
        )
        .join("");
    const add = `<button class="add" data-add aria-label="أضف للسلة">${ic("plus")}</button>`;
    $("#offers").innerHTML = offers
        .map(([n, p, o]) => {
            const [bg, fg, i] = BR[n];
            return `<article class="card offer"><div class="art brand deal" data-p="1"><span class="tag">خصم <b>${Math.round((1 - p / o) * 100)}%</b></span><span class="seal" style="--bg:${bg};--fg:${fg}">${ic(i)}</span></div><h3>${n}</h3><div class="save">وفّر ${+(o - p).toFixed(2)} ر.س</div><div class="price"><span><b>${p}</b> ر.س<s>${o}</s></span>${add}</div></article>`;
        })
        .join("");
    $("#trend").innerHTML = trend
        .map(
            ([n, v, p, i], k) =>
                `<article class="card trend"><div class="art" style="${col(k + 1)}">${ic(i)}</div><h3>${n}</h3><div class="meta">${v}</div><div class="price"><span><b>${p}</b> ر.س</span>${add}</div></article>`,
        )
        .join("");
    let f = "الكل";
    const off = (n) => {
        const o = offers.find((x) => x[0] == n);
        return o
            ? `<span class="off">خصم ${Math.round((1 - o[1] / o[2]) * 100)}%</span>`
            : "";
    };
    function draw() {
        if (live) return live();
        const q = $("#q").value.trim();
        let L = P.filter(
            (p) =>
                (f == "الكل" || f == "الأشهر" || p[1] == f) &&
                (p[0] + p[3]).includes(q),
        );
        if (f == "الأشهر")
            L = L.filter((p) => p[2]).sort((a, b) => b[2] - a[2]);
        $("#chips").innerHTML = ["الكل", "مطعم", "مقهى", "الأشهر"]
            .map(
                (c) =>
                    `<button class="${c == f ? "on" : ""}" data-f="${c}">${ic({ الكل: "layout-grid", مطعم: "utensils", مقهى: "coffee", الأشهر: "flame" }[c])}${c}</button>`,
            )
            .join("");
        $("#grid").innerHTML =
            L.map(
                ([n, t, r, c, m], k) =>
                    `<article class="card"><div class="art brand" data-p="1">${logo(n)}${r ? `<span class="tag">★ ${r}</span>` : ""}${off(n)}<span class="fav" data-fav>${ic("heart")}</span></div><h3>${n}</h3><div class="meta">${ic("map-pin")}${c}${ic("clock")}${m} دقيقة${r ? '<span class="st">مفتوح الآن</span>' : ""}</div></article>`,
            ).join("") || "<p>لا توجد نتائج. جرّب اسماً أو مدينة أخرى.</p>";
        fill();
        window.lucide && lucide.createIcons();
    }
    let n = 0,
        t;
    const toast = (m) => {
        const e = $("#toast");
        e.textContent = m;
        e.style.display = "block";
        clearTimeout(t);
        t = setTimeout(() => (e.style.display = "none"), 2000);
    };
    const jump = (id) =>
        document
            .getElementById(id)
            .scrollIntoView({ behavior: "smooth", block: "start" });
    const go = (c) => {
        f = c;
        draw();
        jump("places");
    };
    __on(document, "click", (e) => {
        const b = e.target.closest("button,a"),
            d = b?.closest(".drop");
        document
            .querySelectorAll(".drop")
            .forEach((x) =>
                x.classList.toggle(
                    "open",
                    x == d &&
                        b.hasAttribute("data-drop") &&
                        !x.classList.contains("open"),
                ),
            );
        if (b ? !b.hasAttribute("data-side") : !e.target.closest("#side"))
            $("#side").classList.remove("show");
        if (!b) return;
        const s = b.dataset;
        if ("side" in s) $("#side").classList.toggle("show");
        if ("add" in s) {
            const c = b.closest(".card");
            addItem(
                c.querySelector("h3").textContent,
                +c.querySelector(".price b").textContent,
                1,
            );
        }
        if (s.msg) toast(s.msg);
        if (s.go) go(s.go);
        if (s.f) {
            f = s.f;
            draw();
        }
        if (s.jump) jump(s.jump);
        if ("top" in s) scrollTo({ top: 0, behavior: "smooth" });
        if (s.link) {
            e.preventDefault();
            s.link == "مطعم" || s.link == "مقهى"
                ? go(s.link)
                : toast(s.link + " قريباً");
        }
        if (b.id == "cart") cartView();
        if (b.id == "theme")
            loader(() => document.documentElement.classList.toggle("dark"));
        if (b.id == "play") {
            const w = 5 + Math.floor(Math.random() * 46);
            $("#pts").textContent = +$("#pts").textContent + w;
            toast(`مبروك! كسبت ${w} نقطة`);
            b.disabled = true;
            b.textContent = "ارجع بكرة";
        }
    });
    $("#q").addEventListener("input", draw);
    draw();

    const U = (id) =>
        `https://images.unsplash.com/photo-${id}?w=600&q=75&auto=format&fit=crop`;
    const F = {
        burger: "1568901346375-23c9450c58cd",
        pizza: "1565299624946-b28f40a0ae38",
        coffee: "1509042239860-f550ce710b93",
        bowl: "1546069901-ba9599a7e63c",
        food: "1504674900247-0877df9cc836",
        grill: "1555939594-58d7cb561ad1",
        cake: "1578985545062-69928b1d9587",
        sweet: "1551024506-0bccd828d307",
        iced: "1461023058943-07fcbe16d735",
    };
    const M = {
        coffee: "coffee",
        utensils: "food",
        "cake-slice": "sweet",
        cake: "cake",
        cookie: "cake",
        "cup-soda": "iced",
        sandwich: "burger",
        flame: "grill",
        "cooking-pot": "food",
        soup: "bowl",
    };
    function photos() {
        document.querySelectorAll(".art:not([data-p])").forEach((a) => {
            a.dataset.p = 1;
            const k = M[a.querySelector("[data-lucide]")?.dataset.lucide];
            if (!k) return;
            const i = new Image();
            i.onload = () => {
                a.style.backgroundImage = `url("${i.src}")`;
                a.classList.add("ph");
            };
            i.src = U(F[k]);
        });
    }
    const dish = (el, k) => {
        const i = new Image();
        i.className = "dish";
        i.alt = "";
        i.onload = () => el.appendChild(i);
        i.src = U(F[k]);
    };

    new MutationObserver(photos).observe($("#grid"), {
        childList: true,
        subtree: true,
    });
    photos();
    const io = new IntersectionObserver((es) =>
        es.forEach((e) => {
            if (e.isIntersecting) {
                e.target.classList.add("in");
                io.unobserve(e.target);
            }
        }),
    );
    document.querySelectorAll(".reward,.head,.row,footer").forEach((e) => {
        e.classList.add("rv");
        io.observe(e);
    });
    root.insertAdjacentHTML(
        "beforeend",
        '<div id="ov"><div id="sh" role="dialog" aria-modal="true"></div></div>',
    );
    let bag = [],
        cur;
    const btn = (x, t, c = "btn cta") =>
        `<button class="${c}" data-x="${x}">${t}</button>`;
    const back = btn("close", ic("chevron-right"), "ib");
    const show = (html) => {
        $("#sh").innerHTML = html;
        $("#ov").classList.add("on");
        $("#sh").scrollTop = 0;
        window.lucide && lucide.createIcons();
    };
    const close = () => $("#ov").classList.remove("on");
    const badge = () =>
        ($("#count").textContent = bag.reduce((a, i) => a + i.q, 0));
    function addItem(n, p, q) {
        const f = bag.find((i) => i.n == n && i.p == p);
        f ? (f.q += q) : bag.push({ n, p, q });
        badge();
        toast("انضاف للسلة");
    }
    const cover = (k) =>
        `<div class="cover" style="background-image:url('${U(F[k])}')">${back}</div>`;
    function itemView() {
        const { n, p, size, ex, q, drink, img } = cur,
            t = (p + size + (ex ? 3 : 0)) * q;
        show(
            `<div class="cover big-c" data-k="${n}|">${back}<span class="fav${favs.has(n + "|") ? " on" : ""}" data-fav>${ic("heart")}</span></div><div class="pad"><h2>${n}</h2><p class="price"><b>${p} ر.س</b></p><div class="stats fo"><span>${ic("star")}4.7</span><span>${ic("clock")}20 دقيقة</span><span>${ic("flame")}${drink ? 180 : 420} سعرة</span></div><p class="fo">${drink ? "محضّر طازج من حبوب مختارة، ويقدّم حسب اختيارك." : "محضّر طازج وقت الطلب بمكونات مختارة."}</p><div class="fo"><h3>المكونات</h3>${(drink ? ["قهوة", "حليب", "ثلج"] : ["دقيق", "زبدة", "حليب", "بيض"]).map((x) => `<span class="opt">${x}</span>`).join("")}<h3>الحجم</h3>${[
                ["صغير", 0],
                ["وسط", 4],
                ["كبير", 8],
            ]
                .map(([l, v]) =>
                    btn("size" + v, l, "opt" + (size == v ? " on" : "")),
                )
                .join(
                    "",
                )}<h3>إضافات</h3>${btn("ex", (drink ? "شوت إسبريسو" : "صوص إضافي") + " +3 ر.س", "opt" + (ex ? " on" : ""))}</div><div class="frm"><input placeholder="ملاحظات"></div><small>تفاصيل المنتج تجريبية</small><div class="dock"><div class="qty">${btn("less", "−", "")}<b>${q}</b>${btn("more", "+", "")}</div>${btn("put", `أضف للسلة · ${+t.toFixed(2)} ر.س`, "btn")}</div></div>`,
        );
        $(".big-c").style.backgroundImage = img;
        if (cur.plain) {
            $("#sh").classList.add("plain");
        } else $("#sh").classList.remove("plain");
    }
    const MENUS = {
        food: [
            [
                "الأطباق الرئيسية",
                "utensils",
                "main",
                "مندي لحم:Lamb mandi:45,كبسة دجاج:Chicken kabsa:32,برياني دجاج:Chicken biryani:30,مظبي دجاج:Chicken madhbi:34,جريش باللحم:Lamb jareesh:28,مقلوبة لحم:Lamb maqluba:42",
            ],
            [
                "المشويات",
                "flame",
                "grill",
                "مشاوي مشكلة:Mixed grill:52,ريش مشوية:Grilled chops:60,كباب لحم:Lamb kebab:38,شيش طاووق:Shish tawook:34,أوصال لحم:Lamb tikka:48,دجاج على الفحم:Charcoal chicken:36",
            ],
            [
                "حلويات",
                "cake-slice",
                "sweet",
                "كيك التمر:Date cake:25,كنافة بالجبن:Cheese kunafa:18,أم علي:Om Ali:20,بسبوسة بالقشطة:Cream basbousa:15,لقيمات بالعسل:Honey luqaimat:14,مهلبية فستق:Pistachio pudding:16",
            ],
            [
                "مشروبات",
                "cup-soda",
                "cold",
                "عصير ليمون:Lemonade:12,مشروب غازي:Soft drink:6,عصير برتقال:Orange juice:14,لبن بارد:Cold laban:8,مياه معدنية:Mineral water:3,موهيتو توت:Berry mojito:18",
            ],
        ],
        cafe: [
            [
                "قهوة ساخنة",
                "coffee",
                "hot",
                "لاتيه:Latte:19,قهوة سعودية:Saudi coffee:19,كابتشينو:Cappuccino:18,فلات وايت:Flat white:20,اسبريسو مزدوج:Double espresso:14,موكا ساخنة:Hot mocha:22",
            ],
            [
                "مشروبات باردة",
                "cup-soda",
                "cold",
                "كولد برو:Cold brew:24,آيس لاتيه:Iced latte:22,آيس أمريكانو:Iced Americano:18,فرابتشينو كراميل:Caramel frappe:26,ماتشا مثلجة:Iced matcha:25,سموذي مانجو:Mango smoothie:23",
            ],
            [
                "حلويات",
                "cake-slice",
                "sweet",
                "تشيز كيك:Cheesecake:27,براوني:Brownie:22,كوكيز شوكولاتة:Chocolate cookie:12,كرواسون زبدة:Butter croissant:14,تيراميسو:Tiramisu:28,دونات مشكلة:Assorted donuts:16",
            ],
        ],
        pharm: [
            [
                "الأدوية",
                "pill",
                "med",
                "مسكن ألم:Pain reliever:12,فيتامين سي:Vitamin C:25,فيتامين د:Vitamin D:30,أقراص للحلق:Throat lozenges:14,محلول ملحي:Saline solution:9,شراب أعشاب:Herbal syrup:22",
            ],
            [
                "العناية",
                "heart-pulse",
                "med",
                "معقم يدين:Hand sanitiser:9,واقي شمس:Sunscreen:48,كريم مرطب:Moisturiser:35,شامبو طبي:Medicated shampoo:42,معجون أسنان:Toothpaste:15,لاصقات جروح:Plasters:8",
            ],
        ],
        market: [
            [
                "البقالة",
                "shopping-basket",
                "shop",
                "أرز بسمتي:Basmati rice:32,زيت ذرة:Corn oil:18,سكر أبيض:White sugar:9,مكرونة إيطالية:Italian pasta:7,تمر سكري:Sukkari dates:26,شاي أحمر:Black tea:15",
            ],
            [
                "الألبان",
                "milk",
                "shop",
                "حليب طازج:Fresh milk:7,لبن رايب:Buttermilk:6,زبادي طبيعي:Plain yoghurt:5,جبنة بيضاء:White cheese:16,قشطة طازجة:Fresh cream:8,لبنة بلدي:Labneh:12",
            ],
        ],
        serv: [
            [
                "الخدمات",
                "wrench",
                "fix",
                "زيارة سباكة:Plumbing visit:80,زيارة كهربائي:Electrician visit:90,أعمال نجارة:Carpentry:110,دهان غرفة:Room painting:250,تركيب أثاث:Furniture assembly:100,تسليك مجاري:Drain clearing:130",
            ],
            [
                "المنزل",
                "house",
                "fix",
                "تنظيف منزل:Home cleaning:120,صيانة مكيف:AC service:100,غسيل سجاد:Carpet washing:70,مكافحة حشرات:Pest control:150,تنظيف خزان:Tank cleaning:180,تنظيف كنب:Sofa cleaning:90",
            ],
        ],
    };
    const PICS = {
        main: "1603133872878-684f208fb84b 1504674900247-0877df9cc836 1512058564366-18510be2db19 1546069901-ba9599a7e63c 1476224203421-9ac39bcb3327 1473093295043-cdd812d0e601",
        grill: "1555939594-58d7cb561ad1 1544025162-d76694265947 1504674900247-0877df9cc836 1568901346375-23c9450c58cd 1550547660-d9450f859349 1571091718767-18b5b1457add",
        sweet: "1533134242443-d4fd215305ad 1606313564200-e75d5e30476c 1578985545062-69928b1d9587 1571877227200-a0d98ea607e9 1551024506-0bccd828d307 1565958011703-44f9829ba187",
        hot: "1541167760496-1628856ab772 1509042239860-f550ce710b93 1495474472287-4d71bcdd2085 1524351199678-941a58a3df50",
        cold: "1517701550927-30cf4ba1dba5 1461023058943-07fcbe16d735",
        med: "1471864190281-a93a3070b6de 1587854692152-cbe660dbde88",
        shop: "1542838132-92c53300491e 1578916171728-46686eac8d58",
        fix: "1581578731548-c64695cc6952 1504328345606-18bbc8c9d7d1",
    };
    for (const k in PICS) PICS[k] = PICS[k].split(" ");
    function vendor(n, cafe) {
        const kind = BR[brandOf(n)][2],
            type = {
                pill: "pharm",
                cross: "pharm",
                "heart-pulse": "pharm",
                "shopping-cart": "market",
                "shopping-basket": "market",
                wrench: "serv",
                house: "serv",
            }[kind],
            plain = !!type,
            M2 = MENUS[type || (cafe ? "cafe" : "food")];
        show(
            `<div class="cover" style="background-image:url('${U(F[cafe ? "coffee" : "grill"])}')">${back}</div><div class="pad"><div class="logo2 brand">${logo(brandOf(n))}</div><div class="center"><h2>${n}</h2><p>مفتوح الآن، بيانات تجريبية</p></div><div class="contact">${[
                ["call", "phone", "اتصال"],
                ["wa", "message-circle", "واتساب"],
                ["chat", "messages-square", "محادثة"],
            ]
                .map(([x, i, l]) => btn(x, ic(i) + l, x))
                .join(
                    "",
                )}</div><div class="ln">${ic("map-pin")}<span>الرياض، حي العليا (عنوان تجريبي)</span></div><div class="ln">${ic("phone")}<span dir="ltr">05X XXX XXXX</span></div><h2>${plain ? "المنتجات والخدمات" : "المنيو"}</h2><div class="chips">${M2.map(([t, i], k) => `<button data-sec="${k}">${ic(i)}${t}</button>`).join("")}</div>${M2.map(
                ([t, i, p, L], k) =>
                    `<div class="mh" id="m${k}"><h3>${ic(i)} ${t}</h3><span><button data-slide="-1" aria-label="السابق">${ic("chevron-right")}</button><button data-slide="1" aria-label="التالي">${ic("chevron-left")}</button></span></div><div class="two">${L.split(
                        ",",
                    )
                        .map((x, j) => {
                            const [m, , pr] = x.split(":");
                            return `<div class="card" data-item="${m}" data-price="${pr}"${plain ? " data-plain" : ""} data-img="${PICS[p][j % PICS[p].length]}"><div class="art" data-p="1" style="${col(j)}">${ic(i)}</div><h3>${m}</h3><div class="price"><b>${pr} ر.س</b><span class="add">${ic("plus")}</span></div></div>`;
                        })
                        .join("")}</div>`,
            ).join("")}${btn("cart", "عرض السلة")}</div>`,
        );
        photos();
    }
    function cartView() {
        const s = bag.reduce((a, i) => a + i.p * i.q, 0),
            r = (x) => +x.toFixed(2) + " ر.س";
        show(
            `<div class="pad">${back}<h2>سلتي</h2>${bag.length ? bag.map((i, k) => `<div class="ln"><div><b>${i.n}</b><br>${r(i.p)}</div><div class="qty">${btn("dec" + k, "−", "")}<b>${i.q}</b>${btn("inc" + k, "+", "")}</div></div>`).join("") + `<div class="ln"><span>المجموع<br>التوصيل<br>رسوم الخدمة</span><span>${r(s)}<br>مجاني لأول طلب<br>${r(2)}</span></div><div class="ln"><b>الإجمالي</b><b>${r(s + 2)}</b></div><div class="ln">${ic("credit-card")}<span>الدفع بالبطاقة</span></div>${btn("order", "أكّد الطلب")}` : "<p>سلتك فاضية، أضف أول طلب.</p>" + btn("close", "تصفّح المطاعم")}</div>`,
        );
    }
    function track() {
        show(
            `<div class="map"><div class="pad">${back}</div><span class="bike">${ic("bike")}</span></div><div class="pad"><p>الوصول المتوقع</p><h2>15 دقيقة</h2><div class="steps">${[
                ["check", "استلمنا الطلب", 1],
                ["chef-hat", "نحضّره", 1],
                ["bike", "في الطريق", 1],
                ["home", "وصل", 0],
            ]
                .map(
                    ([i, l, d]) =>
                        `<span class="${d ? "d" : ""}">${ic(i)}${l}</span>`,
                )
                .join(
                    "",
                )}</div><div class="ln"><b>مندوب التوصيل</b>${ic("phone")}</div></div>`,
        );
    }
    __on(document, "click", (e) => {
        if (e.target.id == "ov") return close();
        if (e.target.closest("[data-store],[data-prod]")) return;
        const it = e.target.closest("[data-fav]")
                ? null
                : e.target.closest("[data-item]"),
            x = e.target.closest("[data-x]")?.dataset.x,
            c = e.target.closest(".card");
        const open = (n, p) => {
            cur = {
                img: lastImg,
                n,
                p: +p,
                size: 0,
                ex: 0,
                q: 1,
                drink: /لاتيه|قهوة|برو|مقهى|Latte|Coffee|Brew|Café/.test(n),
            };
            itemView();
        };
        if (it) {
            open(it.dataset.item, it.dataset.price);
            if ("plain" in it.dataset) {
                cur.plain = 1;
                itemView();
            }
            return;
        }
        if (x) {
            if (x == "close") close();
            else if (x == "cart") cartView();
            else if (
                [
                    "signin",
                    "send",
                    "signup",
                    "call",
                    "wa",
                    "chat",
                    "msg",
                ].includes(x)
            ) {
            } else if (x == "order") {
                if (bag.some((i) => i.live)) api.checkout();
                else {
                    bag = [];
                    badge();
                    track();
                }
            } else if (/^(inc|dec)/.test(x)) {
                const k = +x.slice(3);
                if (bag[k].live) return api.checkout();
                bag[k].q += x[0] == "i" ? 1 : -1;
                if (!bag[k].q) bag.splice(k, 1);
                badge();
                cartView();
            } else if (x == "put") {
                if (cur.live) addLive(cur);
                else {
                    addItem(cur.n, cur.p + cur.size + (cur.ex ? 3 : 0), cur.q);
                    cartView();
                }
            } else {
                if (x.startsWith("size")) cur.size = +x.slice(4);
                if (x == "ex") cur.ex ^= 1;
                if (x == "more") cur.q++;
                if (x == "less" && cur.q > 1) cur.q--;
                itemView();
            }
            return;
        }
        if (!c || e.target.closest("[data-add],[data-fav]")) return;
        const n = c.querySelector("h3").textContent;
        c.closest("#grid,#feat,#rand,#offers")
            ? vendor(n, /مقهى|محمصة|قهوة|Café|Coffee|Roast/.test(n))
            : open(n, c.querySelector(".price b").textContent);
    });
    __on(document, "click", (e) => {
        const b = e.target.closest("[data-slide]");
        if (!b) return;
        const r = b.closest(".mh").nextElementSibling;
        r.scrollBy({
            left:
                b.dataset.slide *
                (document.documentElement.dir == "rtl" ? -1 : 1) *
                r.clientWidth *
                0.9,
            behavior: "smooth",
        });
    });
    __on(document, "keydown", (e) => e.key == "Escape" && close());

    $("#left").textContent =
        "باقي " +
        Math.max(0, Math.ceil((new Date("2027-01-22") - new Date()) / 864e5)) +
        " يوم على نهاية العروض";
    offers.length;
    [...$("#offers").children]
        .sort(
            (a, b) =>
                parseInt(b.querySelector(".tag").textContent.slice(4)) -
                parseInt(a.querySelector(".tag").textContent.slice(4)),
        )
        .forEach((c) => $("#offers").append(c));
    $("#offers").insertAdjacentHTML(
        "afterend",
        '<button class="btn more" id="more">عرض كل العروض</button>',
    );
    $("#more").onclick = () => {
        const a = $("#offers").classList.toggle("all");
        $("#more").textContent = a ? "عرض أقل" : "عرض كل العروض";
    };
    window.lucide && lucide.createIcons();

    const bg = (el, k, dark) => {
        el.style.backgroundImage =
            (dark ? "linear-gradient(90deg,#0004,#000b)," : "") +
            `url("${U(F[k])}")`;
    };
    bg($(".ban"), "food", 1);
    bg($(".ban.c"), "iced", 1);
    document.querySelectorAll(".arch").forEach((a) => {
        const k = M[a.querySelector("[data-lucide]")?.dataset.lucide];
        if (!k) return;
        const i = new Image();
        i.onload = () => {
            bg(a, k);
            a.classList.add("ph");
        };
        i.src = U(F[k]);
    });
    __on(document, "click", (e) => {
        const t = e.target.closest("[data-tab]");
        if (t) {
            document
                .querySelectorAll("[data-tab]")
                .forEach((x) => x.classList.toggle("on", x == t));
            document
                .querySelectorAll("[data-k]")
                .forEach(
                    (x) =>
                        (x.hidden =
                            t.dataset.tab && x.dataset.k != t.dataset.tab),
                );
        }
    });

    function fill() {
        const g = $("#grid"),
            cols =
                getComputedStyle(g).gridTemplateColumns.split(" ").length || 1,
            r = g.querySelectorAll(".card").length % cols;
        if (!r) return;
        g.insertAdjacentHTML(
            "beforeend",
            `<div class="join" style="grid-column:span ${cols - r}"><h2>متجرك مكانه هنا</h2><button class="btn" data-reg>سجّل متجرك</button></div>`,
        );
    }
    let W = innerWidth;
    __on(window, "resize", () => {
        if (innerWidth != W) {
            W = innerWidth;
            draw();
        }
    });
    const promo = (before, img, t, p, b, attr) =>
        before.insertAdjacentHTML(
            "beforebegin",
            `<div class="promo" style="background-image:linear-gradient(270deg,#000d 35%,#0002),url('${U(F[img])}')"><div><h2>${t}</h2><p>${p}</p></div><button class="btn" ${attr}>${b}</button></div>`,
        );
    promo(
        $("#offers").previousElementSibling,
        "grill",
        "اطلب أكثر، اكسب أكثر",
        "٥٪ نقاط على كل طلب",
        "اطلب الآن",
        'data-go="الكل"',
    );
    promo(
        $("#picks").previousElementSibling,
        "sweet",
        "حلّي يومك",
        "حلويات وقهوة لين بابك",
        "تصفّح المقاهي",
        'data-go="مقهى"',
    );
    promo(
        $(".reward"),
        "pizza",
        "لمّة اليوم علينا",
        "توصيل أول طلب مجاني",
        "اختر مطعمك",
        'data-go="مطعم"',
    );
    const form = (t, fields, x, l) =>
        show(
            `<div class="pad frm">${back}<h2>${t}</h2>${fields.map((f) => `<input placeholder="${f}" aria-label="${f}">`).join("")}${btn(x, l)}</div>`,
        );
    const auth = (on) => {
        setTimeout(() => sync(on));
        $("#login").hidden = on;
        $("#user").hidden = !on;
        $("#who").textContent = on ? "Ahmed Nasser mostafa" : "أهلاً بك، زائر";
    };
    __on(document, "click", (e) => {
        if (e.target.closest("#login"))
            form("تسجيل الدخول", ["رقم الجوال"], "signin", "دخول");
        if (e.target.closest("[data-reg]"))
            form(
                "سجّل متجرك",
                ["اسمك", "اسم المتجر", "المدينة", "رقم الجوال"],
                "send",
                "أرسل الطلب",
            );
        const x = e.target.closest("[data-x]")?.dataset.x;
        if (x == "signin" || x == "send") {
            if (
                [...document.querySelectorAll(".frm input")].some(
                    (i) => !i.value.trim(),
                )
            )
                return toast("اكمل كل الخانات");
            if (x == "signin") auth(true);
            close();
            toast(
                x == "signin"
                    ? "أهلاً بك (دخول تجريبي)"
                    : "تم (نموذج تجريبي، لم يُرسل)",
            );
        }
        if (e.target.closest('[data-link="تسجيل الخروج"]'))
            setTimeout(() => {
                auth(false);
                toast("تم تسجيل الخروج");
            });
    });
    draw();
    window.lucide && lucide.createIcons();

    $("#picks").innerHTML = [
        [
            "مندي لحم",
            "مطعم السفرة",
            45,
            "cooking-pot",
            "1603133872878-684f208fb84b",
        ],
        ["مشاوي مشكلة", "مطعم المائدة", 52, "flame", "1555939594-58d7cb561ad1"],
        [
            "برجر لحم",
            "مطعم دار الضيافة",
            28,
            "sandwich",
            "1568901346375-23c9450c58cd",
        ],
        ["ريش مشوية", "مطعم ليالي نجد", 60, "flame", "1544025162-d76694265947"],
        ["لاتيه", "مقهى الهيل", 19, "coffee", "1541167760496-1628856ab772"],
        [
            "كولد برو",
            "محمصة المزاج",
            24,
            "cup-soda",
            "1517701550927-30cf4ba1dba5",
        ],
        [
            "تشيز كيك",
            "قهوة الصباح",
            27,
            "cake-slice",
            "1533134242443-d4fd215305ad",
        ],
        ["براوني", "مقهى رواق", 22, "cookie", "1606313564200-e75d5e30476c"],
    ]
        .map(
            ([n, v, p, i, m], k) =>
                `<article class="card" data-img="${m}"><div class="art" style="${col(k)}">${ic(i)}</div><h3>${n}</h3><div class="meta">${v}</div><div class="price"><span><b>${p}</b> ر.س</span>${add}</div></article>`,
        )
        .join("");
    const store = ([n], k) =>
        `<article class="card"><div class="art brand" data-p="1">${logo(n)}</div><h3>${n}</h3><div class="meta">${ic("clock")}${15 + k * 5} دقيقة</div></article>`;
    $("#feat").innerHTML = [
        ["بيت المندي", "cooking-pot", "1603133872878-684f208fb84b"],
        ["برجر الحارة", "sandwich", "1571091718767-18b5b1457add"],
        ["حلويات الشام", "cake-slice", "1551024506-0bccd828d307"],
        ["أسواق الخير", "shopping-cart", "1578916171728-46686eac8d58"],
    ]
        .map(store)
        .join("");
    $("#rand").innerHTML = [
        ["مشويات الجمر", "flame", "1555939594-58d7cb561ad1"],
        ["مطبخ جدتي", "soup", "1476224203421-9ac39bcb3327"],
        ["صيدلية الشفاء", "pill", "1471864190281-a93a3070b6de"],
        ["ماركت الحي", "shopping-basket", "1542838132-92c53300491e"],
        ["كنافة وأكثر", "cake-slice", "1571877227200-a0d98ea607e9"],
        ["خدمات البيت", "house", "1581578731548-c64695cc6952"],
        ["سريع ولذيذ", "sandwich", "1550547660-d9450f859349"],
        ["طيبات البيت", "soup", "1512058564366-18510be2db19"],
    ]
        .sort(() => Math.random() - 0.5)
        .slice(0, 4)
        .map(store)
        .join("");
    const IDS =
        "1504328345606-18bbc8c9d7d1 1581578731548-c64695cc6952 1587854692152-cbe660dbde88 1471864190281-a93a3070b6de 1542838132-92c53300491e 1578916171728-46686eac8d58 1551024506-0bccd828d307 1571877227200-a0d98ea607e9 1571091718767-18b5b1457add 1550547660-d9450f859349 1476224203421-9ac39bcb3327 1473093295043-cdd812d0e601 1603133872878-684f208fb84b 1512058564366-18510be2db19 1544025162-d76694265947 1555939594-58d7cb561ad1 1495474472287-4d71bcdd2085 1554118811-1e0d58224f24 1414235077428-338989a2e8c0 1517248135467-4c7edcad34c4".split(
            " ",
        );
    const TR =
        "1533134242443-d4fd215305ad 1541167760496-1628856ab772 1565958011703-44f9829ba187 1461023058943-07fcbe16d735 1524351199678-941a58a3df50 1509042239860-f550ce710b93 1578985545062-69928b1d9587 1517701550927-30cf4ba1dba5 1606313564200-e75d5e30476c 1567620905732-2d1ec7ab7445 1461023058943-07fcbe16d735 1501339847302-ac426a4a7cbb".split(
            " ",
        );
    const ST =
        "1555396273-367ea4eb4db5 1552566626-52f8b828add9 1517248135467-4c7edcad34c4 1414235077428-338989a2e8c0 1554118811-1e0d58224f24 1501339847302-ac426a4a7cbb 1559925393-8be0ec4767c8 1495474472287-4d71bcdd2085 1542838132-92c53300491e".split(
            " ",
        );
    var lastImg = "";
    const favs = new Set();
    function paint() {
        [
            ["#offers", IDS],
            ["#trend", TR],
            ["#grid", ST],
            [".two", TR],
            ["#picks", TR],
            ["#feat", ST],
            ["#rand", ST],
        ].forEach(([s, L]) =>
            document.querySelectorAll(s + " .card").forEach((c, i) => {
                if (c.dataset.live !== undefined) return;
                const a = c.querySelector(".art"),
                    n = c.querySelector("h3").textContent,
                    k =
                        n +
                        "|" +
                        (s == "#trend" || s == "#picks"
                            ? c.querySelector(".meta").textContent
                            : "");
                const src = U(
                    c.dataset.img ||
                        L[
                            s == "#grid"
                                ? Math.max(
                                      0,
                                      P.findIndex((p) => p[0] == n),
                                  )
                                : i % L.length
                        ],
                );
                if (!a.classList.contains("brand") && a.dataset.src != src) {
                    a.dataset.src = src;
                    a.classList.add("sk");
                    const m = new Image();
                    m.onerror = () => a.classList.remove("sk");
                    m.onload = () => {
                        a.classList.remove("sk");
                        a.style.backgroundImage = `url("${src}")`;
                        a.classList.add("ph");
                    };
                    m.src = src;
                }
                if (!a.querySelector(".fav")) {
                    a.insertAdjacentHTML(
                        "beforeend",
                        `<span class="fav" data-fav>${ic("heart")}</span>`,
                    );
                    window.lucide && lucide.createIcons();
                }
                c.dataset.k = k;
                a.querySelector(".fav").classList.toggle("on", favs.has(k));
            }),
        );
    }
    new MutationObserver(paint).observe($("#grid"), { childList: true });
    paint();
    __on(
        document,
        "click",
        (e) => {
            const a = e.target
                .closest(".card,[data-item]")
                ?.querySelector(".art");
            if (a) lastImg = a.style.backgroundImage;
        },
        true,
    );
    $("#side")
        .querySelector(".sh-top")
        .insertAdjacentHTML(
            "afterend",
            "<small>الأقسام</small>" + links(cats) + "<small>حسابك</small>",
        );
    $("#more")?.remove();
    document.querySelectorAll("main>.head").forEach((hd) => {
        const s = document.createElement("section");
        s.className = "sec";
        hd.before(s);
        let x = hd;
        while (x && (x == hd || x.matches(".chips,.row,.grid"))) {
            const nx = x.nextElementSibling;
            s.append(x);
            x = nx;
        }
        const box = s.lastElementChild;
        hd.querySelector("button")?.remove();
        const b = document.createElement("button");
        b.className = "see";
        b.setAttribute("aria-label", "مشاهدة الكل");
        b.innerHTML = ic("arrow-left");
        b.onclick = () => (s.classList.contains("cur") ? leave() : enter(s));
        hd.append(b);
    });
    document
        .querySelectorAll(".promo")
        .forEach((p, i) => p.classList.add("p" + (i % 3)));
    $(".search").insertAdjacentHTML("beforeend", '<div id="sug"></div>');
    const DB = [
        ...P.map((p) => [p[0], p[3], 0]),
        ...offers.map((o) => [o[0], o[1] + " ر.س", +o[1]]),
        ...trend.map((t) => [t[0], t[1], t[2]]),
    ];
    $("#q").addEventListener("input", () => {
        const q = $("#q").value.trim().toLowerCase();
        $("#sug").innerHTML = q
            ? DB.map((d, i) => [d, i])
                  .filter(([d]) =>
                      (d[0] + " " + d[1] + " " + en(d[0]))
                          .toLowerCase()
                          .includes(q),
                  )
                  .slice(0, 8)
                  .map(
                      ([d, i]) =>
                          `<button data-db="${i}" ${d[3] || ""}><b>${d[0]}</b><span>${d[1]}</span></button>`,
                  )
                  .join("") || '<p class="pad">لا توجد نتائج</p>'
            : "";
    });
    function wish() {
        show(
            `<div class="pad">${back}<h2>المفضلة</h2>${[...favs].map((k) => `<div class="ln">${ic("heart")}<b>${k.split("|")[0]}</b><span>${k.split("|")[1]}</span></div>`).join("") || "<p>دوس على القلب في أي منتج عشان تحفظه هنا.</p>"}</div>`,
        );
    }
    __on(document, "click", (e) => {
        const t = e.target,
            f = t.closest("[data-fav]");
        if (f) {
            const k = f.closest("[data-k]").dataset.k;
            favs.has(k) ? favs.delete(k) : favs.add(k);
            f.classList.toggle("on");
            $("#wn").textContent = favs.size;
        }
        if (t.closest('#wish,[data-link="المفضلة"]')) wish();
        const d = t.closest("[data-db]");
        if (d && !DB[d.dataset.db][3]) {
            const [n, , p] = DB[d.dataset.db];
            lastImg = "";
            if (p) {
                cur = {
                    img: "var(--grad)",
                    n,
                    p,
                    size: 0,
                    ex: 0,
                    q: 1,
                    drink: /لاتيه|قهوة|برو|مقهى/.test(n),
                };
                itemView();
            } else vendor(n, /مقهى|محمصة|قهوة/.test(n));
        }
        if (!t.closest("#q")) $("#sug").innerHTML = "";
    });
    const D =
        "سفرة:Sofra|مطاعم ومقاهي قريبة منك:Restaurants & cafés near you|عروض توفّر لك:Deals for you|الأكثر رواجاً:Trending|مشاهدة الكل:See all|عرض أقل:Show less|تسجيل الدخول:Log in|تسجيل الخروج:Log out|سجّل متجرك:Add your store|ابحث عن مطعم أو أكلة أو منطقة:Search food, places or areas|جوعان؟ أول طلب توصيله علينا:Hungry? First delivery is on us|من مطاعم ومقاهي حيّك لين بابك:From local places to your door|اطلب الآن:Order now|خصومات لحد 25%:Up to 25% off|شوف العروض:View deals|اطلب أكثر، اكسب أكثر:Order more, earn more|٥٪ نقاط على كل طلب:5% points on every order|حلّي يومك:Sweeten your day|حلويات وقهوة لين بابك:Sweets and coffee delivered|تصفّح المقاهي:Browse cafés|لمّة اليوم علينا:Tonight’s gathering|توصيل أول طلب مجاني:Free first delivery|اختر مطعمك:Pick a restaurant|كاش باك على كل طلب:Cashback on every order|العب واكسب:Play & win|رصيدك الحالي:Your balance|نقطة:points|الأقسام:Categories|حسابك:Your account|حسابي:My account|طلباتي:My orders|المفضلة:Favourites|عناويني:Addresses|المحفظة والنقاط:Wallet & points|الرئيسية:Home|المتاجر:Stores|السلة:Cart|العروض:Deals|مطعم السفرة:Al Sofra Restaurant|مطعم المائدة:Al Maeda Restaurant|مطعم دار الضيافة:Dar Al Diyafa|مطعم ليالي نجد:Layali Najd|مقهى الهيل:Al Heil Café|محمصة المزاج:Mazaj Roastery|قهوة الصباح:Morning Coffee|مقهى رواق:Rawaq Café|متجر سعود:Saud Store|تشيز كيك:Cheesecake|لاتيه:Latte|براوني:Brownie|كيك التمر:Date cake|كولد برو:Cold brew|قهوة سعودية:Saudi coffee|مطعم:Restaurants|مقهى:Cafés|مشويات:Grills|مندي:Mandi|أكل شعبي:Traditional|وجبات سريعة:Fast food|حلويات:Sweets|سوبر ماركت:Supermarket|صيدلية:Pharmacy|خدمات:Services|قريباً:Soon|الكل:All|الأشهر:Popular|مفتوح الآن:Open now|الرياض:Riyadh|الخبر:Khobar|جدة:Jeddah|الدمام:Dammam|دقيقة:min|ر.س:SAR|خصم:Off|أضف للسلة:Add to cart|الحجم:Size|صغير:Small|وسط:Medium|كبير:Large|إضافات:Extras|المكونات:Ingredients|سعرة:kcal|سلتي:My cart|أكّد الطلب:Place order|الإجمالي:Total|ابدأ الآن:Get started|أكل طازج، يوصلك بسرعة:Fresh food, delivered fast"
            .split("|")
            .map((x) => x.split(":"))
            .sort((a, b) => b[0].length - a[0].length);
    function en(s) {
        D.forEach(([a, b]) => (s = s.split(a).join(b)));
        return s;
    }
    let isEn = false;
    const orig = new Map();
    function translate() {
        if (!isEn) return;
        const w = document.createTreeWalker(document.body, 4);
        let n;
        while ((n = w.nextNode())) {
            if (n.parentNode.closest("script")) continue;
            const v = en(n.nodeValue);
            if (v != n.nodeValue) {
                orig.set(n, n.nodeValue);
                n.nodeValue = v;
            }
        }
        document.querySelectorAll("input[placeholder]").forEach((i) => {
            i.dataset.ar = i.dataset.ar || i.placeholder;
            i.placeholder = en(i.dataset.ar);
        });
    }
    new MutationObserver(translate).observe(document.body, {
        childList: true,
        subtree: true,
    });
    $("#lang").onclick = () =>
        loader(() => {
            isEn = !isEn;
            const r = document.documentElement;
            r.lang = isEn ? "en" : "ar";
            r.dir = isEn ? "ltr" : "rtl";
            $("#lang").textContent = isEn ? "ع" : "EN";
            if (isEn) translate();
            else {
                orig.forEach((v, n) => (n.nodeValue = v));
                orig.clear();
                document
                    .querySelectorAll("[data-ar]")
                    .forEach((i) => (i.placeholder = i.dataset.ar));
            }
        });
    if (!sessionStorage.getItem("splash"))
        setTimeout(
            () =>
                sessionStorage.setItem("splash", 1) ||
                show(
                    `<div class="splash"><div class="mos">${[TR[6], IDS[8], IDS[15]].map((i) => `<i style="background-image:url('${U(i)}')"></i>`).join("")}</div><h2>أكل طازج، يوصلك بسرعة</h2><p>اطلب من مطاعم ومقاهي حيّك وتابع طلبك لين بابك.</p><div class="feat"><span>${ic("bike")}تتبّع مباشر</span><span>${ic("percent")}عروض يومية</span><span>${ic("gift")}نقاط مكافآت</span></div>${btn("close", "ابدأ الآن")}</div>`,
                ),
            1500,
        );

    window.lucide && lucide.createIcons();

    function loader(act) {
        $("#load")?.remove();
        root.insertAdjacentHTML(
            "beforeend",
            `<div id="load" role="status" aria-label="Loading"><svg viewBox="0 0 240 150" fill="none" stroke-linecap="round" aria-hidden="true"><path class="wind" d="M4 60h60M0 82h48M14 104h40" stroke="#ffb627" stroke-width="5"/><g class="ride"><path class="steam" d="M82 34q-8-8 0-16M100 34q-8-8 0-16" stroke="#ff8a3d" stroke-width="4"/><rect x="66" y="42" width="52" height="44" rx="9" fill="#e2330f"/><path d="M80 56v14q8 6 8-6M104 54v22" stroke="#fff" stroke-width="3"/><path d="M70 112q4-24 32-22h24l14 20h24l12-42" stroke="#ff6a1a" stroke-width="13"/><path d="M178 68h16" stroke="#2a1a14" stroke-width="7"/><path d="M132 46l24 24 24 2M134 50l-4 36 22 8v18" stroke="#2a1a14" stroke-width="11"/><circle cx="134" cy="30" r="14" fill="#ffb627"/><path d="M134 26h16" stroke="#2a1a14" stroke-width="5"/></g><g stroke="#2a1a14" stroke-width="7"><g class="wh"><circle cx="86" cy="120" r="17"/><path d="M86 106v28M72 120h28" stroke-width="3"/></g><g class="wh"><circle cx="184" cy="120" r="17"/><path d="M184 106v28M170 120h28" stroke-width="3"/></g></g><path class="wind" d="M20 142h200" stroke="#8a8a8f66" stroke-width="3"/></svg><b>سفرة</b></div>`,
        );
        const l = $("#load");
        if (act) setTimeout(act, 450);
        setTimeout(() => l.remove(), 1500);
    }
    new MutationObserver(paint).observe($("#sh"), { childList: true });
    const cg = document.createElement("div");
    cg.className = "cg";
    const cl = [...$("#side").querySelectorAll("a")].slice(0, cats.length);
    cl[0].before(cg);
    cg.append(...cl);
    cl.slice(2).forEach((x) => {
        x.classList.add("lk");
        x.insertAdjacentHTML(
            "beforeend",
            `<span class="lock">${ic("lock")}</span>`,
        );
    });
    $("#side").insertAdjacentHTML(
        "beforeend",
        '<button class="btn" data-reg style="width:100%;margin-top:12px">سجّل متجرك</button>',
    );
    D.push(
        ..."صنايعي سريع:Quick Handyman|خدمات البيت:Home Services|صيدلية العافية:Al Afia Pharmacy|صيدلية الشفاء:Al Shifa Pharmacy|ماركت الحي:Neighbourhood Market|أسواق الخير:Al Khair Market|حلويات الشام:Sham Sweets|كنافة وأكثر:Kunafa & More|سريع ولذيذ:Fast & Tasty|برجر الحارة:Hara Burger|طيبات البيت:Home Treats|مطبخ جدتي:Grandma’s Kitchen|بيت المندي:Mandi House|مندي الأصالة:Asala Mandi|مشويات الديرة:Deera Grills|مشويات الجمر:Ember Grills|محضّر طازج من حبوب مختارة، ويقدّم حسب اختيارك.:Freshly made from selected beans.|محضّر طازج وقت الطلب بمكونات مختارة.:Made fresh to order.|ملاحظات للمطعم:Notes for the kitchen|تفاصيل المنتج تجريبية:Sample product details|صوص إضافي:Extra sauce|شوت إسبريسو:Espresso shot|دقيق:Flour|زبدة:Butter|حليب:Milk|بيض:Egg|قهوة:Coffee|ثلج:Ice|المجموع:Subtotal|التوصيل:Delivery|رسوم الخدمة:Service fee|مجاني لأول طلب:Free on first order|الدفع بالبطاقة:Card payment|سلتك فاضية، أضف أول طلب.:Your cart is empty.|تصفّح المطاعم:Browse restaurants|انضاف للسلة:Added to cart|متجرك مكانه هنا:Your store here|دوس على القلب في أي منتج عشان تحفظه هنا.:Tap a heart to save it here.|تتبّع مباشر:Live tracking|عروض يومية:Daily deals|نقاط مكافآت:Reward points|اطلب من مطاعم ومقاهي حيّك وتابع طلبك لين بابك.:Order from local places and track it to your door.|باقي:Ends in|يوم على نهاية العروض:days|أهلاً بك، زائر:Welcome, guest"
            .split("|")
            .map((x) => x.split(":")),
    );
    D.push(
        ..."ترشيحات من كل مطعم:A pick from every restaurant|متاجر مميزة:Featured stores|اكتشف على ذوقك:Discover for you|مندي لحم:Lamb mandi|مشاوي مشكلة:Mixed grill|برجر لحم:Beef burger|ريش مشوية:Grilled chops"
            .split("|")
            .map((x) => x.split(":")),
    );
    D.sort((a, b) => b[0].length - a[0].length);

    const ac = document.createElement("div");
    ac.className = "ac";
    const al = [...$("#side").querySelectorAll(":scope>a")];
    al[0].before(ac);
    ac.append(...al);
    $("#side").insertAdjacentHTML(
        "beforeend",
        '<button class="btn" id="slog">تسجيل الدخول</button>',
    );
    $("#slog").onclick = () => (logged ? auth(false) : $("#login").click());
    $("#lang").insertAdjacentHTML(
        "beforebegin",
        `<button class="ib sq" id="sq" aria-label="البحث" aria-expanded="true">${ic("search")}</button>`,
    );
    $("#sq").onclick = () => {
        const off = $("header").classList.toggle("nos");
        $("#sq").setAttribute("aria-expanded", !off);
        $("#sug").innerHTML = "";
        if (!off) $("#q").focus();
    };
    function enter(s) {
        leave();
        document.body.classList.add("page");
        s.classList.add("cur");
        const box = s.querySelector(".row,.grid");
        box.classList.add("all");
        s.querySelector(".see").innerHTML = ic("chevron-right");
        s.insertAdjacentHTML(
            "beforeend",
            '<button class="btn home">عرض أقل والرجوع للرئيسية</button>',
        );
        s.querySelector(".home").onclick = leave;
        location.hash = "section";
        draw();
        scrollTo(0, 0);
        window.lucide && lucide.createIcons();
    }
    function leave() {
        const s = $(".sec.cur");
        if (!s) return;
        s.classList.remove("cur");
        document.body.classList.remove("page");
        s.querySelector(".row,.grid").classList.remove("all");
        s.querySelector(".see").innerHTML = ic("arrow-left");
        s.querySelector(".home").remove();
        if (location.hash) history.back();
        draw();
        s.scrollIntoView();
        window.lucide && lucide.createIcons();
    }
    __on(window, "hashchange", () => {
        if (!location.hash) leave();
    });
    __on(
        document,
        "click",
        (e) => {
            if (
                e.target.closest(
                    "[data-go],[data-jump],[data-top],[data-link]",
                ) &&
                $(".sec.cur")
            )
                leave();
        },
        true,
    );
    D.push(
        ..."مطاعم ومتاجر مميزة:Featured restaurants & stores|ينتهي خلال:Ends in|ساعة:hrs|ثانية:sec|يوم:days|وفّر:Save|السفرة:Al Sofra|المائدة:Al Maeda|دار الضيافة:Dar Al Diyafa|ليالي نجد:Layali Najd|، بيانات تجريبية:, sample data|الرياض، حي العليا (عنوان تجريبي):Al Olaya, Riyadh (sample address)|المنتجات والخدمات:Products & services"
            .split("|")
            .map((x) => x.split(":")),
    );
    D.push(["عرض أقل والرجوع للرئيسية", "Show less and go home"]);
    D.sort((a, b) => b[0].length - a[0].length);

    let logged = false;
    function sync(on) {
        logged = on;
        $("#slog").textContent = on ? "تسجيل الخروج" : "تسجيل الدخول";
        $("#snew").hidden = on;
    }
    $("#slog").insertAdjacentHTML(
        "afterend",
        '<button class="btn" id="snew" style="width:100%;margin-top:8px;background:#241a15">إنشاء حساب</button>',
    );
    $("#snew").onclick = () =>
        show(
            `<div class="pad frm">${back}<h2>إنشاء حساب</h2><input placeholder="اسمك"><input placeholder="رقم الجوال">${btn("signup", "إنشاء الحساب")}</div>`,
        );
    if (matchMedia("(max-width:900px)").matches) {
        $("header").classList.add("nos");
        $("#sq").setAttribute("aria-expanded", false);
    }
    function extras() {
        document.querySelectorAll("#feat .art,#trend .art").forEach((a) => {
            if (!a.querySelector(".crown"))
                a.insertAdjacentHTML(
                    "beforeend",
                    `<span class="crown">${ic("crown")}</span>`,
                );
        });
        window.lucide && lucide.createIcons();
    }
    new MutationObserver(extras).observe($("#grid"), { childList: true });
    ["#feat", "#trend"].forEach((x) => {
        const g = $(x).closest(".sec");
        g.classList.add("gold");
        g.querySelector("h2").insertAdjacentHTML("afterbegin", ic("crown"));
    });
    extras();
    const ds = $("#offers").closest(".sec");
    ds.classList.add("deals");
    ds.querySelector("h2").insertAdjacentHTML("afterbegin", ic("flame"));
    ds.querySelector(".head").insertAdjacentHTML(
        "afterend",
        `<div class="timer"><span class="tl">ينتهي خلال</span>${["يوم", "ساعة", "دقيقة", "ثانية"].map((u) => `<span class="tu"><b class="en">00</b><small>${u}</small></span>`).join("")}</div>`,
    );
    const tick = () => {
        const d = Math.max(
            0,
            ((new Date("2027-01-22") - new Date()) / 1000) | 0,
        );
        [
            (d / 86400) | 0,
            ((d / 3600) % 24) | 0,
            ((d / 60) % 60) | 0,
            d % 60,
        ].forEach((v, i) => {
            const b = ds.querySelectorAll(".tu b")[i],
                t = String(v).padStart(2, "0");
            if (b.textContent != t) b.textContent = t;
        });
    };
    tick();
    setInterval(tick, 1000);
    function fly(from, to, i) {
        const a = from.getBoundingClientRect(),
            b = to.getBoundingClientRect(),
            x = b.left - a.left,
            y = b.top - a.top;
        [0, 70, 140].forEach((delay, k) => {
            const d = document.createElement("span");
            d.className = "dot";
            d.innerHTML = k ? "" : ic(i);
            d.style.cssText = `left:${a.left}px;top:${a.top}px`;
            root.append(d);
            window.lucide && lucide.createIcons();
            if (!d.animate) return d.remove();
            d.animate(
                [
                    { transform: `scale(${1 - k * 0.3})` },
                    {
                        transform: `translate(${x * 0.35}px,${Math.min(y, 0) - 90}px) scale(${1.25 - k * 0.3})`,
                        offset: 0.45,
                    },
                    { transform: `translate(${x}px,${y}px) scale(.3)` },
                ],
                {
                    duration: 750,
                    delay,
                    easing: "ease-in-out",
                    fill: "backwards",
                },
            ).onfinish = () => {
                d.remove();
                if (!k)
                    to.animate(
                        [{ scale: 1 }, { scale: 1.4 }, { scale: 1 }],
                        350,
                    );
            };
        });
    }
    const target = (s, t) => {
        const e = $(s);
        return e.getBoundingClientRect().width ? e : $(t);
    };
    __on(
        document,
        "click",
        (e) => {
            const a = e.target.closest("[data-add],[data-x=put]"),
                f = e.target.closest("[data-fav]");
            if (a)
                fly(a, target("#cart", ".tabs [data-x=cart]"), "shopping-bag");
            if (f && !f.classList.contains("on"))
                fly(f, target("#wish", ".tabs button:last-child"), "heart");
            const t = e.target.closest(".tabs button");
            if (t)
                document
                    .querySelectorAll(".tabs button")
                    .forEach((b) => b.classList.toggle("on", b == t));
            const x = e.target.closest("[data-x]")?.dataset.x,
                m = e.target.closest("[data-sec]");
            if (m)
                $("#m" + m.dataset.sec).scrollIntoView({ behavior: "smooth" });
            if (x == "call" || x == "wa")
                toast("أضف رقم المطعم الحقيقي لتفعيل التواصل");
            if (x == "chat")
                show(
                    `<div class="pad frm">${back}<h2>محادثة المطعم</h2><div class="ln">أهلاً، كيف نقدر نخدمك؟</div><input placeholder="اكتب رسالتك">${btn("msg", "إرسال")}</div>`,
                );
            if (x == "msg") toast("محادثة تجريبية، لم تُرسل الرسالة");
            if (x == "signup") {
                if (
                    [...document.querySelectorAll(".frm input")].some(
                        (i) => !i.value.trim(),
                    )
                )
                    return toast("اكمل كل الخانات");
                auth(true);
                close();
                toast("تم إنشاء حساب تجريبي");
            }
        },
        true,
    );
    $(".tabs button").classList.add("on");
    D.push(
        ..."إنشاء حساب:Create account|إنشاء الحساب:Create account|المنيو:Menu|اتصال:Call|واتساب:WhatsApp|محادثة:Chat|الأطباق الرئيسية:Main dishes|المشويات:Grills|قهوة ساخنة:Hot coffee|مشروبات باردة:Cold drinks|مشروبات:Drinks|كبسة دجاج:Chicken kabsa|كنافة:Kunafa|عصير ليمون:Lemonade|مشروب غازي:Soft drink|آيس لاتيه:Iced latte"
            .split("|")
            .map((x) => x.split(":")),
    );
    D.sort((a, b) => b[0].length - a[0].length);
    Object.values(MENUS)
        .flat()
        .forEach((m) =>
            m[3].split(",").forEach((x) => {
                const [a, e] = x.split(":");
                D.push([a, e]);
            }),
        );
    D.push(["ملاحظات", "Notes"], ["السابق", "Previous"], ["التالي", "Next"]);
    D.sort((a, b) => b[0].length - a[0].length);
    if (!sessionStorage.getItem("loaded")) {
        sessionStorage.setItem("loaded", 1);
        loader();
    }
    window.lucide && lucide.createIcons();

    const esc = (v) =>
        String(v ?? "").replace(
            /[&<>"'`]/g,
            (c) => "&#" + c.charCodeAt(0) + ";",
        );
    const TYPE_ICONS = {
        Restaurant: "utensils",
        Café: "coffee",
        Grills: "flame",
        Mandi: "cooking-pot",
        "Traditional food": "soup",
        "Fast food": "sandwich",
        Desserts: "cake-slice",
        Supermarket: "shopping-cart",
        Pharmacy: "pill",
        Services: "wrench",
    };
    const typeIcon = (t) => TYPE_ICONS[t.name_en] || "store";
    const pic = (u) =>
        u
            ? ' style="background-image:url(&quot;' +
              esc(encodeURI(u)) +
              '&quot;)"'
            : "";

    function setData(d, has, money) {
        const on = (t) => Number(t.is_active) === 1;
        const types = d.store_types,
            open = types.filter(on);
        const openIds = new Set(open.map((t) => t.id));
        const stores = d.stores.filter(
            (x) => x.type_id == null || openIds.has(x.type_id),
        );
        const isOpen = (x) => x.is_open === true && !!x.is_accepting;
        const best = (a, b) => (b.rating ?? 0) - (a.rating ?? 0);
        const heart = (on_, attr = "") =>
            '<span class="fav' +
            (on_ ? " on" : "") +
            '" data-fav ' +
            attr +
            ">" +
            ic("heart") +
            "</span>";
        const storeCard = (x, k) =>
            '<article class="card" data-live data-store="' +
            esc(x.slug) +
            '"><div class="art brand" data-p="1">' +
            storeLogo(x, k) +
            (x.rating
                ? '<span class="tag">★ ' + esc(x.rating) + "</span>"
                : "") +
            heart(has(x.slug), 'data-slug="' + esc(x.slug) + '"') +
            "</div><h3>" +
            esc(x.name) +
            '</h3><div class="meta">' +
            ic("map-pin") +
            esc(x.city || x.area) +
            (x.delivery_minutes
                ? ic("clock") + esc(x.delivery_minutes) + " دقيقة"
                : "") +
            '<span class="' +
            (isOpen(x) ? "st" : "") +
            '">' +
            (isOpen(x) ? "مفتوح الآن" : "مغلق") +
            "</span></div></article>";
        const productCard = (p, k) =>
            '<article class="card" data-live data-prod="' +
            keep(p, p.store) +
            '" data-k="' +
            esc(p.name + "|" + p.store.name) +
            '"><div class="art" data-p="1"' +
            art(p.image_url, k) +
            ">" +
            heart(false) +
            "</div><h3>" +
            esc(p.name) +
            '</h3><div class="meta">' +
            esc(p.store.name) +
            '</div><div class="price"><span><b>' +
            esc(money(p.price, p.currency)) +
            '</b></span><button class="add">' +
            ic("plus") +
            "</button></div></article>";
        const offerCard = (o) => {
            const price = o.price ?? o.offer_price,
                old = o.old_price ?? o.original_price;
            const pct =
                price && old > price ? Math.round((1 - price / old) * 100) : 0;
            return (
                '<article class="card offer" data-live data-store="' +
                esc(o.store.slug) +
                '" data-k="' +
                esc((o.title ?? o.name ?? "") + "|" + o.store.name) +
                '"><div class="art brand deal" data-p="1">' +
                (pct
                    ? '<span class="tag">خصم <b>' + pct + "%</b></span>"
                    : '<span class="tag">عرض</span>') +
                '<span class="seal" style="--bg:#7a1208;--fg:#ffd77a">' +
                ic("store") +
                "</span>" +
                heart(false) +
                "</div><h3>" +
                esc(o.title ?? o.name ?? o.store.name) +
                "</h3>" +
                (pct
                    ? '<div class="save">وفّر ' +
                      +(old - price).toFixed(2) +
                      " ر.س</div>"
                    : "") +
                '<div class="price"><span>' +
                (price
                    ? "<b>" +
                      esc(price) +
                      "</b> ر.س" +
                      (pct ? "<s>" + esc(old) + "</s>" : "")
                    : esc(o.store.name)) +
                '</span><button class="add">' +
                ic("plus") +
                "</button></div></article>"
            );
        };
        // لو القسم مفيهوش بيانات من السيرفر بنسيب التجريبي زي ما هو
        const fillRow = (sel, list, card) => {
            if (list.length) $(sel).innerHTML = list.map(card).join("");
        };
        fillRow("#feat", [...stores].sort(best).slice(0, 4), storeCard);
        fillRow(
            "#rand",
            [...stores].sort(() => Math.random() - 0.5).slice(0, 4),
            storeCard,
        );
        fillRow("#trend", d.products.slice(0, 8), productCard);
        fillRow(
            "#picks",
            [
                ...new Map(d.products.map((p) => [p.store.slug, p])).values(),
            ].slice(0, 8),
            productCard,
        );
        fillRow("#offers", d.offers, offerCard);

        if (types.length) {
            $("#catRow").innerHTML = types
                .map(
                    (t, k) =>
                        '<button class="cat' +
                        (on(t) ? "" : " lk") +
                        '" ' +
                        (on(t)
                            ? 'data-type="' + esc(t.id) + '"'
                            : 'data-link="' + esc(t.name) + '"') +
                        ' style="' +
                        col(k) +
                        '"><div class="arch">' +
                        ic(typeIcon(t)) +
                        (on(t)
                            ? ""
                            : '<span class="lock">' + ic("lock") + "</span>") +
                        "</div><b>" +
                        esc(t.name) +
                        "</b>" +
                        (on(t) ? "" : '<div class="soon">قريباً</div>') +
                        "</button>",
                )
                .join("");
            document.querySelectorAll(".arch").forEach((a) => {
                const k = M[a.querySelector("[data-lucide]")?.dataset.lucide];
                if (k) {
                    bg(a, k);
                    a.classList.add("ph");
                }
            });
            $("#side .cg").innerHTML = types
                .map(
                    (t) =>
                        '<a href="#places" class="' +
                        (on(t) ? "" : "lk") +
                        '" ' +
                        (on(t)
                            ? 'data-type="' + esc(t.id) + '"'
                            : 'data-link="' + esc(t.name) + '"') +
                        ">" +
                        ic(typeIcon(t)) +
                        esc(t.name) +
                        (on(t)
                            ? ""
                            : '<span class="lock">' + ic("lock") + "</span>") +
                        "</a>",
                )
                .join("");
        }

        if (stores.length) {
            live = () => {
                const q = $("#q").value.trim().toLowerCase();
                const type = open.find(
                    (t) => String(t.id) === String(f) || t.name === f,
                );
                let list = stores.filter(
                    (x) =>
                        (!type || x.type_id === type.id) &&
                        [x.name, x.city, x.area]
                            .join(" ")
                            .toLowerCase()
                            .includes(q),
                );
                list =
                    f === "الأشهر"
                        ? list.sort(best)
                        : list.sort(
                              (a, b) =>
                                  Number(isOpen(b)) - Number(isOpen(a)) ||
                                  best(a, b),
                          );
                const chips = [
                    ["الكل", "الكل", "layout-grid"],
                    ...open.map((t) => [t.id, t.name, typeIcon(t)]),
                    ["الأشهر", "الأشهر", "flame"],
                ];
                $("#chips").innerHTML = chips
                    .map(
                        ([v, label, i]) =>
                            '<button class="' +
                            (String(v) === String(type ? type.id : f)
                                ? "on"
                                : "") +
                            '" data-f="' +
                            esc(v) +
                            '">' +
                            ic(i) +
                            esc(label) +
                            "</button>",
                    )
                    .join("");
                $("#grid").innerHTML =
                    list.map(storeCard).join("") ||
                    "<p>لا توجد نتائج. جرّب اسماً أو مدينة أخرى.</p>";
                fill();
                window.lucide && lucide.createIcons();
            };
            live();
            DB.length = 0;
            DB.push(
                ...stores.map((x) => [
                    esc(x.name),
                    esc(x.city),
                    0,
                    'data-store="' + esc(x.slug) + '"',
                ]),
                ...d.products.map((p) => [
                    esc(p.name),
                    esc(p.store.name),
                    0,
                    'data-prod="' + keep(p, p.store) + '"',
                ]),
            );
        }
        window.lucide && lucide.createIcons();
    }
    __on(document, "click", (e) => {
        const t = e.target.closest("[data-type]");
        if (t) {
            e.preventDefault();
            $("#side").classList.remove("show");
            go(t.dataset.type);
        }
    });

    function storeLogo(x, k) {
        return x.logo_url
            ? '<img src="' +
                  esc(x.logo_url) +
                  '" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">'
            : '<span class="lgo v' +
                  (k % 3) +
                  '" style="--bg:' +
                  C[k % 5][1] +
                  ';--fg:#fff1dc"><span class="em">' +
                  ic("store") +
                  "</span><b>" +
                  esc(x.name) +
                  "</b></span>";
    }
    function art(url, k) {
        return (
            ' style="' +
            col(k) +
            (url
                ? ";background-image:url(&quot;" +
                  esc(encodeURI(url)) +
                  "&quot;)"
                : "") +
            '"'
        );
    }
    function keep(p, store) {
        return items.push({ ...p, store }) - 1;
    }
    const icons = () => window.lucide && lucide.createIcons();
    const loading = () =>
        show(
            '<div class="pad">' +
                back +
                [200, 40, 120, 120]
                    .map(
                        (h) =>
                            '<div class="art sk" style="height:' +
                            h +
                            'px;margin-top:12px"></div>',
                    )
                    .join("") +
                "</div>",
        );
    let seq = 0;

    async function openStore(slug) {
        const mine = ++seq;
        loading();
        try {
            const body = await api.getStore(slug);
            if (mine !== seq || !$("#ov").classList.contains("on")) return;
            const st = body.store ?? body;
            let groups = body.categories ?? body.menu ?? st.categories ?? [];
            const flat = body.products ?? st.products;
            if (!groups.length && flat?.length)
                groups = [{ name: "المنتجات", products: flat }];
            groups = groups
                .map((g) => ({
                    name: g.name,
                    list: g.products ?? g.items ?? [],
                }))
                .filter((g) => g.list.length);
            const line = (i, v) =>
                v
                    ? '<div class="ln">' +
                      ic(i) +
                      "<span>" +
                      esc(v) +
                      "</span></div>"
                    : "";
            show(
                '<div class="cover"' +
                    art(st.cover_url, 0) +
                    ">" +
                    back +
                    '</div><div class="pad"><div class="logo2 brand">' +
                    storeLogo(st, 0) +
                    '</div><div class="center"><h2>' +
                    esc(st.name) +
                    "</h2><p>" +
                    (st.is_open && st.is_accepting !== false
                        ? "مفتوح الآن"
                        : "مغلق") +
                    "</p></div>" +
                    '<div class="contact">' +
                    [
                        ["call", "phone", "اتصال"],
                        ["wa", "message-circle", "واتساب"],
                        ["chat", "messages-square", "محادثة"],
                    ]
                        .map(([x, i, l]) => btn(x, ic(i) + l, x))
                        .join("") +
                    "</div>" +
                    line("map-pin", st.address_line ?? st.address ?? st.city) +
                    line("phone", st.phone) +
                    '<h2>المنيو</h2><div class="chips">' +
                    groups
                        .map(
                            (g, k) =>
                                '<button data-sec="' +
                                k +
                                '">' +
                                ic("utensils") +
                                esc(g.name) +
                                "</button>",
                        )
                        .join("") +
                    "</div>" +
                    groups
                        .map(
                            (g, k) =>
                                '<div class="mh" id="m' +
                                k +
                                '"><h3>' +
                                ic("utensils") +
                                " " +
                                esc(g.name) +
                                '</h3><span><button data-slide="-1">' +
                                ic("chevron-right") +
                                '</button><button data-slide="1">' +
                                ic("chevron-left") +
                                '</button></span></div><div class="two">' +
                                g.list
                                    .map(
                                        (p, j) =>
                                            '<div class="card" data-live data-prod="' +
                                            keep(p, st) +
                                            '" data-k="' +
                                            esc(p.name + "|" + st.name) +
                                            '"><div class="art" data-p="1"' +
                                            art(p.image_url, j) +
                                            "></div><h3>" +
                                            esc(p.name) +
                                            '</h3><div class="price"><b>' +
                                            esc(p.price) +
                                            ' ر.س</b><span class="add">' +
                                            ic("plus") +
                                            "</span></div></div>",
                                    )
                                    .join("") +
                                "</div>",
                        )
                        .join("") +
                    (groups.length ? "" : "<p>مفيش منتجات دلوقتي.</p>") +
                    btn("cart", "عرض السلة") +
                    "</div>",
            );
        } catch (e) {
            console.warn(e);
            if (mine === seq)
                show(
                    '<div class="pad">' +
                        back +
                        "<p>تعذر تحميل المتجر، اقفل وحاول تاني.</p></div>",
                );
        }
    }

    function openProduct(i) {
        const p = items[i],
            mine = ++seq;
        cur = {
            live: p,
            img: p.image_url
                ? 'url("' + encodeURI(p.image_url) + '")'
                : "var(--grad)",
            n: esc(p.name),
            p: Number(p.price),
            size: 0,
            ex: 0,
            q: 1,
            plain: 1,
        };
        itemView();
        const describe = (text) => {
            if (!text || mine !== seq || $("#live-desc") || !$(".dock")) return;
            $(".dock").insertAdjacentHTML(
                "beforebegin",
                '<p id="live-desc" style="margin:10px 0;line-height:1.8">' +
                    esc(text) +
                    "</p>",
            );
        };
        describe(p.description);
        api.getProduct(p.id)
            .then((b) => describe((b.product ?? b).description))
            .catch((e) => console.warn(e));
    }

    async function addLive(item) {
        try {
            await api.add(item.live.id, item.q);
            addItem(item.n, item.p, item.q);
            bag.find((x) => x.n === item.n && x.p === item.p).live = 1;
            cartView();
        } catch (e) {
            if (e?.response?.status === 401) {
                close();
                api.login();
            } else
                toast(esc(e?.response?.data?.message ?? "تعذرت الإضافة للسلة"));
        }
    }

    __on(document, "click", (e) => {
        if (!api || e.target.closest("[data-fav]")) return;
        const p = e.target.closest("[data-prod]"),
            st = e.target.closest("[data-store]");
        if (p) openProduct(+p.dataset.prod);
        else if (st) openStore(st.dataset.store);
        else return;
        icons();
    });

    return {
        setApi(a) {
            api = a;
        },
        setData,
        setCounts(c) {
            $("#count").textContent = c.cart || 0;
            $("#wn").textContent = c.wishlist || 0;
        },
        setUser(user) {
            auth(!!user);
            if (!user) return;
            const name = user.name || "";
            const chip = $("#user [data-drop]");
            chip.querySelector(".ic").textContent = name
                .charAt(0)
                .toUpperCase();
            chip.querySelector(".ic").nextSibling.textContent = name;
            $("#who").textContent = name;
            const link = (href, label, icon) => {
                if (!$('#user .menu [href="' + href + '"]'))
                    $("#user .menu").insertAdjacentHTML(
                        "afterbegin",
                        '<a href="' +
                            href +
                            '" data-to="' +
                            href +
                            '">' +
                            ic(icon) +
                            label +
                            "</a>",
                    );
            };
            if (user.stores && user.stores.length)
                link("/store/dashboard", "لوحة المتجر", "store");
            if (user.is_admin)
                link("/admin/dashboard", "لوحة الإدارة", "shield");
            window.lucide && lucide.createIcons();
        },
        apply(lang, theme) {
            document.documentElement.classList.toggle("dark", theme === "dark");
            const en_ = lang === "en";
            if (en_ === isEn) return;
            isEn = en_;
            document.documentElement.dir = en_ ? "ltr" : "rtl";
            $("#lang").textContent = en_ ? "ع" : "EN";
            if (en_) translate();
            else {
                orig.forEach((v, n) => (n.nodeValue = v));
                orig.clear();
                document
                    .querySelectorAll("[data-ar]")
                    .forEach((i) => (i.placeholder = i.dataset.ar));
            }
        },
        destroy() {
            ctrl.abort();
            timers.forEach(clearTimeout);
            observers.forEach((o) => o.disconnect());
            document.body.classList.remove("page");
            root.innerHTML = "";
        },
    };
}
