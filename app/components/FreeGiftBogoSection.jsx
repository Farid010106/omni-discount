import { useState } from "react";

export const BXGY_TEMPLATE_KEYS = ["free_gift", "bogo", "buy_x_get_y", "free_gift_checkout"];

export function isBxgyTemplate(key) {
  return BXGY_TEMPLATE_KEYS.includes(key);
}

export function FreeGiftBogoCatalogSection({ handleSelectTemplate, isDarkMode, lang, theme }) {
  const isEn = lang === "en";

  const cardShellStyle = {
    background: theme.cardBg,
    borderRadius: "14px",
    border: `1px solid ${theme.border}`,
    padding: "16px",
    cursor: "pointer",
    boxShadow: isDarkMode ? "0 4px 12px rgba(0,0,0,0.25)" : "0 1px 3px rgba(0,0,0,0.04)",
    transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
  };

  const diagramCanvasStyle = {
    background: isDarkMode
      ? "linear-gradient(180deg, rgba(245, 158, 11, 0.12) 0%, rgba(19, 28, 46, 0.96) 100%)"
      : "linear-gradient(180deg, #faf3e6 0%, #ffffff 95%)",
    border: isDarkMode ? "1px solid rgba(251, 191, 36, 0.2)" : "1px solid #f1ece3",
    borderRadius: "12px",
    padding: "22px 16px 14px 16px",
    marginBottom: "14px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: "152px",
  };

  const dotsRow = (total, activeIdx = 0) => (
    <div style={{ display: "flex", alignItems: "center", gap: "5px", marginTop: "14px" }}>
      {Array.from({ length: total }).map((_, idx) => (
        <span
          key={idx}
          style={{
            width: idx === activeIdx ? "6px" : "5px",
            height: idx === activeIdx ? "6px" : "5px",
            borderRadius: "50%",
            background: idx === activeIdx ? (isDarkMode ? "#F8FAFC" : "#1e293b") : (isDarkMode ? "#475569" : "#cbd5e1"),
          }}
        />
      ))}
    </div>
  );

  const onHoverIn = (e) => {
    e.currentTarget.style.borderColor = isDarkMode ? "#FBBF24" : "#d97706";
    e.currentTarget.style.transform = "translateY(-2px)";
    e.currentTarget.style.boxShadow = isDarkMode ? "0 8px 24px rgba(245, 158, 11, 0.18)" : "0 8px 20px rgba(217, 119, 6, 0.12)";
  };

  const onHoverOut = (e) => {
    e.currentTarget.style.borderColor = theme.border;
    e.currentTarget.style.transform = "translateY(0)";
    e.currentTarget.style.boxShadow = isDarkMode ? "0 4px 12px rgba(0,0,0,0.25)" : "0 1px 3px rgba(0,0,0,0.04)";
  };

  return (
    <div style={{ marginTop: "32px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
        <span style={{ fontSize: "17px" }}>🎁</span>
        <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: theme.textPrimary }}>
          {isEn ? "Free gift and BOGO" : "Hadiah Gratis & BOGO"}
        </h2>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: "20px",
        }}
      >
        {/* Card 1: Free gift */}
        <div
          onClick={() => handleSelectTemplate("free_gift")}
          style={cardShellStyle}
          onMouseEnter={onHoverIn}
          onMouseLeave={onHoverOut}
        >
          <div>
            <div style={diagramCanvasStyle}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "12px", marginTop: "8px" }}>
                <div
                  style={{
                    background: isDarkMode ? "#0f172a" : "#ffffff",
                    border: `1.5px solid ${isDarkMode ? "#475569" : "#1e293b"}`,
                    borderRadius: "8px",
                    padding: "8px 16px",
                    textAlign: "center",
                    position: "relative",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      top: "-10px",
                      left: "50%",
                      transform: "translateX(-50%)",
                      background: "#1e293b",
                      color: "#ffffff",
                      fontSize: "9.5px",
                      fontWeight: 700,
                      padding: "1px 8px",
                      borderRadius: "10px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Shop for
                  </span>
                  <div style={{ fontSize: "14px", fontWeight: 800, color: theme.textPrimary, marginTop: "2px" }}>$200</div>
                </div>

                <div
                  style={{
                    background: isDarkMode ? "#0f172a" : "#ffffff",
                    border: `1.5px solid ${isDarkMode ? "#475569" : "#1e293b"}`,
                    borderRadius: "10px",
                    padding: "14px 28px 10px 28px",
                    textAlign: "center",
                    position: "relative",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      top: "-10px",
                      left: "50%",
                      transform: "translateX(-50%)",
                      background: "#fbbf24",
                      color: "#1e293b",
                      fontSize: "9.5px",
                      fontWeight: 800,
                      padding: "2px 10px",
                      borderRadius: "10px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    🎁 Get a Free Gift
                  </span>
                  <span style={{ fontSize: "34px", lineHeight: 1 }}>🧢</span>
                </div>
              </div>
              {dotsRow(6, 0)}
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
              <span style={{ fontSize: "15px", fontWeight: 700, color: theme.textPrimary }}>Free gift</span>
              <span style={{ background: isDarkMode ? "rgba(251, 191, 36, 0.16)" : "#FEF3C7", color: isDarkMode ? "#FBBF24" : "#B45309", fontSize: "10px", padding: "1px 7px", borderRadius: "10px", fontWeight: 700 }}>
                Gift
              </span>
            </div>
            <div style={{ fontSize: "12.5px", color: theme.textSecondary, lineHeight: 1.4 }}>
              {isEn
                ? "Reward shoppers with a complimentary gift once their cart meets a spend or quantity goal."
                : "Berikan hadiah produk gratis otomatis saat total belanja atau jumlah item mencapai target."}
            </div>
          </div>
          <div style={{ marginTop: "12px", fontSize: "12px", fontWeight: 600, color: isDarkMode ? "#38BDF8" : "#4F46E5" }}>
            {isEn ? "Configure template →" : "Atur template →"}
          </div>
        </div>

        {/* Card 2: BOGO */}
        <div
          onClick={() => handleSelectTemplate("bogo")}
          style={cardShellStyle}
          onMouseEnter={onHoverIn}
          onMouseLeave={onHoverOut}
        >
          <div>
            <div style={diagramCanvasStyle}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "12px", marginTop: "8px" }}>
                <div
                  style={{
                    background: isDarkMode ? "#0f172a" : "#ffffff",
                    border: `1.5px solid ${isDarkMode ? "#475569" : "#1e293b"}`,
                    borderRadius: "10px",
                    padding: "14px 26px 10px 26px",
                    position: "relative",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      top: "-10px",
                      left: "10px",
                      background: "#1e293b",
                      color: "#ffffff",
                      fontSize: "9.5px",
                      fontWeight: 700,
                      padding: "2px 9px",
                      borderRadius: "10px",
                    }}
                  >
                    Buy
                  </span>
                  <span style={{ fontSize: "34px", lineHeight: 1 }}>🧳</span>
                </div>

                <div
                  style={{
                    background: isDarkMode ? "#0f172a" : "#ffffff",
                    border: `1.5px solid ${isDarkMode ? "#475569" : "#1e293b"}`,
                    borderRadius: "10px",
                    padding: "14px 26px 10px 26px",
                    position: "relative",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      top: "-10px",
                      left: "50%",
                      transform: "translateX(-50%)",
                      background: "#fbbf24",
                      color: "#1e293b",
                      fontSize: "9.5px",
                      fontWeight: 800,
                      padding: "2px 9px",
                      borderRadius: "10px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Get for free
                  </span>
                  <span style={{ fontSize: "34px", lineHeight: 1 }}>🧳</span>
                </div>
              </div>
              {dotsRow(6, 0)}
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
              <span style={{ fontSize: "15px", fontWeight: 700, color: theme.textPrimary }}>BOGO</span>
              <span style={{ background: isDarkMode ? "rgba(16, 185, 129, 0.16)" : "#D1FAE5", color: isDarkMode ? "#34D399" : "#065F46", fontSize: "10px", padding: "1px 7px", borderRadius: "10px", fontWeight: 700 }}>
                Buy 1 Get 1
              </span>
            </div>
            <div style={{ fontSize: "12.5px", color: theme.textSecondary, lineHeight: 1.4 }}>
              {isEn
                ? "Classic Buy One Get One Free offer synced natively with Shopify BXGY discounts."
                : "Promo Beli 1 Gratis 1 klasik yang langsung aktif otomatis di keranjang dan checkout."}
            </div>
          </div>
          <div style={{ marginTop: "12px", fontSize: "12px", fontWeight: 600, color: isDarkMode ? "#38BDF8" : "#4F46E5" }}>
            {isEn ? "Configure template →" : "Atur template →"}
          </div>
        </div>

        {/* Card 3: Buy X Get Y */}
        <div
          onClick={() => handleSelectTemplate("buy_x_get_y")}
          style={cardShellStyle}
          onMouseEnter={onHoverIn}
          onMouseLeave={onHoverOut}
        >
          <div>
            <div style={diagramCanvasStyle}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "12px", marginTop: "8px" }}>
                <div
                  style={{
                    background: isDarkMode ? "#0f172a" : "#ffffff",
                    border: `1.5px solid ${isDarkMode ? "#475569" : "#1e293b"}`,
                    borderRadius: "10px",
                    padding: "14px 26px 10px 26px",
                    position: "relative",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      top: "-10px",
                      left: "10px",
                      background: "#1e293b",
                      color: "#ffffff",
                      fontSize: "9.5px",
                      fontWeight: 700,
                      padding: "2px 9px",
                      borderRadius: "10px",
                    }}
                  >
                    Buy
                  </span>
                  <span style={{ fontSize: "34px", lineHeight: 1 }}>🧳</span>
                </div>

                <div
                  style={{
                    background: isDarkMode ? "#0f172a" : "#ffffff",
                    border: `1.5px solid ${isDarkMode ? "#475569" : "#1e293b"}`,
                    borderRadius: "10px",
                    padding: "14px 26px 10px 26px",
                    position: "relative",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      top: "-10px",
                      left: "50%",
                      transform: "translateX(-50%)",
                      background: "#fbbf24",
                      color: "#1e293b",
                      fontSize: "9.5px",
                      fontWeight: 800,
                      padding: "2px 9px",
                      borderRadius: "10px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Get 50% Off on
                  </span>
                  <span style={{ fontSize: "34px", lineHeight: 1 }}>🎒</span>
                </div>
              </div>
              {dotsRow(5, 0)}
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
              <span style={{ fontSize: "15px", fontWeight: 700, color: theme.textPrimary }}>Buy X Get Y</span>
              <span style={{ background: isDarkMode ? "rgba(56, 189, 248, 0.16)" : "#E0F2FE", color: isDarkMode ? "#38BDF8" : "#0369A1", fontSize: "10px", padding: "1px 7px", borderRadius: "10px", fontWeight: 700 }}>
                Cross-Sell
              </span>
            </div>
            <div style={{ fontSize: "12.5px", color: theme.textSecondary, lineHeight: 1.4 }}>
              {isEn
                ? "Encourage pairing items by discounting item Y (e.g. 50% off or free) when customers buy X."
                : "Beli produk X dapatkan potongan spesial (% atau gratis) pada produk Y pilihan."}
            </div>
          </div>
          <div style={{ marginTop: "12px", fontSize: "12px", fontWeight: 600, color: isDarkMode ? "#38BDF8" : "#4F46E5" }}>
            {isEn ? "Configure template →" : "Atur template →"}
          </div>
        </div>

        {/* Card 4: Free gift on Checkout */}
        <div
          onClick={() => handleSelectTemplate("free_gift_checkout")}
          style={cardShellStyle}
          onMouseEnter={onHoverIn}
          onMouseLeave={onHoverOut}
        >
          <div>
            <div style={diagramCanvasStyle}>
              <div
                style={{
                  background: isDarkMode ? "#0f172a" : "#ffffff",
                  border: `1.5px solid ${isDarkMode ? "#475569" : "#1e293b"}`,
                  borderRadius: "10px",
                  padding: "14px 14px 10px 14px",
                  width: "78%",
                  maxWidth: "215px",
                  position: "relative",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
                  marginTop: "6px",
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    top: "-10px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    background: "#1e293b",
                    color: "#ffffff",
                    fontSize: "9.5px",
                    fontWeight: 700,
                    padding: "2px 10px",
                    borderRadius: "10px",
                    whiteSpace: "nowrap",
                  }}
                >
                  Checkout page
                </span>
                <div style={{ display: "flex", gap: "4px", justifyContent: "center", marginBottom: "8px" }}>
                  <span style={{ background: "#5a31f4", color: "#fff", fontSize: "8px", fontWeight: 700, padding: "2px 7px", borderRadius: "3px" }}>shop Pay</span>
                  <span style={{ background: "#111827", color: "#fff", fontSize: "8px", fontWeight: 700, padding: "2px 7px", borderRadius: "3px" }}>G Pay</span>
                  <span style={{ background: "#fbbf24", color: "#1e293b", fontSize: "8px", fontWeight: 800, padding: "2px 7px", borderRadius: "3px" }}>PayPal</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "10.5px", color: theme.textPrimary, marginBottom: "4px" }}>
                  <span>🧳 Curio Spinner</span>
                  <strong>$60</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "10.5px", color: theme.textPrimary }}>
                  <span>🧢 Bonus Cap</span>
                  <strong style={{ color: "#16a34a" }}>FREE</strong>
                </div>
              </div>
              {dotsRow(2, 0)}
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
              <span style={{ fontSize: "15px", fontWeight: 700, color: theme.textPrimary }}>Free gift on Checkout</span>
              <span style={{ background: isDarkMode ? "rgba(167, 139, 250, 0.16)" : "#EDE9FE", color: isDarkMode ? "#A78BFA" : "#5B21B6", fontSize: "10px", padding: "1px 7px", borderRadius: "10px", fontWeight: 700 }}>
                Checkout
              </span>
            </div>
            <div style={{ fontSize: "12.5px", color: theme.textSecondary, lineHeight: 1.4 }}>
              {isEn
                ? "Automatically unlock a free gift item directly at checkout once cart requirements are met."
                : "Buka hadiah gratis langsung saat halaman checkout begitu syarat keranjang terpenuhi."}
            </div>
          </div>
          <div style={{ marginTop: "12px", fontSize: "12px", fontWeight: 600, color: isDarkMode ? "#38BDF8" : "#4F46E5" }}>
            {isEn ? "Configure template →" : "Atur template →"}
          </div>
        </div>
      </div>
    </div>
  );
}

