export default function PrivacyPolicy() {
  return (
    <main
      style={{
        maxWidth: "760px",
        margin: "48px auto",
        padding: "0 24px",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        lineHeight: 1.65,
        color: "#111827",
      }}
    >
      <h1 style={{ fontSize: "28px", fontWeight: 700, marginBottom: "8px" }}>
        Privacy Policy — OmniPromo Discounts
      </h1>
      <p style={{ color: "#6b7280", fontSize: "14px", marginBottom: "28px" }}>
        Last updated: December 2026
      </p>

      <h2 style={{ fontSize: "18px", fontWeight: 600, marginTop: "24px" }}>
        1. Information the App Accesses
      </h2>
      <p>
        OmniPromo Discounts accesses only the store data required to configure and evaluate
        promotions: store metadata, products, collections, discount rules, checkout validations,
        and non-PII order discount application totals (<code>discountApplications</code> and{" "}
        <code>asyncUsageCount</code>) strictly for promotion analytics.
      </p>

      <h2 style={{ fontSize: "18px", fontWeight: 600, marginTop: "24px" }}>
        2. Personal Customer Data
      </h2>
      <p>
        OmniPromo Discounts does not collect, store, sell, or process personal customer fields
        such as customer names, email addresses, phone numbers, or shipping/billing addresses.
      </p>

      <h2 style={{ fontSize: "18px", fontWeight: 600, marginTop: "24px" }}>
        3. Data Retention &amp; Mandatory Compliance Webhooks
      </h2>
      <p>
        Store session tokens are stored only while the app is installed on a merchant store and are
        deleted automatically upon uninstallation (<code>app/uninstalled</code>) and Shopify
        shop redaction requests (<code>shop/redact</code>). Customer data requests and redaction
        webhooks (<code>customers/data_request</code>, <code>customers/redact</code>) are
        supported and verified via Shopify HMAC signatures.
      </p>

      <h2 style={{ fontSize: "18px", fontWeight: 600, marginTop: "24px" }}>
        4. Contact
      </h2>
      <p>
        For privacy inquiries or support, contact the app developer via the support email listed on
        our Shopify App Store listing.
      </p>
    </main>
  );
}
