import { redirect } from "react-router";
import styles from "./styles.module.css";

export const loader = async ({ request }) => {
  const url = new URL(request.url);

  if (url.searchParams.get("shop")) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }

  return null;
};

export default function App() {
  return (
    <div className={styles.index}>
      <div className={styles.content}>
        <h1 className={styles.heading}>OmniPromo Discounts</h1>
        <p className={styles.text}>
          Channel-aware Shopify promotions: Tiered volume discounts, Free Gifts, BOGO, and Checkout Validation rules. Install directly from the Shopify App Store to manage promotions inside Shopify Admin.
        </p>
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
