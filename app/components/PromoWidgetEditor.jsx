import { useState } from "react";
import { isBxgyTemplate } from "./FreeGiftBogoSection";

export function PromoWidgetEditor(props) {
  const {
    bxgyAutoAddGift = true,
    bxgyBuyCollectionIds = [],
    bxgyBuyProductIds = [],
    bxgyBuyScope = "products",
    bxgyBuyType = "quantity",
    bxgyBuyValue = "1",
    bxgyGetAmount = "0",
    bxgyGetDiscountType = "free",
    bxgyGetPercent = "100",
    bxgyGetProductIds = [],
    bxgyGetQty = "1",
    bxgySameProductOnly = true,
    code,
    combinedOptions,
    combinedWidgetTitle,
    customAccentHex,
    discountMethod,
    discountValue,
    displayActiveTab,
    displayBadgeText,
    displayBannerVisible,
    displayEnabledPages,
    displayInspectMode,
    displayMoreMenuOpen,
    displayPaddingBottom,
    displayPaddingTop,
    displayProdSearch,
    displaySelectedPage,
    displaySelectedProductIds,
    displayStyle,
    displaySubtitleText,
    displayTargetCollection,
    displayWhereToShow,
    displayWidgetPlacement,
    editingDiscountId,
    fetcher,
    handleCloseOfferDisplayModal,
    handleRequestToggleOfferStatusMode,
    handleSaveDisplaySettings,
    isDarkMode,
    isEditMode,
    isFullscreenActive,
    isOfferDisplayModalOpen,
    isStudioFocusMode,
    isTestBannerDismissed,
    isWhereToShowExpanded,
    isWidgetPlacementExpanded,
    lang,
    minReqType,
    minReqValue,
    offerStatusMode,
    orderBarTheme,
    orderPreviewDevice,
    orderSimQty,
    orderWidgetTitle,
    pillBgColor,
    pillHighlightColor,
    pillTextColor,
    previewSelectedTier,
    previewWidgetTitle,
    selectedTemplateKey,
    setCombinedWidgetTitle,
    setCustomAccentHex,
    setDisplayActiveTab,
    setDisplayBadgeText,
    setDisplayBannerVisible,
    setDisplayEnabledPages,
    setDisplayInspectMode,
    setDisplayMoreMenuOpen,
    setDisplayPaddingBottom,
    setDisplayPaddingTop,
    setDisplayProdSearch,
    setDisplaySelectedPage,
    setDisplaySelectedProductIds,
    setDisplayStyle,
    setDisplaySubtitleText,
    setDisplayTargetCollection,
    setDisplayWhereToShow,
    setDisplayWidgetPlacement,
    setIsFullscreenActive,
    setIsStudioFocusMode,
    setIsTestBannerDismissed,
    setIsWhereToShowExpanded,
    setIsWidgetPlacementExpanded,
    setOrderBarTheme,
    setOrderPreviewDevice,
    setOrderSimQty,
    setOrderWidgetTitle,
    setPillBgColor,
    setPillHighlightColor,
    setPillTextColor,
    setPreviewSelectedTier,
    setPreviewWidgetTitle,
    storeCollections,
    storeProducts,
    theme,
    title,
    toggleStudioFullscreen
  } = props;

  const [bxgyPreviewExpanded, setBxgyPreviewExpanded] = useState(true);
  const isBxgy = isBxgyTemplate(selectedTemplateKey);
  const resolvedBxgyBuyProds = (storeProducts || []).filter((p) => (bxgyBuyProductIds || []).includes(p.id));
  const resolvedBxgyGetProds = (storeProducts || []).filter((p) =>
    (bxgyGetProductIds && bxgyGetProductIds.length > 0
      ? bxgyGetProductIds
      : selectedTemplateKey === "bogo" && bxgySameProductOnly
        ? bxgyBuyProductIds
        : []
    ).includes(p.id)
  );
  const resolvedBxgyBuyCols = (storeCollections || []).filter((c) => (bxgyBuyCollectionIds || []).includes(c.id));
  const bxgyBuyLabel =
    bxgyBuyScope === "collections" && resolvedBxgyBuyCols.length > 0
      ? resolvedBxgyBuyCols.map((c) => c.title).join(", ")
      : resolvedBxgyBuyProds.length > 0
        ? resolvedBxgyBuyProds[0].title
        : "ELLIPSO SPINNER 55/20 TSA";
  const bxgyGetLabel =
    resolvedBxgyGetProds.length > 0
      ? resolvedBxgyGetProds[0].title
      : selectedTemplateKey === "bogo"
        ? bxgyBuyLabel
        : "RUDY Backpack 02 ASR";
  const bxgyParsedPct = Number(bxgyGetPercent || discountValue || 100);
  const bxgyRewardLabel =
    bxgyGetDiscountType === "free" || (bxgyGetDiscountType === "percentage" && bxgyParsedPct >= 100)
      ? "FREE"
      : bxgyGetDiscountType === "amount"
        ? `Rp ${Number(bxgyGetAmount || 0).toLocaleString("id-ID")} off`
        : bxgyGetDiscountType === "selling_price"
          ? `Rp ${Number(bxgyGetAmount || 0).toLocaleString("id-ID")}`
          : `${bxgyParsedPct}% off`;
  const bxgyHighlightColor =
    orderBarTheme === "custom"
      ? customAccentHex
      : orderBarTheme === "dark"
        ? "#0f172a"
        : orderBarTheme === "sunset"
          ? "#ea580c"
          : orderBarTheme === "brand" && customAccentHex && customAccentHex !== "#009fe3" && customAccentHex !== "#D31E47"
            ? customAccentHex
            : "#16a34a";

  return (
    <>
            {/* ========================================================================= */}
            {/* WIDGET EDITOR (TRUE 100% FULLSCREEN VISUAL STUDIO OVERLAY)                */}
            {/* ========================================================================= */}
            {isOfferDisplayModalOpen && (
              <div
                id="omnipromo-fullscreen-studio"
                style={{
                  position: "fixed",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  width: "100vw",
                  height: "100vh",
                  maxWidth: "100vw",
                  maxHeight: "100vh",
                  background: isDarkMode ? "#0b1329" : "#ffffff",
                  zIndex: 2147483647,
                  display: "flex",
                  flexDirection: "column",
                  overflow: "hidden",
                  margin: 0,
                  padding: 0,
                  borderRadius: 0,
                  border: "none",
                  boxSizing: "border-box",
                }}
              >
                {/* Modal Header Bar (Matching user screenshot: [📐] Widget Editor ... ✕) */}
                <div
                  style={{
                    height: "48px",
                    background: isDarkMode ? "#111c38" : "#ffffff",
                    borderBottom: `1px solid ${theme.border}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "0 18px",
                    flexShrink: 0,
                    zIndex: 10,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ fontSize: "16px" }}>📐</span>
                    <span style={{ fontSize: "14.5px", fontWeight: 800, color: theme.textPrimary, letterSpacing: "-0.01em" }}>
                      Widget Editor
                    </span>
                    <span
                      style={{
                        background: isDarkMode ? "#1e293b" : "#f1f5f9",
                        color: "#005bd3",
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: "12px",
                        marginLeft: "4px",
                      }}
                    >
                      {selectedTemplateKey === "order_discount"
                        ? "Order Discount Banner"
                        : selectedTemplateKey === "tiered_discount"
                          ? "Tiered Discount Widget"
                          : selectedTemplateKey === "combined_discount"
                            ? "Combined Milestone Widget"
                            : selectedTemplateKey === "free_gift"
                              ? "Free Gift Widget"
                              : selectedTemplateKey === "bogo"
                                ? "BOGO Offer Widget"
                                : selectedTemplateKey === "buy_x_get_y"
                                  ? "Buy X Get Y Widget"
                                  : selectedTemplateKey === "free_gift_checkout"
                                    ? "Checkout Free Gift Widget"
                                    : "Storefront Promo Banner"}
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    {/* Fullscreen & Focus Mode Toggle Button */}
                    <button
                      type="button"
                      onClick={toggleStudioFullscreen}
                      title={lang === "en" ? "Toggle Fullscreen & Focus Mode" : "Aktifkan Mode Layar Penuh & Fokus"}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        background: isFullscreenActive || isStudioFocusMode ? "#005bd3" : (isDarkMode ? "#1e293b" : "#f8fafc"),
                        border: `1px solid ${isFullscreenActive || isStudioFocusMode ? "#005bd3" : theme.border}`,
                        borderRadius: "6px",
                        padding: "5px 12px",
                        fontSize: "11.5px",
                        fontWeight: 600,
                        color: isFullscreenActive || isStudioFocusMode ? "#ffffff" : theme.textPrimary,
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                        boxShadow: isFullscreenActive || isStudioFocusMode ? "0 1px 4px rgba(0,91,211,0.3)" : "none",
                      }}
                    >
                      <span>{isFullscreenActive || isStudioFocusMode ? "🗗" : "⛶"}</span>
                      <span>
                        {isFullscreenActive || isStudioFocusMode
                          ? (lang === "en" ? "Exit Fullscreen" : "Keluar Layar Penuh")
                          : (lang === "en" ? "Fullscreen Mode" : "Layar Penuh (Full)")}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCloseOfferDisplayModal}
                      title="Tutup Widget Editor (Close)"
                      style={{
                        background: "transparent",
                        border: "none",
                        fontSize: "18px",
                        color: theme.textSecondary,
                        cursor: "pointer",
                        padding: "6px 10px",
                        borderRadius: "6px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        transition: "all 0.15s ease",
                      }}
                    >
                      ✕
                    </button>
                  </div>
                </div>

                {/* Modal Body: The 3-Column Visual Studio */}
                <div
                  style={{
                    flex: 1,
                    minHeight: 0,
                    display: "flex",
                    overflow: "hidden",
                    background: isDarkMode ? "#0b1329" : "#f6f6f7",
                  }}
                >
                  {/* LEFT COLUMN: PAGE SELECTOR & WIDGET TREE (220px) */}
                  <div
                    style={{
                      width: isStudioFocusMode ? "0px" : "220px",
                      minWidth: isStudioFocusMode ? "0px" : "220px",
                      maxWidth: isStudioFocusMode ? "0px" : "220px",
                      background: isDarkMode ? "#111c38" : "#ffffff",
                      borderRight: isStudioFocusMode ? "none" : `1px solid ${theme.border}`,
                      padding: isStudioFocusMode ? "0" : "16px 14px",
                      opacity: isStudioFocusMode ? 0 : 1,
                      display: "flex",
                      flexDirection: "column",
                      gap: "20px",
                      flexShrink: 0,
                      overflow: isStudioFocusMode ? "hidden" : "visible",
                      transition: "all 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
                    }}
                  >
                    {/* Back to Setup Button (Closes Modal) */}
                    <button
                      type="button"
                      onClick={handleCloseOfferDisplayModal}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${theme.border}`,
                        background: isDarkMode ? "#1e293b" : "#f8fafc",
                        color: theme.textPrimary,
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <span>←</span>
                      <span>{lang === "en" ? "Offer setup" : "Pengaturan penawaran"}</span>
                    </button>

                    {/* Pages List */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                      {[
                        { key: "home", label: "Home page" },
                        { key: "product", label: "Product page" },
                        { key: "collection", label: "Collection page" },
                        { key: "cart", label: "Cart page" },
                        { key: "side_cart", label: "Side cart" },
                      ].map((pageItem) => {
                        const isPageSelected = displaySelectedPage === pageItem.key;
                        const isWidgetOnPage = Boolean(displayEnabledPages[pageItem.key]);
                        return (
                          <div key={pageItem.key} style={{ position: "relative" }}>
                            <div
                              onClick={() => setDisplaySelectedPage(pageItem.key)}
                              style={{
                                fontSize: "13px",
                                fontWeight: isPageSelected ? 700 : 600,
                                color: isPageSelected ? "#005bd3" : theme.textPrimary,
                                marginBottom: "6px",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                              }}
                            >
                              <span>{pageItem.label}</span>
                              {isWidgetOnPage && (
                                <span style={{ fontSize: "10px", fontWeight: 700, color: displayBannerVisible ? "#10b981" : "#f59e0b" }}>
                                  {displayBannerVisible ? "● ON" : "○ Hidden"}
                                </span>
                              )}
                            </div>

                            {isWidgetOnPage && (
                              <div
                                onClick={() => setDisplaySelectedPage(pageItem.key)}
                                style={{
                                  background: isPageSelected ? "#005bd3" : (isDarkMode ? "#1e293b" : "#eff6ff"),
                                  color: isPageSelected ? "#ffffff" : "#1d4ed8",
                                  borderRadius: "8px",
                                  padding: "7px 10px",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  marginBottom: "6px",
                                  cursor: "pointer",
                                  opacity: displayBannerVisible ? 1 : 0.65,
                                  boxShadow: isPageSelected ? "0 1px 3px rgba(0,91,211,0.25)" : "none",
                                }}
                              >
                                <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: 700 }}>
                                  <span style={{ fontSize: "13px" }}>🖼️</span>
                                  <span>Banner</span>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px" }}>
                                  <span
                                    role="button"
                                    tabIndex={0}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setDisplayEnabledPages((prev) => ({ ...prev, [pageItem.key]: false }));
                                      shopify?.toast?.show(
                                        lang === "en" ? `Widget removed from ${pageItem.label}` : `Widget dihapus dari ${pageItem.label}`
                                      );
                                    }}
                                    style={{ cursor: "pointer", padding: "1px 3px" }}
                                    title="Remove widget from this page"
                                  >
                                    🗑
                                  </span>
                                  <span
                                    role="button"
                                    tabIndex={0}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const nextVis = !displayBannerVisible;
                                      setDisplayBannerVisible(nextVis);
                                      shopify?.toast?.show(
                                        nextVis
                                          ? (lang === "en" ? "Widget visible on storefront" : "Widget ditampilkan di toko")
                                          : (lang === "en" ? "Widget hidden from storefront" : "Widget disembunyikan dari toko")
                                      );
                                    }}
                                    style={{ cursor: "pointer", padding: "1px 3px" }}
                                    title={displayBannerVisible ? "Hide widget" : "Show widget"}
                                  >
                                    {displayBannerVisible ? "👁" : "🙈"}
                                  </span>
                                  <span
                                    role="button"
                                    tabIndex={0}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setDisplaySelectedPage(pageItem.key);
                                      setDisplayMoreMenuOpen((prev) => !prev);
                                    }}
                                    style={{ cursor: "pointer", padding: "1px 3px" }}
                                    title="More options"
                                  >
                                    •••
                                  </span>
                                </div>
                              </div>
                            )}

                            {isWidgetOnPage && isPageSelected && displayMoreMenuOpen && (
                              <div
                                style={{
                                  position: "absolute",
                                  right: 0,
                                  top: "58px",
                                  zIndex: 50,
                                  background: isDarkMode ? "#1e293b" : "#ffffff",
                                  border: `1px solid ${theme.border}`,
                                  borderRadius: "8px",
                                  boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
                                  padding: "4px",
                                  minWidth: "165px",
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "2px",
                                }}
                              >
                                <button
                                  type="button"
                                  onClick={() => { setDisplayActiveTab("content"); setDisplayMoreMenuOpen(false); }}
                                  style={{ textAlign: "left", padding: "6px 10px", fontSize: "12px", background: "transparent", border: "none", cursor: "pointer", color: theme.textPrimary, borderRadius: "5px" }}
                                >
                                  ✏️ Edit Content
                                </button>
                                <button
                                  type="button"
                                  onClick={() => { setDisplayActiveTab("design"); setDisplayMoreMenuOpen(false); }}
                                  style={{ textAlign: "left", padding: "6px 10px", fontSize: "12px", background: "transparent", border: "none", cursor: "pointer", color: theme.textPrimary, borderRadius: "5px" }}
                                >
                                  🎨 Change Style / Color
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDisplayStyle((s) => (s === "pill" ? "voucher" : "pill"));
                                    setDisplayMoreMenuOpen(false);
                                  }}
                                  style={{ textAlign: "left", padding: "6px 10px", fontSize: "12px", background: "transparent", border: "none", cursor: "pointer", color: "#005bd3", fontWeight: 600, borderRadius: "5px" }}
                                >
                                  🔄 Switch to {displayStyle === "pill" ? "Voucher Card" : "Black Pill"}
                                </button>
                              </div>
                            )}

                            {!isWidgetOnPage && (
                              <button
                                type="button"
                                onClick={() => {
                                  setDisplayEnabledPages((prev) => ({ ...prev, [pageItem.key]: true }));
                                  setDisplayBannerVisible(true);
                                  setDisplaySelectedPage(pageItem.key);
                                  shopify?.toast?.show(
                                    lang === "en" ? `Widget added to ${pageItem.label}` : `Widget ditambahkan ke ${pageItem.label}`
                                  );
                                }}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "6px",
                                  background: "transparent",
                                  border: "none",
                                  color: "#005bd3",
                                  fontSize: "12px",
                                  fontWeight: 600,
                                  cursor: "pointer",
                                  padding: "2px 0",
                                }}
                              >
                                <span style={{ fontSize: "14px" }}>⊕</span>
                                <span>Add widget</span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* MIDDLE COLUMN: STOREFRONT WIREFRAME & LIVE BANNER PREVIEW */}
                  <div
                    style={{
                      position: "relative",
                      flex: 1,
                      padding: isStudioFocusMode ? "16px 40px" : "16px 24px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "14px",
                      overflowY: "auto",
                      transition: "all 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
                    }}
                  >
                    {/* Floating Focus Mode Banner */}
                    {isStudioFocusMode && (
                      <div
                        style={{
                          alignSelf: "center",
                          background: isDarkMode ? "#1e293b" : "#0f172a",
                          color: "#ffffff",
                          padding: "6px 16px",
                          borderRadius: "20px",
                          fontSize: "12px",
                          fontWeight: 600,
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                          boxShadow: "0 4px 16px rgba(0,0,0,0.25)",
                          zIndex: 20,
                          marginBottom: "2px",
                          animation: "fadeIn 0.2s ease-out",
                        }}
                      >
                        <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <span>📺</span>
                          <span>{lang === "en" ? "Fullscreen Focus View" : "Mode Fokus Layar Penuh"}</span>
                        </span>
                        <span style={{ color: "#94a3b8", fontSize: "11px" }}>
                          {lang === "en" ? "Tip: Press F11 on keyboard for full monitor" : "Tips: Tekan F11 di keyboard untuk layar penuh monitor"}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setIsStudioFocusMode(false);
                            setIsFullscreenActive(false);
                            try {
                              if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => { });
                            } catch (e) { }
                          }}
                          style={{
                            background: "#005bd3",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: "12px",
                            padding: "3px 10px",
                            fontSize: "11px",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          {lang === "en" ? "Show Panels" : "Tampilkan Panel"}
                        </button>
                      </div>
                    )}
                    {/* Top Bar with Viewport Toggles and Split Action */}
                    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      {/* Device Toggle */}
                      <div style={{ display: "inline-flex", background: isDarkMode ? "#1e293b" : "#e2e8f0", padding: "3px", borderRadius: "8px" }}>
                        <button
                          type="button"
                          onClick={() => setOrderPreviewDevice("desktop")}
                          style={{
                            padding: "4px 10px",
                            borderRadius: "6px",
                            border: "none",
                            background: orderPreviewDevice === "desktop" ? (isDarkMode ? theme.cardBg : "#ffffff") : "transparent",
                            color: theme.textPrimary,
                            fontSize: "13px",
                            cursor: "pointer",
                            boxShadow: orderPreviewDevice === "desktop" ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
                          }}
                          title="Desktop View"
                        >
                          🖥️
                        </button>
                        <button
                          type="button"
                          onClick={() => setOrderPreviewDevice("mobile")}
                          style={{
                            padding: "4px 10px",
                            borderRadius: "6px",
                            border: "none",
                            background: orderPreviewDevice === "mobile" ? (isDarkMode ? theme.cardBg : "#ffffff") : "transparent",
                            color: theme.textPrimary,
                            fontSize: "13px",
                            cursor: "pointer",
                            boxShadow: orderPreviewDevice === "mobile" ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
                          }}
                          title="Mobile View"
                        >
                          📱
                        </button>
                      </div>

                      {/* Cursor Inspect Icon */}
                      <button
                        type="button"
                        onClick={() => {
                          const next = !displayInspectMode;
                          setDisplayInspectMode(next);
                          shopify?.toast?.show(
                            next
                              ? (lang === "en" ? "Inspect Mode ON — click widget in preview to edit" : "Mode Inspect AKTIF — klik widget di pratinjau untuk edit")
                              : (lang === "en" ? "Inspect Mode OFF" : "Mode Inspect NONAKTIF")
                          );
                        }}
                        style={{
                          width: "30px",
                          height: "30px",
                          borderRadius: "6px",
                          background: displayInspectMode ? "#005bd3" : (isDarkMode ? "#1e293b" : "#ffffff"),
                          border: `1px solid ${displayInspectMode ? "#005bd3" : theme.border}`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "13px",
                          cursor: "pointer",
                          color: displayInspectMode ? "#ffffff" : theme.textSecondary,
                        }}
                        title="Toggle Inspect Mode (click banner to edit)"
                      >
                        👆
                      </button>

                      {/* Quick Live Storefront Style Switcher (Order Discount only) */}
                      {!isBxgy && selectedTemplateKey !== "tiered_discount" && selectedTemplateKey !== "combined_discount" && (
                        <div style={{ display: "inline-flex", background: isDarkMode ? "#1e293b" : "#e2e8f0", padding: "3px", borderRadius: "8px", gap: "2px" }}>
                          {[
                            { key: "pill", label: "Black Pill" },
                            { key: "voucher", label: "Voucher Card" },
                          ].map((st) => (
                            <button
                              key={st.key}
                              type="button"
                              onClick={() => setDisplayStyle(st.key)}
                              style={{
                                padding: "4px 10px",
                                borderRadius: "6px",
                                border: "none",
                                background: displayStyle === st.key ? (isDarkMode ? theme.cardBg : "#ffffff") : "transparent",
                                color: displayStyle === st.key ? "#005bd3" : theme.textSecondary,
                                fontSize: "11.5px",
                                fontWeight: displayStyle === st.key ? 700 : 500,
                                cursor: "pointer",
                                boxShadow: displayStyle === st.key ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
                              }}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* "Offer is ready to preview" Card (Matching User Screenshot) */}
                    {isEditMode && Boolean(editingDiscountId) && offerStatusMode === "test" && !isTestBannerDismissed && (
                      <div
                        style={{
                          background: isDarkMode ? "#17233B" : "#ffffff",
                          border: `1px solid ${theme.border}`,
                          borderRadius: "12px",
                          padding: "12px 18px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "12px",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                          <div
                            style={{
                              width: "36px",
                              height: "36px",
                              borderRadius: "8px",
                              background: "#0284c7",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: "#ffffff",
                              fontSize: "16px",
                              flexShrink: 0,
                            }}
                          >
                            ((•))
                          </div>
                          <div>
                            <div style={{ fontSize: "13.5px", fontWeight: 700, color: theme.textPrimary }}>
                              Offer is ready to preview
                            </div>
                            <div style={{ fontSize: "12px", color: theme.textSecondary }}>
                              Your offer is in test mode. Customers won't see it.
                            </div>
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <button
                            type="button"
                            onClick={() => {
                              handleRequestToggleOfferStatusMode("live");
                              setIsTestBannerDismissed(true);
                            }}
                            style={{
                              background: "#0f172a",
                              color: "#ffffff",
                              border: "none",
                              borderRadius: "6px",
                              padding: "6px 14px",
                              fontSize: "12px",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            Go live
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsTestBannerDismissed(true)}
                            style={{
                              background: "transparent",
                              border: "none",
                              color: theme.textSecondary,
                              fontSize: "12px",
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            Dismiss
                          </button>
                          <span
                            onClick={() => setIsTestBannerDismissed(true)}
                            style={{ cursor: "pointer", color: "#94a3b8", fontSize: "14px", marginLeft: "4px" }}
                          >
                            ✕
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Storefront Mockup Canvas Window */}
                    <div
                      style={{
                        width: orderPreviewDevice === "mobile" ? "390px" : "100%",
                        maxWidth: orderPreviewDevice === "mobile" ? "390px" : "1020px",
                        margin: "0 auto",
                        background: "#ffffff",
                        border: "1px solid #e2e8f0",
                        borderRadius: orderPreviewDevice === "mobile" ? "24px" : "12px",
                        padding: orderPreviewDevice === "mobile" ? "18px" : "24px",
                        boxShadow: "0 2px 10px rgba(0,0,0,0.03)",
                        boxSizing: "border-box",
                        transition: "all 0.25s ease",
                      }}
                    >
                      {/* Top Nav Skeletons */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "16px", borderBottom: "1px solid #f1f5f9", marginBottom: "18px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <div style={{ width: "32px", height: "14px", background: "#cbd5e1", borderRadius: "3px" }} />
                          <div style={{ width: "60px", height: "14px", background: "#cbd5e1", borderRadius: "3px" }} />
                          <div style={{ width: "50px", height: "14px", background: "#cbd5e1", borderRadius: "3px" }} />
                        </div>
                        <div style={{ width: "80px", height: "16px", background: "#009fe3", borderRadius: "3px" }} />
                        <div style={{ display: "flex", gap: "8px" }}>
                          <div style={{ width: "16px", height: "16px", borderRadius: "50%", background: "#cbd5e1" }} />
                          <div style={{ width: "16px", height: "16px", borderRadius: "50%", background: "#cbd5e1" }} />
                        </div>
                      </div>

                      {/* VIEW 1: PRODUCT PAGE SKELETON WITH HIGHLIGHTED BANNER */}
                      {displaySelectedPage === "product" && (
                        <div>
                          <div style={{ display: "grid", gridTemplateColumns: orderPreviewDevice === "mobile" ? "1fr" : "minmax(220px, 1fr) minmax(320px, 1.4fr)", gap: "24px", marginBottom: "24px", alignItems: "start" }}>
                            {/* Left Product Image Placeholder */}
                            <div
                              style={{
                                background: "#f1f5f9",
                                borderRadius: "10px",
                                aspectRatio: "1/1",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                border: "1px solid #e2e8f0",
                              }}
                            >
                              <span style={{ fontSize: "40px", color: "#cbd5e1" }}>🖼️</span>
                            </div>

                            {/* Right Product Info with Highlighted Banner */}
                            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                              {/* Stock Status & Product Title */}
                              <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11.5px" }}>
                                <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#10b981", display: "inline-block" }}></span>
                                <span style={{ fontWeight: 600, color: "#10b981" }}>In Stock</span>
                              </div>
                              <div style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", lineHeight: 1.2 }}>
                                American Tourister Curio Spinner 69cm
                              </div>

                              {/* Color Swatches */}
                              <div style={{ margin: "2px 0" }}>
                                <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#475569", marginBottom: "5px" }}>
                                  Color: WHITE
                                </div>
                                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                                  <div style={{ width: "22px", height: "22px", borderRadius: "50%", background: "#ffffff", border: "2px solid #009fe3", boxShadow: "0 0 0 1px #cbd5e1" }}></div>
                                </div>
                              </div>

                              {/* Size Comparison Link */}
                              <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", fontWeight: 700, color: "#475569", margin: "2px 0 4px 0" }}>
                                <span style={{ fontSize: "14px" }}>🧳</span>
                                <span>SIZE COMPARISON</span>
                                <span style={{ width: "18px", height: "18px", borderRadius: "50%", background: "#4f46e5", color: "#ffffff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: "10px" }}>&gt;</span>
                              </div>

                              {/* ======================================================== */}
                              {/* THE HIGHLIGHTED BANNER (EXACT MATCH TO STOREFRONT PDP)   */}
                              {/* ======================================================== */}
                              <div
                                style={{
                                  border: "2px solid #005bd3",
                                  borderRadius: "10px",
                                  position: "relative",
                                  padding: "4px",
                                  background: "#ffffff",
                                }}
                              >
                                {/* Blue Banner Tag on Top Left */}
                                <div
                                  style={{
                                    position: "absolute",
                                    top: "-12px",
                                    left: "12px",
                                    background: "#005bd3",
                                    color: "#ffffff",
                                    fontSize: "11px",
                                    fontWeight: 700,
                                    padding: "2px 8px",
                                    borderRadius: "4px",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    zIndex: 3,
                                    boxShadow: "0 1px 3px rgba(0,91,211,0.25)",
                                  }}
                                >
                                  <span style={{ fontSize: "11px" }}>⊡</span>
                                  <span>Banner</span>
                                </div>

                                {/* DYNAMIC BANNER CONTENT MATCHING THE EXACT DISCOUNT TEMPLATE */}
                                {selectedTemplateKey === "tiered_discount" ? (
                                  /* TIERED DISCOUNT WIDGET (EXACT 1:1 MATCH TO omnipromo-tiered-discount.liquid) */
                                  (() => {
                                    if (!displayEnabledPages.product || !displayBannerVisible) {
                                      return (
                                        <div style={{ padding: "14px", border: "1px dashed #cbd5e1", borderRadius: "8px", textAlign: "center", background: "#f8fafc" }}>
                                          <div style={{ fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "6px" }}>
                                            {!displayEnabledPages.product ? "Widget dihapus dari Product page" : "Widget sedang disembunyikan (🙈)"}
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setDisplayEnabledPages((prev) => ({ ...prev, product: true }));
                                              setDisplayBannerVisible(true);
                                            }}
                                            style={{ background: "#005bd3", color: "#ffffff", border: "none", borderRadius: "6px", padding: "5px 12px", fontSize: "11.5px", fontWeight: 600, cursor: "pointer" }}
                                          >
                                            Tampilkan kembali
                                          </button>
                                        </div>
                                      );
                                    }

                                    const tieredPct = Number(discountValue || 30);
                                    const tieredHex = orderBarTheme === "custom"
                                      ? customAccentHex
                                      : orderBarTheme === "dark"
                                        ? "#0f172a"
                                        : orderBarTheme === "emerald"
                                          ? "#059669"
                                          : orderBarTheme === "sunset"
                                            ? "#ea580c"
                                            : orderBarTheme === "brand"
                                              ? "#d31e47"
                                              : "#d31e47";
                                    const isDefaultCrimson = tieredHex.toLowerCase() === "#d31e47";
                                    const heroBg = isDefaultCrimson
                                      ? "linear-gradient(135deg, #fff5f5 0%, #fee2e2 100%)"
                                      : `${tieredHex}12`;
                                    const heroBorder = isDefaultCrimson ? "#fecdd3" : `${tieredHex}44`;
                                    const heroTitleColor = isDefaultCrimson ? "#881337" : tieredHex;
                                    const resolvedTitle = (previewWidgetTitle || title || "BUY MORE, SAVE MORE").toUpperCase();
                                    const baseItemPrice = 134;
                                    const tierRows = [
                                      { qty: 2, label: `Beli 2 Item (Hemat ${tieredPct}%)`, badge: `POPULAR • ${displayBadgeText || `${tieredPct}% OFF`}` },
                                      { qty: 3, label: "Beli 3 Item (Best Value)", badge: `BEST VALUE • ${displayBadgeText || `${tieredPct}% OFF`}` },
                                      { qty: 4, label: "Beli 4+ Item (Maksimal)", badge: `MAX SAVINGS • ${displayBadgeText || `${tieredPct}% OFF`}` },
                                    ];

                                    return (
                                      <div
                                        onClick={() => { if (displayInspectMode) setDisplayActiveTab("content"); }}
                                        style={{
                                          padding: "8px 10px",
                                          paddingTop: `${Math.max(8, displayPaddingTop)}px`,
                                          paddingBottom: `${Math.max(8, displayPaddingBottom)}px`,
                                          background: "#ffffff",
                                          borderRadius: "8px",
                                          outline: displayInspectMode ? "2px dashed #0284c7" : "none",
                                          cursor: displayInspectMode ? "pointer" : "default",
                                        }}
                                      >
                                        {/* Promo Announcement Hero Banner */}
                                        <div
                                          style={{
                                            background: heroBg,
                                            border: `1.5px solid ${heroBorder}`,
                                            borderRadius: "10px",
                                            padding: "10px 14px",
                                            marginBottom: "12px",
                                          }}
                                        >
                                          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                                            <span style={{ fontSize: "13px" }}>🔥</span>
                                            <span style={{ background: tieredHex, color: "#ffffff", fontSize: "9.5px", fontWeight: 800, letterSpacing: "0.5px", padding: "2px 6px", borderRadius: "4px", textTransform: "uppercase" }}>
                                              SPECIAL PROMO
                                            </span>
                                            <span style={{ background: "#ffffff", color: "#9f1239", border: `1px solid ${heroBorder}`, fontSize: "9.5px", fontWeight: 700, padding: "1.5px 7px", borderRadius: "10px" }}>
                                              {discountMethod === "code" ? `Kode: ${code || "PROMO"}` : "Diskon Otomatis"}
                                            </span>
                                          </div>
                                          <div style={{ fontSize: "12.5px", fontWeight: 800, color: heroTitleColor, letterSpacing: "0.2px", marginBottom: "2px" }}>
                                            {resolvedTitle} • DISKON {displayBadgeText || `${tieredPct}% OFF`}
                                          </div>
                                          <div style={{ fontSize: "11px", color: "#4b5563", lineHeight: 1.35 }}>
                                            {displaySubtitleText ? (
                                              <span>{displaySubtitleText}</span>
                                            ) : discountMethod === "code" ? (
                                              <>Beli 2 atau lebih langsung hemat <strong style={{ color: tieredHex }}>Diskon {tieredPct}%</strong> dengan kode <strong>{code || "PROMO"}</strong>!</>
                                            ) : (
                                              <>Beli 2 atau lebih langsung hemat <strong style={{ color: tieredHex }}>Diskon {tieredPct}%</strong>. Terpotong otomatis saat checkout tanpa perlu voucher!</>
                                            )}
                                          </div>
                                        </div>

                                        {/* Interactive Quantity Selector */}
                                        <div style={{ marginBottom: "12px" }}>
                                          <div style={{ fontSize: "12px", color: "#475569", fontWeight: 600, marginBottom: "6px" }}>Quantity</div>
                                          <div style={{ display: "inline-flex", alignItems: "center", border: "1px solid #cbd5e1", borderRadius: "6px", background: "#ffffff", height: "34px" }}>
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setOrderSimQty((q) => Math.max(1, (q || 1) - 1));
                                              }}
                                              style={{ border: "none", background: "transparent", padding: "0 12px", fontSize: "16px", color: "#475569", cursor: "pointer", height: "100%" }}
                                            >
                                              −
                                            </button>
                                            <span style={{ minWidth: "30px", textAlign: "center", fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                                              {orderSimQty || 1}
                                            </span>
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setOrderSimQty((q) => (q || 1) + 1);
                                              }}
                                              style={{ border: "none", background: "transparent", padding: "0 12px", fontSize: "16px", color: "#475569", cursor: "pointer", height: "100%" }}
                                            >
                                              +
                                            </button>
                                          </div>
                                        </div>

                                        {/* Divider */}
                                        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", margin: "12px 0 10px 0" }}>
                                          <span style={{ flex: 1, height: "1px", backgroundColor: "#e2e8f0" }} />
                                          <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#0f172a" }}>Pilihan Paket Hemat (Diskon {tieredPct}%)</span>
                                          <span style={{ flex: 1, height: "1px", backgroundColor: "#e2e8f0" }} />
                                        </div>

                                        {/* All 3 Tier Cards */}
                                        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                          {tierRows.map((tr) => {
                                            const isTierActive = previewSelectedTier === tr.qty;
                                            const origAmt = (baseItemPrice * tr.qty).toFixed(2);
                                            const finalAmt = (baseItemPrice * tr.qty * (1 - tieredPct / 100)).toFixed(2);
                                            return (
                                              <div
                                                key={tr.qty}
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  setPreviewSelectedTier(tr.qty);
                                                  setOrderSimQty(tr.qty);
                                                }}
                                                style={{
                                                  display: "flex",
                                                  alignItems: "center",
                                                  justifyContent: "space-between",
                                                  padding: isTierActive ? "8.5px 11.5px" : "9px 12px",
                                                  border: isTierActive ? `1.5px solid ${tieredHex}` : "1px solid #e2e8f0",
                                                  borderRadius: "8px",
                                                  backgroundColor: isTierActive ? "#fff8f8" : "#ffffff",
                                                  cursor: "pointer",
                                                  boxShadow: isTierActive ? `0 2px 6px ${tieredHex}18` : "none",
                                                }}
                                              >
                                                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                                  <input
                                                    type="radio"
                                                    checked={isTierActive}
                                                    readOnly
                                                    style={{ width: "16px", height: "16px", accentColor: isTierActive ? tieredHex : "#0f172a", margin: 0, pointerEvents: "none" }}
                                                  />
                                                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "3px" }}>
                                                    <span style={{ fontSize: "12px", fontWeight: 600, color: "#1e293b" }}>{tr.label}</span>
                                                    <span style={{ display: "inline-block", backgroundColor: "#16a34a", color: "#ffffff", fontSize: "9.5px", fontWeight: 700, padding: "1.5px 6px", borderRadius: "6px", lineHeight: 1.3 }}>
                                                      {tr.badge}
                                                    </span>
                                                  </div>
                                                </div>
                                                <div style={{ textAlign: "right" }}>
                                                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>${finalAmt}</div>
                                                  <div style={{ fontSize: "10.5px", color: "#94a3b8", textDecoration: "line-through" }}>${origAmt}</div>
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    );
                                  })()
                                ) : selectedTemplateKey === "combined_discount" ? (
                                  /* COMBINED DISCOUNT (EXACT 1:1 MATCH TO omnipromo-combined-discount.liquid) */
                                  (() => {
                                    if (!displayEnabledPages.product || !displayBannerVisible) {
                                      return (
                                        <div style={{ padding: "14px", border: "1px dashed #cbd5e1", borderRadius: "8px", textAlign: "center", background: "#f8fafc" }}>
                                          <div style={{ fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "6px" }}>
                                            {!displayEnabledPages.product ? "Widget dihapus dari Product page" : "Widget sedang disembunyikan (🙈)"}
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setDisplayEnabledPages((prev) => ({ ...prev, product: true }));
                                              setDisplayBannerVisible(true);
                                            }}
                                            style={{ background: "#005bd3", color: "#ffffff", border: "none", borderRadius: "6px", padding: "5px 12px", fontSize: "11.5px", fontWeight: 600, cursor: "pointer" }}
                                          >
                                            Tampilkan kembali
                                          </button>
                                        </div>
                                      );
                                    }

                                    const combHex = orderBarTheme === "custom"
                                      ? customAccentHex
                                      : orderBarTheme === "dark"
                                        ? "#0f172a"
                                        : orderBarTheme === "emerald"
                                          ? "#059669"
                                          : orderBarTheme === "sunset"
                                            ? "#ea580c"
                                            : "#D31E47";

                                    return (
                                      <div
                                        onClick={() => { if (displayInspectMode) setDisplayActiveTab("content"); }}
                                        style={{
                                          width: "100%",
                                          padding: "14px 16px",
                                          paddingTop: `${Math.max(14, displayPaddingTop)}px`,
                                          paddingBottom: `${Math.max(14, displayPaddingBottom)}px`,
                                          background: "#ffffff",
                                          border: "1.5px solid #FDE2E4",
                                          borderRadius: "14px",
                                          boxSizing: "border-box",
                                          position: "relative",
                                          overflow: "hidden",
                                          boxShadow: "0 4px 18px -2px rgba(211, 30, 71, 0.08)",
                                          outline: displayInspectMode ? "2px dashed #0284c7" : "none",
                                          cursor: displayInspectMode ? "pointer" : "default",
                                        }}
                                      >
                                        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "4px", background: `linear-gradient(90deg, ${combHex} 0%, #FB7185 45%, #F59E0B 100%)` }} />
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", paddingTop: "2px", gap: "8px" }}>
                                          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                            <div style={{ width: "32px", height: "32px", borderRadius: "10px", background: "linear-gradient(135deg, #FFF1F2 0%, #FFE4E6 100%)", border: "1px solid #FECDD3", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "15px" }}>
                                              🔥
                                            </div>
                                            <div>
                                              <div style={{ fontSize: "9.5px", fontWeight: 800, color: combHex, letterSpacing: "0.4px" }}>AMERICAN TOURISTER EXCLUSIVE</div>
                                              <div style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a" }}>{combinedWidgetTitle || title || "Spend More, Save More"}</div>
                                            </div>
                                          </div>
                                          <span style={{ background: "#0f172a", color: "#ffffff", fontSize: "9.5px", fontWeight: 700, padding: "3px 8px", borderRadius: "12px" }}>
                                            {displayBadgeText || "SPEND & SAVE"}
                                          </span>
                                        </div>

                                        <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "8px 10px", fontSize: "11px", color: "#334155", marginBottom: "10px" }}>
                                          {displaySubtitleText || "🎉 Diskon 10% aktif! Belanja Rp 500.000 lagi untuk diskon 20%!"}
                                        </div>

                                        <div style={{ height: "6px", background: "#e2e8f0", borderRadius: "10px", overflow: "hidden", marginBottom: "10px" }}>
                                          <div style={{ width: "55%", height: "100%", background: `linear-gradient(90deg, ${combHex} 0%, #FB7185 100%)`, borderRadius: "10px" }} />
                                        </div>

                                        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                                          {(combinedOptions && combinedOptions.length > 0 ? combinedOptions : [
                                            { id: 1, minAmount: "500000", discountVal: "10" },
                                            { id: 2, minAmount: "1000000", discountVal: "20" },
                                          ]).map((opt, idx) => (
                                            <div key={opt.id || idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", border: "1px solid #e2e8f0", borderRadius: "8px", background: idx === 0 ? "#fff8f8" : "#ffffff" }}>
                                              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                                <span style={{ width: "18px", height: "18px", borderRadius: "50%", background: idx === 0 ? combHex : "#e2e8f0", color: idx === 0 ? "#ffffff" : "#475569", fontSize: "10px", fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                                                  ✓
                                                </span>
                                                <div>
                                                  <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#0f172a" }}>Belanja Min. Rp {Number(opt.minAmount || 500000).toLocaleString("id-ID")}</div>
                                                  <div style={{ fontSize: "10.5px", color: "#64748b" }}>Dapatkan diskon langsung {opt.discountVal || 10}%</div>
                                                </div>
                                              </div>
                                              <span style={{ background: idx === 0 ? combHex : "#0f172a", color: "#ffffff", fontSize: "10px", fontWeight: 800, padding: "3px 8px", borderRadius: "6px" }}>
                                                {opt.discountVal || 10}% OFF
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    );
                                  })()
                                ) : isBxgy ? (
                                  /* FREE GIFT / BOGO / BUY X GET Y (EXACT 1:1 MATCH TO blocks/omnipromo-discount.liquid) */
                                  (() => {
                                    if (!displayEnabledPages.product || !displayBannerVisible) {
                                      return (
                                        <div style={{ padding: "14px", border: "1px dashed #cbd5e1", borderRadius: "8px", textAlign: "center", background: "#f8fafc" }}>
                                          <div style={{ fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "6px" }}>
                                            {!displayEnabledPages.product
                                              ? "Widget dihapus dari Product page"
                                              : "Widget sedang disembunyikan (🙈)"}
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setDisplayEnabledPages((prev) => ({ ...prev, product: true }));
                                              setDisplayBannerVisible(true);
                                            }}
                                            style={{ background: "#005bd3", color: "#ffffff", border: "none", borderRadius: "6px", padding: "5px 12px", fontSize: "11.5px", fontWeight: 600, cursor: "pointer" }}
                                          >
                                            Tampilkan kembali
                                          </button>
                                        </div>
                                      );
                                    }

                                    const buyQtyDisplay = bxgyBuyValue || "1";
                                    const getQtyDisplay = bxgyGetQty || "1";
                                    const eligibleProducts =
                                      resolvedBxgyBuyProds.length > 0
                                        ? resolvedBxgyBuyProds
                                        : [{ id: "sample", title: "ARGYLE SPINNER 55/20 TSA V2" }];

                                    return (selectedTemplateKey === "free_gift" || selectedTemplateKey === "bogo") ? (
                                      <div
                                        onClick={() => { if (displayInspectMode) setDisplayActiveTab("content"); }}
                                        style={{
                                          paddingTop: `${displayPaddingTop}px`,
                                          paddingBottom: `${displayPaddingBottom}px`,
                                          cursor: displayInspectMode ? "pointer" : "default",
                                          outline: displayInspectMode ? "2px dashed #0284c7" : "none",
                                          borderRadius: "10px",
                                        }}
                                      >
                                        <div
                                          style={{
                                            position: "relative",
                                            background: "#ffffff",
                                            border: "1px solid #e5e7eb",
                                            borderRadius: "10px",
                                            padding: "15px 16px",
                                            marginTop: "10px",
                                            boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
                                            overflow: "visible",
                                          }}
                                        >
                                          <div style={{ position: "absolute", top: "-7px", right: "18px", display: "inline-flex", alignItems: "flex-start", pointerEvents: "none", zIndex: 2 }}>
                                            <span style={{ width: "6px", height: "7px", background: "#7f1d1d", clipPath: "polygon(100% 0, 0 100%, 100% 100%)", display: "block" }} />
                                            <span
                                              style={{
                                                background: "linear-gradient(180deg, #dc2626 0%, #b91c1c 65%, #991b1b 100%)",
                                                color: "#ffffff",
                                                fontSize: "11px",
                                                fontWeight: 800,
                                                letterSpacing: "0.4px",
                                                textTransform: "uppercase",
                                                padding: "5px 14px",
                                                borderRadius: "0 0 7px 7px",
                                                lineHeight: 1.1,
                                                boxShadow: "0 2px 5px rgba(153,27,27,0.28)",
                                                whiteSpace: "nowrap",
                                              }}
                                            >
                                              {selectedTemplateKey === "bogo" ? "BOGO" : "FREE GIFT"}
                                            </span>
                                            <span style={{ width: "6px", height: "7px", background: "#7f1d1d", clipPath: "polygon(0 0, 0 100%, 100% 100%)", display: "block" }} />
                                          </div>
                                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "14px" }}>
                                            <div style={{ width: "48px", height: "48px", borderRadius: "6px", background: "#f9fafb", border: "1px solid #f3f4f6", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
                                              {(resolvedBxgyGetProds[0]?.image || resolvedBxgyGetProds[0]?.featuredImage?.url) ? (
                                                <img
                                                  src={resolvedBxgyGetProds[0]?.image || resolvedBxgyGetProds[0]?.featuredImage?.url}
                                                  alt={bxgyGetLabel}
                                                  style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
                                                />
                                              ) : (
                                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                                                  <circle cx="8.5" cy="8.5" r="1.5" />
                                                  <polyline points="21 15 16 10 5 21" />
                                                </svg>
                                              )}
                                            </div>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                              <div style={{ fontSize: "14.5px", fontWeight: 700, color: "#111827", lineHeight: 1.3, marginBottom: "3px" }}>
                                                {orderWidgetTitle || bxgyGetLabel}
                                              </div>
                                              <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", fontSize: "13.5px", lineHeight: 1.35 }}>
                                                <span style={{ color: "#6b7280", textDecoration: "line-through" }}>
                                                  {resolvedBxgyGetProds[0]?.price
                                                    ? `Rp ${Number(resolvedBxgyGetProds[0].price).toLocaleString("id-ID")}`
                                                    : "Rp 312.000"}
                                                </span>
                                                <span style={{ color: bxgyHighlightColor, fontWeight: 800, letterSpacing: "0.3px" }}>
                                                  {bxgyRewardLabel}
                                                </span>
                                              </div>
                                              <div style={{ fontSize: "13px", marginTop: "3px", lineHeight: 1.35, color: "#374151" }}>
                                                {selectedTemplateKey === "bogo" ? (
                                                  <>
                                                    <span>Buy </span>
                                                    <span style={{ color: bxgyHighlightColor, fontWeight: 700 }}>{buyQtyDisplay}</span>
                                                    <span> and get </span>
                                                    <span style={{ color: bxgyHighlightColor, fontWeight: 700 }}>{getQtyDisplay}</span>{" "}
                                                    <span>{bxgyRewardLabel === "FREE" ? "free" : `at ${bxgyRewardLabel}`}</span>
                                                  </>
                                                ) : bxgyBuyType === "amount" ? (
                                                  <>
                                                    <strong style={{ color: "#111827" }}>
                                                      Spend Rp {Number(bxgyBuyValue || 1000000).toLocaleString("id-ID")}
                                                    </strong>{" "}
                                                    <span>to get it {bxgyRewardLabel}</span>
                                                  </>
                                                ) : (
                                                  <>
                                                    <strong style={{ color: "#111827" }}>
                                                      Buy {buyQtyDisplay}x {bxgyBuyLabel}
                                                    </strong>{" "}
                                                    <span>to unlock {bxgyRewardLabel} gift</span>
                                                  </>
                                                )}
                                              </div>
                                            </div>
                                            <div style={{ width: "36px", height: "36px", borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, background: "#ffffff", border: "3px solid #a7c99f", boxSizing: "border-box" }}>
                                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                              </svg>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    ) : (
                                      <div
                                        onClick={() => { if (displayInspectMode) setDisplayActiveTab("content"); }}
                                        style={{
                                          paddingTop: `${displayPaddingTop}px`,
                                          paddingBottom: `${displayPaddingBottom}px`,
                                          cursor: displayInspectMode ? "pointer" : "default",
                                          outline: displayInspectMode ? "2px dashed #0284c7" : "none",
                                          borderRadius: "10px",
                                        }}
                                      >
                                        <div
                                          style={{
                                            background: "#ffffff",
                                            border: "1px solid #e5e7eb",
                                            borderRadius: "10px",
                                            padding: "12px 16px",
                                            boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
                                          }}
                                        >
                                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
                                            <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1, minWidth: 0 }}>
                                              <svg width="26" height="26" viewBox="0 0 24 24" fill="#111827" style={{ flexShrink: 0 }}>
                                                <path d="M21.41 11.58l-9-9A2 2 0 0 0 11 2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 .59 1.42l9 9a2 2 0 0 0 2.82 0l7-7a2 2 0 0 0 0-2.84z" />
                                                <circle cx="7" cy="7" r="1.4" fill="#ffffff" />
                                                <text x="12.5" y="15.5" textAnchor="middle" fill="#ffffff" fontSize="7.5" fontWeight="800" fontFamily="sans-serif">%</text>
                                              </svg>
                                              <div style={{ fontSize: "14px", lineHeight: 1.45, color: "#111827", fontWeight: 600 }}>
                                                {orderWidgetTitle ? (
                                                  <span>{orderWidgetTitle}</span>
                                                ) : selectedTemplateKey === "bogo" ? (
                                                  <>
                                                    Buy {buyQtyDisplay} and get{" "}
                                                    <span style={{ color: bxgyHighlightColor, fontWeight: 700 }}>
                                                      {getQtyDisplay} {bxgyRewardLabel === "FREE" ? "FREE" : `at ${bxgyRewardLabel}`}
                                                    </span>
                                                  </>
                                                ) : selectedTemplateKey === "buy_x_get_y" ? (
                                                  <>
                                                    Buy{" "}
                                                    <span style={{ color: bxgyHighlightColor, fontWeight: 700, textDecoration: "underline" }}>
                                                      {bxgyBuyLabel}
                                                    </span>{" "}
                                                    and get{" "}
                                                    <span style={{ color: bxgyHighlightColor, fontWeight: 700, textDecoration: "underline" }}>
                                                      {bxgyGetLabel}
                                                    </span>{" "}
                                                    at{" "}
                                                    <span style={{ color: bxgyHighlightColor, fontWeight: 700 }}>
                                                      {bxgyRewardLabel}
                                                    </span>
                                                  </>
                                                ) : bxgyBuyType === "amount" ? (
                                                  <>
                                                    Spend Rp {Number(bxgyBuyValue || 1000000).toLocaleString("id-ID")} and get{" "}
                                                    <span style={{ color: bxgyHighlightColor, fontWeight: 700, textDecoration: "underline" }}>
                                                      {bxgyGetLabel}
                                                    </span>{" "}
                                                    <span style={{ color: bxgyHighlightColor, fontWeight: 700 }}>
                                                      {bxgyRewardLabel}
                                                    </span>
                                                  </>
                                                ) : (
                                                  <>
                                                    Buy{" "}
                                                    <span style={{ color: bxgyHighlightColor, fontWeight: 700, textDecoration: "underline" }}>
                                                      {bxgyBuyLabel}
                                                    </span>{" "}
                                                    and get{" "}
                                                    <span style={{ color: bxgyHighlightColor, fontWeight: 700, textDecoration: "underline" }}>
                                                      {bxgyGetLabel}
                                                    </span>{" "}
                                                    <span style={{ color: bxgyHighlightColor, fontWeight: 700 }}>
                                                      {bxgyRewardLabel}
                                                    </span>
                                                  </>
                                                )}
                                              </div>
                                            </div>
                                            <button
                                              type="button"
                                              aria-label="Toggle promotion details"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setBxgyPreviewExpanded((prev) => !prev);
                                              }}
                                              style={{
                                                border: "1px solid #d1d5db",
                                                borderRadius: "4px",
                                                background: "#ffffff",
                                                cursor: "pointer",
                                                padding: "4px",
                                                color: "#374151",
                                                display: "inline-flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                flexShrink: 0,
                                                transform: bxgyPreviewExpanded ? "rotate(0deg)" : "rotate(180deg)",
                                                transition: "transform 0.15s ease",
                                              }}
                                            >
                                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                                <polyline points="18 15 12 9 6 15" />
                                              </svg>
                                            </button>
                                          </div>
                                          {bxgyPreviewExpanded && (
                                            <div style={{ marginTop: "10px", paddingTop: "10px", borderTop: "1px solid #f3f4f6", fontSize: "12.5px", color: "#4b5563" }}>
                                              <div style={{ marginBottom: "4px", fontWeight: 600, color: "#111827" }}>
                                                {bxgyBuyType === "amount"
                                                  ? `Free gift reward (${getQtyDisplay}x):`
                                                  : `Eligible qualifying products (${buyQtyDisplay}x):`}
                                              </div>
                                              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "6px" }}>
                                                {eligibleProducts.map((bp) => (
                                                  <span key={bp.id} style={{ color: bxgyHighlightColor, fontWeight: 600, textDecoration: "underline" }}>
                                                    {bp.title}
                                                  </span>
                                                ))}
                                              </div>
                                              <div>
                                                {displaySubtitleText
                                                  ? displaySubtitleText
                                                  : discountMethod === "code"
                                                    ? `Enter code ${code || "PROMO"} at Checkout once qualifying items are in your cart.`
                                                    : "Discount applies automatically at Cart & Checkout once qualifying items are in your cart."}
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })()
                                ) : (
                                  /* ORDER DISCOUNT: EXACT 1:1 MATCH TO LIVE STOREFRONT (omnipromo-discount.liquid) */
                                  (() => {
                                    const activeHex = orderBarTheme === "custom"
                                      ? customAccentHex
                                      : orderBarTheme === "dark"
                                        ? "#0f172a"
                                        : orderBarTheme === "emerald"
                                          ? "#059669"
                                          : orderBarTheme === "sunset"
                                            ? "#ea580c"
                                            : "#009fe3";
                                    const resolvedBadge = displayBadgeText || `${discountValue || 20}% OFF`;
                                    const resolvedTitle = orderWidgetTitle || title || `Order Discount ${discountValue || 20}% OFF`;
                                    const isCodePromo = discountMethod === "code";

                                    if (!displayEnabledPages.product || !displayBannerVisible) {
                                      return (
                                        <div style={{ padding: "14px", border: "1px dashed #cbd5e1", borderRadius: "8px", textAlign: "center", background: "#f8fafc" }}>
                                          <div style={{ fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "6px" }}>
                                            {!displayEnabledPages.product
                                              ? "Widget dihapus dari Product page"
                                              : "Widget sedang disembunyikan (🙈)"}
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setDisplayEnabledPages((prev) => ({ ...prev, product: true }));
                                              setDisplayBannerVisible(true);
                                            }}
                                            style={{ background: "#005bd3", color: "#ffffff", border: "none", borderRadius: "6px", padding: "5px 12px", fontSize: "11.5px", fontWeight: 600, cursor: "pointer" }}
                                          >
                                            Tampilkan kembali
                                          </button>
                                        </div>
                                      );
                                    }

                                    return (
                                      <div
                                        onClick={() => {
                                          if (displayInspectMode) {
                                            setDisplayActiveTab("content");
                                          }
                                        }}
                                        style={{
                                          paddingTop: `${displayPaddingTop}px`,
                                          paddingBottom: `${displayPaddingBottom}px`,
                                          cursor: displayInspectMode ? "pointer" : "default",
                                          outline: displayInspectMode ? "2px dashed #0284c7" : "none",
                                          borderRadius: "8px",
                                        }}
                                      >
                                        {displayStyle === "pill" ? (
                                          /* Abercrombie Black Pill Style (Default in Storefront Theme) */
                                          <div
                                            style={{
                                              width: "100%",
                                              boxSizing: "border-box",
                                              backgroundColor: pillBgColor || "#121212",
                                              color: pillTextColor || "#ffffff",
                                              borderRadius: "8px",
                                              padding: "12px 16px",
                                              display: "flex",
                                              alignItems: "center",
                                              justifyContent: "center",
                                              gap: "8px",
                                              fontSize: "13.5px",
                                              fontWeight: 600,
                                              letterSpacing: "0.2px",
                                              lineHeight: 1.2,
                                              boxShadow: "0 1px 3px rgba(0, 0, 0, 0.12)",
                                            }}
                                          >
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                              <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                                              <circle cx="7" cy="7" r="1.5" fill="currentColor" />
                                            </svg>
                                            <span>
                                              {isCodePromo ? (
                                                <>Use code <span style={{ color: pillHighlightColor || "#00ff66", fontWeight: 700 }}>{code || "PROMO"}</span> for <span style={{ color: pillHighlightColor || "#00ff66", fontWeight: 700 }}>{discountValue || 20}%</span> off</>
                                              ) : (
                                                <>Get <span style={{ color: pillHighlightColor || "#00ff66", fontWeight: 700 }}>{discountValue || 20}%</span> off your order</>
                                              )}
                                            </span>
                                          </div>
                                        ) : (
                                          /* Voucher Card Style */
                                          <div
                                            style={{
                                              background: "#fff8f8",
                                              border: "1px solid #fecdd3",
                                              borderLeft: `4px solid ${activeHex}`,
                                              borderRadius: "8px",
                                              padding: "11px 14px",
                                              display: "flex",
                                              alignItems: "center",
                                              gap: "12px",
                                              width: "100%",
                                              boxSizing: "border-box",
                                              boxShadow: "0 1px 3px rgba(211, 30, 71, 0.04)",
                                            }}
                                          >
                                            <div style={{ flexShrink: 0, display: "flex", alignItems: "center" }}>
                                              <div
                                                style={{
                                                  backgroundColor: activeHex,
                                                  color: "#ffffff",
                                                  fontSize: "12px",
                                                  fontWeight: 800,
                                                  padding: "7px 11px",
                                                  borderRadius: "6px",
                                                  display: "inline-flex",
                                                  alignItems: "center",
                                                  gap: "6px",
                                                  whiteSpace: "nowrap",
                                                  boxShadow: `0 1px 3px ${activeHex}40`,
                                                }}
                                              >
                                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                                                  <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                                                  <circle cx="7" cy="7" r="1.5" fill="#ffffff" />
                                                </svg>
                                                <span>{resolvedBadge}</span>
                                              </div>
                                            </div>

                                            <div style={{ display: "flex", flexDirection: "column", gap: "3px", minWidth: 0, flexGrow: 1 }}>
                                              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                                                <span style={{ fontSize: "13px", fontWeight: 700, color: "#111827", lineHeight: 1.2 }}>
                                                  {resolvedTitle}
                                                </span>
                                                <span
                                                  style={{
                                                    background: "#ffffff",
                                                    color: isCodePromo ? "#1d4ed8" : "#D31E47",
                                                    border: `1px solid ${isCodePromo ? "#bfdbfe" : "#fecdd3"}`,
                                                    fontSize: "10.5px",
                                                    fontWeight: 700,
                                                    lineHeight: 1,
                                                    padding: "2.5px 7px",
                                                    borderRadius: "4px",
                                                    letterSpacing: "0.2px",
                                                    whiteSpace: "nowrap",
                                                  }}
                                                >
                                                  {isCodePromo ? `Kode: ${code || "PROMO"}` : "Diskon Otomatis"}
                                                </span>
                                              </div>
                                              <div style={{ fontSize: "11.5px", color: "#64748b", lineHeight: 1.3 }}>
                                                {displaySubtitleText ? (
                                                  <span>{displaySubtitleText}</span>
                                                ) : isCodePromo ? (
                                                  <>
                                                    Masukkan kode <strong style={{ color: "#334155", fontWeight: 600 }}>{code || "PROMO"}</strong> saat checkout
                                                  </>
                                                ) : minReqType === "subtotal" && minReqValue > 0 ? (
                                                  <>
                                                    Min. belanja <strong style={{ color: "#334155", fontWeight: 600 }}>Rp {Number(minReqValue).toLocaleString("id-ID")}</strong> • Terpotong otomatis saat checkout
                                                  </>
                                                ) : minReqType === "quantity" && minReqValue > 0 ? (
                                                  <>
                                                    Min. belanja <strong style={{ color: "#334155", fontWeight: 600 }}>{minReqValue} item</strong> • Terpotong otomatis saat checkout
                                                  </>
                                                ) : (
                                                  <>
                                                    <strong style={{ color: "#334155", fontWeight: 600 }}>Tanpa minimum belanja</strong> • Terpotong otomatis saat checkout
                                                  </>
                                                )}
                                              </div>
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })()
                                )}

                              </div>

                              {/* Storefront Buttons (Exact Match to User Screenshot) */}
                              <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "4px" }}>
                                <div
                                  style={{
                                    height: "42px",
                                    background: "#2997d8",
                                    borderRadius: "24px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    color: "#ffffff",
                                    fontSize: "13px",
                                    fontWeight: 800,
                                    letterSpacing: "0.5px",
                                    textTransform: "uppercase",
                                  }}
                                >
                                  SOLD OUT
                                </div>
                                <div
                                  style={{
                                    height: "42px",
                                    background: "#f8fafc",
                                    border: "1px solid #cbd5e1",
                                    borderRadius: "24px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    color: "#0f172a",
                                    fontSize: "13px",
                                    fontWeight: 700,
                                  }}
                                >
                                  Buy it now
                                </div>
                              </div>
                            </div>
                          </div>
                              {
                                <div
                                  style={{
                                    borderTop: "1px solid #f1f5f9",
                                    paddingTop: "18px",
                                  }}
                                >
                                  <div
                                    style={{
                                      width: "140px",
                                      height: "12px",
                                      background: "#cbd5e1",
                                      borderRadius: "4px",
                                      marginBottom: "12px",
                                    }}
                                  />
                                  <div
                                    style={{
                                      display: "grid",
                                      gridTemplateColumns: "repeat(4, 1fr)",
                                      gap: "10px",
                                    }}
                                  >
                                    {[1, 2, 3, 4].map((i) => (
                                      <div
                                        key={i}
                                        style={{
                                          background: "#f8fafc",
                                          borderRadius: "8px",
                                          padding: "8px",
                                          border: "1px solid #f1f5f9",
                                        }}
                                      >
                                        <div
                                          style={{
                                            aspectRatio: "1/1",
                                            background: "#e2e8f0",
                                            borderRadius: "6px",
                                            marginBottom: "6px",
                                          }}
                                        />
                                        <div
                                          style={{
                                            width: "80%",
                                            height: "8px",
                                            background: "#cbd5e1",
                                            borderRadius: "3px",
                                            marginBottom: "4px",
                                          }}
                                        />
                                        <div
                                          style={{
                                            width: "50%",
                                            height: "8px",
                                            background: "#94a3b8",
                                            borderRadius: "3px",
                                          }}
                                        />
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              }
                        </div>
                      )}
                          {displaySelectedPage === "side_cart" && (
                            <div
                              style={{
                                maxWidth: "420px",
                                margin: "0 auto",
                                border: "1px solid #e2e8f0",
                                borderRadius: "10px",
                                padding: "16px",
                                background: "#ffffff",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  paddingBottom: "12px",
                                  borderBottom: "1px solid #f1f5f9",
                                  marginBottom: "14px",
                                }}
                              >
                                <div
                                  style={{
                                    fontSize: "14px",
                                    fontWeight: 800,
                                    color: "#0f172a",
                                  }}
                                >
                                  American Tourister Cart (2)
                                </div>
                                <span
                                  style={{
                                    fontSize: "14px",
                                    color: "#94a3b8",
                                  }}
                                >
                                  ✕
                                </span>
                              </div>
                              <div
                                style={{
                                  border: "2px solid #005bd3",
                                  borderRadius: "8px",
                                  position: "relative",
                                  padding: "4px",
                                  marginBottom: "14px",
                                }}
                              >
                                <div
                                  style={{
                                    position: "absolute",
                                    top: "-11px",
                                    left: "10px",
                                    background: "#005bd3",
                                    color: "#ffffff",
                                    fontSize: "10px",
                                    fontWeight: 700,
                                    padding: "2px 7px",
                                    borderRadius: "4px",
                                    zIndex: 3,
                                  }}
                                >
                                  ⊡ Banner
                                </div>
                                <div
                                  style={{
                                    background: "#f0fdf4",
                                    border: "1px solid #bbf7d0",
                                    borderRadius: "6px",
                                    padding: "10px 12px",
                                  }}
                                >
                                  <div
                                    style={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      fontSize: "12px",
                                      fontWeight: 700,
                                      color: "#166534",
                                      marginBottom: "6px",
                                    }}
                                  >
                                    <span>
                                      {isBxgy ? "🎁 " : "🛒 "}
                                      {orderWidgetTitle || (isBxgy ? (selectedTemplateKey === "bogo" ? "BOGO Offer" : selectedTemplateKey === "buy_x_get_y" ? "Buy X Get Y" : "Free Gift") : "Order Discount")}
                                    </span>
                                    <span
                                      style={{
                                        background: "#10b981",
                                        color: "#ffffff",
                                        fontSize: "9px",
                                        padding: "1px 5px",
                                        borderRadius: "4px",
                                      }}
                                    >
                                      ✓ UNLOCKED
                                    </span>
                                  </div>
                                  <div
                                    style={{
                                      fontSize: "11px",
                                      color: "#15803d",
                                      marginBottom: "8px",
                                    }}
                                  >
                                    {isBxgy
                                      ? `🎉 ${bxgyGetQty || 1}x ${bxgyGetLabel} (${bxgyRewardLabel}) aktif di keranjang!`
                                      : `🎉 Selamat! Diskon ${discountValue || 30}% OFF berhasil aktif untuk pesanan Anda!`}
                                  </div>
                                  <div
                                    style={{
                                      height: "6px",
                                      background: "#bbf7d0",
                                      borderRadius: "6px",
                                      overflow: "hidden",
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: "100%",
                                        height: "100%",
                                        background: "#10b981",
                                      }}
                                    />
                                  </div>
                                </div>
                              </div>
                              <div
                                style={{
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "10px",
                                  marginBottom: "14px",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    gap: "10px",
                                    alignItems: "center",
                                    padding: "8px",
                                    background: "#f8fafc",
                                    borderRadius: "6px",
                                  }}
                                >
                                  <div
                                    style={{
                                      width: "36px",
                                      height: "36px",
                                      background: "#e0f2fe",
                                      borderRadius: "6px",
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                    }}
                                  >
                                    🧳
                                  </div>
                                  <div
                                    style={{
                                      flex: 1,
                                      minWidth: 0,
                                    }}
                                  >
                                    <div
                                      style={{
                                        fontSize: "11.5px",
                                        fontWeight: 700,
                                        color: "#0f172a",
                                      }}
                                    >
                                      Curio Spinner 69cm
                                    </div>
                                    <div
                                      style={{
                                        fontSize: "11px",
                                        color: "#64748b",
                                      }}
                                    >
                                      Rp 1.850.000
                                    </div>
                                  </div>
                                  <span
                                    style={{
                                      fontSize: "11px",
                                      fontWeight: 700,
                                    }}
                                  >
                                    Qty: 1
                                  </span>
                                </div>
                              </div>
                              <div
                                style={{
                                  borderTop: "1px solid #f1f5f9",
                                  paddingTop: "12px",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    fontSize: "13px",
                                    fontWeight: 700,
                                    marginBottom: "10px",
                                  }}
                                >
                                  <span>Subtotal</span>
                                  <span>Rp 1.850.000</span>
                                </div>
                                <button
                                  type="button"
                                  style={{
                                    width: "100%",
                                    height: "38px",
                                    background: "#0f172a",
                                    color: "#ffffff",
                                    border: "none",
                                    borderRadius: "6px",
                                    fontSize: "13px",
                                    fontWeight: 700,
                                  }}
                                >
                                  Checkout Now
                                </button>
                              </div>
                            </div>
                          )}
                          {displaySelectedPage !== "product" && displaySelectedPage !== "side_cart" && (
                            <div
                              style={{
                                textAlign: "center",
                                padding: "40px 20px",
                              }}
                            >
                              <div
                                style={{
                                  fontSize: "32px",
                                  marginBottom: "10px",
                                }}
                              >
                                🏪
                              </div>
                              <div
                                style={{
                                  fontSize: "15px",
                                  fontWeight: 700,
                                  color: theme.textPrimary,
                                  marginBottom: "6px",
                                }}
                              >
                                {"Pratinjau "}
                                {displaySelectedPage === "cart"
                                  ? "Cart Page"
                                  : displaySelectedPage === "home"
                                    ? "Home Page"
                                    : "Collection Page"}
                              </div>
                              <p
                                style={{
                                  fontSize: "12.5px",
                                  color: theme.textSecondary,
                                  maxWidth: "420px",
                                  margin: "0 auto 16px auto",
                                }}
                              >
                                Widget promosi akan otomatis muncul pada bagian header atau banner utama di halaman ini sesuai pengaturan
                                penempatan.
                              </p>
                              <button
                                type="button"
                                onClick={() => setDisplaySelectedPage("product")}
                                style={{
                                  background: "#005bd3",
                                  color: "#ffffff",
                                  border: "none",
                                  borderRadius: "6px",
                                  padding: "8px 16px",
                                  fontSize: "12px",
                                  fontWeight: 600,
                                  cursor: "pointer",
                                }}
                              >
                                Kembali ke Halaman Produk
                              </button>
                            </div>
                          )}
                    </div>
                  </div>

                  {/* RIGHT COLUMN: INSPECTOR & SETTINGS PANEL (290px) (MATCHING USER SCREENSHOT) */}
                  <div
                    style={{
                      width: isStudioFocusMode ? "0px" : "290px",
                      minWidth: isStudioFocusMode ? "0px" : "290px",
                      maxWidth: isStudioFocusMode ? "0px" : "290px",
                      background: isDarkMode ? "#111c38" : "#ffffff",
                      borderLeft: isStudioFocusMode ? "none" : `1px solid ${theme.border}`,
                      padding: isStudioFocusMode ? "0" : "16px",
                      opacity: isStudioFocusMode ? 0 : 1,
                      display: "flex",
                      flexDirection: "column",
                      gap: "16px",
                      flexShrink: 0,
                      overflow: isStudioFocusMode ? "hidden" : "visible",
                      transition: "all 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
                    }}
                  >
                    {/* Header */}
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", paddingBottom: "12px", borderBottom: `1px solid ${theme.border}` }}>
                      <span style={{ fontSize: "13px", fontWeight: 700, color: "#64748b" }}>&gt;|</span>
                      <span style={{ fontSize: "14px", fontWeight: 700, color: theme.textPrimary }}>Banner</span>
                    </div>

                    {/* Segmented Control Tabs (Placement / Content / Design) */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", background: isDarkMode ? "#1e293b" : "#f1f5f9", padding: "3px", borderRadius: "8px" }}>
                      {["placement", "content", "design"].map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setDisplayActiveTab(tab)}
                          style={{
                            border: "none",
                            padding: "6px 0",
                            borderRadius: "6px",
                            background: displayActiveTab === tab ? (isDarkMode ? theme.cardBg : "#ffffff") : "transparent",
                            color: displayActiveTab === tab ? theme.textPrimary : theme.textSecondary,
                            fontSize: "12px",
                            fontWeight: displayActiveTab === tab ? 700 : 500,
                            cursor: "pointer",
                            boxShadow: displayActiveTab === tab ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                            textTransform: "capitalize",
                            transition: "all 0.15s ease",
                          }}
                        >
                          {tab === "placement" ? "Placement" : tab === "content" ? "Content" : "Design"}
                        </button>
                      ))}
                    </div>

                    {/* TAB 1: PLACEMENT */}
                    {displayActiveTab === "placement" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "14px", flex: 1, overflowY: "auto" }}>
                        {/* Section: Where to show */}
                        <div>
                          <div
                            onClick={() => setIsWhereToShowExpanded(!isWhereToShowExpanded)}
                            style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", marginBottom: "8px" }}
                          >
                            <span style={{ fontSize: "13px", fontWeight: 700, color: theme.textPrimary }}>
                              Where to show
                            </span>
                            <span style={{ fontSize: "11px", color: theme.textSecondary }}>{isWhereToShowExpanded ? "▲" : "▼"}</span>
                          </div>

                          {isWhereToShowExpanded && (
                            <div style={{ display: "flex", flexDirection: "column", gap: "8px", paddingLeft: "4px" }}>
                              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12.5px", color: theme.textPrimary, cursor: "pointer" }}>
                                <input
                                  type="radio"
                                  name="whereToShow"
                                  checked={displayWhereToShow === "all"}
                                  onChange={() => setDisplayWhereToShow("all")}
                                  style={{ width: "15px", height: "15px", accentColor: "#0f172a" }}
                                />
                                <span>All Product pages</span>
                              </label>

                              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12.5px", color: theme.textPrimary, cursor: "pointer" }}>
                                <input
                                  type="radio"
                                  name="whereToShow"
                                  checked={displayWhereToShow === "selected"}
                                  onChange={() => setDisplayWhereToShow("selected")}
                                  style={{ width: "15px", height: "15px", accentColor: "#0f172a" }}
                                />
                                <span>Selected product page(s)</span>
                              </label>

                              {displayWhereToShow === "selected" && (
                                <div style={{ marginLeft: "22px", border: `1px solid ${theme.border}`, borderRadius: "8px", padding: "8px", background: isDarkMode ? "#0f172a" : "#f8fafc" }}>
                                  <input
                                    type="text"
                                    value={displayProdSearch}
                                    onChange={(e) => setDisplayProdSearch(e.target.value)}
                                    placeholder={lang === "en" ? "Search products..." : "Cari produk..."}
                                    style={{ width: "100%", height: "30px", padding: "0 8px", borderRadius: "6px", border: `1px solid ${theme.border}`, fontSize: "11.5px", marginBottom: "6px", boxSizing: "border-box" }}
                                  />
                                  <div style={{ maxHeight: "120px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "4px" }}>
                                    {storeProducts
                                      .filter((p) => !displayProdSearch || p.title.toLowerCase().includes(displayProdSearch.toLowerCase()))
                                      .slice(0, 20)
                                      .map((p) => {
                                        const isChecked = displaySelectedProductIds.includes(p.id);
                                        return (
                                          <label key={p.id} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11.5px", cursor: "pointer", color: theme.textPrimary }}>
                                            <input
                                              type="checkbox"
                                              checked={isChecked}
                                              onChange={(e) => {
                                                if (e.target.checked) {
                                                  setDisplaySelectedProductIds((prev) => [...prev, p.id]);
                                                } else {
                                                  setDisplaySelectedProductIds((prev) => prev.filter((x) => x !== p.id));
                                                }
                                              }}
                                              style={{ accentColor: "#005bd3" }}
                                            />
                                            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.title}</span>
                                          </label>
                                        );
                                      })}
                                  </div>
                                  <div style={{ fontSize: "10.5px", color: "#64748b", marginTop: "4px" }}>
                                    {displaySelectedProductIds.length} produk dipilih
                                  </div>
                                </div>
                              )}

                              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12.5px", color: theme.textPrimary, cursor: "pointer" }}>
                                <input
                                  type="radio"
                                  name="whereToShow"
                                  checked={displayWhereToShow === "collection"}
                                  onChange={() => setDisplayWhereToShow("collection")}
                                  style={{ width: "15px", height: "15px", accentColor: "#0f172a" }}
                                />
                                <span>Product page(s) of specific collection</span>
                              </label>

                              {displayWhereToShow === "collection" && (
                                <div style={{ marginLeft: "22px" }}>
                                  <select
                                    value={displayTargetCollection}
                                    onChange={(e) => setDisplayTargetCollection(e.target.value)}
                                    style={{ width: "100%", height: "32px", borderRadius: "6px", border: `1px solid ${theme.border}`, padding: "0 8px", fontSize: "12px", background: "#ffffff", color: "#0f172a" }}
                                  >
                                    <option value="">-- Pilih Koleksi --</option>
                                    {storeCollections.map((c) => (
                                      <option key={c.id} value={c.handle}>
                                        {c.title}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Section: Widget placement */}
                        <div>
                          <div
                            onClick={() => setIsWidgetPlacementExpanded(!isWidgetPlacementExpanded)}
                            style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", marginBottom: "8px" }}
                          >
                            <span style={{ fontSize: "13px", fontWeight: 700, color: theme.textPrimary }}>
                              Widget placement
                            </span>
                            <span style={{ fontSize: "11px", color: theme.textSecondary }}>{isWidgetPlacementExpanded ? "▲" : "▼"}</span>
                          </div>

                          {isWidgetPlacementExpanded && (
                            <div style={{ display: "flex", flexDirection: "column", gap: "10px", paddingLeft: "4px" }}>
                              <div>
                                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12.5px", color: theme.textPrimary, cursor: "pointer" }}>
                                  <input
                                    type="radio"
                                    name="widgetPlacement"
                                    checked={displayWidgetPlacement === "automatic"}
                                    onChange={() => setDisplayWidgetPlacement("automatic")}
                                    style={{ width: "15px", height: "15px", accentColor: "#0f172a" }}
                                  />
                                  <span style={{ fontWeight: 600 }}>Automatic</span>
                                </label>
                                <div style={{ fontSize: "11px", color: theme.textSecondary, marginLeft: "23px", marginTop: "2px" }}>
                                  Widget is automatically added on your storefront.
                                </div>
                              </div>

                              <div>
                                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12.5px", color: theme.textPrimary, cursor: "pointer" }}>
                                  <input
                                    type="radio"
                                    name="widgetPlacement"
                                    checked={displayWidgetPlacement === "custom"}
                                    onChange={() => setDisplayWidgetPlacement("custom")}
                                    style={{ width: "15px", height: "15px", accentColor: "#0f172a" }}
                                  />
                                  <span style={{ fontWeight: 600 }}>Custom placement</span>
                                </label>
                                <div style={{ fontSize: "11px", color: theme.textSecondary, marginLeft: "23px", marginTop: "2px" }}>
                                  Manually position block <strong>OmniPromo Discount</strong> via Shopify Theme Editor.
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: "8px", paddingTop: "12px", borderTop: `1px solid ${theme.border}` }}>
                          <button
                            type="button"
                            onClick={handleSaveDisplaySettings}
                            disabled={fetcher.state !== "idle"}
                            style={{ width: "100%", background: "#005bd3", border: "none", borderRadius: "8px", padding: "9px 0", fontSize: "12.5px", fontWeight: 700, color: "#ffffff", cursor: "pointer" }}
                          >
                            {fetcher.state !== "idle" ? "⏳ Menyimpan..." : "💾 Simpan ke Tema Toko"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDisplayActiveTab("content")}
                            style={{
                              width: "100%",
                              background: "#ffffff",
                              border: `1px solid ${theme.border}`,
                              borderRadius: "8px",
                              padding: "8px 0",
                              fontSize: "12px",
                              fontWeight: 700,
                              color: theme.textPrimary,
                              cursor: "pointer",
                              textAlign: "center",
                            }}
                          >
                            Edit content &gt;
                          </button>
                        </div>
                      </div>
                    )}

                    {/* TAB 2: CONTENT */}
                    {displayActiveTab === "content" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "12px", flex: 1, overflowY: "auto" }}>
                        <div>
                          <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: theme.textPrimary, marginBottom: "4px" }}>
                            Banner / Widget Title
                          </label>
                          <input
                            type="text"
                            value={selectedTemplateKey === "tiered_discount" ? previewWidgetTitle : selectedTemplateKey === "combined_discount" ? combinedWidgetTitle : orderWidgetTitle}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (selectedTemplateKey === "tiered_discount") setPreviewWidgetTitle(val);
                              else if (selectedTemplateKey === "combined_discount") setCombinedWidgetTitle(val);
                              else setOrderWidgetTitle(val);
                            }}
                            placeholder={
                              isBxgy
                                ? (selectedTemplateKey === "bogo" ? "Buy 1 and get 1 FREE (Opsional override)" : "Promo title override (Opsional)")
                                : (title || "Order Discount: Spend & Save")
                            }
                            style={{
                              width: "100%",
                              height: "34px",
                              padding: "0 10px",
                              borderRadius: "6px",
                              border: `1px solid ${theme.border}`,
                              fontSize: "12px",
                              boxSizing: "border-box",
                            }}
                          />
                        </div>

                        <div>
                          <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: theme.textPrimary, marginBottom: "4px" }}>
                            Subtitle / Condition Text
                          </label>
                          <input
                            type="text"
                            value={displaySubtitleText}
                            onChange={(e) => setDisplaySubtitleText(e.target.value)}
                            placeholder={
                              discountMethod === "code"
                                ? `Masukkan kode ${code || "PROMO"} saat checkout`
                                : "Tanpa minimum belanja • Terpotong otomatis saat checkout"
                            }
                            style={{
                              width: "100%",
                              height: "34px",
                              padding: "0 10px",
                              borderRadius: "6px",
                              border: `1px solid ${theme.border}`,
                              fontSize: "12px",
                              boxSizing: "border-box",
                            }}
                          />
                        </div>

                        <div>
                          <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: theme.textPrimary, marginBottom: "4px" }}>
                            Badge Label Override
                          </label>
                          <input
                            type="text"
                            value={displayBadgeText}
                            onChange={(e) => setDisplayBadgeText(e.target.value)}
                            placeholder={`${discountValue || 20}% OFF`}
                            style={{
                              width: "100%",
                              height: "34px",
                              padding: "0 10px",
                              borderRadius: "6px",
                              border: `1px solid ${theme.border}`,
                              fontSize: "12px",
                              fontWeight: 700,
                              color: "#005bd3",
                              boxSizing: "border-box",
                            }}
                          />
                        </div>

                        <div>
                          <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: theme.textPrimary, marginBottom: "4px" }}>
                            Offer Mode
                          </label>
                          <div style={{ fontSize: "11.5px", color: theme.textSecondary, background: "#f8fafc", padding: "8px 10px", borderRadius: "6px", border: `1px solid ${theme.border}` }}>
                            {discountMethod === "code"
                              ? `Discount Code (${code || "PROMO"}) • Berlaku saat kode dimasukkan`
                              : isBxgy
                                ? `Automatic BXGY / BOGO (${bxgyRewardLabel}) • Terpotong otomatis`
                                : `Automatic Discount (${discountValue || 20}%) • Terpotong otomatis`}
                          </div>
                        </div>

                        <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: "8px", paddingTop: "12px", borderTop: `1px solid ${theme.border}` }}>
                          <button
                            type="button"
                            onClick={handleSaveDisplaySettings}
                            disabled={fetcher.state !== "idle"}
                            style={{ width: "100%", background: "#005bd3", border: "none", borderRadius: "8px", padding: "9px 0", fontSize: "12.5px", fontWeight: 700, color: "#ffffff", cursor: "pointer" }}
                          >
                            {fetcher.state !== "idle" ? "⏳ Menyimpan..." : "💾 Simpan ke Tema Toko"}
                          </button>
                          <div style={{ display: "flex", gap: "8px" }}>
                            <button
                              type="button"
                              onClick={() => setDisplayActiveTab("placement")}
                              style={{ flex: 1, background: "#ffffff", border: `1px solid ${theme.border}`, borderRadius: "8px", padding: "7px 0", fontSize: "11.5px", fontWeight: 600, color: theme.textPrimary, cursor: "pointer" }}
                            >
                              &lt; Placement
                            </button>
                            <button
                              type="button"
                              onClick={() => setDisplayActiveTab("design")}
                              style={{ flex: 1, background: "#f1f5f9", border: `1px solid ${theme.border}`, borderRadius: "8px", padding: "7px 0", fontSize: "11.5px", fontWeight: 700, color: "#0f172a", cursor: "pointer" }}
                            >
                              Design &gt;
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB 3: DESIGN */}
                    {displayActiveTab === "design" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "12px", flex: 1, overflowY: "auto" }}>
                        {!isBxgy && selectedTemplateKey !== "tiered_discount" && selectedTemplateKey !== "combined_discount" && (
                          <div>
                            <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: theme.textPrimary, marginBottom: "6px" }}>
                              Storefront Display Style
                            </label>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                              {[
                                { key: "pill", label: "Black Pill" },
                                { key: "voucher", label: "Voucher Card" },
                              ].map((st) => (
                                <button
                                  key={st.key}
                                  type="button"
                                  onClick={() => setDisplayStyle(st.key)}
                                  style={{
                                    padding: "7px 8px",
                                    borderRadius: "6px",
                                    border: displayStyle === st.key ? "2px solid #005bd3" : `1px solid ${theme.border}`,
                                    background: displayStyle === st.key ? "#f0f9ff" : "#ffffff",
                                    fontSize: "11.5px",
                                    fontWeight: displayStyle === st.key ? 700 : 500,
                                    cursor: "pointer",
                                    color: "#0f172a",
                                  }}
                                >
                                  {st.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {!isBxgy && selectedTemplateKey !== "tiered_discount" && selectedTemplateKey !== "combined_discount" && displayStyle === "pill" ? (
                          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                            <label style={{ fontSize: "12px", fontWeight: 700, color: theme.textPrimary }}>Pill Colors</label>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "6px" }}>
                              <label style={{ fontSize: "10.5px", color: theme.textSecondary, display: "flex", flexDirection: "column", gap: "4px" }}>
                                <span>Bg</span>
                                <input type="color" value={pillBgColor} onChange={(e) => setPillBgColor(e.target.value)} style={{ width: "100%", height: "28px", border: `1px solid ${theme.border}`, borderRadius: "4px", cursor: "pointer" }} />
                              </label>
                              <label style={{ fontSize: "10.5px", color: theme.textSecondary, display: "flex", flexDirection: "column", gap: "4px" }}>
                                <span>Text</span>
                                <input type="color" value={pillTextColor} onChange={(e) => setPillTextColor(e.target.value)} style={{ width: "100%", height: "28px", border: `1px solid ${theme.border}`, borderRadius: "4px", cursor: "pointer" }} />
                              </label>
                              <label style={{ fontSize: "10.5px", color: theme.textSecondary, display: "flex", flexDirection: "column", gap: "4px" }}>
                                <span>Highlight</span>
                                <input type="color" value={pillHighlightColor} onChange={(e) => setPillHighlightColor(e.target.value)} style={{ width: "100%", height: "28px", border: `1px solid ${theme.border}`, borderRadius: "4px", cursor: "pointer" }} />
                              </label>
                            </div>
                          </div>
                        ) : (
                          <div>
                            <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: theme.textPrimary, marginBottom: "6px" }}>
                              Theme Accent Color
                            </label>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "8px" }}>
                              {[
                                ...(selectedTemplateKey === "tiered_discount" || selectedTemplateKey === "combined_discount"
                                  ? [{ key: "brand", label: "AT Crimson", hex: "#d31e47" }]
                                  : [{ key: "brand", label: "Brand Cyan", hex: "#009fe3" }]),
                                { key: "dark", label: "Midnight", hex: "#0f172a" },
                                { key: "emerald", label: "Emerald", hex: "#059669" },
                                { key: "sunset", label: "Sunset", hex: "#ea580c" },
                              ].map((c) => (
                                <button
                                  key={c.key}
                                  type="button"
                                  onClick={() => {
                                    setOrderBarTheme(c.key);
                                    setCustomAccentHex(c.hex);
                                  }}
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "6px",
                                    padding: "6px 8px",
                                    borderRadius: "6px",
                                    border: orderBarTheme === c.key ? "2px solid #005bd3" : `1px solid ${theme.border}`,
                                    background: orderBarTheme === c.key ? "#f0f9ff" : "#ffffff",
                                    fontSize: "11px",
                                    fontWeight: orderBarTheme === c.key ? 700 : 500,
                                    cursor: "pointer",
                                  }}
                                >
                                  <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: c.hex }} />
                                  <span>{c.label}</span>
                                </button>
                              ))}
                            </div>
                            <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "11.5px", color: theme.textSecondary }}>
                              <span>Custom Color</span>
                              <input
                                type="color"
                                value={customAccentHex}
                                onChange={(e) => {
                                  setCustomAccentHex(e.target.value);
                                  setOrderBarTheme("custom");
                                }}
                                style={{ width: "44px", height: "26px", border: `1px solid ${theme.border}`, borderRadius: "4px", cursor: "pointer" }}
                              />
                            </label>
                          </div>
                        )}

                        <div>
                          <label style={{ display: "flex", justifyContent: "space-between", fontSize: "11.5px", fontWeight: 600, color: theme.textPrimary, marginBottom: "2px" }}>
                            <span>Padding Top / Bottom</span>
                            <span>{displayPaddingTop}px / {displayPaddingBottom}px</span>
                          </label>
                          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                            <input type="range" min="0" max="40" step="2" value={displayPaddingTop} onChange={(e) => setDisplayPaddingTop(Number(e.target.value))} style={{ flex: 1 }} />
                            <input type="range" min="0" max="40" step="2" value={displayPaddingBottom} onChange={(e) => setDisplayPaddingBottom(Number(e.target.value))} style={{ flex: 1 }} />
                          </div>
                        </div>

                        <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: "8px", paddingTop: "12px", borderTop: `1px solid ${theme.border}` }}>
                          <button
                            type="button"
                            onClick={handleSaveDisplaySettings}
                            disabled={fetcher.state !== "idle"}
                            style={{
                              width: "100%",
                              background: "#005bd3",
                              border: "none",
                              borderRadius: "8px",
                              padding: "10px 0",
                              fontSize: "13px",
                              fontWeight: 700,
                              color: "#ffffff",
                              cursor: "pointer",
                              boxShadow: "0 2px 5px rgba(0,91,211,0.25)",
                            }}
                          >
                            {fetcher.state !== "idle" ? "⏳ Menyimpan..." : "💾 Simpan ke Tema Toko"}
                          </button>
                          <div style={{ display: "flex", gap: "8px" }}>
                            <button
                              type="button"
                              onClick={() => setDisplayActiveTab("content")}
                              style={{ flex: 1, background: "transparent", border: `1px solid ${theme.border}`, borderRadius: "8px", fontSize: "11.5px", color: theme.textSecondary, cursor: "pointer", padding: "6px 0" }}
                            >
                              &lt; Content
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDisplayStyle("pill");
                                setOrderBarTheme("brand");
                                setCustomAccentHex("#009fe3");
                                setPillBgColor("#121212");
                                setPillTextColor("#ffffff");
                                setPillHighlightColor("#00ff66");
                                setDisplayPaddingTop(0);
                                setDisplayPaddingBottom(12);
                                setDisplaySubtitleText("");
                                setDisplayBadgeText("");
                                setDisplayWhereToShow("all");
                                setDisplayWidgetPlacement("automatic");
                                setDisplayBannerVisible(true);
                                shopify?.toast?.show(lang === "en" ? "Display settings reset to default" : "Tampilan di-reset ke default");
                              }}
                              style={{ flex: 1, background: "transparent", border: `1px solid ${theme.border}`, borderRadius: "8px", fontSize: "11.5px", color: "#dc2626", cursor: "pointer", padding: "6px 0" }}
                            >
                              ↺ Reset
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
    </>
  );
}
