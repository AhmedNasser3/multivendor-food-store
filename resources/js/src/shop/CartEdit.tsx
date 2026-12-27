import { useEffect, useState } from "react";
import axios from "../lib/axios";
import OptionsSheet, { type Choice } from "./OptionsSheet";
import { useTx } from "./api";
import { refreshCart } from "./cartStore";

/** تغيير حجم وإضافات صنف موجود في السلة */
export default function CartEdit({
    itemId,
    onClose,
    onError,
}: {
    itemId: number;
    onClose: () => void;
    onError: (message: string) => void;
}) {
    const { tx } = useTx();
    const [current, setCurrent] = useState<(Choice & { product_id: number })>();

    useEffect(() => {
        axios
            .get(`/api/shop/cart/${itemId}/options`)
            .then((r) => setCurrent(r.data?.data ?? r.data))
            .catch((e) => {
                onError(e?.response?.data?.message ?? e.message);
                onClose();
            });
    }, [itemId]);

    if (!current) return null;
    return (
        <OptionsSheet
            path={`products/${current.product_id}`}
            initial={current}
            submitLabel={tx("حفظ التعديل", "Save changes")}
            onClose={onClose}
            onSubmit={async (c) => {
                await axios.put(`/api/shop/cart/${itemId}`, c);
                await refreshCart();
            }}
        />
    );
}
