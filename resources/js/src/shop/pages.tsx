import { Route } from "react-router-dom";
import { ROUTES } from "../routes";
import OrdersPage from "./OrdersPage";
import { Cart, Wishlist } from "./CartWishlist";
import Checkout from "./Checkout";
import "./shop.css";

export const shopRoutes = (
    <>
        <Route path={ROUTES.cart} element={<Cart />} />
        <Route path="/checkout/:storeId" element={<Checkout />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/orders/:orderId" element={<OrdersPage />} />
        <Route path="/wishlist" element={<Wishlist />} />
    </>
);
