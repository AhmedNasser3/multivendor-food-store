// من فولدر الفرونت: node apply-shop.mjs
import fs from "node:fs";
import path from "node:path";

const files = fs.readdirSync("src", { recursive: true })
    .map((f) => path.join("src", String(f))).filter((f) => f.endsWith(".tsx"));
const find = (name) => {
    const f = files.find((f) => fs.readFileSync(f, "utf8").includes(`export default function ${name}(`));
    if (!f) throw new Error("page not found: " + name);
    return f;
};

let s;
const sub = (re, fn) => {
    if (!re.test(s)) throw new Error("not found: " + re);
    s = s.replace(re, fn);
};
const out = [];
const patch = (name, marker, edits) => {
    const file = find(name);
    s = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    if (s.includes(marker)) return console.log("already patched:", file);
    edits(file);
    out.push([file, s]);
};
const importActions = (file) => {
    const rel = path.relative(path.dirname(file), "src/shop/ProductActions").replace(/\\/g, "/");
    sub(/import axios.*\n/, (m) => m + `import ProductActions from "${rel.startsWith(".") ? rel : "./" + rel}";\n`);
};

patch("Header", "useCounts", () => {
sub(/import type \{ Portal \}.*\n/, (m) => m + 'import { useCounts } from "../shop/api";\n');
sub(/const \{ pathname \} = useLocation\(\);\n/, (m) => m + "    const counts = useCounts(user?.email ?? user?.name);\n");
sub(/\{showCart && \(/, (m) => `{user && portal === "customer" && (
                        <Link className="ib" to="/wishlist" aria-label={tx("المفضلة", "Wishlist")} title={tx("المفضلة", "Wishlist")}>
                            <Svg d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11Z" />
                            {counts.wishlist > 0 && <b>{counts.wishlist}</b>}
                        </Link>
                    )}

                    ${m}`);
sub(/\{cartCount > 0 && <b>\{cartCount\}<\/b>\}/, () => "{(cartCount || counts.cart) > 0 && <b>{cartCount || counts.cart}</b>}");
sub(/\{user && user\.stores\.length > 0 && \(/, (m) => `{user && (
                                            <Link className="pm-it" to="/orders" onClick={close}>
                                                <i className="pm-ic"><Svg d="M6 3h12v18l-3-2-3 2-3-2-3 2ZM9 8h6M9 12h6" /></i>
                                                <span>{tx("طلباتي", "My orders")}</span>
                                            </Link>
                                        )}

                                        ${m}`);
});

patch("SafraApp", "ProductActions", (file) => {
    importActions(file);
    sub(/<Link\s+key=\{p\.id\}\s+className="card"\s+style=\{\{ width: 170 \}\}([\s\S]*?)<\/Link>/, (_, body) =>
        `<div key={p.id} style={{ width: 170, flex: "none" }}>
                                <Link className="card" style={{ display: "block" }}${body}</Link>
                                <ProductActions productId={p.id} />
                                </div>`);
});

patch("PublicStorePage", "ProductActions", (file) => {
    importActions(file);
    sub(/\{contact\(p\.is_available \? p\.name : undefined\)\}/, () =>
        `{p.is_available && <ProductActions productId={p.id} />}
                {contact()}`);
    sub(/<Link key=\{p\.id\} className="mi"([\s\S]*?)<\/Link>/, (_, body) =>
        `<div key={p.id}>
                                <Link className="mi"${body}</Link>
                                {p.is_available && <ProductActions productId={p.id} />}
                                </div>`);
});

// بيكتب بس لو كل التعديلات نجحت، وبيسيب نسخة .bak
for (const [file, text] of out) {
    fs.copyFileSync(file, file + ".bak");
    fs.writeFileSync(file, text);
    console.log("updated:", file);
}
