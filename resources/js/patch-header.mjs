import fs from "node:fs";
const file = "src/components/Header.tsx";
let s = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
if (s.includes("useCounts")) process.exit(console.log("already patched"));
const sub = (re, fn) => {
    if (!re.test(s)) throw new Error("not found: " + re);
    s = s.replace(re, fn);
};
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
fs.writeFileSync(file, s);
console.log("Header patched");