export function FreeGiftBogoFormSection(props) {
  const {
    lang,
    selectedTemplateKey,
    storeProducts,
    storeCollections = [],
    bxgyBuyType,
    setBxgyBuyType,
    bxgyBuyValue,
    setBxgyBuyValue,
    bxgyBuyScope,
    setBxgyBuyScope,
    bxgyBuyProductIds,
    setBxgyBuyProductIds,
    bxgyBuyCollectionIds = [],
    setBxgyBuyCollectionIds = () => { },
    bxgyGetQty,
    setBxgyGetQty,
    bxgyGetDiscountType,
    setBxgyGetDiscountType,
    bxgyGetPercent,
    setBxgyGetPercent,
    bxgyGetAmount = "0",
    setBxgyGetAmount = () => { },
    bxgyGetProductIds,
    setBxgyGetProductIds,
    bxgyUsesPerOrderLimit,
    setBxgyUsesPerOrderLimit,
    bxgyAutoAddGift,
    setBxgyAutoAddGift,
    bxgyMultipleTiers = false,
    setBxgyMultipleTiers = () => { },
    bxgyGiftTiers = [],
    setBxgyGiftTiers = () => { },
    bxgySameProductOnly = true,
    setBxgySameProductOnly = () => { },
    discountMethod = "automatic",
    setDiscountMethod = () => { },
    code = "",
    setCode = () => { },
    handleGenerateRandomCode = () => { },
    appliesOncePerCustomer = false,
    setAppliesOncePerCustomer = () => { },
  } = props;

  const isEn = lang === "en";
  const isCheckoutGiftStyle = selectedTemplateKey === "free_gift_checkout";
  const isFreeGiftStyle = selectedTemplateKey === "free_gift";
  const isBogoStyle = selectedTemplateKey === "bogo";
  const [buySearch, setBuySearch] = useState("");
  const [giftSearch, setGiftSearch] = useState("");
  const [isGiftPickerOpen, setIsGiftPickerOpen] = useState(false);
  const [isBuyPickerOpen, setIsBuyPickerOpen] = useState(false);
  const [activeTierPickerId, setActiveTierPickerId] = useState(null);
  const [getScope, setGetScope] = useState("specific");
  const [isAdditionalOpen, setIsAdditionalOpen] = useState(false);
  const [extraBxgyOptions, setExtraBxgyOptions] = useState([]);
  const [isCheckoutRuleOpen, setIsCheckoutRuleOpen] = useState(false);
  const [isEligibilityRuleOpen, setIsEligibilityRuleOpen] = useState(false);

  const filteredBuyProducts = (storeProducts || []).filter((p) =>
    (p.title || "").toLowerCase().includes(buySearch.toLowerCase())
  );
  const filteredGiftProducts = (storeProducts || []).filter((p) =>
    (p.title || "").toLowerCase().includes(giftSearch.toLowerCase())
  );

  const toggleProductInList = (list, setList, id) => {
    if (list.includes(id)) {
      setList(list.filter((x) => x !== id));
    } else {
      setList([...list, id]);
    }
  };

  const renderRadioOption = (checked, label, onSelect) => (
    <label
      onClick={onSelect}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
        cursor: "pointer",
        fontSize: "13px",
        color: "#111827",
        fontWeight: checked ? 500 : 400,
        userSelect: "none",
      }}
    >
      <span
        style={{
          width: "16px",
          height: "16px",
          borderRadius: "50%",
          border: checked ? "5px solid #1f2937" : "1.5px solid #9ca3af",
          background: "#ffffff",
          boxSizing: "border-box",
          display: "inline-block",
          flexShrink: 0,
          transition: "all 0.12s ease",
        }}
      />
      <span>{label}</span>
    </label>
  );

  const renderToggleSwitch = (checked, onToggle) => (
    <div
      role="button"
      tabIndex={0}
      onClick={onToggle}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onToggle();
        }
      }}
      style={{
        width: "34px",
        height: "19px",
        borderRadius: "999px",
        background: checked ? "#1f2937" : "#b5b9be",
        position: "relative",
        cursor: "pointer",
        transition: "background 0.18s ease",
        flexShrink: 0,
      }}
    >
      <div
        style={{
          width: "15px",
          height: "15px",
          borderRadius: "50%",
          background: "#ffffff",
          position: "absolute",
          top: "2px",
          left: checked ? "17px" : "2px",
          transition: "left 0.18s ease",
          boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
        }}
      />
    </div>
  );

  const renderProductGrid = (items, selectedIds, onToggle) => (
    <div
      style={{
        maxHeight: "200px",
        overflowY: "auto",
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))",
        gap: "8px",
      }}
    >
      {items.map((prod) => {
        const isSel = selectedIds.includes(prod.id);
        return (
          <div
            key={prod.id}
            onClick={() => onToggle(prod.id)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              background: isSel ? "#f0f9ff" : "#ffffff",
              border: isSel ? "1.5px solid #0f172a" : "1px solid #e2e8f0",
              padding: "8px 10px",
              borderRadius: "8px",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={isSel}
              onChange={() => { }}
              style={{ width: "15px", height: "15px", accentColor: "#0f172a", pointerEvents: "none" }}
            />
            {prod.imageUrl ? (
              <img
                src={prod.imageUrl}
                alt={prod.title}
                style={{ width: "34px", height: "34px", objectFit: "cover", borderRadius: "4px" }}
              />
            ) : (
              <div style={{ width: "34px", height: "34px", borderRadius: "4px", background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "15px" }}>
                🎁
              </div>
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: "12px", fontWeight: 600, color: "#0f172a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {prod.title}
              </div>
              <div style={{ fontSize: "11px", color: "#64748b" }}>
                Rp {parseFloat(prod.price || "0").toLocaleString("id-ID")}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  const selectedGiftProducts = (storeProducts || []).filter((p) => bxgyGetProductIds.includes(p.id));
  const selectedBuyProducts = (storeProducts || []).filter((p) => bxgyBuyProductIds.includes(p.id));

  if (isCheckoutGiftStyle) {
    return (
      <>
        {/* CARD 2: GIFT ADDING METHOD */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e5e7eb",
            borderRadius: "12px",
            padding: "20px 24px",
            marginBottom: "16px",
            boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
          }}
        >
          <div style={{ fontSize: "14px", fontWeight: 700, color: "#111827", marginBottom: "14px" }}>
            {isEn ? "Gift adding method" : "Metode penambahan hadiah"}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div>
              {renderRadioOption(
                discountMethod === "automatic",
                isEn ? "Auto add" : "Tambah otomatis (Auto add)",
                () => {
                  setDiscountMethod("automatic");
                  setCode("");
                }
              )}
              <div style={{ fontSize: "12px", color: "#6b7280", marginLeft: "26px", marginTop: "3px" }}>
                {isEn ? "Selected product gets auto added as free gift." : "Produk terpilih otomatis ditambahkan sebagai hadiah gratis."}
              </div>
            </div>

            <div>
              {renderRadioOption(
                discountMethod === "code",
                isEn ? "Trigger with discount code" : "Picu dengan kode diskon",
                () => {
                  setDiscountMethod("code");
                  if (!code) handleGenerateRandomCode();
                }
              )}
              <div style={{ fontSize: "12px", color: "#6b7280", marginLeft: "26px", marginTop: "3px" }}>
                {isEn ? "Gift is added after the customer has entered the code." : "Hadiah ditambahkan setelah pelanggan memasukkan kode promo."}
              </div>

              {discountMethod === "code" && (
                <div style={{ marginLeft: "26px", marginTop: "10px", display: "flex", gap: "8px", alignItems: "center" }}>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder={isEn ? "e.g. CHECKOUTGIFT" : "cth: HADIAHCHECKOUT"}
                    style={{
                      flex: 1,
                      height: "34px",
                      padding: "0 10px",
                      borderRadius: "6px",
                      border: "1px solid #d1d5db",
                      fontSize: "12.5px",
                      fontWeight: 600,
                      color: "#111827",
                      background: "#ffffff",
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleGenerateRandomCode}
                    style={{
                      height: "34px",
                      padding: "0 12px",
                      borderRadius: "6px",
                      border: "1px solid #d1d5db",
                      background: "#ffffff",
                      fontSize: "12px",
                      fontWeight: 600,
                      color: "#111827",
                      cursor: "pointer",
                    }}
                  >
                    {isEn ? "Generate" : "Buat kode"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* CARD 3: FREE GIFT SETTINGS (CHECKOUT) */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e5e7eb",
            borderRadius: "12px",
            padding: "20px 24px",
            marginBottom: "16px",
            boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
          }}
        >
          {/* Header with Add rule button */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <div style={{ fontSize: "14px", fontWeight: 700, color: "#111827" }}>
              {isEn ? "Free gift settings" : "Pengaturan hadiah gratis"}
            </div>
            <button
              type="button"
              onClick={() => setIsCheckoutRuleOpen(!isCheckoutRuleOpen)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                background: "#ffffff",
                border: "1px solid #d1d5db",
                borderRadius: "8px",
                padding: "5px 11px",
                fontSize: "12px",
                fontWeight: 600,
                color: "#111827",
                cursor: "pointer",
                boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
              }}
            >
              <span>⊕</span>
              <span>{isEn ? "Add rule" : "Tambah aturan"}</span>
            </button>
          </div>

          {isCheckoutRuleOpen && (
            <div style={{ marginBottom: "14px", padding: "12px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px" }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#374151", marginBottom: "5px" }}>
                {isEn ? "Qualifying products rule (X)" : "Aturan produk pemicu (X)"}
              </label>
              <select
                value={bxgyBuyScope}
                onChange={(e) => {
                  const v = e.target.value;
                  setBxgyBuyScope(v);
                  setIsBuyPickerOpen(v === "specific");
                }}
                style={{ width: "100%", height: "34px", padding: "0 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12.5px", background: "#fff", marginBottom: bxgyBuyScope !== "all" ? "8px" : 0 }}
              >
                <option value="all">{isEn ? "All products" : "Semua produk"}</option>
                <option value="specific">{isEn ? "Specific products" : "Produk tertentu"}</option>
                <option value="collections">{isEn ? "Specific collections" : "Koleksi tertentu"}</option>
              </select>

              {bxgyBuyScope === "specific" && (
                <div style={{ marginTop: "6px" }}>
                  <input
                    type="text"
                    placeholder={isEn ? "Search products..." : "Cari produk..."}
                    value={buySearch}
                    onChange={(e) => setBuySearch(e.target.value)}
                    style={{ height: "32px", padding: "0 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12px", width: "220px", background: "#fff", marginBottom: "8px" }}
                  />
                  {renderProductGrid(filteredBuyProducts, bxgyBuyProductIds, (id) =>
                    toggleProductInList(bxgyBuyProductIds, setBxgyBuyProductIds, id)
                  )}
                </div>
              )}

              {bxgyBuyScope === "collections" && storeCollections.length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: "6px", maxHeight: "140px", overflowY: "auto", marginTop: "6px" }}>
                  {storeCollections.map((col) => {
                    const isColSel = bxgyBuyCollectionIds.includes(col.id);
                    return (
                      <label key={col.id} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "6px 8px", borderRadius: "6px", border: isColSel ? "1.5px solid #111827" : "1px solid #e5e7eb", background: "#fff", fontSize: "12px", cursor: "pointer" }}>
                        <input type="checkbox" checked={isColSel} onChange={() => toggleProductInList(bxgyBuyCollectionIds, setBxgyBuyCollectionIds, col.id)} style={{ accentColor: "#111827" }} />
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{col.title}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 2-col row: Issue free gift on + Amount / Quantity */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
                {isEn ? "Issue free gift on" : "Berikan hadiah saat"}
              </label>
              <select
                value={bxgyBuyType}
                onChange={(e) => {
                  const v = e.target.value;
                  setBxgyBuyType(v);
                  if (v === "amount" && Number(bxgyBuyValue) < 10) setBxgyBuyValue("100");
                  if (v === "quantity" && Number(bxgyBuyValue) > 20) setBxgyBuyValue("1");
                }}
                style={{
                  width: "100%",
                  height: "36px",
                  padding: "0 10px",
                  borderRadius: "8px",
                  border: "1px solid #9ca3af",
                  fontSize: "13px",
                  color: "#111827",
                  backgroundColor: "#ffffff",
                  boxSizing: "border-box",
                }}
              >
                <option value="amount">{isEn ? "Spending X Amount" : "Belanja Nominal X"}</option>
                <option value="quantity">{isEn ? "Buying X Quantity" : "Membeli Jumlah X"}</option>
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
                {bxgyBuyType === "amount" ? (isEn ? "Amount" : "Nominal") : (isEn ? "Quantity" : "Kuantitas")}
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <div
                  style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    height: "36px",
                    borderRadius: "8px",
                    border: "1px solid #9ca3af",
                    background: "#ffffff",
                    padding: "0 10px",
                    boxSizing: "border-box",
                  }}
                >
                  {bxgyBuyType === "amount" && (
                    <span style={{ fontSize: "13px", color: "#6b7280", marginRight: "6px", fontWeight: 500 }}>Rp</span>
                  )}
                  <input
                    type="number"
                    min="1"
                    value={bxgyBuyValue}
                    onChange={(e) => setBxgyBuyValue(e.target.value)}
                    style={{
                      width: "100%",
                      border: "none",
                      outline: "none",
                      fontSize: "13px",
                      color: "#111827",
                      background: "transparent",
                    }}
                  />
                </div>
                {bxgyBuyType === "amount" && (
                  <button
                    type="button"
                    title={isEn ? "Store default currency (IDR)" : "Mata uang utama toko (IDR)"}
                    style={{
                      width: "36px",
                      height: "36px",
                      borderRadius: "8px",
                      border: "1px solid #d1d5db",
                      background: "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      color: "#374151",
                      flexShrink: 0,
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M3.6 9h16.8" />
                      <path d="M3.6 15h16.8" />
                      <path d="M12 3a13.5 13.5 0 0 0 0 18" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Select free gift */}
          <div style={{ fontSize: "12.5px", fontWeight: 500, color: "#111827", marginBottom: "8px" }}>
            {isEn ? "Select free gift" : "Pilih hadiah gratis"}
          </div>

          <div
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: "10px",
              padding: "12px 14px",
              background: "#fafafa",
              marginBottom: "10px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
              {selectedGiftProducts.length === 0 ? (
                <span style={{ fontSize: "12.5px", color: "#6b7280" }}>
                  {isEn ? "Click 'Select' to choose product" : "Klik 'Select' untuk memilih produk"}
                </span>
              ) : (
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", flex: 1 }}>
                  {selectedGiftProducts.map((p) => (
                    <span key={p.id} style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#ffffff", border: "1px solid #d1d5db", borderRadius: "6px", padding: "4px 8px", fontSize: "12px", fontWeight: 600, color: "#111827" }}>
                      {p.imageUrl && <img src={p.imageUrl} alt={p.title} style={{ width: "20px", height: "20px", borderRadius: "3px", objectFit: "cover" }} />}
                      <span>{p.title}</span>
                      <button type="button" onClick={() => toggleProductInList(bxgyGetProductIds, setBxgyGetProductIds, p.id)} style={{ border: "none", background: "transparent", cursor: "pointer", color: "#6b7280", padding: 0, fontWeight: 700 }}>×</button>
                    </span>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => setIsGiftPickerOpen(!isGiftPickerOpen)}
                style={{
                  background: "#ffffff",
                  border: "1px solid #d1d5db",
                  borderRadius: "7px",
                  padding: "5px 12px",
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "#111827",
                  cursor: "pointer",
                  boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
                  flexShrink: 0,
                }}
              >
                {isGiftPickerOpen ? (isEn ? "Done" : "Selesai") : (isEn ? "Select" : "Pilih")}
              </button>
            </div>

            {isGiftPickerOpen && (
              <div style={{ marginTop: "12px", paddingTop: "12px", borderTop: "1px solid #e5e7eb" }}>
                <input
                  type="text"
                  placeholder={isEn ? "Search gift product..." : "Cari produk hadiah..."}
                  value={giftSearch}
                  onChange={(e) => setGiftSearch(e.target.value)}
                  style={{ height: "32px", padding: "0 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12px", width: "230px", background: "#fff", marginBottom: "8px" }}
                />
                {renderProductGrid(filteredGiftProducts, bxgyGetProductIds, (id) =>
                  toggleProductInList(bxgyGetProductIds, setBxgyGetProductIds, id)
                )}
              </div>
            )}
          </div>

          {/* Tiers list if added */}
          {extraBxgyOptions.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "10px" }}>
              {extraBxgyOptions.map((tier, idx) => (
                <div key={tier.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", border: "1px solid #e5e7eb", borderRadius: "8px", background: "#f9fafb" }}>
                  <span style={{ fontSize: "12px", fontWeight: 600, color: "#111827" }}>
                    {isEn ? `Tier #${idx + 2}: Spend Rp ${Number(tier.buyQty || 200000).toLocaleString("id-ID")} → Free Gift` : `Tier #${idx + 2}: Belanja Rp ${Number(tier.buyQty || 200000).toLocaleString("id-ID")} → Hadiah Gratis`}
                  </span>
                  <button type="button" onClick={() => setExtraBxgyOptions(extraBxgyOptions.filter((t) => t.id !== tier.id))} style={{ border: "none", background: "transparent", color: "#ef4444", fontSize: "12px", cursor: "pointer", fontWeight: 600 }}>
                    {isEn ? "Remove" : "Hapus"}
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* + Add tier full-width white button */}
          <button
            type="button"
            onClick={() =>
              setExtraBxgyOptions([
                ...extraBxgyOptions,
                {
                  id: Date.now(),
                  buyQty: String((parseInt(bxgyBuyValue || "100", 10) || 100) * (extraBxgyOptions.length + 2)),
                  getQty: "1",
                  pct: "100",
                },
              ])
            }
            style={{
              width: "100%",
              height: "36px",
              borderRadius: "8px",
              border: "1px solid #d1d5db",
              background: "#ffffff",
              color: "#111827",
              fontSize: "12.5px",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
              marginBottom: "12px",
            }}
          >
            <span>+</span>
            <span>{isEn ? "Add tier" : "Tambah tier"}</span>
          </button>

          {/* Additional settings > link */}
          <button
            type="button"
            onClick={() => setIsAdditionalOpen(!isAdditionalOpen)}
            style={{
              background: "transparent",
              border: "none",
              padding: 0,
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "12.5px",
              fontWeight: 500,
              color: "#2563eb",
              cursor: "pointer",
            }}
          >
            <span>{isEn ? "Additional settings" : "Pengaturan tambahan"}</span>
            <span style={{ fontSize: "13px" }}>{isAdditionalOpen ? "⌄" : "›"}</span>
          </button>

          {isAdditionalOpen && (
            <div style={{ marginTop: "10px", padding: "12px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div>
                <label style={{ display: "block", fontSize: "11.5px", fontWeight: 600, color: "#374151", marginBottom: "4px" }}>
                  {isEn ? "Gift quantity" : "Jumlah hadiah"}
                </label>
                <input
                  type="number"
                  min="1"
                  value={bxgyGetQty}
                  onChange={(e) => setBxgyGetQty(e.target.value)}
                  style={{ width: "100%", height: "32px", padding: "0 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12px", background: "#fff", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "11.5px", fontWeight: 600, color: "#374151", marginBottom: "4px" }}>
                  {isEn ? "Max uses per order" : "Maksimal per order"}
                </label>
                <input
                  type="number"
                  min="1"
                  value={bxgyUsesPerOrderLimit}
                  onChange={(e) => setBxgyUsesPerOrderLimit(e.target.value)}
                  style={{ width: "100%", height: "32px", padding: "0 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12px", background: "#fff", boxSizing: "border-box" }}
                />
              </div>
            </div>
          )}
        </div>

        {/* CARD 4: CUSTOMER/DISCOUNT ELIGIBILITY */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e5e7eb",
            borderRadius: "12px",
            padding: "20px 24px",
            marginBottom: "16px",
            boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
            <div style={{ fontSize: "14px", fontWeight: 700, color: "#111827" }}>
              {isEn ? "Customer/discount eligibility" : "Kelayakan pelanggan / diskon"}
            </div>
            <button
              type="button"
              onClick={() => setIsEligibilityRuleOpen(!isEligibilityRuleOpen)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                background: "#ffffff",
                border: "1px solid #d1d5db",
                borderRadius: "8px",
                padding: "5px 11px",
                fontSize: "12px",
                fontWeight: 600,
                color: "#111827",
                cursor: "pointer",
                boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
              }}
            >
              <span>⊕</span>
              <span>{isEn ? "Add rule" : "Tambah aturan"}</span>
            </button>
          </div>
          <div style={{ fontSize: "12.5px", color: "#6b7280" }}>
            {appliesOncePerCustomer
              ? (isEn ? "Limited to one use per customer." : "Dibatasi maksimal 1 kali penggunaan per pelanggan.")
              : (isEn ? "Applies to all customers when no rules are added." : "Berlaku untuk seluruh pelanggan jika tidak ada aturan tambahan.")}
          </div>

          {isEligibilityRuleOpen && (
            <div style={{ marginTop: "10px", padding: "10px 12px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12.5px", color: "#111827", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={appliesOncePerCustomer}
                  onChange={(e) => setAppliesOncePerCustomer(e.target.checked)}
                  style={{ width: "15px", height: "15px", accentColor: "#1f2937" }}
                />
                <span>{isEn ? "Limit to one use per customer (for discount code mode)" : "Batasi satu penggunaan per pelanggan (untuk mode kode diskon)"}</span>
              </label>
            </div>
          )}
        </div>
      </>
    );
  }

  if (isFreeGiftStyle) {
    return (
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e5e7eb",
          borderRadius: "12px",
          padding: "20px 24px",
          marginBottom: "16px",
          boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
        }}
      >
        {/* Header: Icon + Title + Multiple gift rules/tiers switch */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "16px",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", fontWeight: 700, color: "#111827" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="8" width="18" height="4" rx="1" />
              <path d="M12 8v13" />
              <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
              <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
            </svg>
            <span>
              {selectedTemplateKey === "free_gift_checkout"
                ? (isEn ? "Checkout free gift settings" : "Pengaturan hadiah gratis checkout")
                : (isEn ? "Free gift settings" : "Pengaturan hadiah gratis")}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ fontSize: "12.5px", color: "#4b5563", fontWeight: 500 }}>
              {isEn ? "Multiple gift rules/tiers" : "Aturan / tier hadiah ganda"}
            </span>
            {renderToggleSwitch(bxgyMultipleTiers, () => {
              const next = !bxgyMultipleTiers;
              setBxgyMultipleTiers(next);
              if (next && (!bxgyGiftTiers || bxgyGiftTiers.length === 0)) {
                setBxgyGiftTiers([
                  {
                    id: 1,
                    minThreshold: bxgyBuyValue || "500000",
                    giftProductIds: [...bxgyGetProductIds],
                    giftQty: bxgyGetQty || "1",
                  },
                ]);
              }
            })}
          </div>
        </div>

        {/* Section: Customer buys */}
        <div style={{ fontSize: "13px", fontWeight: 600, color: "#111827", marginBottom: "10px" }}>
          {isEn ? "Customer buys" : "Pelanggan membeli"}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "12px" }}>
          {renderRadioOption(
            bxgyBuyType === "quantity",
            isEn ? "Minimum quantity of items" : "Jumlah item minimal",
            () => {
              setBxgyBuyType("quantity");
              if (Number(bxgyBuyValue || "0") > 50 || Number(bxgyBuyValue || "0") <= 0) setBxgyBuyValue("1");
            }
          )}
          {renderRadioOption(
            bxgyBuyType === "amount",
            isEn ? "Minimum purchase amount" : "Nominal belanja minimal",
            () => {
              setBxgyBuyType("amount");
              if (Number(bxgyBuyValue || "0") <= 10) setBxgyBuyValue("0");
            }
          )}
        </div>

        {/* Two columns: Amount / Quantity + Any items from */}
        <div style={{ display: "grid", gridTemplateColumns: "minmax(150px, 210px) 1fr", gap: "12px", alignItems: "end", marginBottom: "12px" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
              {bxgyBuyType === "amount" ? (isEn ? "Amount" : "Nominal") : (isEn ? "Quantity" : "Jumlah")}
            </label>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  height: "36px",
                  borderRadius: "8px",
                  border: "1px solid #9ca3af",
                  background: "#ffffff",
                  padding: "0 10px",
                  boxSizing: "border-box",
                }}
              >
                {bxgyBuyType === "amount" && (
                  <span style={{ fontSize: "13px", color: "#6b7280", marginRight: "6px", fontWeight: 500 }}>Rp</span>
                )}
                <input
                  type="number"
                  min="0"
                  placeholder={bxgyBuyType === "amount" ? "0.00" : "1"}
                  value={bxgyBuyValue}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBxgyBuyValue(val);
                    if (bxgyMultipleTiers && bxgyGiftTiers?.length > 0) {
                      setBxgyGiftTiers(bxgyGiftTiers.map((t, i) => (i === 0 ? { ...t, minThreshold: val } : t)));
                    }
                  }}
                  style={{
                    width: "100%",
                    border: "none",
                    outline: "none",
                    fontSize: "13px",
                    color: "#111827",
                    background: "transparent",
                  }}
                />
              </div>
              {bxgyBuyType === "amount" && (
                <button
                  type="button"
                  title={isEn ? "Store default currency (IDR)" : "Mata uang utama toko (IDR)"}
                  onClick={() => {
                    if (!bxgyBuyValue || Number(bxgyBuyValue) === 0) setBxgyBuyValue("500000");
                  }}
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "8px",
                    border: "1px solid #d1d5db",
                    background: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    color: "#374151",
                    flexShrink: 0,
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M3.6 9h16.8" />
                    <path d="M3.6 15h16.8" />
                    <path d="M12 3a13.5 13.5 0 0 0 0 18" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
              {isEn ? "Any items from" : "Item berlaku dari"}
            </label>
            <select
              value={bxgyBuyScope}
              onChange={(e) => {
                const v = e.target.value;
                setBxgyBuyScope(v);
                setIsBuyPickerOpen(v !== "all");
              }}
              style={{
                width: "100%",
                height: "36px",
                padding: "0 10px",
                borderRadius: "8px",
                border: "1px solid #9ca3af",
                fontSize: "13px",
                color: "#111827",
                backgroundColor: "#ffffff",
                boxSizing: "border-box",
              }}
            >
              <option value="all">{isEn ? "All products" : "Semua produk"}</option>
              <option value="specific">{isEn ? "Specific products" : "Produk tertentu"}</option>
              <option value="collections">{isEn ? "Specific collections" : "Koleksi tertentu"}</option>
            </select>
          </div>
        </div>

        {/* Qualifying Products Selector */}
        {bxgyBuyScope === "specific" && (
          <div style={{ marginBottom: "14px" }}>
            {selectedBuyProducts.length > 0 && !isBuyPickerOpen && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "8px" }}>
                {selectedBuyProducts.map((p) => (
                  <span
                    key={p.id}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      background: "#f3f4f6",
                      border: "1px solid #e5e7eb",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "12px",
                      color: "#111827",
                    }}
                  >
                    <span>{p.title}</span>
                    <button
                      type="button"
                      onClick={() => toggleProductInList(bxgyBuyProductIds, setBxgyBuyProductIds, p.id)}
                      style={{ border: "none", background: "transparent", cursor: "pointer", color: "#6b7280", padding: 0, fontWeight: 700 }}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div style={{ background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", padding: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", gap: "8px", flexWrap: "wrap" }}>
                <input
                  type="text"
                  placeholder={isEn ? "Search qualifying products..." : "Cari produk syarat..."}
                  value={buySearch}
                  onChange={(e) => setBuySearch(e.target.value)}
                  style={{ height: "32px", padding: "0 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12px", width: "240px", background: "#fff" }}
                />
                <span style={{ fontSize: "11.5px", fontWeight: 600, color: "#374151" }}>
                  {bxgyBuyProductIds.length} {isEn ? "selected" : "dipilih"}
                </span>
              </div>
              {renderProductGrid(filteredBuyProducts, bxgyBuyProductIds, (id) =>
                toggleProductInList(bxgyBuyProductIds, setBxgyBuyProductIds, id)
              )}
            </div>
          </div>
        )}

        {/* Qualifying Collections Selector */}
        {bxgyBuyScope === "collections" && (
          <div style={{ background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", padding: "12px", marginBottom: "14px" }}>
            <div style={{ fontSize: "12px", fontWeight: 600, color: "#374151", marginBottom: "8px" }}>
              {isEn ? "Select qualifying collections" : "Pilih koleksi produk yang memenuhi syarat"} ({bxgyBuyCollectionIds.length})
            </div>
            {storeCollections.length === 0 ? (
              <div style={{ fontSize: "12px", color: "#6b7280" }}>
                {isEn ? "No collections found in this store." : "Belum ada koleksi ditemukan di toko ini."}
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: "8px", maxHeight: "170px", overflowY: "auto" }}>
                {storeCollections.map((col) => {
                  const isColSel = bxgyBuyCollectionIds.includes(col.id);
                  return (
                    <label
                      key={col.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "7px 10px",
                        borderRadius: "6px",
                        border: isColSel ? "1.5px solid #111827" : "1px solid #e5e7eb",
                        background: isColSel ? "#f0f9ff" : "#ffffff",
                        cursor: "pointer",
                        fontSize: "12px",
                        color: "#111827",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isColSel}
                        onChange={() => toggleProductInList(bxgyBuyCollectionIds, setBxgyBuyCollectionIds, col.id)}
                        style={{ accentColor: "#111827" }}
                      />
                      <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{col.title}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Section: Customer gets */}
        <div style={{ fontSize: "13px", fontWeight: 600, color: "#111827", marginTop: "6px", marginBottom: "10px" }}>
          {isEn ? "Customer gets" : "Pelanggan mendapatkan"}
        </div>

        {!bxgyMultipleTiers ? (
          <div>
            {/* Selected Gift Products Card + "+ Add" button */}
            <div
              style={{
                border: "1px solid #d1d5db",
                borderRadius: "10px",
                padding: "12px 14px",
                background: "#ffffff",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: selectedGiftProducts.length > 0 || isGiftPickerOpen ? "10px" : "8px",
                }}
              >
                <span style={{ fontSize: "13px", fontWeight: 600, color: "#111827" }}>
                  {isEn ? "Selected" : "Terpilih"}
                </span>
                <button
                  type="button"
                  onClick={() => setIsGiftPickerOpen(!isGiftPickerOpen)}
                  style={{
                    border: "1px solid #d1d5db",
                    borderRadius: "8px",
                    background: isGiftPickerOpen ? "#f3f4f6" : "#ffffff",
                    color: "#111827",
                    fontSize: "12.5px",
                    fontWeight: 500,
                    padding: "4px 12px",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                  }}
                >
                  <span>+</span>
                  <span>{isGiftPickerOpen ? (isEn ? "Close" : "Tutup") : (isEn ? "Add" : "Tambah")}</span>
                </button>
              </div>

              {selectedGiftProducts.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {selectedGiftProducts.map((prod) => {
                    const variantLabel =
                      prod.variantCount && prod.variantCount > 1
                        ? (isEn ? `(1 of ${prod.variantCount} variants selected)` : `(1 dari ${prod.variantCount} varian dipilih)`)
                        : (isEn ? "(1 variant selected)" : "(1 varian dipilih)");
                    const qtyOptions = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
                    const currentQty = parseInt(bxgyGetQty || "1", 10) || 1;
                    return (
                      <div
                        key={prod.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "12px",
                          padding: "10px 12px",
                          border: "1px solid #e5e7eb",
                          borderRadius: "8px",
                          background: "#ffffff",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0, flex: 1 }}>
                          {prod.imageUrl ? (
                            <img
                              src={prod.imageUrl}
                              alt={prod.title}
                              style={{
                                width: "40px",
                                height: "40px",
                                borderRadius: "6px",
                                objectFit: "cover",
                                border: "1px solid #e5e7eb",
                                flexShrink: 0,
                              }}
                            />
                          ) : (
                            <div
                              style={{
                                width: "40px",
                                height: "40px",
                                borderRadius: "6px",
                                border: "1px solid #e5e7eb",
                                background: "#f9fafb",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "#9ca3af",
                                flexShrink: 0,
                              }}
                            >
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                                <circle cx="8.5" cy="8.5" r="1.5" />
                                <polyline points="21 15 16 10 5 21" />
                              </svg>
                            </div>
                          )}
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontSize: "13px",
                                fontWeight: 600,
                                color: "#111827",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {prod.title}
                            </div>
                            <div
                              style={{
                                fontSize: "12px",
                                color: "#6b7280",
                                marginTop: "2px",
                                display: "flex",
                                alignItems: "center",
                                gap: "6px",
                                flexWrap: "wrap",
                              }}
                            >
                              <span>{variantLabel}</span>
                              <button
                                type="button"
                                onClick={() => setIsGiftPickerOpen(!isGiftPickerOpen)}
                                style={{
                                  border: "none",
                                  background: "transparent",
                                  color: "#2563eb",
                                  fontSize: "12px",
                                  fontWeight: 500,
                                  padding: 0,
                                  cursor: "pointer",
                                }}
                              >
                                {isEn ? "Edit" : "Ubah"}
                              </button>
                              <span style={{ color: "#16a34a", fontWeight: 600, fontSize: "11px" }}>
                                • {bxgyGetDiscountType === "free" ? (isEn ? "FREE (100% off)" : "GRATIS (100% OFF)") : `${bxgyGetPercent}% OFF`}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                          <select
                            aria-label={isEn ? "Gift quantity" : "Jumlah hadiah"}
                            value={String(currentQty)}
                            onChange={(e) => setBxgyGetQty(e.target.value)}
                            style={{
                              border: "none",
                              background: "transparent",
                              fontSize: "13px",
                              fontWeight: 500,
                              color: "#111827",
                              cursor: "pointer",
                              padding: "4px 6px",
                              outline: "none",
                            }}
                          >
                            {qtyOptions.map((q) => (
                              <option key={q} value={String(q)}>
                                Qty {q}
                              </option>
                            ))}
                            {!qtyOptions.includes(currentQty) && (
                              <option value={String(currentQty)}>Qty {currentQty}</option>
                            )}
                          </select>

                          <button
                            type="button"
                            onClick={() => toggleProductInList(bxgyGetProductIds, setBxgyGetProductIds, prod.id)}
                            title={isEn ? "Remove gift" : "Hapus hadiah"}
                            style={{
                              border: "none",
                              background: "transparent",
                              cursor: "pointer",
                              fontSize: "16px",
                              color: "#6b7280",
                              padding: "2px 6px",
                              lineHeight: 1,
                            }}
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsGiftPickerOpen(true)}
                  style={{
                    width: "100%",
                    padding: "12px 14px",
                    border: "1px dashed #d1d5db",
                    borderRadius: "8px",
                    background: "#f9fafb",
                    color: "#6b7280",
                    fontSize: "12.5px",
                    fontWeight: 500,
                    cursor: "pointer",
                    textAlign: "center",
                  }}
                >
                  + {isEn ? 'Click "+ Add" to select gift products' : 'Klik "+ Tambah" untuk memilih produk hadiah'}
                </button>
              )}

              {/* Collapsible Gift Picker Drawer */}
              {isGiftPickerOpen && (
                <div style={{ marginTop: "12px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "10px", padding: "14px" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", marginBottom: "12px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "11.5px", fontWeight: 600, color: "#374151", marginBottom: "4px" }}>
                        {isEn ? "Gift quantity" : "Jumlah hadiah"}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={bxgyGetQty}
                        onChange={(e) => setBxgyGetQty(e.target.value)}
                        style={{ width: "100%", height: "34px", padding: "0 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12.5px", boxSizing: "border-box", background: "#fff" }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "11.5px", fontWeight: 600, color: "#374151", marginBottom: "4px" }}>
                        {isEn ? "Discount value" : "Nilai diskon"}
                      </label>
                      <select
                        value={bxgyGetDiscountType}
                        onChange={(e) => {
                          const v = e.target.value;
                          setBxgyGetDiscountType(v);
                          if (v === "free") setBxgyGetPercent("100");
                          else if (bxgyGetPercent === "100") setBxgyGetPercent("50");
                        }}
                        style={{ width: "100%", height: "34px", padding: "0 8px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12.5px", background: "#fff" }}
                      >
                        <option value="free">{isEn ? "Free (100% off)" : "Gratis (100% OFF)"}</option>
                        <option value="percentage">{isEn ? "Percentage off" : "Diskon %"}</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "11.5px", fontWeight: 600, color: "#374151", marginBottom: "4px" }}>
                        {bxgyGetDiscountType === "percentage" ? (isEn ? "Percentage (%)" : "Persentase (%)") : (isEn ? "Max uses/order" : "Maks/order")}
                      </label>
                      {bxgyGetDiscountType === "percentage" ? (
                        <input
                          type="number"
                          min="1"
                          max="100"
                          value={bxgyGetPercent}
                          onChange={(e) => setBxgyGetPercent(e.target.value)}
                          style={{ width: "100%", height: "34px", padding: "0 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12.5px", boxSizing: "border-box", background: "#fff" }}
                        />
                      ) : (
                        <input
                          type="number"
                          min="1"
                          placeholder={isEn ? "Unlimited" : "Tanpa batas"}
                          value={bxgyUsesPerOrderLimit}
                          onChange={(e) => setBxgyUsesPerOrderLimit(e.target.value)}
                          style={{ width: "100%", height: "34px", padding: "0 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12.5px", boxSizing: "border-box", background: "#fff" }}
                        />
                      )}
                    </div>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", gap: "8px", flexWrap: "wrap" }}>
                    <input
                      type="text"
                      placeholder={isEn ? "Search gift product..." : "Cari produk hadiah..."}
                      value={giftSearch}
                      onChange={(e) => setGiftSearch(e.target.value)}
                      style={{ height: "32px", padding: "0 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12px", width: "240px", background: "#fff" }}
                    />
                    <button
                      type="button"
                      onClick={() => setIsGiftPickerOpen(false)}
                      style={{ background: "#111827", color: "#fff", border: "none", borderRadius: "6px", padding: "6px 12px", fontSize: "12px", fontWeight: 600, cursor: "pointer" }}
                    >
                      {isEn ? "Done" : "Selesai"}
                    </button>
                  </div>
                  {renderProductGrid(filteredGiftProducts, bxgyGetProductIds, (id) =>
                    toggleProductInList(bxgyGetProductIds, setBxgyGetProductIds, id)
                  )}
                </div>
              )}
            </div>

            {/* Gift delivery method radios: Automatically add free gift vs Let customer select free gift */}
            <div style={{ marginTop: "14px", paddingTop: "12px", borderTop: "1px solid #e5e7eb" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "24px", flexWrap: "wrap" }}>
                {renderRadioOption(
                  bxgyAutoAddGift !== false,
                  isEn ? "Automatically add free gift" : "Tambahkan hadiah gratis otomatis",
                  () => setBxgyAutoAddGift(true)
                )}
                {renderRadioOption(
                  bxgyAutoAddGift === false,
                  isEn ? "Let customer select free gift" : "Biarkan pelanggan memilih hadiah gratis",
                  () => setBxgyAutoAddGift(false)
                )}
              </div>
              <div style={{ fontSize: "12.5px", fontStyle: "italic", color: "#4b5563", marginTop: "8px" }}>
                {bxgyAutoAddGift !== false
                  ? (isEn
                    ? `Customers will get ${bxgyGetQty || 1} product(s) automatically.`
                    : `Pelanggan akan otomatis mendapatkan ${bxgyGetQty || 1} produk hadiah.`)
                  : (isEn
                    ? `Customers can select ${bxgyGetQty || 1} free gift product(s) from the selected items.`
                    : `Pelanggan dapat memilih ${bxgyGetQty || 1} produk hadiah gratis dari daftar terpilih.`)}
              </div>
            </div>
          </div>
        ) : (
          /* Multiple gift rules/tiers UI */
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {(bxgyGiftTiers.length > 0 ? bxgyGiftTiers : [{ id: 1, minThreshold: bxgyBuyValue || "500000", giftProductIds: bxgyGetProductIds, giftQty: bxgyGetQty || "1" }]).map((tier, idx) => {
              const tierGiftIds = idx === 0 ? bxgyGetProductIds : (tier.giftProductIds || []);
              const tierGifts = (storeProducts || []).filter((p) => tierGiftIds.includes(p.id));
              return (
                <div key={tier.id} style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "12px 14px", background: "#f9fafb" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#111827" }}>
                      {isEn ? `Gift Tier #${idx + 1}` : `Tier Hadiah #${idx + 1}`}
                    </span>
                    {bxgyGiftTiers.length > 1 && idx > 0 && (
                      <button
                        type="button"
                        onClick={() => setBxgyGiftTiers(bxgyGiftTiers.filter((t) => t.id !== tier.id))}
                        style={{ border: "none", background: "transparent", color: "#ef4444", fontSize: "12px", cursor: "pointer", fontWeight: 600 }}
                      >
                        {isEn ? "Remove" : "Hapus"}
                      </button>
                    )}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 120px", gap: "10px", marginBottom: "8px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "11px", color: "#4b5563", marginBottom: "3px" }}>
                        {bxgyBuyType === "amount" ? (isEn ? "Min spend (Rp)" : "Min belanja (Rp)") : (isEn ? "Min qty" : "Min qty")}
                      </label>
                      <input
                        type="number"
                        value={idx === 0 ? bxgyBuyValue : tier.minThreshold}
                        onChange={(e) => {
                          const v = e.target.value;
                          if (idx === 0) setBxgyBuyValue(v);
                          setBxgyGiftTiers(bxgyGiftTiers.map((t) => (t.id === tier.id ? { ...t, minThreshold: v } : t)));
                        }}
                        style={{ width: "100%", height: "34px", padding: "0 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12.5px", background: "#fff", boxSizing: "border-box" }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "11px", color: "#4b5563", marginBottom: "3px" }}>
                        {isEn ? "Gift qty" : "Qty hadiah"}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={idx === 0 ? bxgyGetQty : (tier.giftQty || "1")}
                        onChange={(e) => {
                          const v = e.target.value;
                          if (idx === 0) setBxgyGetQty(v);
                          setBxgyGiftTiers(bxgyGiftTiers.map((t) => (t.id === tier.id ? { ...t, giftQty: v } : t)));
                        }}
                        style={{ width: "100%", height: "34px", padding: "0 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12.5px", background: "#fff", boxSizing: "border-box" }}
                      />
                    </div>
                  </div>
                  {tierGifts.length > 0 && (
                    <div style={{ fontSize: "11.5px", color: "#374151", marginBottom: "6px" }}>
                      🎁 {tierGifts.map((g) => g.title).join(", ")}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTierPickerId(activeTierPickerId === tier.id ? null : tier.id)}
                    style={{ width: "100%", padding: "8px", border: "1px dashed #d1d5db", borderRadius: "6px", background: "#fff", fontSize: "12px", color: "#4b5563", cursor: "pointer" }}
                  >
                    + {isEn ? "Select gift products" : "Pilih produk hadiah"}
                  </button>
                  {activeTierPickerId === tier.id && (
                    <div style={{ marginTop: "8px" }}>
                      {renderProductGrid(filteredGiftProducts, tierGiftIds, (prodId) => {
                        const updated = tierGiftIds.includes(prodId) ? tierGiftIds.filter((x) => x !== prodId) : [...tierGiftIds, prodId];
                        if (idx === 0) setBxgyGetProductIds(updated);
                        setBxgyGiftTiers(bxgyGiftTiers.map((t) => (t.id === tier.id ? { ...t, giftProductIds: updated } : t)));
                      })}
                    </div>
                  )}
                </div>
              );
            })}
            <button
              type="button"
              onClick={() => {
                const nextId = Date.now();
                const last = bxgyGiftTiers[bxgyGiftTiers.length - 1];
                const nextMin = String((Number(last?.minThreshold || bxgyBuyValue || 500000)) * 2 || 1000000);
                setBxgyGiftTiers([...bxgyGiftTiers, { id: nextId, minThreshold: nextMin, giftProductIds: [], giftQty: "1" }]);
              }}
              style={{
                padding: "9px 14px",
                border: "1px dashed #9ca3af",
                borderRadius: "8px",
                background: "#ffffff",
                color: "#111827",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              + {isEn ? "Add gift tier" : "Tambah tier hadiah"}
            </button>
          </div>
        )}
      </div>
    );
  }

  if (isBogoStyle) {
    const repeatLimitNum = parseInt(bxgyUsesPerOrderLimit || "0", 10) || 0;
    const isAutoAdd = bxgyAutoAddGift !== false;
    const getQtyLabel = bxgyGetQty || "1";
    const amtFmt = `Rp ${Number(bxgyGetAmount || 0).toLocaleString("id-ID")}`;
    const targetPhraseEn = bxgySameProductOnly ? "the product they bought" : "an eligible gift product";
    const targetPhraseId = bxgySameProductOnly ? "produk yang sama" : "produk hadiah pilihan";
    const deliveryEn = isAutoAdd ? "added automatically." : "selectable by customer.";
    const deliveryId = isAutoAdd ? "otomatis ditambahkan." : "dapat dipilih pelanggan.";
    const summaryLine = isEn
      ? bxgyGetDiscountType === "free"
        ? `Customers get ${getQtyLabel} free item${Number(getQtyLabel) > 1 ? "s" : ""} of ${targetPhraseEn}, ${deliveryEn}`
        : bxgyGetDiscountType === "amount"
          ? `Customers get ${amtFmt} off ${getQtyLabel} item${Number(getQtyLabel) > 1 ? "s" : ""} of ${targetPhraseEn}, ${deliveryEn}`
          : bxgyGetDiscountType === "selling_price"
            ? `Customers get ${getQtyLabel} item${Number(getQtyLabel) > 1 ? "s" : ""} of ${targetPhraseEn} for ${amtFmt} each, ${deliveryEn}`
            : `Customers get ${bxgyGetPercent || 50}% off ${getQtyLabel} item${Number(getQtyLabel) > 1 ? "s" : ""} of ${targetPhraseEn}, ${deliveryEn}`
      : bxgyGetDiscountType === "free"
        ? `Pelanggan mendapat ${getQtyLabel} item gratis dari ${targetPhraseId}, ${deliveryId}`
        : bxgyGetDiscountType === "amount"
          ? `Pelanggan mendapat potongan ${amtFmt} untuk ${getQtyLabel} item dari ${targetPhraseId}, ${deliveryId}`
          : bxgyGetDiscountType === "selling_price"
            ? `Pelanggan bisa membeli ${getQtyLabel} item dari ${targetPhraseId} seharga ${amtFmt}/item, ${deliveryId}`
            : `Pelanggan mendapat diskon ${bxgyGetPercent || 50}% untuk ${getQtyLabel} item, ${deliveryId}`;

    return (
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e5e7eb",
          borderRadius: "12px",
          padding: "20px 24px",
          marginBottom: "16px",
          boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
        }}
      >
        {/* Header: Gear icon + BOGO settings */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", fontWeight: 700, color: "#111827", marginBottom: "16px" }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          <span>{isEn ? "BOGO settings" : "Pengaturan BOGO"}</span>
        </div>

        {/* Section 1: Products */}
        <div style={{ fontSize: "13px", fontWeight: 600, color: "#111827", marginBottom: "8px" }}>
          {isEn ? "Products" : "Produk"}
        </div>

        <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
          {isEn ? "Any items from" : "Item berlaku dari"}
        </label>
        <select
          value={bxgyBuyScope}
          onChange={(e) => {
            const v = e.target.value;
            setBxgyBuyScope(v);
            setIsBuyPickerOpen(v !== "all");
          }}
          style={{
            width: "100%",
            height: "36px",
            padding: "0 10px",
            borderRadius: "8px",
            border: "1px solid #9ca3af",
            fontSize: "13px",
            color: "#111827",
            backgroundColor: "#ffffff",
            boxSizing: "border-box",
            marginBottom: "10px",
          }}
        >
          <option value="specific">{isEn ? "Specific products" : "Produk tertentu"}</option>
          <option value="collections">{isEn ? "Specific collections" : "Koleksi tertentu"}</option>
          <option value="all">{isEn ? "All products" : "Semua produk"}</option>
        </select>

        {bxgyBuyScope === "specific" && (
          <div style={{ marginBottom: "14px" }}>
            {selectedBuyProducts.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "8px" }}>
                {selectedBuyProducts.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "10px",
                      padding: "7px 10px",
                      border: "1px solid #e5e7eb",
                      borderRadius: "8px",
                      background: "#f9fafb",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt={p.title} style={{ width: "30px", height: "30px", borderRadius: "4px", objectFit: "cover" }} />
                      ) : (
                        <div style={{ width: "30px", height: "30px", borderRadius: "4px", background: "#e5e7eb", display: "flex", alignItems: "center", justifyContent: "center" }}>🧳</div>
                      )}
                      <span style={{ fontSize: "12.5px", fontWeight: 500, color: "#111827", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {p.title}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = bxgyBuyProductIds.filter((x) => x !== p.id);
                        setBxgyBuyProductIds(updated);
                        if (bxgySameProductOnly) setBxgyGetProductIds(updated);
                      }}
                      style={{ border: "none", background: "transparent", cursor: "pointer", fontSize: "16px", color: "#6b7280" }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsBuyPickerOpen(!isBuyPickerOpen)}
              style={{
                width: "100%",
                padding: "10px 16px",
                border: "1px dashed #d1d5db",
                borderRadius: "8px",
                background: isBuyPickerOpen ? "#f9fafb" : "#ffffff",
                color: "#4b5563",
                fontSize: "12.5px",
                fontWeight: 500,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#f9fafb")}
              onMouseLeave={(e) => (e.currentTarget.style.background = isBuyPickerOpen ? "#f9fafb" : "#ffffff")}
            >
              <span>+</span>
              <span>{isBuyPickerOpen ? (isEn ? "Hide product picker" : "Tutup daftar produk") : (isEn ? "Select products" : "Pilih produk")}</span>
            </button>

            {isBuyPickerOpen && (
              <div style={{ marginTop: "8px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", padding: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", gap: "8px", flexWrap: "wrap" }}>
                  <input
                    type="text"
                    placeholder={isEn ? "Search products..." : "Cari produk..."}
                    value={buySearch}
                    onChange={(e) => setBuySearch(e.target.value)}
                    style={{ height: "32px", padding: "0 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12px", width: "240px", background: "#fff" }}
                  />
                  <button
                    type="button"
                    onClick={() => setIsBuyPickerOpen(false)}
                    style={{ background: "#111827", color: "#fff", border: "none", borderRadius: "6px", padding: "5px 12px", fontSize: "12px", fontWeight: 600, cursor: "pointer" }}
                  >
                    {isEn ? "Done" : "Selesai"}
                  </button>
                </div>
                {renderProductGrid(filteredBuyProducts, bxgyBuyProductIds, (id) => {
                  const updated = bxgyBuyProductIds.includes(id)
                    ? bxgyBuyProductIds.filter((x) => x !== id)
                    : [...bxgyBuyProductIds, id];
                  setBxgyBuyProductIds(updated);
                  if (bxgySameProductOnly) setBxgyGetProductIds(updated);
                })}
              </div>
            )}
          </div>
        )}

        {bxgyBuyScope === "collections" && (
          <div style={{ background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", padding: "12px", marginBottom: "14px" }}>
            <div style={{ fontSize: "12px", fontWeight: 600, color: "#374151", marginBottom: "8px" }}>
              {isEn ? "Select collections" : "Pilih koleksi produk"} ({bxgyBuyCollectionIds.length})
            </div>
            {storeCollections.length === 0 ? (
              <div style={{ fontSize: "12px", color: "#6b7280" }}>
                {isEn ? "No collections found in this store." : "Belum ada koleksi ditemukan di toko ini."}
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: "8px", maxHeight: "170px", overflowY: "auto" }}>
                {storeCollections.map((col) => {
                  const isColSel = bxgyBuyCollectionIds.includes(col.id);
                  return (
                    <label
                      key={col.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "7px 10px",
                        borderRadius: "6px",
                        border: isColSel ? "1.5px solid #111827" : "1px solid #e5e7eb",
                        background: isColSel ? "#f0f9ff" : "#ffffff",
                        cursor: "pointer",
                        fontSize: "12px",
                        color: "#111827",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isColSel}
                        onChange={() => toggleProductInList(bxgyBuyCollectionIds, setBxgyBuyCollectionIds, col.id)}
                        style={{ accentColor: "#111827" }}
                      />
                      <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{col.title}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Section 2: Quantity */}
        <div style={{ fontSize: "13px", fontWeight: 600, color: "#111827", marginTop: "6px", marginBottom: "8px" }}>
          {isEn ? "Quantity" : "Kuantitas"}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
              {isEn ? "Customer buys" : "Pelanggan membeli"}
            </label>
            <input
              type="number"
              min="1"
              value={bxgyBuyValue}
              onChange={(e) => {
                setBxgyBuyType("quantity");
                setBxgyBuyValue(e.target.value);
              }}
              style={{
                width: "100%",
                height: "36px",
                padding: "0 10px",
                borderRadius: "8px",
                border: "1px solid #9ca3af",
                fontSize: "13px",
                color: "#111827",
                boxSizing: "border-box",
              }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
              {isEn ? "Customer gets" : "Pelanggan mendapatkan"}
            </label>
            <input
              type="number"
              min="1"
              value={bxgyGetQty}
              onChange={(e) => setBxgyGetQty(e.target.value)}
              style={{
                width: "100%",
                height: "36px",
                padding: "0 10px",
                borderRadius: "8px",
                border: "1px solid #9ca3af",
                fontSize: "13px",
                color: "#111827",
                boxSizing: "border-box",
              }}
            />
          </div>
        </div>

        {/* Same product only checkbox */}
        <div style={{ paddingBottom: "16px", borderBottom: "1px solid #f1f5f9", marginBottom: "16px" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: 500, color: "#111827", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={bxgySameProductOnly}
              onChange={(e) => {
                const checked = e.target.checked;
                setBxgySameProductOnly(checked);
                if (checked) {
                  setBxgyGetProductIds([...bxgyBuyProductIds]);
                }
              }}
              style={{ width: "16px", height: "16px", accentColor: "#1f2937" }}
            />
            <span>{isEn ? "Same product only" : "Hanya produk yang sama"}</span>
          </label>
          <div style={{ fontSize: "12px", color: "#4b5563", marginTop: "4px" }}>
            {isEn
              ? "Customers need to buy the full quantity of one product to get more of that same product."
              : "Pelanggan harus membeli jumlah penuh satu produk untuk mendapatkan tambahan produk yang sama."}
          </div>

          {!bxgySameProductOnly && (
            <div style={{ marginTop: "10px" }}>
              <button
                type="button"
                onClick={() => setIsGiftPickerOpen(!isGiftPickerOpen)}
                style={{
                  width: "100%",
                  padding: "9px 14px",
                  border: "1px dashed #d1d5db",
                  borderRadius: "8px",
                  background: "#ffffff",
                  color: "#4b5563",
                  fontSize: "12px",
                  cursor: "pointer",
                }}
              >
                + {isEn ? `Select reward products (${bxgyGetProductIds.length} selected)` : `Pilih produk reward (${bxgyGetProductIds.length} dipilih)`}
              </button>
              {isGiftPickerOpen && (
                <div style={{ marginTop: "8px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", padding: "12px" }}>
                  <input
                    type="text"
                    placeholder={isEn ? "Search reward products..." : "Cari produk reward..."}
                    value={giftSearch}
                    onChange={(e) => setGiftSearch(e.target.value)}
                    style={{ height: "32px", padding: "0 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12px", width: "240px", background: "#fff", marginBottom: "8px" }}
                  />
                  {renderProductGrid(filteredGiftProducts, bxgyGetProductIds, (id) =>
                    toggleProductInList(bxgyGetProductIds, setBxgyGetProductIds, id)
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Section 3: Discount value */}
        <div style={{ fontSize: "13px", fontWeight: 600, color: "#111827", marginBottom: "8px" }}>
          {isEn ? "Discount value" : "Nilai diskon"}
        </div>

        <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
          {isEn ? "Discount type" : "Tipe diskon"}
        </label>
        <select
          value={bxgyGetDiscountType}
          onChange={(e) => {
            const v = e.target.value;
            setBxgyGetDiscountType(v);
            if (v === "free") {
              setBxgyGetPercent("100");
              setBxgyGetAmount("0");
            } else if (v === "percentage") {
              if (bxgyGetPercent === "100") setBxgyGetPercent("50");
            } else if (v === "amount" || v === "selling_price") {
              if (!bxgyGetAmount || bxgyGetAmount === "0") {
                setBxgyGetAmount(v === "selling_price" ? "99000" : "50000");
              }
            }
          }}
          style={{
            width: "100%",
            height: "36px",
            padding: "0 10px",
            borderRadius: "8px",
            border: "1px solid #9ca3af",
            fontSize: "13px",
            color: "#111827",
            backgroundColor: "#ffffff",
            boxSizing: "border-box",
          }}
        >
          <option value="free">{isEn ? "Free" : "Gratis (Free)"}</option>
          <option value="percentage">{isEn ? "Percentage off" : "Percentage off (Diskon %)"}</option>
          <option value="amount">{isEn ? "Amount off" : "Amount off (Potongan Rp)"}</option>
          <option value="selling_price">{isEn ? "Selling price" : "Selling price (Harga spesial)"}</option>
        </select>

        {bxgyGetDiscountType === "free" && (
          <div style={{ marginTop: "8px", maxWidth: "180px" }}>
            <input
              type="text"
              readOnly
              value="0"
              style={{
                width: "100%",
                height: "34px",
                padding: "0 10px",
                borderRadius: "8px",
                border: "1px solid #d1d5db",
                background: "#f9fafb",
                color: "#6b7280",
                fontSize: "13px",
                boxSizing: "border-box",
              }}
            />
          </div>
        )}

        {bxgyGetDiscountType === "percentage" && (
          <div style={{ marginTop: "10px", maxWidth: "180px" }}>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#374151", marginBottom: "4px" }}>
              {isEn ? "Percentage (%)" : "Persentase (%)"}
            </label>
            <input
              type="number"
              min="1"
              max="100"
              value={bxgyGetPercent}
              onChange={(e) => setBxgyGetPercent(e.target.value)}
              style={{ width: "100%", height: "34px", padding: "0 10px", borderRadius: "8px", border: "1px solid #9ca3af", fontSize: "13px", boxSizing: "border-box" }}
            />
          </div>
        )}

        {(bxgyGetDiscountType === "amount" || bxgyGetDiscountType === "selling_price") && (() => {
          const refTargetProds = selectedGiftProducts.length > 0 ? selectedGiftProducts : (bxgySameProductOnly ? selectedBuyProducts : []);
          const firstPrice = parseFloat(refTargetProds[0]?.price || "0") || 0;
          const numAmt = parseFloat(bxgyGetAmount || "0") || 0;
          return (
            <div style={{ marginTop: "10px", maxWidth: "260px" }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#374151", marginBottom: "4px" }}>
                {bxgyGetDiscountType === "selling_price"
                  ? (isEn ? "Selling price per item (Rp)" : "Harga jual per item (Rp)")
                  : (isEn ? "Amount off per item (Rp)" : "Potongan harga per item (Rp)")}
              </label>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  height: "36px",
                  borderRadius: "8px",
                  border: "1px solid #9ca3af",
                  background: "#ffffff",
                  padding: "0 10px",
                  boxSizing: "border-box",
                }}
              >
                <span style={{ fontSize: "13px", color: "#6b7280", marginRight: "6px", fontWeight: 500 }}>Rp</span>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={bxgyGetAmount}
                  onChange={(e) => setBxgyGetAmount(e.target.value)}
                  style={{
                    width: "100%",
                    border: "none",
                    outline: "none",
                    fontSize: "13px",
                    color: "#111827",
                    background: "transparent",
                  }}
                />
              </div>
              {bxgyGetDiscountType === "selling_price" && firstPrice > 0 && (
                <div style={{ fontSize: "11.5px", color: numAmt >= firstPrice ? "#dc2626" : "#15803d", marginTop: "4px" }}>
                  {numAmt >= firstPrice
                    ? (isEn
                      ? `Selling price must be lower than item price (Rp ${firstPrice.toLocaleString("id-ID")}).`
                      : `Harga jual harus lebih rendah dari harga produk (Rp ${firstPrice.toLocaleString("id-ID")}).`)
                    : (isEn
                      ? `Saves Rp ${(firstPrice - numAmt).toLocaleString("id-ID")} off normal Rp ${firstPrice.toLocaleString("id-ID")}`
                      : `Hemat Rp ${(firstPrice - numAmt).toLocaleString("id-ID")} dari harga Rp ${firstPrice.toLocaleString("id-ID")}`)}
                </div>
              )}
            </div>
          );
        })()}

        <div style={{ display: "flex", alignItems: "center", gap: "20px", flexWrap: "wrap", marginTop: "12px" }}>
          {renderRadioOption(
            isAutoAdd,
            isEn ? "Automatically add free gift" : "Tambahkan hadiah gratis otomatis",
            () => setBxgyAutoAddGift(true)
          )}
          {renderRadioOption(
            !isAutoAdd,
            isEn ? "Let customer select free gift" : "Biarkan pelanggan memilih hadiah gratis",
            () => setBxgyAutoAddGift(false)
          )}
        </div>

        <div style={{ fontSize: "12px", color: "#4b5563", marginTop: "6px", marginBottom: "14px" }}>
          {summaryLine}
        </div>

        {/* Maximum times this offer can repeat per order */}
        <div>
          <label style={{ display: "block", fontSize: "12.5px", fontWeight: 600, color: "#111827", marginBottom: "5px" }}>
            {isEn ? "Maximum times this offer can repeat per order" : "Batas pengulangan promo per pesanan"} <span style={{ color: "#9ca3af", fontWeight: 400 }}>ⓘ</span>
          </label>
          <input
            type="number"
            min="0"
            value={bxgyUsesPerOrderLimit}
            onChange={(e) => setBxgyUsesPerOrderLimit(e.target.value)}
            style={{
              width: "210px",
              height: "36px",
              padding: "0 10px",
              borderRadius: "8px",
              border: "1px solid #9ca3af",
              fontSize: "13px",
              color: "#111827",
              boxSizing: "border-box",
            }}
          />
          <div style={{ fontSize: "12px", color: "#4b5563", marginTop: "5px" }}>
            {repeatLimitNum <= 0
              ? (isEn
                ? "Customers can get the discounted items as many times as their order qualifies."
                : "Pelanggan dapat memperoleh promo ini sebanyak kelipatan syarat di pesanan mereka.")
              : (isEn
                ? `Offer can repeat up to ${repeatLimitNum} time${repeatLimitNum > 1 ? "s" : ""} per order.`
                : `Promo dapat berulang maksimal ${repeatLimitNum} kali per pesanan.`)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: "12px",
        padding: "20px 24px",
        marginBottom: "16px",
        boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
      }}
    >
      {/* Header: Gear icon + BOGO settings */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", fontWeight: 700, color: "#111827", marginBottom: "16px" }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
        <span>{isEn ? "BOGO settings" : "Pengaturan BOGO"}</span>
      </div>

      {/* Section 1: Customer buys (X) */}
      <div style={{ fontSize: "13px", fontWeight: 600, color: "#111827", marginBottom: "8px" }}>
        {isEn ? "Customer buys (X)" : "Pelanggan membeli (X)"}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "92px 1fr", gap: "12px", marginBottom: "10px" }}>
        <div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
            {isEn ? "Quantity" : "Kuantitas"}
          </label>
          <input
            type="number"
            min="1"
            value={bxgyBuyValue}
            onChange={(e) => {
              setBxgyBuyType("quantity");
              setBxgyBuyValue(e.target.value);
            }}
            style={{
              width: "100%",
              height: "36px",
              padding: "0 10px",
              borderRadius: "8px",
              border: "1px solid #9ca3af",
              fontSize: "13px",
              color: "#111827",
              boxSizing: "border-box",
            }}
          />
        </div>

        <div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
            {isEn ? "Any items from" : "Item berlaku dari"}
          </label>
          <select
            value={bxgyBuyScope}
            onChange={(e) => {
              const v = e.target.value;
              setBxgyBuyScope(v);
              setIsBuyPickerOpen(v !== "all");
            }}
            style={{
              width: "100%",
              height: "36px",
              padding: "0 10px",
              borderRadius: "8px",
              border: "1px solid #9ca3af",
              fontSize: "13px",
              color: "#111827",
              backgroundColor: "#ffffff",
              boxSizing: "border-box",
            }}
          >
            <option value="specific">{isEn ? "Specific products" : "Produk tertentu"}</option>
            <option value="collections">{isEn ? "Specific collections" : "Koleksi tertentu"}</option>
            <option value="all">{isEn ? "All products" : "Semua produk"}</option>
          </select>
        </div>
      </div>

      {bxgyBuyScope === "specific" && (
        <div style={{ marginBottom: "14px" }}>
          {selectedBuyProducts.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "8px" }}>
              {selectedBuyProducts.map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                    padding: "7px 10px",
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                    background: "#f9fafb",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt={p.title} style={{ width: "30px", height: "30px", borderRadius: "4px", objectFit: "cover" }} />
                    ) : (
                      <div style={{ width: "30px", height: "30px", borderRadius: "4px", background: "#e5e7eb", display: "flex", alignItems: "center", justifyContent: "center" }}>🧳</div>
                    )}
                    <span style={{ fontSize: "12.5px", fontWeight: 500, color: "#111827", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {p.title}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleProductInList(bxgyBuyProductIds, setBxgyBuyProductIds, p.id)}
                    style={{ border: "none", background: "transparent", cursor: "pointer", fontSize: "16px", color: "#6b7280" }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsBuyPickerOpen(!isBuyPickerOpen)}
            style={{
              width: "100%",
              padding: "10px 16px",
              border: "1px dashed #d1d5db",
              borderRadius: "8px",
              background: isBuyPickerOpen ? "#f9fafb" : "#ffffff",
              color: "#4b5563",
              fontSize: "12.5px",
              fontWeight: 500,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "#f9fafb")}
            onMouseLeave={(e) => (e.currentTarget.style.background = isBuyPickerOpen ? "#f9fafb" : "#ffffff")}
          >
            <span>+</span>
            <span>{isBuyPickerOpen ? (isEn ? "Hide product picker" : "Tutup daftar produk") : (isEn ? "Select products" : "Pilih produk")}</span>
          </button>

          {isBuyPickerOpen && (
            <div style={{ marginTop: "8px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", padding: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", gap: "8px", flexWrap: "wrap" }}>
                <input
                  type="text"
                  placeholder={isEn ? "Search products (X)..." : "Cari produk syarat (X)..."}
                  value={buySearch}
                  onChange={(e) => setBuySearch(e.target.value)}
                  style={{ height: "32px", padding: "0 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12px", width: "240px", background: "#fff" }}
                />
                <button
                  type="button"
                  onClick={() => setIsBuyPickerOpen(false)}
                  style={{ background: "#111827", color: "#fff", border: "none", borderRadius: "6px", padding: "5px 12px", fontSize: "12px", fontWeight: 600, cursor: "pointer" }}
                >
                  {isEn ? "Done" : "Selesai"}
                </button>
              </div>
              {renderProductGrid(filteredBuyProducts, bxgyBuyProductIds, (id) =>
                toggleProductInList(bxgyBuyProductIds, setBxgyBuyProductIds, id)
              )}
            </div>
          )}
        </div>
      )}

      {bxgyBuyScope === "collections" && (
        <div style={{ background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", padding: "12px", marginBottom: "14px" }}>
          <div style={{ fontSize: "12px", fontWeight: 600, color: "#374151", marginBottom: "8px" }}>
            {isEn ? "Select qualifying collections (X)" : "Pilih koleksi syarat (X)"} ({bxgyBuyCollectionIds.length})
          </div>
          {storeCollections.length === 0 ? (
            <div style={{ fontSize: "12px", color: "#6b7280" }}>
              {isEn ? "No collections found in this store." : "Belum ada koleksi ditemukan di toko ini."}
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: "8px", maxHeight: "170px", overflowY: "auto" }}>
              {storeCollections.map((col) => {
                const isColSel = bxgyBuyCollectionIds.includes(col.id);
                return (
                  <label
                    key={col.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "7px 10px",
                      borderRadius: "6px",
                      border: isColSel ? "1.5px solid #111827" : "1px solid #e5e7eb",
                      background: isColSel ? "#f0f9ff" : "#ffffff",
                      cursor: "pointer",
                      fontSize: "12px",
                      color: "#111827",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isColSel}
                      onChange={() => toggleProductInList(bxgyBuyCollectionIds, setBxgyBuyCollectionIds, col.id)}
                      style={{ accentColor: "#111827" }}
                    />
                    <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{col.title}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Section 2: Customer gets (Y) */}
      <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: "16px", marginTop: "6px", marginBottom: "14px" }}>
        <div style={{ fontSize: "13px", fontWeight: 600, color: "#111827", marginBottom: "8px" }}>
          {isEn ? "Customer gets (Y)" : "Pelanggan mendapatkan (Y)"}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "92px 1fr", gap: "12px", marginBottom: "10px" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
              {isEn ? "Quantity" : "Kuantitas"}
            </label>
            <input
              type="number"
              min="1"
              value={bxgyGetQty}
              onChange={(e) => setBxgyGetQty(e.target.value)}
              style={{
                width: "100%",
                height: "36px",
                padding: "0 10px",
                borderRadius: "8px",
                border: "1px solid #9ca3af",
                fontSize: "13px",
                color: "#111827",
                boxSizing: "border-box",
              }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
              {isEn ? "Any items from" : "Item berlaku dari"}
            </label>
            <select
              value={getScope}
              onChange={(e) => {
                const v = e.target.value;
                setGetScope(v);
                if (v === "all") {
                  setBxgyGetProductIds((storeProducts || []).map((p) => p.id));
                  setIsGiftPickerOpen(false);
                } else {
                  setIsGiftPickerOpen(true);
                }
              }}
              style={{
                width: "100%",
                height: "36px",
                padding: "0 10px",
                borderRadius: "8px",
                border: "1px solid #9ca3af",
                fontSize: "13px",
                color: "#111827",
                backgroundColor: "#ffffff",
                boxSizing: "border-box",
              }}
            >
              <option value="specific">{isEn ? "Specific products" : "Produk tertentu"}</option>
              <option value="all">{isEn ? "All products" : "Semua produk"}</option>
            </select>
          </div>
        </div>

        {getScope === "specific" && (
          <div>
            {selectedGiftProducts.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "8px" }}>
                {selectedGiftProducts.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "10px",
                      padding: "7px 10px",
                      border: "1px solid #e5e7eb",
                      borderRadius: "8px",
                      background: "#f9fafb",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt={p.title} style={{ width: "30px", height: "30px", borderRadius: "4px", objectFit: "cover" }} />
                      ) : (
                        <div style={{ width: "30px", height: "30px", borderRadius: "4px", background: "#e5e7eb", display: "flex", alignItems: "center", justifyContent: "center" }}>🎁</div>
                      )}
                      <span style={{ fontSize: "12.5px", fontWeight: 500, color: "#111827", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {p.title}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleProductInList(bxgyGetProductIds, setBxgyGetProductIds, p.id)}
                      style={{ border: "none", background: "transparent", cursor: "pointer", fontSize: "16px", color: "#6b7280" }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsGiftPickerOpen(!isGiftPickerOpen)}
              style={{
                width: "100%",
                padding: "10px 16px",
                border: "1px dashed #d1d5db",
                borderRadius: "8px",
                background: isGiftPickerOpen ? "#f9fafb" : "#ffffff",
                color: "#4b5563",
                fontSize: "12.5px",
                fontWeight: 500,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#f9fafb")}
              onMouseLeave={(e) => (e.currentTarget.style.background = isGiftPickerOpen ? "#f9fafb" : "#ffffff")}
            >
              <span>+</span>
              <span>{isGiftPickerOpen ? (isEn ? "Hide product picker" : "Tutup daftar produk") : (isEn ? "Select products" : "Pilih produk")}</span>
            </button>

            {isGiftPickerOpen && (
              <div style={{ marginTop: "8px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", padding: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", gap: "8px", flexWrap: "wrap" }}>
                  <input
                    type="text"
                    placeholder={isEn ? "Search reward products (Y)..." : "Cari produk reward (Y)..."}
                    value={giftSearch}
                    onChange={(e) => setGiftSearch(e.target.value)}
                    style={{ height: "32px", padding: "0 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "12px", width: "240px", background: "#fff" }}
                  />
                  <button
                    type="button"
                    onClick={() => setIsGiftPickerOpen(false)}
                    style={{ background: "#111827", color: "#fff", border: "none", borderRadius: "6px", padding: "5px 12px", fontSize: "12px", fontWeight: 600, cursor: "pointer" }}
                  >
                    {isEn ? "Done" : "Selesai"}
                  </button>
                </div>
                {renderProductGrid(filteredGiftProducts, bxgyGetProductIds, (id) =>
                  toggleProductInList(bxgyGetProductIds, setBxgyGetProductIds, id)
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Section 3: Discount value */}
      <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: "16px", marginBottom: "14px" }}>
        <div style={{ fontSize: "13px", fontWeight: 600, color: "#111827", marginBottom: "8px" }}>
          {isEn ? "Discount value" : "Nilai diskon"}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
              {isEn ? "Discount type" : "Tipe diskon"}
            </label>
            <select
              value={bxgyGetDiscountType}
              onChange={(e) => {
                const v = e.target.value;
                setBxgyGetDiscountType(v);
                if (v === "free") setBxgyGetPercent("100");
                else if (bxgyGetPercent === "100") setBxgyGetPercent("10");
              }}
              style={{
                width: "100%",
                height: "36px",
                padding: "0 10px",
                borderRadius: "8px",
                border: "1px solid #9ca3af",
                fontSize: "13px",
                color: "#111827",
                backgroundColor: "#ffffff",
                boxSizing: "border-box",
              }}
            >
              <option value="percentage">{isEn ? "Percentage off" : "Diskon persentase"}</option>
              <option value="free">{isEn ? "Free (100% off)" : "Gratis (100% off)"}</option>
            </select>
          </div>

          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
              {isEn ? "Value" : "Nilai"}
            </label>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                height: "36px",
                borderRadius: "8px",
                border: "1px solid #9ca3af",
                background: bxgyGetDiscountType === "free" ? "#f9fafb" : "#ffffff",
                padding: "0 10px",
                boxSizing: "border-box",
              }}
            >
              <input
                type="number"
                min="1"
                max="100"
                disabled={bxgyGetDiscountType === "free"}
                value={bxgyGetDiscountType === "free" ? "100" : bxgyGetPercent}
                onChange={(e) => setBxgyGetPercent(e.target.value)}
                style={{
                  width: "100%",
                  border: "none",
                  outline: "none",
                  fontSize: "13px",
                  color: "#111827",
                  background: "transparent",
                }}
              />
              <span style={{ fontSize: "12.5px", color: "#6b7280", fontWeight: 600 }}>%</span>
            </div>
          </div>
        </div>

        {/* Set a maximum number of uses per order */}
        <div style={{ marginBottom: "14px" }}>
          <label style={{ display: "block", fontSize: "12.5px", fontWeight: 600, color: "#111827", marginBottom: "5px" }}>
            {isEn ? "Set a maximum number of uses per order" : "Tetapkan batas maksimum penggunaan per pesanan"} <span style={{ color: "#9ca3af", fontWeight: 400 }}>ⓘ</span>
          </label>
          <input
            type="number"
            min="0"
            value={bxgyUsesPerOrderLimit}
            onChange={(e) => setBxgyUsesPerOrderLimit(e.target.value)}
            style={{
              width: "320px",
              maxWidth: "100%",
              height: "36px",
              padding: "0 10px",
              borderRadius: "8px",
              border: "1px solid #9ca3af",
              fontSize: "13px",
              color: "#111827",
              boxSizing: "border-box",
            }}
          />
        </div>

        {/* Additional settings link */}
        <div style={{ marginBottom: "14px" }}>
          <button
            type="button"
            onClick={() => setIsAdditionalOpen(!isAdditionalOpen)}
            style={{
              background: "transparent",
              border: "none",
              padding: 0,
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "13px",
              fontWeight: 500,
              color: "#2563eb",
              cursor: "pointer",
            }}
          >
            <span style={{ fontSize: "11px" }}>{isAdditionalOpen ? "∧" : "∨"}</span>
            <span>{isEn ? "Additional settings" : "Pengaturan tambahan"}</span>
          </button>

          {isAdditionalOpen && (
            <div style={{ marginTop: "8px", padding: "10px 12px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", display: "flex", flexDirection: "column", gap: "8px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12.5px", color: "#111827", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={bxgyAutoAddGift}
                  onChange={(e) => setBxgyAutoAddGift(e.target.checked)}
                  style={{ width: "15px", height: "15px", accentColor: "#1f2937" }}
                />
                <span>
                  {isEn
                    ? "Show promotional Buy X get Y unlock banner in Storefront cart/product page"
                    : "Tampilkan info promosi Buy X get Y di halaman produk/keranjang"}
                </span>
              </label>
            </div>
          )}
        </div>

        {extraBxgyOptions.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "12px" }}>
            {extraBxgyOptions.map((opt, idx) => (
              <div
                key={opt.id}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                  padding: "10px 12px",
                  background: "#f9fafb",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <span style={{ fontSize: "12.5px", fontWeight: 600, color: "#111827" }}>
                  {isEn ? `Option #${idx + 2}: Buy ${opt.buyQty} Get ${opt.getQty} (${opt.pct}% off)` : `Opsi #${idx + 2}: Beli ${opt.buyQty} Dapat ${opt.getQty} (Diskon ${opt.pct}%)`}
                </span>
                <button
                  type="button"
                  onClick={() => setExtraBxgyOptions(extraBxgyOptions.filter((o) => o.id !== opt.id))}
                  style={{ border: "none", background: "transparent", color: "#ef4444", fontSize: "12px", cursor: "pointer", fontWeight: 600 }}
                >
                  {isEn ? "Remove" : "Hapus"}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Full-width dark "+ Add option" button matching Screenshot 2 */}
        <button
          type="button"
          onClick={() =>
            setExtraBxgyOptions([
              ...extraBxgyOptions,
              {
                id: Date.now(),
                buyQty: String((parseInt(bxgyBuyValue || "1", 10) || 1) + extraBxgyOptions.length + 1),
                getQty: bxgyGetQty || "1",
                pct: bxgyGetDiscountType === "free" ? "100" : bxgyGetPercent || "10",
              },
            ])
          }
          style={{
            width: "100%",
            height: "36px",
            borderRadius: "8px",
            border: "none",
            background: "linear-gradient(180deg, #3a3a3a 0%, #1f1f1f 100%)",
            color: "#ffffff",
            fontSize: "12.5px",
            fontWeight: 600,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "6px",
            boxShadow: "0 1px 2px rgba(0,0,0,0.12)",
          }}
        >
          <span>+</span>
          <span>{isEn ? "Add option" : "Tambah opsi"}</span>
        </button>
      </div>
    </div>
  );
}

export function FreeGiftCheckoutCampaignUrlCard({
  lang,
  shopDomain = "americantourister.myshopify.com",
  campaignUrlEnabled,
  setCampaignUrlEnabled,
  campaignUrlSlug,
  setCampaignUrlSlug,
  onCopyToast,
}) {
  const isEn = lang === "en";
  const safeSlug = (campaignUrlSlug || "5WZOYL4J").trim();
  const cleanDomain = (shopDomain || "americantourister.myshopify.com").replace(/^https?:\/\//, "").replace(/\/$/, "");
  const previewUrl = `https://${cleanDomain}/collections/all?promo=${encodeURIComponent(safeSlug)}`;

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: "12px",
        padding: "20px 24px",
        marginBottom: "16px",
        boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
      }}
    >
      <div style={{ fontSize: "14px", fontWeight: 700, color: "#111827", marginBottom: "4px" }}>
        {isEn ? "Campaign URL" : "URL Kampanye"}
      </div>
      <div style={{ fontSize: "12.5px", color: "#4b5563", marginBottom: "12px", lineHeight: "1.45" }}>
        {isEn
          ? "Create a custom campaign URL to directly share the promo link with your customers!"
          : "Buat URL kampanye kustom untuk langsung membagikan tautan promo ke pelanggan Anda!"}
      </div>

      <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#111827", cursor: "pointer", marginBottom: "12px" }}>
        <input
          type="checkbox"
          checked={campaignUrlEnabled}
          onChange={(e) => setCampaignUrlEnabled(e.target.checked)}
          style={{ width: "16px", height: "16px", accentColor: "#1f2937" }}
        />
        <span>{isEn ? "Enable campaign URL" : "Aktifkan URL kampanye"}</span>
      </label>

      <div style={{ marginBottom: "12px" }}>
        <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: campaignUrlEnabled ? "#374151" : "#9ca3af", marginBottom: "5px" }}>
          {isEn ? "Unique Campaign Name" : "Nama Kampanye Unik"}
        </label>
        <input
          type="text"
          disabled={!campaignUrlEnabled}
          value={campaignUrlSlug}
          onChange={(e) => setCampaignUrlSlug(e.target.value)}
          placeholder="5WZOYL4J"
          style={{
            width: "100%",
            height: "36px",
            padding: "0 10px",
            borderRadius: "8px",
            border: "1px solid #d1d5db",
            background: campaignUrlEnabled ? "#ffffff" : "#f9fafb",
            color: campaignUrlEnabled ? "#111827" : "#9ca3af",
            fontSize: "13px",
            boxSizing: "border-box",
          }}
        />
      </div>

      <div style={{ marginBottom: "10px" }}>
        <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: campaignUrlEnabled ? "#374151" : "#9ca3af", marginBottom: "5px" }}>
          {isEn ? "Preview URL:" : "Pratinjau URL:"}
        </label>
        <div style={{ display: "flex", alignItems: "stretch" }}>
          <input
            type="text"
            readOnly
            value={previewUrl}
            style={{
              flex: 1,
              height: "36px",
              padding: "0 10px",
              borderRadius: "8px 0 0 8px",
              border: "1px solid #d1d5db",
              borderRight: "none",
              background: "#f9fafb",
              color: campaignUrlEnabled ? "#374151" : "#9ca3af",
              fontSize: "12.5px",
              boxSizing: "border-box",
            }}
          />
          <button
            type="button"
            disabled={!campaignUrlEnabled}
            onClick={() => {
              navigator.clipboard?.writeText(previewUrl);
              onCopyToast?.(isEn ? "Campaign URL copied!" : "URL kampanye disalin!");
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "0 12px",
              height: "36px",
              borderRadius: "0 8px 8px 0",
              border: "1px solid #d1d5db",
              background: "#ffffff",
              color: campaignUrlEnabled ? "#111827" : "#9ca3af",
              fontSize: "12.5px",
              fontWeight: 500,
              cursor: campaignUrlEnabled ? "pointer" : "not-allowed",
            }}
          >
            <span>📋</span>
            <span>{isEn ? "Copy" : "Salin"}</span>
          </button>
        </div>
      </div>

      <div style={{ fontSize: "12px", color: "#6b7280" }}>
        {isEn ? "Note: If you want to edit prefix url, " : "Catatan: Jika ingin ubah awalan URL, "}
        <span
          role="button"
          tabIndex={0}
          onClick={() => setCampaignUrlEnabled(true)}
          style={{ color: "#2563eb", cursor: "pointer", textDecoration: "underline" }}
        >
          {isEn ? "Click Here" : "Klik di Sini"}
        </span>
      </div>
    </div>
  );
}

export function FreeGiftCheckoutSidebar({
  lang,
  extensionId = "77906",
  isOfferSaved = false,
  hasUnsavedChanges = false,
  offerEnabled = true,
  checkoutProfiles = [],
  shopDomain = "",
  selectedGiftProducts = [],
  onCopyToast,
}) {
  const isEn = lang === "en";
  const [showHowToModal, setShowHowToModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedProfileId, setSelectedProfileId] = useState(() => {
    const live = (checkoutProfiles || []).find((p) => p.isPublished);
    return live?.numericId || checkoutProfiles?.[0]?.numericId || "";
  });
  const firstGift = selectedGiftProducts[0] || null;
  const canOpenCheckoutEditor = Boolean(isOfferSaved && !hasUnsavedChanges);
  const effectiveProfileId =
    selectedProfileId ||
    checkoutProfiles?.find((p) => p.isPublished)?.numericId ||
    checkoutProfiles?.[0]?.numericId ||
    "";

  const copyExtId = () => {
    try {
      navigator.clipboard?.writeText(String(extensionId || ""));
    } catch (e) { }
  };

  const handleOpenProfileSelector = () => {
    copyExtId();
    if (!canOpenCheckoutEditor) {
      onCopyToast?.(
        isEn
          ? `ID ${extensionId} copied — click Save on your offer first before opening Checkout Editor!`
          : `ID ${extensionId} disalin — klik Save pada offer dulu sebelum membuka editor checkout!`,
        { isError: true },
      );
      return;
    }
    onCopyToast?.(
      isEn
        ? `Checkout Extension ID ${extensionId} copied! Select a checkout profile to open Editor.`
        : `ID ${extensionId} disalin! Pilih profil checkout untuk membuka Editor.`,
    );
    setShowProfileModal(true);
  };

  const handleLaunchCheckoutEditor = () => {
    const domain = shopDomain || "admin.shopify.com";
    const editorUrl = effectiveProfileId
      ? `https://${domain}/admin/settings/checkout/editor/profiles/${effectiveProfileId}`
      : `https://${domain}/admin/settings/checkout`;
    if (typeof window !== "undefined") {
      window.open(editorUrl, "_blank", "noopener,noreferrer");
    }
    setShowProfileModal(false);
  };

  return (
    <div style={{ width: "360px", flexShrink: 0, position: "sticky", top: "20px", display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* Preview Card */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e5e7eb",
          borderRadius: "12px",
          padding: "18px 20px",
          boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
        }}
      >
        <div style={{ fontSize: "14px", fontWeight: 700, color: "#111827", marginBottom: "12px" }}>
          {isEn ? "Preview" : "Pratinjau"}
        </div>

        <div style={{ background: "#d9d9dc", borderRadius: "10px", padding: "20px 14px 14px 14px", textAlign: "center" }}>
          <div
            style={{
              background: "#ffffff",
              borderRadius: "8px",
              padding: "14px 16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
              {firstGift?.imageUrl ? (
                <img src={firstGift.imageUrl} alt={firstGift.title} style={{ width: "44px", height: "44px", borderRadius: "6px", objectFit: "cover", flexShrink: 0 }} />
              ) : (
                <div style={{ width: "44px", height: "44px", borderRadius: "6px", background: "#f3f4f6", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "20px", flexShrink: 0, color: "#9ca3af" }}>
                  🎁
                </div>
              )}
              <div style={{ textAlign: "left", minWidth: 0 }}>
                <div style={{ fontSize: "12.5px", fontWeight: 500, color: "#374151", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {isEn ? "Adding free gift..." : "Menambahkan hadiah gratis..."}
                </div>
                {firstGift && (
                  <div style={{ fontSize: "11px", color: "#6b7280", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {firstGift.title}
                  </div>
                )}
              </div>
            </div>

            <div
              style={{
                width: "18px",
                height: "18px",
                borderRadius: "50%",
                border: "2.2px solid #0284c7",
                borderTopColor: "transparent",
                flexShrink: 0,
              }}
            />
          </div>

          <div style={{ fontSize: "12px", color: "#4b5563", marginTop: "10px" }}>
            {isEn ? "This banner appears when the gift is adding." : "Banner ini muncul saat hadiah sedang ditambahkan."}
          </div>
        </div>
      </div>

      {/* Enable on checkout Card */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e5e7eb",
          borderRadius: "12px",
          padding: "18px 20px",
          boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
          <div style={{ fontSize: "14px", fontWeight: 700, color: "#111827" }}>
            {isEn ? "Enable on checkout" : "Aktifkan di checkout"}
          </div>
          <button
            type="button"
            onClick={() => setShowHowToModal(true)}
            style={{
              background: "transparent",
              border: "none",
              padding: 0,
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              fontSize: "12.5px",
              color: "#2563eb",
              cursor: "pointer",
              fontWeight: 500,
            }}
          >
            <span>▷</span>
            <span>{isEn ? "How to enable" : "Cara mengaktifkan"}</span>
          </button>
        </div>

        <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
          {isEn ? "Checkout extension ID" : "ID ekstensi checkout"}
        </label>
        <div style={{ display: "flex", alignItems: "stretch", marginBottom: "10px" }}>
          <input
            type="text"
            readOnly
            value={extensionId}
            style={{
              flex: 1,
              height: "36px",
              padding: "0 10px",
              borderRadius: "8px 0 0 8px",
              border: "1px solid #9ca3af",
              borderRight: "none",
              fontSize: "13px",
              fontWeight: 600,
              fontFamily: "monospace",
              color: "#111827",
              background: "#ffffff",
              boxSizing: "border-box",
            }}
          />
          <button
            type="button"
            onClick={() => {
              copyExtId();
              onCopyToast?.(isEn ? `Checkout Extension ID ${extensionId} copied!` : `ID ${extensionId} disalin!`);
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              padding: "0 12px",
              height: "36px",
              borderRadius: "0 8px 8px 0",
              border: "1px solid #9ca3af",
              background: "#ffffff",
              fontSize: "12.5px",
              fontWeight: 500,
              color: "#111827",
              cursor: "pointer",
            }}
          >
            <span>📋</span>
            <span>{isEn ? "Copy" : "Salin"}</span>
          </button>
        </div>

        {!canOpenCheckoutEditor && (
          <div style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: "8px", padding: "8px 10px", fontSize: "11.5px", color: "#92400e", marginBottom: "10px", lineHeight: "1.4" }}>
            {isEn
              ? "Save your offer first. If there are unsaved changes, the button below will not open the checkout editor."
              : "Simpan offer dulu dengan tombol Save. Jika masih ada perubahan yang belum disimpan, tombol berikut tidak akan membuka editor."}
          </div>
        )}

        {canOpenCheckoutEditor && !offerEnabled && (
          <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "8px", padding: "8px 10px", fontSize: "11.5px", color: "#991b1b", marginBottom: "10px", lineHeight: "1.4" }}>
            {isEn
              ? "Offer is in Test/Disabled mode. Enable/Go live so customers see this gift at checkout."
              : "Offer sedang dalam mode Test/Nonaktif. Pastikan statusnya Live/Enable agar hadiah tampil di checkout."}
          </div>
        )}

        <button
          type="button"
          onClick={handleOpenProfileSelector}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "8px 14px",
            borderRadius: "8px",
            border: "none",
            background: canOpenCheckoutEditor
              ? "linear-gradient(180deg, #3a3a3a 0%, #1f1f1f 100%)"
              : "#6b7280",
            color: "#ffffff",
            fontSize: "12.5px",
            fontWeight: 600,
            cursor: "pointer",
            boxShadow: "0 1px 2px rgba(0,0,0,0.14)",
          }}
        >
          <span>🛒</span>
          <span>{isEn ? "Copy ID & select checkout" : "Salin ID & pilih checkout"}</span>
        </button>
      </div>

      {/* Modal 1: How to enable (6-step Visual Guide) */}
      {showHowToModal && (
        <div
          onClick={() => setShowHowToModal(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "560px",
              maxHeight: "88vh",
              overflowY: "auto",
              padding: "22px 24px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.22)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <div style={{ fontSize: "16px", fontWeight: 700, color: "#111827" }}>
                {isEn ? "How to enable Free Gift block on Checkout" : "Cara Memasang Blok Free Gift di Checkout"}
              </div>
              <button
                type="button"
                onClick={() => setShowHowToModal(false)}
                style={{ border: "none", background: "transparent", fontSize: "18px", color: "#6b7280", cursor: "pointer" }}
              >
                ×
              </button>
            </div>
            <div style={{ fontSize: "12.5px", color: "#4b5563", marginBottom: "14px", lineHeight: "1.5" }}>
              {isEn
                ? "The Free Gift checkout block adds free gifts directly during Shopify Checkout (Shopify Plus). Gifts won't appear on product or cart pages. Without this ID in the block settings, no gift will appear."
                : "Blok Free Gift menambahkan hadiah gratis langsung di halaman checkout Shopify (Shopify Plus). Hadiah tidak muncul di halaman produk atau keranjang. Tanpa ID ini di pengaturan blok, hadiah tidak akan muncul walau offer sudah aktif."}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {[
                {
                  num: "1",
                  title: isEn ? "Open Enable on checkout" : "Buka bagian Enable on checkout",
                  desc: isEn
                    ? "Configure your gift rules on the left, then look at Enable on checkout on the right."
                    : "Atur syarat & produk hadiah di kiri, lalu lihat panel Enable on checkout di kanan.",
                },
                {
                  num: "2",
                  title: isEn ? "Save the offer first" : "Simpan offer dulu dengan Save",
                  desc: isEn
                    ? "Click Save in the top bar. If there are unsaved changes, the editor button will stay blocked."
                    : "Klik Save di bar atas. Kalau masih ada perubahan yang belum disimpan, tombol berikutnya tidak akan membuka editor.",
                },
                {
                  num: "3",
                  title: isEn ? "Click Copy ID & select checkout" : "Klik Copy ID & select checkout",
                  desc: isEn
                    ? `Your Checkout extension ID (${extensionId}) will be copied to clipboard automatically.`
                    : `ID di kolom Checkout extension ID (${extensionId}) akan otomatis tersalin.`,
                },
                {
                  num: "4",
                  title: isEn ? "Pick Live or Draft checkout → Open Editor" : "Pilih profil Live atau Draft → klik Open Editor",
                  desc: isEn
                    ? "Select your target checkout profile and open Shopify Checkout Editor in a new tab."
                    : "Pilih profil checkout Live atau Draft, lalu klik Open Editor untuk membuka editor checkout di tab baru.",
                },
                {
                  num: "5",
                  title: isEn ? "Add Free Gift block & paste ID" : "Tab Apps → cari Free Gift & tempel ID",
                  desc: isEn
                    ? `Open the Apps tab in Checkout Editor, add "Free Gift", and paste ID ${extensionId} into block settings.`
                    : `Di tab Apps pada editor checkout, cari blok "Free Gift", tambahkan, lalu tempel ID ${extensionId} di pengaturan blok.`,
                },
                {
                  num: "6",
                  title: isEn ? "Arrange & Save in Checkout Editor" : "Atur urutan & klik Save di editor checkout",
                  desc: isEn
                    ? "Adjust placement from the Sections tab if needed, click Save, and ensure the offer stays Enabled/Live."
                    : "Atur posisi blok di tab Sections bila perlu, klik Save di editor checkout, dan pastikan status offer tetap Enable.",
                },
              ].map((step) => (
                <div
                  key={step.num}
                  style={{
                    display: "flex",
                    gap: "12px",
                    alignItems: "flex-start",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    border: "1px solid #e5e7eb",
                    background: "#f9fafb",
                  }}
                >
                  <div
                    style={{
                      width: "24px",
                      height: "24px",
                      borderRadius: "50%",
                      background: "#111827",
                      color: "#ffffff",
                      fontSize: "12px",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {step.num}
                  </div>
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#111827", marginBottom: "2px" }}>
                      {step.title}
                    </div>
                    <div style={{ fontSize: "12px", color: "#4b5563", lineHeight: "1.45" }}>
                      {step.desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: "16px", display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => setShowHowToModal(false)}
                style={{
                  background: "#111827",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "8px",
                  padding: "8px 16px",
                  fontSize: "12.5px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {isEn ? "Got it" : "Mengerti"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Select Checkout Profile (Live / Draft) & Open Editor */}
      {showProfileModal && (
        <div
          onClick={() => setShowProfileModal(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "460px",
              padding: "20px 22px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.22)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
              <div style={{ fontSize: "15.5px", fontWeight: 700, color: "#111827" }}>
                {isEn ? "Select checkout profile" : "Pilih profil checkout"}
              </div>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                style={{ border: "none", background: "transparent", fontSize: "18px", color: "#6b7280", cursor: "pointer" }}
              >
                ×
              </button>
            </div>

            <div style={{ fontSize: "12px", color: "#4b5563", marginBottom: "14px", lineHeight: "1.45" }}>
              {isEn
                ? `ID ${extensionId} has been copied. Choose a Live or Draft checkout profile, open the editor, then add the "Free Gift" app block and paste ID ${extensionId}.`
                : `ID ${extensionId} sudah tersalin. Pilih profil checkout Live atau Draft, lalu buka Editor, tambahkan app block "Free Gift", dan tempel ID ${extensionId}.`}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "16px", maxHeight: "240px", overflowY: "auto" }}>
              {(checkoutProfiles && checkoutProfiles.length > 0
                ? checkoutProfiles
                : [{ numericId: "", name: isEn ? "Default Store Checkout" : "Checkout Utama Toko", isPublished: true }]
              ).map((prof, idx) => {
                const profKey = prof.numericId || `default-${idx}`;
                const isSelected = (effectiveProfileId || `default-0`) === profKey || (!effectiveProfileId && idx === 0);
                return (
                  <label
                    key={profKey}
                    onClick={() => setSelectedProfileId(prof.numericId || "")}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "10px",
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: isSelected ? "2px solid #111827" : "1px solid #d1d5db",
                      background: isSelected ? "#f9fafb" : "#ffffff",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                      <input
                        type="radio"
                        checked={isSelected}
                        onChange={() => setSelectedProfileId(prof.numericId || "")}
                        style={{ accentColor: "#111827", margin: 0 }}
                      />
                      <span style={{ fontSize: "13px", fontWeight: 600, color: "#111827", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {prof.name}
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: "999px",
                        background: prof.isPublished ? "#dcfce7" : "#f3f4f6",
                        color: prof.isPublished ? "#166534" : "#374151",
                        flexShrink: 0,
                      }}
                    >
                      {prof.isPublished ? "Live" : "Draft"}
                    </span>
                  </label>
                );
              })}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                style={{
                  background: "#ffffff",
                  border: "1px solid #d1d5db",
                  borderRadius: "8px",
                  padding: "8px 14px",
                  fontSize: "12.5px",
                  fontWeight: 600,
                  color: "#374151",
                  cursor: "pointer",
                }}
              >
                {isEn ? "Cancel" : "Batal"}
              </button>
              <button
                type="button"
                onClick={handleLaunchCheckoutEditor}
                style={{
                  background: "#111827",
                  border: "none",
                  borderRadius: "8px",
                  padding: "8px 16px",
                  fontSize: "12.5px",
                  fontWeight: 600,
                  color: "#ffffff",
                  cursor: "pointer",
                }}
              >
                {isEn ? "Open Editor ↗" : "Buka Editor ↗"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
