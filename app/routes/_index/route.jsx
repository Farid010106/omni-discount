import { redirect, Form, useLoaderData } from "react-router";
import { login } from "../../shopify.server";
import styles from "./styles.module.css";

export const loader = async ({ request }) => {
  const url = new URL(request.url);

  if (url.searchParams.get("shop")) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }

  return { showForm: Boolean(login) };
};

export default function App() {
  const { showForm } = useLoaderData();

  return (
    <div className={styles.index}>
      <div className={styles.content}>
        <h1 className={styles.heading}>OmniPromo Discounts</h1>
        <p className={styles.text}>
          Channel-aware Shopify promotions: Tiered volume discounts, Free Gifts, BOGO, and Checkout Validation rules.
        </p>
        {showForm && (
          <Form className={styles.form} method="post" action="/auth/login">
            <label className={styles.label}>
              <span>Shop domain</span>
              <input className={styles.input} type="text" name="shop" />
              <span>e.g: my-shop-domain.myshopify.com</span>
            </label>
            <button className={styles.button} type="submit">
              Log in
            </button>
          </Form>
        )}
        <ul className={styles.list}>
          <li>
            <strong>Tiered &amp; Combined Discounts</strong>. Encourage higher cart values with automatic quantity-break and spend-milestone offers.
          </li>
          <li>
            <strong>Free Gift &amp; BOGO Automation</strong>. Unlock and auto-add promotional gifts on product pages, cart drawers, and Shopify Plus checkouts.
          </li>
          <li>
            <strong>Channel Validation &amp; Analytics</strong>. Enforce Web vs. Mobile App voucher rules via Shopify Functions and track redemptions in real time.{" "}
            <a href="/privacy">Privacy Policy</a>
          </li>
        </ul>
      </div>
    </div>
  );
}
