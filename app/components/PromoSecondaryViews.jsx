export function PromoSecondaryViews(props) {
  const {
    activeDiscounts,
    activeTab,
    analytics,
    bulkCharset,
    bulkCodeCount,
    bulkCodeLength,
    bulkCodeType,
    bulkDiscountId,
    bulkEmail,
    bulkPrefix,
    bulkSuffix,
    cleanPromoTitle,
    code,
    deleteConfirmDiscount,
    discounts,
    fetcher,
    generatedCodesResult,
    getProductDetails,
    getPromoType,
    handleConfirmDelete,
    handleDiscardChanges,
    interceptionLogs,
    isBulkModalOpen,
    isDarkMode,
    isDiscardModalOpen,
    isLoading,
    lang,
    loaderData,
    revalidator,
    selectedProductIds,
    setActiveTab,
    setBulkCharset,
    setBulkCodeCount,
    setBulkCodeLength,
    setBulkCodeType,
    setBulkDiscountId,
    setBulkEmail,
    setBulkPrefix,
    setBulkSuffix,
    setDeleteConfirmDiscount,
    setIsBulkModalOpen,
    setIsDiscardModalOpen,
    setIsOfferDisplayModalOpen,
    setSuccessModalData,
    setViewingProductsDiscount,
    shopInfo,
    successModalData,
    t,
    theme,
    title,
    viewingProductsDiscount
  } = props;

  return (
    <>
        {/* ========================================================= */}
        {/* VIEW 4: ANALYTICS DASHBOARD                               */}
        {/* ========================================================= */}
          {activeTab === "analytics" && (
            <div>
              {(loaderData?.ordersScopeMissing || loaderData?.orderProtectedDataMissing) && (
                <div
                  style={{
                    marginBottom: "16px",
                    padding: "12px 16px",
                    borderRadius: "10px",
                    background: isDarkMode ? "rgba(245, 158, 11, 0.12)" : "#fffbeb",
                    border: `1px solid ${isDarkMode ? "rgba(245, 158, 11, 0.35)" : "#fde68a"}`,
                    color: isDarkMode ? "#fcd34d" : "#92400e",
                    fontSize: "12.5px",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "10px",
                    lineHeight: 1.5,
                  }}
                >
                  <span
                    style={{
                      fontSize: "16px",
                      lineHeight: 1.2,
                    }}
                  >
                    ⚠️
                  </span>
                  <span>
                    {loaderData?.orderProtectedDataMissing
                      ? lang === "en"
                        ? `Real-time Order sync is blocked by Shopify Protected Customer Data (even though read_orders is granted), so counts rely only on Shopify's delayed asyncUsageCount${typeof loaderData?.totalStoreOrders === "number" ? ` (total store orders right now: ${loaderData.totalStoreOrders})` : ""}. Enable Level 1 Customer Data access in Shopify Dev Dashboard → Apps → Settings → Access requests → Protected customer data → Manage → Save (no review needed for dev stores), then refresh.`
                        : `Sinkronisasi order real-time sedang diblokir Protected Customer Data Shopify (walaupun izin read_orders sudah aktif), jadi hitungan masih bergantung pada asyncUsageCount Shopify yang update-nya tertunda${typeof loaderData?.totalStoreOrders === "number" ? ` (total order di toko saat ini: ${loaderData.totalStoreOrders})` : ""}. Aktifkan akses Customer Data (Level 1) di Shopify Dev Dashboard → Apps → Settings → Access requests → Protected customer data → Manage → Save (tanpa perlu review untuk dev store), lalu refresh.`
                      : lang === "en"
                        ? "Real-time order sync needs the `read_orders` permission. Restart `npm run dev` / approve the app permission update in Shopify Admin so new orders appear immediately (otherwise Shopify's async counter updates with delay)."
                        : "Sinkronisasi order real-time membutuhkan izin `read_orders`. Restart `npm run dev` / setujui pembaruan izin app di Shopify Admin agar order baru langsung tercatat instan (jika belum, penghitung async Shopify perlu jeda waktu)."}
                  </span>
                </div>
              )}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "20px",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                {" "}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                  }}
                >
                  {" "}
                  <div
                    style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "10px",
                      background: isDarkMode ? "#1e293b" : "#f8fafc",
                      color: isDarkMode ? "#38bdf8" : "#009fe3",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: `1px solid ${isDarkMode ? "rgba(255,255,255,0.08)" : "#e2e8f0"}`,
                      boxShadow: isDarkMode ? "0 1px 2px rgba(0,0,0,0.3)" : "0 1px 2px rgba(0,0,0,0.04)",
                    }}
                  >
                    {" "}
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      {" "}
                      <line x1="18" y1="20" x2="18" y2="10" /> <line x1="12" y1="20" x2="12" y2="4" />{" "}
                      <line x1="6" y1="20" x2="6" y2="14" />
                    </svg>
                  </div>{" "}
                  <div>
                    {" "}
                    <h1
                      style={{
                        fontSize: "18px",
                        fontWeight: 700,
                        margin: 0,
                        color: theme.textPrimary,
                        letterSpacing: "-0.01em",
                      }}
                    >
                      {t.analyticsTitle}
                    </h1>{" "}
                    <p
                      style={{
                        margin: "3px 0 0 0",
                        color: theme.textSecondary,
                        fontSize: "13px",
                      }}
                    >
                      {t.analyticsDesc}
                    </p>
                  </div>
                </div>{" "}
                <div
                  style={{
                    display: "flex",
                    gap: "8px",
                    alignItems: "center",
                  }}
                >
                  {" "}
                  <span
                    style={{
                      background: isDarkMode ? "rgba(16, 185, 129, 0.12)" : "#f0fdf4",
                      color: isDarkMode ? "#6ee7b7" : "#15803d",
                      fontSize: "12px",
                      fontWeight: 600,
                      padding: "4px 10px",
                      borderRadius: "20px",
                      border: `1px solid ${isDarkMode ? "rgba(16, 185, 129, 0.25)" : "#bbf7d0"}`,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    {" "}
                    <span
                      style={{
                        width: "6px",
                        height: "6px",
                        borderRadius: "50%",
                        background: "#10b981",
                        display: "inline-block",
                        boxShadow: "0 0 0 2px rgba(16, 185, 129, 0.25)",
                      }}
                    />
                    {t.liveData}
                  </span>{" "}
                  <button
                    type="button"
                    onClick={() => revalidator.revalidate()}
                    style={{
                      background: theme.cardBg,
                      border: `1px solid ${theme.border}`,
                      color: theme.textPrimary,
                      borderRadius: "8px",
                      padding: "7px 14px",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "7px",
                      boxShadow: isDarkMode ? "0 1px 2px rgba(0,0,0,0.2)" : "0 1px 2px rgba(0,0,0,0.03)",
                      transition: "all 0.15s ease",
                    }}
                    onMouseEnter={(e2) => {
                      e2.currentTarget.style.background = isDarkMode ? "#1e293b" : "#f8fafc";
                      e2.currentTarget.style.borderColor = isDarkMode ? "#334155" : "#cbd5e1";
                    }}
                    onMouseLeave={(e2) => {
                      e2.currentTarget.style.background = theme.cardBg;
                      e2.currentTarget.style.borderColor = theme.border;
                    }}
                  >
                    {" "}
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      {" "}
                      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /> <path d="M3 3v5h5" />{" "}
                      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" /> <path d="M16 21h5v-5" />
                    </svg>{" "}
                    {t.btnRefresh}
                  </button>
                </div>
              </div>{" "}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))",
                  gap: "16px",
                  marginBottom: "24px",
                }}
              >
                {" "}
                <div
                  style={{
                    background: theme.cardBg,
                    border: `1px solid ${theme.border}`,
                    borderRadius: "14px",
                    padding: "20px",
                    boxShadow: isDarkMode
                      ? "0 4px 16px rgba(0,0,0,0.2)"
                      : "0 1px 3px rgba(0,0,0,0.03), 0 1px 2px rgba(0,0,0,0.02)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                  onMouseEnter={(e2) => {
                    e2.currentTarget.style.transform = "translateY(-2px)";
                    e2.currentTarget.style.boxShadow = isDarkMode
                      ? "0 8px 24px rgba(0,0,0,0.35)"
                      : "0 6px 16px rgba(0,0,0,0.06)";
                  }}
                  onMouseLeave={(e2) => {
                    e2.currentTarget.style.transform = "translateY(0)";
                    e2.currentTarget.style.boxShadow = isDarkMode
                      ? "0 4px 16px rgba(0,0,0,0.2)"
                      : "0 1px 3px rgba(0,0,0,0.03), 0 1px 2px rgba(0,0,0,0.02)";
                  }}
                >
                  {" "}
                  <div>
                    {" "}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      {" "}
                      <div
                        style={{
                          width: "38px",
                          height: "38px",
                          borderRadius: "10px",
                          background: isDarkMode ? "rgba(0, 159, 227, 0.12)" : "#f0f9ff",
                          color: isDarkMode ? "#38bdf8" : "#0284c7",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          border: `1px solid ${isDarkMode ? "rgba(0, 159, 227, 0.25)" : "#e0f2fe"}`,
                        }}
                      >
                        {" "}
                        <svg
                          width="19"
                          height="19"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          {" "}
                          <rect x="5" y="2" width="14" height="20" rx="3" ry="3" /> <path d="M10 18h4" />
                        </svg>
                      </div>{" "}
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 600,
                          color: isDarkMode ? "#38bdf8" : "#0369a1",
                          background: isDarkMode ? "rgba(0, 159, 227, 0.1)" : "#f0f9ff",
                          border: `1px solid ${isDarkMode ? "rgba(0, 159, 227, 0.2)" : "#e0f2fe"}`,
                          padding: "3px 9px",
                          borderRadius: "20px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                        }}
                      >
                        {" "}
                        <span
                          style={{
                            width: "5px",
                            height: "5px",
                            borderRadius: "50%",
                            background: "#0284c7",
                          }}
                        />
                        {t.metricMobileTag}
                      </span>
                    </div>{" "}
                    <div
                      style={{
                        fontSize: "12px",
                        fontWeight: 600,
                        color: theme.textSecondary,
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                        marginTop: "14px",
                      }}
                    >
                      {t.metricMobileTitle}
                    </div>{" "}
                    <div
                      style={{
                        fontSize: "28px",
                        fontWeight: 700,
                        color: theme.textPrimary,
                        marginTop: "4px",
                        letterSpacing: "-0.02em",
                        display: "flex",
                        alignItems: "baseline",
                        gap: "6px",
                      }}
                    >
                      {analytics.mobileOrders}{" "}
                      <span
                        style={{
                          fontSize: "13px",
                          fontWeight: 500,
                          color: theme.textSecondary,
                        }}
                      >
                        {lang === "en" ? "Orders" : "Pesanan"}
                      </span>
                    </div>
                  </div>{" "}
                  <div
                    style={{
                      fontSize: "12px",
                      color: theme.textSecondary,
                      marginTop: "14px",
                      paddingTop: "10px",
                      borderTop: `1px solid ${isDarkMode ? "rgba(255, 255, 255, 0.06)" : "#f1f5f9"}`,
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {" "}
                    <span
                      style={{
                        color: "#0284c7",
                      }}
                    >
                      •
                    </span>{" "}
                    <span>
                      {interceptionLogs.length} {t.metricMobileSubtitle}
                    </span>
                  </div>
                </div>
                <div
                  style={{
                    background: theme.cardBg,
                    border: `1px solid ${theme.border}`,
                    borderRadius: "14px",
                    padding: "20px",
                    boxShadow: isDarkMode
                      ? "0 4px 16px rgba(0,0,0,0.2)"
                      : "0 1px 3px rgba(0,0,0,0.03), 0 1px 2px rgba(0,0,0,0.02)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                  onMouseEnter={(e2) => {
                    e2.currentTarget.style.transform = "translateY(-2px)";
                    e2.currentTarget.style.boxShadow = isDarkMode
                      ? "0 8px 24px rgba(0,0,0,0.35)"
                      : "0 6px 16px rgba(0,0,0,0.06)";
                  }}
                  onMouseLeave={(e2) => {
                    e2.currentTarget.style.transform = "translateY(0)";
                    e2.currentTarget.style.boxShadow = isDarkMode
                      ? "0 4px 16px rgba(0,0,0,0.2)"
                      : "0 1px 3px rgba(0,0,0,0.03), 0 1px 2px rgba(0,0,0,0.02)";
                  }}
                >
                  {" "}
                  <div>
                    {" "}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      {" "}
                      <div
                        style={{
                          width: "38px",
                          height: "38px",
                          borderRadius: "10px",
                          background: isDarkMode ? "rgba(16, 185, 129, 0.12)" : "#f0fdf4",
                          color: isDarkMode ? "#34d399" : "#059669",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          border: `1px solid ${isDarkMode ? "rgba(16, 185, 129, 0.25)" : "#dcfce7"}`,
                        }}
                      >
                        {" "}
                        <svg
                          width="19"
                          height="19"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          {" "}
                          <circle cx="12" cy="12" r="10" /> <line x1="2" y1="12" x2="22" y2="12" />{" "}
                          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                        </svg>
                      </div>{" "}
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 600,
                          color: isDarkMode ? "#34d399" : "#047857",
                          background: isDarkMode ? "rgba(16, 185, 129, 0.1)" : "#f0fdf4",
                          border: `1px solid ${isDarkMode ? "rgba(16, 185, 129, 0.2)" : "#dcfce7"}`,
                          padding: "3px 9px",
                          borderRadius: "20px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                        }}
                      >
                        {" "}
                        <span
                          style={{
                            width: "5px",
                            height: "5px",
                            borderRadius: "50%",
                            background: "#059669",
                          }}
                        />
                        {t.metricWebTag}
                      </span>
                    </div>{" "}
                    <div
                      style={{
                        fontSize: "12px",
                        color: theme.textSecondary,
                        fontWeight: 600,
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                        marginTop: "14px",
                      }}
                    >
                      {t.metricWebTitle}
                    </div>{" "}
                    <div
                      style={{
                        fontSize: "28px",
                        fontWeight: 700,
                        color: theme.textPrimary,
                        marginTop: "4px",
                        letterSpacing: "-0.02em",
                        display: "flex",
                        alignItems: "baseline",
                        gap: "6px",
                      }}
                    >
                      {analytics.webOrders}{" "}
                      <span
                        style={{
                          fontSize: "13px",
                          fontWeight: 500,
                          color: theme.textSecondary,
                        }}
                      >
                        {lang === "en" ? "Orders" : "Pesanan"}
                      </span>
                    </div>
                  </div>{" "}
                  <div
                    style={{
                      fontSize: "12px",
                      color: theme.textSecondary,
                      marginTop: "14px",
                      paddingTop: "10px",
                      borderTop: `1px solid ${isDarkMode ? "rgba(255, 255, 255, 0.06)" : "#f1f5f9"}`,
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {" "}
                    <span
                      style={{
                        color: "#059669",
                      }}
                    >
                      •
                    </span>{" "}
                    <span>
                      {interceptionLogs.length + [].length} {t.metricWebSubtitle}
                    </span>
                  </div>
                </div>
                <div
                  style={{
                    background: theme.cardBg,
                    border: `1px solid ${theme.border}`,
                    borderRadius: "14px",
                    padding: "20px",
                    boxShadow: isDarkMode
                      ? "0 4px 16px rgba(0,0,0,0.2)"
                      : "0 1px 3px rgba(0,0,0,0.03), 0 1px 2px rgba(0,0,0,0.02)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                  onMouseEnter={(e2) => {
                    e2.currentTarget.style.transform = "translateY(-2px)";
                    e2.currentTarget.style.boxShadow = isDarkMode
                      ? "0 8px 24px rgba(0,0,0,0.35)"
                      : "0 6px 16px rgba(0,0,0,0.06)";
                  }}
                  onMouseLeave={(e2) => {
                    e2.currentTarget.style.transform = "translateY(0)";
                    e2.currentTarget.style.boxShadow = isDarkMode
                      ? "0 4px 16px rgba(0,0,0,0.2)"
                      : "0 1px 3px rgba(0,0,0,0.03), 0 1px 2px rgba(0,0,0,0.02)";
                  }}
                >
                  {" "}
                  <div>
                    {" "}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      {" "}
                      <div
                        style={{
                          width: "38px",
                          height: "38px",
                          borderRadius: "10px",
                          background: isDarkMode ? "rgba(225, 29, 72, 0.12)" : "#fff1f2",
                          color: isDarkMode ? "#fb7185" : "#e11d48",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          border: `1px solid ${isDarkMode ? "rgba(225, 29, 72, 0.25)" : "#ffe4e6"}`,
                        }}
                      >
                        {" "}
                        <svg
                          width="19"
                          height="19"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          {" "}
                          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /> <path d="m9 12 2 2 4-4" />
                        </svg>
                      </div>{" "}
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 600,
                          color: isDarkMode ? "#fb7185" : "#be123c",
                          background: isDarkMode ? "rgba(225, 29, 72, 0.1)" : "#fff1f2",
                          border: `1px solid ${isDarkMode ? "rgba(225, 29, 72, 0.2)" : "#ffe4e6"}`,
                          padding: "3px 9px",
                          borderRadius: "20px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                        }}
                      >
                        {" "}
                        <span
                          style={{
                            width: "5px",
                            height: "5px",
                            borderRadius: "50%",
                            background: "#e11d48",
                          }}
                        />
                        {t.metricShieldTag}
                      </span>
                    </div>{" "}
                    <div
                      style={{
                        fontSize: "12px",
                        color: theme.textSecondary,
                        fontWeight: 600,
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                        marginTop: "14px",
                      }}
                    >
                      {t.metricShieldTitle}
                    </div>{" "}
                    <div
                      style={{
                        fontSize: "28px",
                        fontWeight: 700,
                        color: theme.textPrimary,
                        marginTop: "4px",
                        letterSpacing: "-0.02em",
                        display: "flex",
                        alignItems: "baseline",
                        gap: "6px",
                      }}
                    >
                      {interceptionLogs.length}{" "}
                      <span
                        style={{
                          fontSize: "13px",
                          fontWeight: 500,
                          color: theme.textSecondary,
                        }}
                      >
                        {t.metricShieldUnit}
                      </span>
                    </div>
                  </div>{" "}
                  <div
                    style={{
                      fontSize: "12px",
                      color: theme.textSecondary,
                      marginTop: "14px",
                      paddingTop: "10px",
                      borderTop: `1px solid ${isDarkMode ? "rgba(255, 255, 255, 0.06)" : "#f1f5f9"}`,
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {" "}
                    <span
                      style={{
                        color: "#e11d48",
                      }}
                    >
                      •
                    </span>{" "}
                    <span>{t.metricShieldSubtitle}</span>
                  </div>
                </div>
                <div
                  style={{
                    background: theme.cardBg,
                    border: `1px solid ${theme.border}`,
                    borderRadius: "14px",
                    padding: "20px",
                    boxShadow: isDarkMode
                      ? "0 4px 16px rgba(0,0,0,0.2)"
                      : "0 1px 3px rgba(0,0,0,0.03), 0 1px 2px rgba(0,0,0,0.02)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                  onMouseEnter={(e2) => {
                    e2.currentTarget.style.transform = "translateY(-2px)";
                    e2.currentTarget.style.boxShadow = isDarkMode
                      ? "0 8px 24px rgba(0,0,0,0.35)"
                      : "0 6px 16px rgba(0,0,0,0.06)";
                  }}
                  onMouseLeave={(e2) => {
                    e2.currentTarget.style.transform = "translateY(0)";
                    e2.currentTarget.style.boxShadow = isDarkMode
                      ? "0 4px 16px rgba(0,0,0,0.2)"
                      : "0 1px 3px rgba(0,0,0,0.03), 0 1px 2px rgba(0,0,0,0.02)";
                  }}
                >
                  {" "}
                  <div>
                    {" "}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      {" "}
                      <div
                        style={{
                          width: "38px",
                          height: "38px",
                          borderRadius: "10px",
                          background: isDarkMode ? "rgba(124, 58, 237, 0.12)" : "#f5f3ff",
                          color: isDarkMode ? "#a78bfa" : "#7c3aed",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          border: `1px solid ${isDarkMode ? "rgba(124, 58, 237, 0.25)" : "#ede9fe"}`,
                        }}
                      >
                        {" "}
                        <svg
                          width="19"
                          height="19"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          {" "}
                          <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />{" "}
                          <circle cx="7" cy="7" r="1.5" fill="currentColor" />
                        </svg>
                      </div>{" "}
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 600,
                          color: isDarkMode ? "#a78bfa" : "#6d28d9",
                          background: isDarkMode ? "rgba(124, 58, 237, 0.1)" : "#f5f3ff",
                          border: `1px solid ${isDarkMode ? "rgba(124, 58, 237, 0.2)" : "#ede9fe"}`,
                          padding: "3px 9px",
                          borderRadius: "20px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                        }}
                      >
                        {" "}
                        <span
                          style={{
                            width: "5px",
                            height: "5px",
                            borderRadius: "50%",
                            background: "#7c3aed",
                          }}
                        />
                        {t.metricRulesTag}
                      </span>
                    </div>{" "}
                    <div
                      style={{
                        fontSize: "12px",
                        color: theme.textSecondary,
                        fontWeight: 600,
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                        marginTop: "14px",
                      }}
                    >
                      {t.metricRulesTitle}
                    </div>{" "}
                    <div
                      style={{
                        fontSize: "28px",
                        fontWeight: 700,
                        color: theme.textPrimary,
                        marginTop: "4px",
                        letterSpacing: "-0.02em",
                        display: "flex",
                        alignItems: "baseline",
                        gap: "6px",
                      }}
                    >
                      {activeDiscounts.length}{" "}
                      <span
                        style={{
                          fontSize: "13px",
                          fontWeight: 500,
                          color: theme.textSecondary,
                        }}
                      >
                        {"/ "}
                        {discounts.length} {lang === "en" ? "Promos" : "Promo"}
                      </span>
                    </div>
                  </div>{" "}
                  <div
                    style={{
                      fontSize: "12px",
                      color: theme.textSecondary,
                      marginTop: "14px",
                      paddingTop: "10px",
                      borderTop: `1px solid ${isDarkMode ? "rgba(255, 255, 255, 0.06)" : "#f1f5f9"}`,
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {" "}
                    <span
                      style={{
                        color: "#7c3aed",
                      }}
                    >
                      •
                    </span>{" "}
                    <span>{t.metricRulesSubtitle}</span>
                  </div>
                </div>
              </div>{" "}
              <div
                style={{
                  background: theme.cardBg,
                  borderRadius: "10px",
                  border: `1px solid ${theme.border}`,
                  padding: "20px",
                  marginBottom: "24px",
                  boxShadow: isDarkMode ? "0 4px 12px rgba(0,0,0,0.2)" : "0 1px 2px rgba(0,0,0,0.03)",
                }}
              >
                {" "}
                <div
                  style={{
                    marginBottom: "18px",
                  }}
                >
                  {" "}
                  <h2
                    style={{
                      fontSize: "15px",
                      fontWeight: 700,
                      margin: 0,
                      color: theme.textPrimary,
                    }}
                  >
                    {t.tableUsageTitle}
                  </h2>{" "}
                  <p
                    style={{
                      margin: "4px 0 0 0",
                      color: theme.textSecondary,
                      fontSize: "12px",
                    }}
                  >
                    {t.tableUsageSubtitle}
                  </p>
                </div>{" "}
                <div
                  style={{
                    overflowX: "auto",
                    borderRadius: "8px",
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  {" "}
                  <table
                    style={{
                      width: "100%",
                      minWidth: "950px",
                      borderCollapse: "collapse",
                      textAlign: "left",
                      fontSize: "13px",
                    }}
                  >
                    {" "}
                    <thead>
                      {" "}
                      <tr
                        style={{
                          background: isDarkMode ? "#0F172A" : "#F9FAFB",
                          borderBottom: `1px solid ${theme.border}`,
                        }}
                      >
                        {" "}
                        <th
                          style={{
                            padding: "11px 16px",
                            color: theme.textSecondary,
                            fontWeight: 600,
                            fontSize: "11px",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                            textAlign: "left",
                          }}
                        >
                          {t.colPromoCode}
                        </th>{" "}
                        <th
                          style={{
                            padding: "11px 16px",
                            color: theme.textSecondary,
                            fontWeight: 600,
                            fontSize: "11px",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                            textAlign: "left",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {t.colTypeAttr}
                        </th>{" "}
                        <th
                          style={{
                            padding: "11px 16px",
                            color: theme.textSecondary,
                            fontWeight: 600,
                            fontSize: "11px",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                            textAlign: "left",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {t.colTargetChannel}
                        </th>{" "}
                        <th
                          style={{
                            padding: "11px 16px",
                            color: theme.textSecondary,
                            fontWeight: 600,
                            fontSize: "11px",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                            textAlign: "left",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {t.colStatusAttr}
                        </th>{" "}
                        <th
                          style={{
                            padding: "11px 16px",
                            color: theme.textSecondary,
                            fontWeight: 600,
                            fontSize: "11px",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                            textAlign: "center",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {t.colRealUsage}
                        </th>{" "}
                        <th
                          style={{
                            padding: "11px 16px",
                            color: theme.textSecondary,
                            fontWeight: 600,
                            fontSize: "11px",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                            textAlign: "right",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {t.colProtection}
                        </th>
                      </tr>
                    </thead>{" "}
                    <tbody>
                      {discounts.map((t2, idx) => {
                        const r = t2.promoType || getPromoType(t2);
                        return (
                          <tr
                            key={t2.id || `${r}-${idx}`}
                            style={{
                              borderBottom: `1px solid ${isDarkMode ? "#1B2840" : "#f3f4f6"}`,
                            }}
                          >
                            {" "}
                            <td
                              style={{
                                padding: "12px 16px",
                                verticalAlign: "middle",
                              }}
                            >
                              {" "}
                              <div
                                style={{
                                  color: theme.textPrimary,
                                  fontWeight: 600,
                                  fontSize: "13px",
                                  marginBottom: "4px",
                                }}
                              >
                                {cleanPromoTitle(t2.cleanTitle || t2.title)}
                              </div>{" "}
                              <div>
                                {t2.isAutomatic ? (
                                  <span
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      background: isDarkMode ? "rgba(16, 185, 129, 0.15)" : "#f0fdf4",
                                      color: isDarkMode ? "#a7f3d0" : "#166534",
                                      border: `1px solid ${isDarkMode ? "rgba(16, 185, 129, 0.3)" : "#dcfce7"}`,
                                      padding: "1px 7px",
                                      borderRadius: "4px",
                                      fontSize: "11px",
                                      fontWeight: 500,
                                      whiteSpace: "nowrap",
                                    }}
                                  >
                                    {t.statusAutomatic || "Automatic"}
                                  </span>
                                ) : (
                                  <span
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      background: isDarkMode ? "#1E293B" : "#f3f4f6",
                                      color: theme.textPrimary,
                                      border: `1px solid ${theme.border}`,
                                      padding: "1px 7px",
                                      borderRadius: "4px",
                                      fontFamily: "monospace",
                                      fontSize: "11px",
                                      fontWeight: 600,
                                      whiteSpace: "nowrap",
                                    }}
                                  >
                                    {t2.code}
                                  </span>
                                )}
                              </div>
                            </td>{" "}
                            <td
                              style={{
                                padding: "12px 16px",
                                verticalAlign: "middle",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {" "}
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  background: isDarkMode ? "#17233B" : "#f9fafb",
                                  color: theme.textPrimary,
                                  border: `1px solid ${theme.border}`,
                                  padding: "2px 8px",
                                  borderRadius: "4px",
                                  fontSize: "12px",
                                  fontWeight: 500,
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {r}
                              </span>
                            </td>{" "}
                            <td
                              style={{
                                padding: "12px 16px",
                                verticalAlign: "middle",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {t2.channel === "mobile" ? (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "5px",
                                    background: isDarkMode ? "rgba(99, 102, 241, 0.15)" : "#eef2ff",
                                    color: isDarkMode ? "#c7d2fe" : "#4338ca",
                                    border: `1px solid ${isDarkMode ? "rgba(99, 102, 241, 0.35)" : "#c7d2fe"}`,
                                    padding: "3px 8px",
                                    borderRadius: "6px",
                                    fontSize: "12px",
                                    fontWeight: 500,
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {" "}
                                  <svg
                                    width="12"
                                    height="12"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  >
                                    {" "}
                                    <rect x="5" y="2" width="14" height="20" rx="2" />{" "}
                                    <line x1="12" y1="18" x2="12.01" y2="18" />
                                  </svg>
                                  {t.channelMobile || "Mobile"}
                                </span>
                              ) : t2.channel === "web" ? (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "5px",
                                    background: isDarkMode ? "rgba(16, 185, 129, 0.15)" : "#ecfdf5",
                                    color: isDarkMode ? "#a7f3d0" : "#047857",
                                    border: `1px solid ${isDarkMode ? "rgba(16, 185, 129, 0.35)" : "#a7f3d0"}`,
                                    padding: "3px 8px",
                                    borderRadius: "6px",
                                    fontSize: "12px",
                                    fontWeight: 500,
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {" "}
                                  <svg
                                    width="12"
                                    height="12"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  >
                                    {" "}
                                    <rect x="2" y="3" width="20" height="14" rx="2" /> <line x1="8" y1="21" x2="16" y2="21" />{" "}
                                    <line x1="12" y1="17" x2="12" y2="21" />
                                  </svg>
                                  {t.channelWeb || "Web"}
                                </span>
                              ) : (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "5px",
                                    color: theme.textSecondary,
                                    fontSize: "12px",
                                    fontWeight: 500,
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {" "}
                                  <svg
                                    width="12"
                                    height="12"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  >
                                    {" "}
                                    <circle cx="12" cy="12" r="10" /> <line x1="2" y1="12" x2="22" y2="12" />{" "}
                                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                                  </svg>
                                  {t.channelAll || "All Channels"}
                                </span>
                              )}
                            </td>{" "}
                            <td
                              style={{
                                padding: "12px 16px",
                                verticalAlign: "middle",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {t2.status === "TEST_MODE" ? (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "5px",
                                    background: isDarkMode ? "rgba(245, 158, 11, 0.15)" : "#fef3c7",
                                    color: isDarkMode ? "#fbbf24" : "#d97706",
                                    border: `1px solid ${isDarkMode ? "rgba(245, 158, 11, 0.3)" : "#fde68a"}`,
                                    padding: "2px 8px",
                                    borderRadius: "12px",
                                    fontSize: "11px",
                                    fontWeight: 500,
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {"🔒 "}
                                  {t.statusTestMode || "Test mode"}
                                </span>
                              ) : t2.status === "ACTIVE" ? (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "5px",
                                    background: isDarkMode ? "rgba(16, 185, 129, 0.15)" : "#f0fdf4",
                                    color: isDarkMode ? "#a7f3d0" : "#166534",
                                    border: `1px solid ${isDarkMode ? "rgba(16, 185, 129, 0.3)" : "#bbf7d0"}`,
                                    padding: "2px 8px",
                                    borderRadius: "12px",
                                    fontSize: "11px",
                                    fontWeight: 500,
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  <span
                                    style={{
                                      width: "5px",
                                      height: "5px",
                                      borderRadius: "50%",
                                      backgroundColor: "#16a34a",
                                    }}
                                  />
                                  {t.statusActive || "Active"}
                                </span>
                              ) : (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "5px",
                                    background: isDarkMode ? "#17233B" : "#f3f4f6",
                                    color: theme.textSecondary,
                                    border: `1px solid ${theme.border}`,
                                    padding: "2px 8px",
                                    borderRadius: "12px",
                                    fontSize: "11px",
                                    fontWeight: 500,
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  <span
                                    style={{
                                      width: "5px",
                                      height: "5px",
                                      borderRadius: "50%",
                                      backgroundColor: "#9ca3af",
                                    }}
                                  />
                                  {t.statusDraft || "Draft"}
                                </span>
                              )}
                            </td>{" "}
                            <td
                              style={{
                                padding: "12px 16px",
                                verticalAlign: "middle",
                                textAlign: "center",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {t2.redeemed > 0 ? (
                                <span
                                  style={{
                                    fontWeight: 600,
                                    color: theme.textPrimary,
                                    fontSize: "13px",
                                  }}
                                >
                                  {t2.redeemed}{" "}
                                  <span
                                    style={{
                                      fontWeight: 400,
                                      color: theme.textSecondary,
                                      fontSize: "12px",
                                    }}
                                  >
                                    {lang === "en" ? "Orders" : "Pesanan"}
                                  </span>
                                </span>
                              ) : (
                                <span
                                  style={{
                                    color: theme.textSecondary,
                                    fontSize: "12px",
                                  }}
                                >
                                  {"0 "}
                                  {lang === "en" ? "Orders" : "Pesanan"}
                                </span>
                              )}
                            </td>{" "}
                            <td
                              style={{
                                padding: "12px 16px",
                                verticalAlign: "middle",
                                textAlign: "right",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {t2.channel !== "all" ? (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    color: isDarkMode ? "#a7f3d0" : "#065f46",
                                    fontSize: "12px",
                                    fontWeight: 500,
                                    background: isDarkMode ? "rgba(16, 185, 129, 0.15)" : "#ecfdf5",
                                    padding: "2px 8px",
                                    borderRadius: "4px",
                                    border: `1px solid ${isDarkMode ? "rgba(16, 185, 129, 0.3)" : "#a7f3d0"}`,
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {" "}
                                  <svg
                                    width="11"
                                    height="11"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  >
                                    {" "}
                                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                  </svg>
                                  {t.statusProtected || "Protected"}
                                </span>
                              ) : (
                                <span
                                  style={{
                                    color: theme.textSecondary,
                                    fontSize: "12px",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {t.statusOpen || "Open"}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>{" "}
              <div
                style={{
                  background: theme.cardBg,
                  borderRadius: "10px",
                  border: `1px solid ${theme.border}`,
                  padding: "20px",
                  boxShadow: isDarkMode ? "0 4px 12px rgba(0,0,0,0.2)" : "0 1px 2px rgba(0,0,0,0.03)",
                }}
              >
                {" "}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "18px",
                    flexWrap: "wrap",
                    gap: "10px",
                  }}
                >
                  {" "}
                  <div>
                    {" "}
                    <h2
                      style={{
                        fontSize: "15px",
                        fontWeight: 700,
                        margin: 0,
                        color: theme.textPrimary,
                      }}
                    >
                      {t.tableLogsTitle}
                    </h2>{" "}
                    <p
                      style={{
                        margin: "4px 0 0 0",
                        color: theme.textSecondary,
                        fontSize: "12px",
                      }}
                    >
                      {t.tableLogsSubtitle}
                    </p>
                  </div>
                </div>{" "}
                <div
                  style={{
                    overflowX: "auto",
                    borderRadius: "8px",
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  {" "}
                  <table
                    style={{
                      width: "100%",
                      minWidth: "850px",
                      borderCollapse: "collapse",
                      textAlign: "left",
                      fontSize: "13px",
                    }}
                  >
                    {" "}
                    <thead>
                      {" "}
                      <tr
                        style={{
                          background: isDarkMode ? "#0F172A" : "#F9FAFB",
                          borderBottom: `1px solid ${theme.border}`,
                        }}
                      >
                        {" "}
                        <th
                          style={{
                            padding: "11px 16px",
                            color: theme.textSecondary,
                            fontWeight: 600,
                            fontSize: "11px",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                            textAlign: "left",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {t.colTimestamp}
                        </th>{" "}
                        <th
                          style={{
                            padding: "11px 16px",
                            color: theme.textSecondary,
                            fontWeight: 600,
                            fontSize: "11px",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                            textAlign: "left",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {t.colPromoCode}
                        </th>{" "}
                        <th
                          style={{
                            padding: "11px 16px",
                            color: theme.textSecondary,
                            fontWeight: 600,
                            fontSize: "11px",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                            textAlign: "left",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {t.colAttemptedChannel}
                        </th>{" "}
                        <th
                          style={{
                            padding: "11px 16px",
                            color: theme.textSecondary,
                            fontWeight: 600,
                            fontSize: "11px",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                            textAlign: "left",
                          }}
                        >
                          {t.colReason}
                        </th>{" "}
                        <th
                          style={{
                            padding: "11px 16px",
                            color: theme.textSecondary,
                            fontWeight: 600,
                            fontSize: "11px",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                            textAlign: "right",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {t.colEnforcementStatus}
                        </th>
                      </tr>
                    </thead>{" "}
                    <tbody>
                      {interceptionLogs.map((t2, idx) => (
                        <tr
                          key={t2.id || `${t2.createdAt || "log"}-${idx}`}
                          style={{
                            borderBottom: `1px solid ${isDarkMode ? "#1B2840" : "#f3f4f6"}`,
                          }}
                        >
                          {" "}
                          <td
                            style={{
                              padding: "12px 16px",
                              color: theme.textSecondary,
                              fontSize: "12px",
                              whiteSpace: "nowrap",
                              verticalAlign: "middle",
                            }}
                          >
                            {t2.time}
                          </td>{" "}
                          <td
                            style={{
                              padding: "12px 16px",
                              whiteSpace: "nowrap",
                              verticalAlign: "middle",
                            }}
                          >
                            {" "}
                            <span
                              style={{
                                display: "inline-block",
                                background: isDarkMode ? "#1E293B" : "#f3f4f6",
                                color: theme.textPrimary,
                                border: `1px solid ${theme.border}`,
                                padding: "1px 7px",
                                borderRadius: "4px",
                                fontFamily: "monospace",
                                fontSize: "12px",
                                fontWeight: 600,
                              }}
                            >
                              {t2.code}
                            </span>
                          </td>{" "}
                          <td
                            style={{
                              padding: "12px 16px",
                              whiteSpace: "nowrap",
                              verticalAlign: "middle",
                            }}
                          >
                            {t2.attemptedChannel === "web" ? (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "5px",
                                  background: isDarkMode ? "rgba(16, 185, 129, 0.15)" : "#ecfdf5",
                                  color: isDarkMode ? "#a7f3d0" : "#047857",
                                  border: `1px solid ${isDarkMode ? "rgba(16, 185, 129, 0.35)" : "#a7f3d0"}`,
                                  padding: "3px 8px",
                                  borderRadius: "6px",
                                  fontSize: "12px",
                                  fontWeight: 500,
                                }}
                              >
                                {" "}
                                <svg
                                  width="12"
                                  height="12"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  {" "}
                                  <rect x="2" y="3" width="20" height="14" rx="2" /> <line x1="8" y1="21" x2="16" y2="21" />{" "}
                                  <line x1="12" y1="17" x2="12" y2="21" />
                                </svg>
                                {lang === "en" ? "Web Browser" : "Browser Web"}
                              </span>
                            ) : (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "5px",
                                  background: isDarkMode ? "rgba(99, 102, 241, 0.15)" : "#eef2ff",
                                  color: isDarkMode ? "#c7d2fe" : "#4338ca",
                                  border: `1px solid ${isDarkMode ? "rgba(99, 102, 241, 0.35)" : "#c7d2fe"}`,
                                  padding: "3px 8px",
                                  borderRadius: "6px",
                                  fontSize: "12px",
                                  fontWeight: 500,
                                }}
                              >
                                {" "}
                                <svg
                                  width="12"
                                  height="12"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  {" "}
                                  <rect x="5" y="2" width="14" height="20" rx="2" />{" "}
                                  <line x1="12" y1="18" x2="12.01" y2="18" />
                                </svg>
                                {lang === "en" ? "Mobile App" : "Aplikasi Mobile"}
                              </span>
                            )}
                          </td>{" "}
                          <td
                            style={{
                              padding: "12px 16px",
                              color: theme.textSecondary,
                              fontSize: "12px",
                              verticalAlign: "middle",
                            }}
                          >
                            {lang === "en"
                              ? (t2.targetChannel === "mobile" ? t.reasonMobileOnly : t.reasonWebOnly)
                              : (t2.reason || (t2.targetChannel === "mobile" ? t.reasonMobileOnly : t.reasonWebOnly))}
                          </td>{" "}
                          <td
                            style={{
                              padding: "12px 16px",
                              textAlign: "right",
                              verticalAlign: "middle",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {" "}
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "5px",
                                background: isDarkMode ? "rgba(244, 63, 94, 0.15)" : "#fef2f2",
                                color: isDarkMode ? "#fecdd3" : "#991b1b",
                                border: `1px solid ${isDarkMode ? "rgba(244, 63, 94, 0.35)" : "#fecaca"}`,
                                padding: "2px 8px",
                                borderRadius: "12px",
                                fontSize: "11px",
                                fontWeight: 500,
                                whiteSpace: "nowrap",
                              }}
                            >
                              {" "}
                              <span
                                style={{
                                  width: "5px",
                                  height: "5px",
                                  borderRadius: "50%",
                                  backgroundColor: "#ef4444",
                                }}
                              />
                              {t.statusBlocked || "Blocked"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

        {/* ========================================================= */}
        {/* VIEW 5: CHANNEL SETTINGS                                  */}
        {/* ========================================================= */}
          {activeTab === "settings" && (
            <div
              style={{
                background: theme.cardBg,
                borderRadius: "16px",
                border: `1px solid ${theme.border}`,
                padding: "28px",
                boxShadow: isDarkMode ? "0 4px 12px rgba(0,0,0,0.2)" : "0 1px 3px rgba(0,0,0,0.03)",
                transition: "all 0.2s ease",
              }}
            >
              {" "}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: "6px",
                }}
              >
                {" "}
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "8px",
                    background: isDarkMode ? "rgba(56, 189, 248, 0.18)" : "#e0f2fe",
                    color: isDarkMode ? "#7dd3fc" : "#0284c7",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: `1px solid ${isDarkMode ? "rgba(56, 189, 248, 0.35)" : "#bae6fd"}`,
                  }}
                >
                  {" "}
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {" "}
                    <circle cx="12" cy="12" r="3" />{" "}
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                </div>{" "}
                <div>
                  {" "}
                  <h2
                    style={{
                      fontSize: "18px",
                      fontWeight: 700,
                      margin: 0,
                      color: theme.textPrimary,
                      letterSpacing: "-0.01em",
                    }}
                  >
                    {t.settingsTitle}
                  </h2>{" "}
                  <p
                    style={{
                      margin: "2px 0 0 0",
                      color: theme.textSecondary,
                      fontSize: "13px",
                    }}
                  >
                    {t.settingsDesc}
                  </p>
                </div>
              </div>{" "}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                  marginTop: "20px",
                }}
              >
                {" "}
                <div
                  style={{
                    background: theme.segmentedBg,
                    padding: "16px 20px",
                    borderRadius: "10px",
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  {" "}
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: "14px",
                      color: theme.textPrimary,
                      marginBottom: "4px",
                    }}
                  >
                    {t.setting1Title}
                  </div>{" "}
                  <div
                    style={{
                      fontSize: "12px",
                      color: theme.textSecondary,
                      marginBottom: "8px",
                    }}
                  >
                    {t.setting1Desc}
                  </div>{" "}
                  <code
                    style={{
                      background: isDarkMode ? "#1B273E" : "#e2e8f0",
                      color: isDarkMode ? "#38BDF8" : "#0284c7",
                      padding: "4px 10px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 700,
                      border: `1px solid ${theme.border}`,
                    }}
                  >
                    _channel: "mobile_app"
                  </code>
                </div>{" "}
                <div
                  style={{
                    background: theme.segmentedBg,
                    padding: "16px 20px",
                    borderRadius: "10px",
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  {" "}
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: "14px",
                      color: theme.textPrimary,
                      marginBottom: "4px",
                    }}
                  >
                    {t.setting2Title}
                  </div>{" "}
                  <div
                    style={{
                      fontSize: "12px",
                      color: theme.textSecondary,
                      marginBottom: "8px",
                    }}
                  >
                    {t.setting2Desc}
                  </div>{" "}
                  <code
                    style={{
                      background: isDarkMode ? "#1B273E" : "#e2e8f0",
                      color: isDarkMode ? "#38BDF8" : "#0284c7",
                      padding: "4px 10px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 700,
                      border: `1px solid ${theme.border}`,
                    }}
                  >
                    mobile_app_user
                  </code>
                </div>{" "}
                <div
                  style={{
                    background: theme.segmentedBg,
                    padding: "16px 20px",
                    borderRadius: "10px",
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  {" "}
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: "14px",
                      color: theme.textPrimary,
                      marginBottom: "4px",
                    }}
                  >
                    {t.setting3Title}
                  </div>{" "}
                  <div
                    style={{
                      fontSize: "12px",
                      color: isDarkMode ? "#34D399" : "#166534",
                      fontWeight: 700,
                      marginTop: "4px",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    {" "}
                    <span
                      style={{
                        width: "8px",
                        height: "8px",
                        borderRadius: "50%",
                        backgroundColor: isDarkMode ? "#34D399" : "#16a34a",
                        display: "inline-block",
                      }}
                    />
                    {t.setting3Status}
                  </div>
                </div>
                <div
                  style={{
                    background: theme.segmentedBg,
                    padding: "16px 20px",
                    borderRadius: "10px",
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: "14px",
                      color: theme.textPrimary,
                      marginBottom: "4px",
                    }}
                  >
                    {lang === "en"
                      ? "Theme App Extension Onboarding & Deep Links"
                      : "Panduan & Deep Link Theme App Extension"}
                  </div>
                  <div
                    style={{
                      fontSize: "12.5px",
                      color: theme.textSecondary,
                      lineHeight: "1.55",
                      marginBottom: "12px",
                    }}
                  >
                    {lang === "en" ? (
                      <ol style={{ margin: "6px 0 0 18px", padding: 0 }}>
                        <li>Open Shopify Theme Editor and enable <strong>OmniPromo Auto Free Gift</strong> under App Embeds for cart auto-gift &amp; BOGO sync.</li>
                        <li>On your Product template, click <strong>Add block</strong> and select <strong>OmniPromo Discount</strong> to show tiered/combined promo badges.</li>
                        <li>Click <strong>Save</strong> in the Theme Editor. No manual Liquid theme file editing required.</li>
                      </ol>
                    ) : (
                      <ol style={{ margin: "6px 0 0 18px", padding: 0 }}>
                        <li>Buka Shopify Theme Editor lalu aktifkan App Embed <strong>OmniPromo Auto Free Gift</strong> untuk sinkronisasi otomatis Free Gift / BOGO di keranjang.</li>
                        <li>Pada template halaman Produk, klik <strong>Add block</strong> → pilih <strong>OmniPromo Discount</strong> untuk menampilkan badge &amp; widget diskon.</li>
                        <li>Klik <strong>Save</strong> di Theme Editor. Tidak perlu edit kode tema Liquid secara manual.</li>
                      </ol>
                    )}
                  </div>
                  {(() => {
                    const cleanShopDomain = String(shopInfo?.myshopifyDomain || "")
                      .replace(/^https?:\/\//, "")
                      .replace(/\/$/, "");
                    const appEmbedDeepLink = cleanShopDomain
                      ? `https://${cleanShopDomain}/admin/themes/current/editor?context=apps`
                      : null;
                    const productBlockDeepLink = cleanShopDomain
                      ? `https://${cleanShopDomain}/admin/themes/current/editor?template=product`
                      : null;
                    return (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                        {appEmbedDeepLink && (
                          <a
                            href={appEmbedDeepLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px",
                              padding: "8px 14px",
                              borderRadius: "8px",
                              background: "#008060",
                              color: "#ffffff",
                              fontSize: "12.5px",
                              fontWeight: 600,
                              textDecoration: "none",
                            }}
                          >
                            {lang === "en" ? "Enable App Embed in Theme Editor ↗" : "Aktifkan App Embed di Theme Editor ↗"}
                          </a>
                        )}
                        {productBlockDeepLink && (
                          <a
                            href={productBlockDeepLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px",
                              padding: "8px 14px",
                              borderRadius: "8px",
                              background: isDarkMode ? "#1E293B" : "#ffffff",
                              color: theme.textPrimary,
                              border: `1px solid ${theme.border}`,
                              fontSize: "12.5px",
                              fontWeight: 600,
                              textDecoration: "none",
                            }}
                          >
                            {lang === "en" ? "Add Product App Block in Theme Editor ↗" : "Tambah App Block Produk di Theme Editor ↗"}
                          </a>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}

        {/* BULK EDIT MODAL */}
          {isBulkModalOpen && (
            <div
              style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: "rgba(15, 23, 42, 0.65)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 9999,
                padding: "20px",
                backdropFilter: "blur(2px)",
              }}
            >
              {" "}
              <div
                style={{
                  background: "#ffffff",
                  borderRadius: "16px",
                  width: "100%",
                  maxWidth: "580px",
                  boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
                  overflow: "hidden",
                  border: "1px solid #e2e8f0",
                }}
              >
                {" "}
                <div
                  style={{
                    padding: "18px 24px",
                    borderBottom: "1px solid #e2e8f0",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  {" "}
                  <h3
                    style={{
                      margin: 0,
                      fontSize: "16px",
                      fontWeight: 700,
                      color: "#0f172a",
                    }}
                  >
                    {t.generateCodesTitle}
                  </h3>{" "}
                  <button
                    type="button"
                    onClick={() => setIsBulkModalOpen(false)}
                    style={{
                      background: "none",
                      border: "none",
                      fontSize: "20px",
                      color: "#94a3b8",
                      cursor: "pointer",
                      padding: 0,
                      lineHeight: 1,
                    }}
                  >
                    ✕
                  </button>
                </div>{" "}
                <div
                  style={{
                    padding: "24px",
                    maxHeight: "80vh",
                    overflowY: "auto",
                  }}
                >
                  {discounts.filter((t2) => !t2.isAutomatic).length === 0 ? (
                    <div
                      style={{
                        background: "#fffbeb",
                        border: "1px solid #fde68a",
                        borderRadius: "10px",
                        padding: "16px",
                        marginBottom: "20px",
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        color: "#92400e",
                        fontSize: "13px",
                      }}
                    >
                      {" "}
                      <span
                        style={{
                          fontSize: "18px",
                        }}
                      >
                        ⚠️
                      </span>{" "}
                      <span>{t.noCodeDiscountsAlert}</span>
                    </div>
                  ) : (
                    <div
                      style={{
                        marginBottom: "16px",
                      }}
                    >
                      {" "}
                      <label
                        style={{
                          display: "block",
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "#334155",
                          marginBottom: "6px",
                        }}
                      >
                        {lang === "en" ? "Discount" : "Diskon Target"}
                      </label>{" "}
                      <select
                        value={bulkDiscountId}
                        onChange={(t2) => setBulkDiscountId(t2.target.value)}
                        style={{
                          width: "100%",
                          height: "40px",
                          padding: "0 12px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          backgroundColor: "#ffffff",
                          color: "#0f172a",
                        }}
                      >
                        {" "}
                        <option value="">{t.selectActiveCode}</option>
                        {discounts
                          .filter((t2) => !t2.isAutomatic)
                          .map((t2) => (
                            <option key={t2.id} value={t2.id}>
                              {cleanPromoTitle(t2.cleanTitle || t2.title)}
                              {" ("}
                              {t2.code}
                              {") - "}
                              {t2.value}
                              {t2.status === "ACTIVE" ? "" : ` [${t2.status}]`}
                            </option>
                          ))}
                      </select>
                    </div>
                  )}{" "}
                  <div
                    style={{
                      marginBottom: "16px",
                    }}
                  >
                    {" "}
                    <label
                      style={{
                        display: "block",
                        fontSize: "12px",
                        fontWeight: 600,
                        color: "#334155",
                        marginBottom: "6px",
                      }}
                    >
                      {t.codeTypeLabel}
                    </label>{" "}
                    <select
                      value={bulkCodeType}
                      onChange={(t2) => setBulkCodeType(t2.target.value)}
                      style={{
                        width: "100%",
                        height: "40px",
                        padding: "0 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        backgroundColor: "#ffffff",
                        color: "#0f172a",
                      }}
                    >
                      {" "}
                      <option value="random">{t.randomCodesOption}</option>
                    </select>
                  </div>{" "}
                  <div
                    style={{
                      marginBottom: "16px",
                    }}
                  >
                    {" "}
                    <label
                      style={{
                        display: "block",
                        fontSize: "12px",
                        fontWeight: 600,
                        color: "#334155",
                        marginBottom: "4px",
                      }}
                    >
                      {t.numberOfCodesLabel}
                    </label>{" "}
                    <input
                      type="number"
                      min="1"
                      max="10000"
                      value={bulkCodeCount}
                      onChange={(t2) => setBulkCodeCount(t2.target.value)}
                      placeholder="e.g. 100"
                      style={{
                        width: "100%",
                        height: "40px",
                        padding: "0 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        boxSizing: "border-box",
                      }}
                    />{" "}
                    <div
                      style={{
                        fontSize: "11px",
                        color: "#64748b",
                        marginTop: "4px",
                      }}
                    >
                      {t.maxCodesHint}
                    </div>
                  </div>{" "}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "16px",
                      marginBottom: "16px",
                    }}
                  >
                    {" "}
                    <div>
                      {" "}
                      <label
                        style={{
                          display: "block",
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "#334155",
                          marginBottom: "4px",
                        }}
                      >
                        {t.prefixLabel}
                      </label>{" "}
                      <input
                        type="text"
                        placeholder="e.g. SUMMER-"
                        value={bulkPrefix}
                        onChange={(t2) => setBulkPrefix(t2.target.value)}
                        style={{
                          width: "100%",
                          height: "40px",
                          padding: "0 12px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          boxSizing: "border-box",
                        }}
                      />
                    </div>{" "}
                    <div>
                      {" "}
                      <label
                        style={{
                          display: "block",
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "#334155",
                          marginBottom: "4px",
                        }}
                      >
                        {t.suffixLabel}
                      </label>{" "}
                      <input
                        type="text"
                        placeholder="e.g. -2026"
                        value={bulkSuffix}
                        onChange={(t2) => setBulkSuffix(t2.target.value)}
                        style={{
                          width: "100%",
                          height: "40px",
                          padding: "0 12px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          boxSizing: "border-box",
                        }}
                      />
                    </div>
                  </div>{" "}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "16px",
                      marginBottom: "16px",
                    }}
                  >
                    {" "}
                    <div>
                      {" "}
                      <label
                        style={{
                          display: "block",
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "#334155",
                          marginBottom: "4px",
                        }}
                      >
                        {t.codeLengthLabel}
                      </label>{" "}
                      <select
                        value={bulkCodeLength}
                        onChange={(t2) => setBulkCodeLength(t2.target.value)}
                        style={{
                          width: "100%",
                          height: "40px",
                          padding: "0 12px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          backgroundColor: "#ffffff",
                        }}
                      >
                        {" "}
                        <option value="6">6</option> <option value="8">8</option> <option value="10">10</option>{" "}
                        <option value="12">12</option>
                      </select>
                    </div>{" "}
                    <div>
                      {" "}
                      <label
                        style={{
                          display: "block",
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "#334155",
                          marginBottom: "4px",
                        }}
                      >
                        {lang === "en" ? "Character set" : "Karakter"}
                      </label>{" "}
                      <select
                        value={bulkCharset}
                        onChange={(t2) => setBulkCharset(t2.target.value)}
                        style={{
                          width: "100%",
                          height: "40px",
                          padding: "0 12px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          backgroundColor: "#ffffff",
                        }}
                      >
                        {" "}
                        <option value="Alphanumeric (A-Z, 0-9)">Alphanumeric (A-Z, 0-9)</option>{" "}
                        <option value="Alphabetical (A-Z)">Alphabetical (A-Z)</option>{" "}
                        <option value="Numeric (0-9)">Numeric (0-9)</option>
                      </select>
                    </div>
                  </div>{" "}
                  <div
                    style={{
                      marginBottom: "16px",
                    }}
                  >
                    {" "}
                    <label
                      style={{
                        display: "block",
                        fontSize: "12px",
                        fontWeight: 600,
                        color: "#334155",
                        marginBottom: "4px",
                      }}
                    >
                      {t.notificationEmailLabel}
                    </label>{" "}
                    <input
                      type="email"
                      placeholder="e.g. support@yourstore.com"
                      value={bulkEmail}
                      onChange={(t2) => setBulkEmail(t2.target.value)}
                      style={{
                        width: "100%",
                        height: "40px",
                        padding: "0 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                  {generatedCodesResult && (
                    <div
                      style={{
                        background: "#f0fdf4",
                        border: "1px solid #bbf7d0",
                        borderRadius: "10px",
                        padding: "14px",
                        marginTop: "12px",
                      }}
                    >
                      {" "}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "8px",
                        }}
                      >
                        {" "}
                        <span
                          style={{
                            fontSize: "12px",
                            fontWeight: 700,
                            color: "#166534",
                          }}
                        >
                          {"🎉 "}
                          {generatedCodesResult.length}
                          {lang === "en" ? " unique codes saved to Shopify:" : " kode unik tersimpan di Shopify:"}
                        </span>{" "}
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            type="button"
                            onClick={() => {
                              const csv = ["Code\n", ...generatedCodesResult.map((c) => `${c}\n`)].join("");
                              const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement("a");
                              a.href = url;
                              a.download = `discount-codes-${Date.now()}.csv`;
                              a.click();
                              URL.revokeObjectURL(url);
                            }}
                            style={{
                              background: "#ffffff",
                              color: "#0f172a",
                              border: "1px solid #cbd5e1",
                              padding: "4px 10px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            CSV
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              (navigator.clipboard.writeText(generatedCodesResult.join("\n")),
                                shopify.toast.show(lang === "en" ? "All codes copied to clipboard!" : "Semua kode disalin ke clipboard!"));
                            }}
                            style={{
                              background: "#0f172a",
                              color: "#ffffff",
                              border: "none",
                              padding: "4px 10px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            Copy All
                          </button>
                        </div>
                      </div>{" "}
                      <div
                        style={{
                          maxHeight: "120px",
                          overflowY: "auto",
                          fontFamily: "monospace",
                          fontSize: "12px",
                          color: "#15803d",
                          background: "#ffffff",
                          padding: "10px",
                          borderRadius: "6px",
                          border: "1px solid #dcfce7",
                        }}
                      >
                        {generatedCodesResult.slice(0, 10).map((t2, r) => (
                          <div key={`${t2}-${r}`}>{t2}</div>
                        ))}
                        {generatedCodesResult.length > 10 && (
                          <div
                            style={{
                              color: "#64748b",
                              marginTop: "4px",
                            }}
                          >
                            {"...dan "}
                            {generatedCodesResult.length - 10}
                            {" kode lainnya."}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>{" "}
                <div
                  style={{
                    padding: "16px 24px",
                    background: "#f8fafc",
                    borderTop: "1px solid #e2e8f0",
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "10px",
                  }}
                >
                  {" "}
                  <button
                    type="button"
                    onClick={() => setIsBulkModalOpen(false)}
                    style={{
                      background: "#ffffff",
                      border: "1px solid #cbd5e1",
                      color: "#475569",
                      padding: "8px 18px",
                      borderRadius: "8px",
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {t.btnCancel}
                  </button>{" "}
                  <button
                    type="button"
                    disabled={fetcher.state !== "idle"}
                    onClick={() => {
                      if (!bulkDiscountId) {
                        shopify.toast.show(
                          lang === "en"
                            ? "Please select a Discount code first!"
                            : "Pilih dulu Discount code pada kolom Discount!",
                          { isError: true }
                        );
                        return;
                      }
                      fetcher.submit(
                        {
                          actionType: "GENERATE_BULK_CODES",
                          discountId: bulkDiscountId,
                          count: bulkCodeCount,
                          prefix: bulkPrefix,
                          suffix: bulkSuffix,
                          length: bulkCodeLength,
                          charset: bulkCharset,
                          discountTitle: "Voucher Campaign",
                        },
                        {
                          method: "POST",
                        },
                      );
                    }}
                    style={{
                      background: fetcher.state !== "idle" ? "#475569" : "#0f172a",
                      border: "none",
                      color: "#ffffff",
                      padding: "8px 20px",
                      borderRadius: "8px",
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: fetcher.state !== "idle" ? "not-allowed" : "pointer",
                    }}
                  >
                    {fetcher.state !== "idle" ? (lang === "en" ? "Generating..." : "Memproses...") : t.btnGenerate}
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* VIEWING TARGET PRODUCTS MODAL */}
          {viewingProductsDiscount && (
            <div
              style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: "rgba(15, 23, 42, 0.65)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 9999,
                padding: "20px",
                backdropFilter: "blur(2px)",
              }}
              onClick={() => setViewingProductsDiscount(null)}
            >
              {" "}
              <div
                style={{
                  background: "#ffffff",
                  borderRadius: "16px",
                  width: "100%",
                  maxWidth: "540px",
                  maxHeight: "85vh",
                  display: "flex",
                  flexDirection: "column",
                  boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
                  overflow: "hidden",
                  border: "1px solid #e2e8f0",
                }}
                onClick={(t2) => t2.stopPropagation()}
              >
                {" "}
                <div
                  style={{
                    padding: "18px 24px",
                    borderBottom: "1px solid #e2e8f0",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    background: "#f8fafc",
                  }}
                >
                  {" "}
                  <div>
                    {" "}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      {" "}
                      <span
                        style={{
                          fontSize: "18px",
                        }}
                      >
                        🧳
                      </span>{" "}
                      <h3
                        style={{
                          margin: 0,
                          fontSize: "16px",
                          fontWeight: 700,
                          color: "#0f172a",
                        }}
                      >
                        {lang === "en" ? "Specific Products for Promo" : "Produk Spesifik Promo"}
                      </h3>{" "}
                      <span
                        style={{
                          background: "#e0e7ff",
                          color: "#3730a3",
                          padding: "2px 8px",
                          borderRadius: "12px",
                          fontSize: "11px",
                          fontWeight: 700,
                        }}
                      >
                        {viewingProductsDiscount.targetProducts.length} {lang === "en" ? "Products" : "Produk"}
                      </span>
                    </div>{" "}
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#64748b",
                        marginTop: "3px",
                      }}
                    >
                      {"Promo:  "}
                      <b
                        style={{
                          color: "#0f172a",
                        }}
                      >
                        {cleanPromoTitle(viewingProductsDiscount.cleanTitle || viewingProductsDiscount.title)}
                      </b>
                    </div>
                  </div>{" "}
                  <button
                    type="button"
                    onClick={() => setViewingProductsDiscount(null)}
                    style={{
                      background: "none",
                      border: "none",
                      fontSize: "20px",
                      color: "#94a3b8",
                      cursor: "pointer",
                      padding: 0,
                      lineHeight: 1,
                    }}
                  >
                    ✕
                  </button>
                </div>{" "}
                <div
                  style={{
                    padding: "20px 24px",
                    maxHeight: "60vh",
                    overflowY: "auto",
                    flex: 1,
                  }}
                >
                  {" "}
                  <div
                    style={{
                      display: "flex",
                      gap: "8px",
                      flexWrap: "wrap",
                      marginBottom: "12px",
                      alignItems: "center",
                    }}
                  >
                    {" "}
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        color: "#166534",
                        background: "#dcfce7",
                        border: "1px solid #bbf7d0",
                        padding: "3px 9px",
                        borderRadius: "8px",
                      }}
                    >
                      {"💰 "}
                      {lang === "en" ? "Discount:" : "Diskon:"} {viewingProductsDiscount.value}
                    </span>{" "}
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        color: "#1e40af",
                        background: "#dbeafe",
                        border: "1px solid #bfdbfe",
                        padding: "3px 9px",
                        borderRadius: "8px",
                      }}
                    >
                      {viewingProductsDiscount.isAutomatic
                        ? lang === "en"
                          ? "⚡ Automatic in Cart"
                          : "⚡ Otomatis di Keranjang"
                        : `🏷️ ${viewingProductsDiscount.code}`}
                    </span>{" "}
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        color: "#9a3412",
                        background: "#ffedd5",
                        border: "1px solid #fed7aa",
                        padding: "3px 9px",
                        borderRadius: "8px",
                      }}
                    >
                      {"📦 "}
                      {viewingProductsDiscount.minReqText ||
                        (viewingProductsDiscount.promoType === "Tiered Discount"
                          ? lang === "en"
                            ? "Min. 2 items (Tiered)"
                            : "Beli min. 2 item (Tiered)"
                          : lang === "en"
                            ? "Cart Qualifying Order"
                            : "Syarat Pesanan")}
                    </span>
                  </div>{" "}
                  <div
                    style={{
                      background: "#f0fdf4",
                      border: "1px solid #bbf7d0",
                      borderRadius: "10px",
                      padding: "11px 14px",
                      marginBottom: "16px",
                      display: "flex",
                      gap: "10px",
                      alignItems: "flex-start",
                    }}
                  >
                    {" "}
                    <span
                      style={{
                        fontSize: "16px",
                        flexShrink: 0,
                        marginTop: "1px",
                      }}
                    >
                      💡
                    </span>{" "}
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#166534",
                        lineHeight: "1.45",
                      }}
                    >
                      {" "}
                      <strong
                        style={{
                          display: "block",
                          marginBottom: "2px",
                        }}
                      >
                        {lang === "en"
                          ? "Why is the discount not applied on the single product page?"
                          : "Kenapa diskon belum langsung aktif di halaman produk?"}
                      </strong>
                      {(() => {
                        const buyIds = viewingProductsDiscount.bxgyData?.buyProductIds || [];
                        const firstBuy = buyIds.length > 0 ? getProductDetails({ id: buyIds[0] }) : null;
                        if (viewingProductsDiscount.isBxgy) {
                          return lang === "en" ? (
                            <>
                              {"In Shopify, "}
                              <strong>{viewingProductsDiscount.promoType || "Free gift / BXGY"}</strong>
                              {" activates automatically at "}
                              <strong>Cart & Checkout</strong>
                              {firstBuy?.title
                                ? ` once the qualifying product (${firstBuy.title}) and reward item are both in the cart.`
                                : " once the qualifying product and reward item are both in the cart."}
                              {" Single product pages (PDP) always display normal retail price."}
                              <br />
                              {"👉 Click "}
                              <strong>"Test in Cart ↗"</strong>
                              {" below to add the required bundle automatically and see "}
                              {viewingProductsDiscount.value}
                              {" applied live!"}
                            </>
                          ) : (
                            <>
                              {"Di Shopify, promo "}
                              <strong>{viewingProductsDiscount.promoType || "Free gift / BXGY"}</strong>
                              {" aktif otomatis di "}
                              <strong>Keranjang (Cart) & Checkout</strong>
                              {firstBuy?.title
                                ? ` saat produk syarat (${firstBuy.title}) dan produk hadiah sama-sama masuk keranjang.`
                                : " saat produk syarat dan produk hadiah sama-sama masuk keranjang."}
                              {" Halaman produk (PDP) selalu menampilkan harga normal."}
                              <br />
                              {"👉 Klik "}
                              <strong>"Test di Keranjang ↗"</strong>
                              {" di bawah untuk otomatis memasukkan paket syarat + hadiah agar diskon "}
                              {viewingProductsDiscount.value}
                              {" langsung aktif!"}
                            </>
                          );
                        }
                        return lang === "en" ? (
                          <>
                            {"In Shopify,  "}
                            <strong>
                              {viewingProductsDiscount.promoType || "Tiered"}
                              {" discounts"}
                            </strong>
                            {" calculate automatically at  "}
                            <strong>Cart & Checkout</strong>
                            {" once the minimum tier quantity ("}
                            {viewingProductsDiscount.minReqText || "min. 2 items"}
                            {") is met. Single product pages (PDP) always display normal retail price. "}
                            <br />
                            {"👉 Click  "}
                            <strong>"Test in Cart ↗"</strong>
                            {" below to automatically add the required quantity and see the "}
                            {viewingProductsDiscount.value}
                            {" discount applied live in the cart!"}
                          </>
                        ) : (
                          <>
                            {"Di arsitektur Shopify,  "}
                            <strong>diskon pesanan/bertingkat (Tiered)</strong>
                            {" dihitung dan aktif di  "}
                            <strong>Keranjang (Cart) & Checkout</strong>
                            {" saat syarat kuantitas terpenuhi ("}
                            {viewingProductsDiscount.minReqText || "beli minimal 2 item"}
                            {"). Halaman produk (PDP) selalu menampilkan harga satuan normal. "}
                            <br />
                            {"👉 Klik tombol  "}
                            <strong>"Test di Keranjang ↗"</strong>
                            {" di bawah untuk otomatis memasukkan kuantitas syarat dan melihat diskon "}
                            {viewingProductsDiscount.value}
                            {" aktif di keranjang toko!"}
                          </>
                        );
                      })()}
                    </div>
                  </div>{" "}
                  {viewingProductsDiscount.isBxgy && (viewingProductsDiscount.bxgyData?.buyProductIds?.length || 0) > 0 && (() => {
                    const allBuyIds = viewingProductsDiscount.bxgyData?.buyProductIds || [];
                    const isAmtBuy = viewingProductsDiscount.bxgyData?.buyType === "amount";
                    const buyAmtNum = parseFloat(viewingProductsDiscount.bxgyData?.buyValue || "0") || 0;
                    const buyProds = allBuyIds.slice(0, 3).map((pid) => getProductDetails({ id: pid }));
                    const amtLabel = isAmtBuy ? `Min. spend Rp ${buyAmtNum.toLocaleString("id-ID")} — ` : "";
                    return (
                      <div style={{ marginBottom: "14px", padding: "10px 12px", borderRadius: "10px", background: "#fffbeb", border: "1px solid #fde68a" }}>
                        <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#92400e", marginBottom: "4px" }}>
                          {lang === "en" ? "Customer must buy (Qualifying X):" : "Syarat wajib dibeli (Produk X):"}
                        </div>
                        <div style={{ fontSize: "12.5px", color: "#78350f", fontWeight: 600 }}>
                          {amtLabel}
                          {allBuyIds.length >= 15
                            ? (lang === "en" ? `All eligible store products (${allBuyIds.length}+ items)` : `Semua produk toko yang berlaku (${allBuyIds.length}+ produk)`)
                            : `${viewingProductsDiscount.bxgyData?.buyType === "quantity" ? `${viewingProductsDiscount.bxgyData?.buyValue || 1}x ` : ""}${buyProds.map((bp) => bp.title).join(" / ")}`}
                        </div>
                      </div>
                    );
                  })()}
                  <div
                    style={{
                      marginBottom: "10px",
                      fontSize: "12px",
                      fontWeight: 600,
                      color: "#475569",
                    }}
                  >
                    {viewingProductsDiscount.isBxgy
                      ? lang === "en"
                        ? "Reward / discounted product (Y) for this offer:"
                        : "Produk hadiah / target diskon (Y) untuk promo ini:"
                      : lang === "en"
                        ? "Qualifying products eligible for this offer:"
                        : "Daftar produk yang memenuhi syarat promo ini:"}
                  </div>
                  {viewingProductsDiscount.targetProducts.length === 0 ? (
                    <div
                      style={{
                        textAlign: "center",
                        padding: "30px",
                        color: "#64748b",
                        fontSize: "13px",
                      }}
                    >
                      {lang === "en" ? "No specific products recorded." : "Tidak ada produk spesifik yang terdata."}
                    </div>
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                      }}
                    >
                      {viewingProductsDiscount.targetProducts.map((t2, r) => {
                        const a = getProductDetails(t2),
                          d = a.variantId || "",
                          u =
                            viewingProductsDiscount.minQty ||
                            (viewingProductsDiscount.promoType === "Tiered Discount" ? 2 : 1),
                          g =
                            !viewingProductsDiscount.isAutomatic &&
                            viewingProductsDiscount.code &&
                            viewingProductsDiscount.code !== "NO_CODE",
                          h = viewingProductsDiscount.code || "";
                        const bxgyBuyIds = viewingProductsDiscount.bxgyData?.buyProductIds || [];
                        const resolvedBuyCandidates = bxgyBuyIds
                          .map((pid) => getProductDetails({ id: pid }))
                          .filter((bp) => bp.variantId && bp.availableForSale !== false);
                        const isAmtBxgy = viewingProductsDiscount.bxgyData?.buyType === "amount";
                        const minAmtTarget = parseFloat(viewingProductsDiscount.bxgyData?.buyValue || "0") || 0;
                        const firstBuyProd =
                          (isAmtBxgy && minAmtTarget > 0
                            ? resolvedBuyCandidates.find((bp) => bp.variantId !== d && parseFloat(bp.price || "0") >= minAmtTarget)
                            : null) ||
                          resolvedBuyCandidates.find((bp) => bp.variantId !== d) ||
                          resolvedBuyCandidates[0] ||
                          null;
                        let buyQtyNum =
                          viewingProductsDiscount.bxgyData?.buyType === "quantity"
                            ? Math.max(1, parseInt(viewingProductsDiscount.bxgyData?.buyValue || "1", 10) || 1)
                            : 1;
                        if (isAmtBxgy && minAmtTarget > 0 && firstBuyProd) {
                          const unitP = parseFloat(firstBuyProd.price || "0") || 0;
                          if (unitP > 0 && unitP < minAmtTarget) {
                            buyQtyNum = Math.min(20, Math.ceil(minAmtTarget / unitP));
                          }
                        }
                        const getQtyNum = Math.max(1, parseInt(viewingProductsDiscount.bxgyData?.getQty || "1", 10) || 1);
                        let cartTargetPath = `/cart/add?id=${d}&quantity=${u}&return_to=/cart`;
                        if (d && viewingProductsDiscount.isBxgy) {
                          if (firstBuyProd?.variantId && firstBuyProd.variantId !== d) {
                            cartTargetPath = `/cart/${firstBuyProd.variantId}:${buyQtyNum},${d}:${getQtyNum}`;
                          } else {
                            cartTargetPath = `/cart/${d}:${buyQtyNum + getQtyNum}`;
                          }
                        }
                        const b = d
                          ? g
                            ? `https://${shopInfo.myshopifyDomain}/discount/${encodeURIComponent(h)}?redirect=${encodeURIComponent(cartTargetPath)}`
                            : `https://${shopInfo.myshopifyDomain}${cartTargetPath}`
                          : `https://${shopInfo.myshopifyDomain}/products/${a.handle}`;
                        const I = g
                          ? `https://${shopInfo.myshopifyDomain}/discount/${encodeURIComponent(h)}?redirect=/products/${a.handle}`
                          : `https://${shopInfo.myshopifyDomain}/products/${a.handle}`;
                        return (
                          <div
                            key={t2?.id || a.handle || r}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              padding: "12px 14px",
                              border: "1px solid #e2e8f0",
                              borderRadius: "10px",
                              background: "#ffffff",
                              gap: "12px",
                              flexWrap: "wrap",
                            }}
                          >
                            {" "}
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "12px",
                                minWidth: 0,
                                flex: 1,
                              }}
                            >
                              {" "}
                              <div
                                style={{
                                  width: "46px",
                                  height: "46px",
                                  borderRadius: "8px",
                                  background: "#f1f5f9",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  overflow: "hidden",
                                  border: "1px solid #e2e8f0",
                                  flexShrink: 0,
                                }}
                              >
                                {a.imageUrl ? (
                                  <img
                                    src={a.imageUrl}
                                    alt={a.title}
                                    style={{
                                      width: "100%",
                                      height: "100%",
                                      objectFit: "cover",
                                    }}
                                  />
                                ) : (
                                  <span
                                    style={{
                                      fontSize: "22px",
                                    }}
                                  >
                                    🧳
                                  </span>
                                )}
                              </div>{" "}
                              <div
                                style={{
                                  minWidth: 0,
                                  flex: 1,
                                }}
                              >
                                {" "}
                                <div
                                  style={{
                                    fontSize: "13px",
                                    fontWeight: 600,
                                    color: "#0f172a",
                                    whiteSpace: "nowrap",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                  }}
                                  title={a.title}
                                >
                                  {a.title}
                                </div>
                                {a.price && (
                                  <div
                                    style={{
                                      fontSize: "12px",
                                      color: "#16a34a",
                                      fontWeight: 700,
                                      marginTop: "2px",
                                    }}
                                  >
                                    {"Rp "}
                                    {parseFloat(a.price).toLocaleString("id-ID")}
                                  </div>
                                )}
                              </div>
                            </div>
                            {a.handle && shopInfo.myshopifyDomain && (
                              <div
                                style={{
                                  display: "inline-flex",
                                  gap: "8px",
                                  alignItems: "center",
                                  flexShrink: 0,
                                }}
                              >
                                {d && (
                                  <a
                                    href={b}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title={
                                      lang === "en"
                                        ? `Directly add ${u} items to cart to activate the discount`
                                        : `Langsung masukkan ${u} produk ke keranjang untuk mengaktifkan diskon`
                                    }
                                    style={{
                                      textDecoration: "none",
                                      fontSize: "11px",
                                      fontWeight: 700,
                                      color: "#ffffff",
                                      background: "linear-gradient(135deg, #059669 0%, #10b981 100%)",
                                      border: "none",
                                      padding: "6px 12px",
                                      borderRadius: "6px",
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "5px",
                                      boxShadow: "0 1px 3px rgba(16, 185, 129, 0.3)",
                                      cursor: "pointer",
                                      transition: "all 0.15s ease",
                                    }}
                                  >
                                    {" "}
                                    <span>🛒</span> <span>{lang === "en" ? "Test in Cart ↗" : "Test di Keranjang ↗"}</span>
                                  </a>
                                )}{" "}
                                <a
                                  href={I}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={lang === "en" ? "Open product details page" : "Buka halaman detail produk"}
                                  style={{
                                    textDecoration: "none",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                    color: "#4f46e5",
                                    background: "#eef2ff",
                                    border: "1px solid #c7d2fe",
                                    padding: "6px 10px",
                                    borderRadius: "6px",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    cursor: "pointer",
                                    transition: "all 0.15s ease",
                                  }}
                                >
                                  {" "}
                                  <span>👁️</span> <span>{lang === "en" ? "Product ↗" : "Produk ↗"}</span>
                                </a>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>{" "}
                <div
                  style={{
                    padding: "14px 24px",
                    background: "#f8fafc",
                    borderTop: "1px solid #e2e8f0",
                    display: "flex",
                    justifyContent: "flex-end",
                  }}
                >
                  {" "}
                  <button
                    type="button"
                    onClick={() => setViewingProductsDiscount(null)}
                    style={{
                      background: "#0f172a",
                      border: "none",
                      color: "#ffffff",
                      padding: "8px 20px",
                      borderRadius: "8px",
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {lang === "en" ? "Close" : "Tutup"}
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* DELETE CONFIRMATION MODAL */}
          {deleteConfirmDiscount && (
            <div
              style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: "rgba(15, 23, 42, 0.65)",
                backdropFilter: "blur(6px)",
                zIndex: 9999,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "20px",
                boxSizing: "border-box",
              }}
              onClick={() => setDeleteConfirmDiscount(null)}
            >
              {" "}
              <div
                style={{
                  background: theme.cardBg,
                  border: `1px solid ${theme.border}`,
                  borderRadius: "16px",
                  maxWidth: "460px",
                  width: "100%",
                  boxShadow: isDarkMode
                    ? "0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 24px rgba(239, 68, 68, 0.15)"
                    : "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
                  padding: "24px",
                  boxSizing: "border-box",
                  transition: "all 0.2s ease",
                }}
                onClick={(t2) => t2.stopPropagation()}
              >
                {" "}
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "14px",
                    marginBottom: "16px",
                  }}
                >
                  {" "}
                  <div
                    style={{
                      width: "44px",
                      height: "44px",
                      borderRadius: "12px",
                      background: isDarkMode ? "rgba(239, 68, 68, 0.15)" : "#FEE2E2",
                      border: `1px solid ${isDarkMode ? "rgba(239, 68, 68, 0.3)" : "#FECACA"}`,
                      color: isDarkMode ? "#F87171" : "#DC2626",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "20px",
                      flexShrink: 0,
                    }}
                  >
                    🗑️
                  </div>{" "}
                  <div
                    style={{
                      flex: 1,
                    }}
                  >
                    {" "}
                    <h3
                      style={{
                        margin: 0,
                        fontSize: "17px",
                        fontWeight: 700,
                        color: theme.textPrimary,
                        letterSpacing: "-0.01em",
                      }}
                    >
                      {t.deleteTitle}
                    </h3>{" "}
                    <p
                      style={{
                        margin: "4px 0 0 0",
                        fontSize: "13px",
                        color: theme.textSecondary,
                        lineHeight: "1.4",
                      }}
                    >
                      {t.deleteDesc}
                    </p>
                  </div>
                </div>{" "}
                <div
                  style={{
                    background: isDarkMode ? "#0C1220" : "#F8FAFC",
                    border: `1px solid ${theme.border}`,
                    borderRadius: "10px",
                    padding: "12px 14px",
                    marginBottom: "20px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                  }}
                >
                  {" "}
                  <div
                    style={{
                      minWidth: 0,
                      flex: 1,
                    }}
                  >
                    {" "}
                    <div
                      style={{
                        fontSize: "13px",
                        fontWeight: 600,
                        color: theme.textPrimary,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {cleanPromoTitle(
                        deleteConfirmDiscount.cleanTitle ||
                          deleteConfirmDiscount.title ||
                          deleteConfirmDiscount.code ||
                          (lang === "en" ? "Discount Promotion" : "Promosi Diskon"),
                      )}
                    </div>{" "}
                    <div
                      style={{
                        fontSize: "11px",
                        color: theme.textSecondary,
                        marginTop: "2px",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      {" "}
                      <span>
                        {deleteConfirmDiscount.isAutomatic
                          ? t.statusAutomatic
                          : `${lang === "en" ? "Code" : "Kode"}: ${deleteConfirmDiscount.code || "-"}`}
                      </span>{" "}
                      <span>•</span>{" "}
                      <span>
                        {deleteConfirmDiscount.channel === "mobile"
                          ? `📱 ${t.channelMobile}`
                          : deleteConfirmDiscount.channel === "web"
                            ? `🌐 ${t.channelWeb}`
                            : `🌐 ${t.channelAll}`}
                      </span>
                    </div>
                  </div>{" "}
                  <span
                    style={{
                      background:
                        deleteConfirmDiscount.status === "TEST_MODE"
                          ? isDarkMode
                            ? "rgba(245, 158, 11, 0.15)"
                            : "#FEF3C7"
                          : deleteConfirmDiscount.status === "ACTIVE"
                            ? isDarkMode
                              ? "rgba(16, 185, 129, 0.15)"
                              : "#E3F1DF"
                            : isDarkMode
                              ? "#1E293B"
                              : "#F1F2F3",
                      color:
                        deleteConfirmDiscount.status === "TEST_MODE"
                          ? isDarkMode
                            ? "#FBBF24"
                            : "#D97706"
                          : deleteConfirmDiscount.status === "ACTIVE"
                            ? isDarkMode
                              ? "#34D399"
                              : "#008060"
                            : isDarkMode
                              ? "#94A3B8"
                              : "#5C5F62",
                      border:
                        deleteConfirmDiscount.status === "TEST_MODE"
                          ? isDarkMode
                            ? "1px solid rgba(245, 158, 11, 0.3)"
                            : "1px solid #FDE68A"
                          : deleteConfirmDiscount.status === "ACTIVE"
                            ? isDarkMode
                              ? "1px solid rgba(16, 185, 129, 0.3)"
                              : "1px solid #AEE9D1"
                            : `1px solid ${theme.border}`,
                      fontSize: "10px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "10px",
                      flexShrink: 0,
                    }}
                  >
                    {deleteConfirmDiscount.status === "TEST_MODE"
                      ? `🔒 ${t.statusTestMode || "Test mode"}`
                      : deleteConfirmDiscount.status === "ACTIVE"
                        ? `● ${t.statusActive}`
                        : `○ ${t.statusDraft}`}
                  </span>
                </div>{" "}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "10px",
                  }}
                >
                  {" "}
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmDiscount(null)}
                    style={{
                      background: theme.cardBg,
                      border: `1px solid ${theme.border}`,
                      color: theme.textPrimary,
                      padding: "9px 18px",
                      borderRadius: "8px",
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                    onMouseEnter={(t2) => (t2.currentTarget.style.background = isDarkMode ? "#1B273E" : "#F1F2F4")}
                    onMouseLeave={(t2) => (t2.currentTarget.style.background = theme.cardBg)}
                  >
                    {t.btnCancel}
                  </button>{" "}
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    disabled={isLoading}
                    style={{
                      background: "#DC2626",
                      border: "none",
                      color: "#FFFFFF",
                      padding: "9px 20px",
                      borderRadius: "8px",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: isLoading ? "not-allowed" : "pointer",
                      boxShadow: "0 2px 8px rgba(220, 38, 38, 0.35)",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      transition: "all 0.15s ease",
                      opacity: isLoading ? 0.7 : 1,
                    }}
                    onMouseEnter={(t2) => !isLoading && (t2.currentTarget.style.background = "#B91C1C")}
                    onMouseLeave={(t2) => !isLoading && (t2.currentTarget.style.background = "#DC2626")}
                  >
                    {isLoading ? (lang === "en" ? "Deleting..." : "Menghapus...") : t.btnConfirmDelete}
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* DISCARD CONFIRMATION MODAL */}
          {isDiscardModalOpen && (
            <div
              style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: "rgba(15, 23, 42, 0.6)",
                backdropFilter: "blur(4px)",
                zIndex: 999999,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "20px",
                animation: "fadeIn 0.15s ease",
              }}
              onClick={(t2) => {
                t2.target === t2.currentTarget && setIsDiscardModalOpen(false);
              }}
            >
              {" "}
              <div
                style={{
                  background: "#ffffff",
                  borderRadius: "16px",
                  width: "100%",
                  maxWidth: "520px",
                  boxShadow: "0 20px 45px rgba(0, 0, 0, 0.22), 0 4px 12px rgba(0, 0, 0, 0.08)",
                  overflow: "hidden",
                  border: "1px solid #e2e8f0",
                  animation: "scaleIn 0.18s cubic-bezier(0.16, 1, 0.3, 1)",
                }}
              >
                {" "}
                <div
                  style={{
                    padding: "20px 24px 14px 24px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  {" "}
                  <h3
                    style={{
                      margin: 0,
                      fontSize: "17px",
                      fontWeight: 700,
                      color: "#0f172a",
                      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
                      letterSpacing: "-0.01em",
                    }}
                  >
                    {lang === "en" ? "Discard all unsaved changes" : "Buang semua perubahan yang belum disimpan"}
                  </h3>{" "}
                  <button
                    type="button"
                    onClick={() => setIsDiscardModalOpen(false)}
                    style={{
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      padding: "4px 8px",
                      borderRadius: "6px",
                      color: "#64748b",
                      fontSize: "16px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transition: "all 0.15s ease",
                    }}
                    onMouseEnter={(t2) => {
                      ((t2.currentTarget.style.background = "#f1f5f9"), (t2.currentTarget.style.color = "#0f172a"));
                    }}
                    onMouseLeave={(t2) => {
                      ((t2.currentTarget.style.background = "transparent"), (t2.currentTarget.style.color = "#64748b"));
                    }}
                  >
                    ✕
                  </button>
                </div>{" "}
                <div
                  style={{
                    padding: "0 24px 24px 24px",
                  }}
                >
                  {" "}
                  <p
                    style={{
                      margin: 0,
                      fontSize: "14px",
                      lineHeight: "1.5",
                      color: "#475569",
                    }}
                  >
                    {lang === "en"
                      ? "If you discard changes, you'll delete any edits you made since you last saved."
                      : "Jika Anda membuang perubahan, semua editan yang dibuat sejak penyimpanan terakhir akan dihapus."}
                  </p>
                </div>{" "}
                <div
                  style={{
                    padding: "16px 24px 20px 24px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-end",
                    gap: "10px",
                    borderTop: "1px solid #f1f5f9",
                    background: "#fafafa",
                  }}
                >
                  {" "}
                  <button
                    type="button"
                    onClick={() => setIsDiscardModalOpen(false)}
                    style={{
                      padding: "8px 18px",
                      borderRadius: "20px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#0f172a",
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                    onMouseEnter={(t2) => {
                      t2.currentTarget.style.background = "#f8fafc";
                    }}
                    onMouseLeave={(t2) => {
                      t2.currentTarget.style.background = "#ffffff";
                    }}
                  >
                    {lang === "en" ? "Continue editing" : "Lanjutkan mengedit"}
                  </button>{" "}
                  <button
                    type="button"
                    onClick={handleDiscardChanges}
                    style={{
                      padding: "8px 18px",
                      borderRadius: "20px",
                      border: "none",
                      background: "#D82C0D",
                      color: "#ffffff",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: "pointer",
                      boxShadow: "0 1px 3px rgba(216, 44, 13, 0.35)",
                      transition: "all 0.15s ease",
                    }}
                    onMouseEnter={(t2) => {
                      t2.currentTarget.style.background = "#bc2200";
                    }}
                    onMouseLeave={(t2) => {
                      t2.currentTarget.style.background = "#D82C0D";
                    }}
                  >
                    {lang === "en" ? "Discard changes" : "Buang perubahan"}
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* SUCCESS MODAL */}
          {successModalData && successModalData.isOpen && (
            <div
              style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: "rgba(15, 23, 42, 0.65)",
                backdropFilter: "blur(8px)",
                zIndex: 9999999,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "20px",
                animation: "omnipromoFadeIn 0.2s ease-out",
              }}
              onClick={(t2) => {
                t2.target === t2.currentTarget && setSuccessModalData(null);
              }}
            >
              {" "}
              <div
                style={{
                  background: "#ffffff",
                  borderRadius: "20px",
                  width: "100%",
                  maxWidth: "520px",
                  boxShadow: "0 25px 50px -12px rgba(15, 23, 42, 0.35), 0 0 0 1px rgba(0, 0, 0, 0.05)",
                  overflow: "hidden",
                  border: "1px solid rgba(226, 232, 240, 0.8)",
                  animation: "omnipromoSuccessPop 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
                  position: "relative",
                }}
              >
                {" "}
                <div
                  style={{
                    height: "5px",
                    background: "linear-gradient(90deg, #10b981 0%, #009fe3 50%, #059669 100%)",
                    width: "100%",
                  }}
                />{" "}
                <button
                  type="button"
                  onClick={() => setSuccessModalData(null)}
                  style={{
                    position: "absolute",
                    top: "16px",
                    right: "16px",
                    width: "32px",
                    height: "32px",
                    borderRadius: "50%",
                    background: "#f1f5f9",
                    border: "none",
                    color: "#64748b",
                    fontSize: "14px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "all 0.15s ease",
                    zIndex: 2,
                  }}
                  onMouseEnter={(t2) => {
                    ((t2.currentTarget.style.background = "#e2e8f0"), (t2.currentTarget.style.color = "#0f172a"));
                  }}
                  onMouseLeave={(t2) => {
                    ((t2.currentTarget.style.background = "#f1f5f9"), (t2.currentTarget.style.color = "#64748b"));
                  }}
                >
                  ✕
                </button>{" "}
                <div
                  style={{
                    padding: "32px 28px 24px 28px",
                    textAlign: "center",
                  }}
                >
                  {" "}
                  <div
                    style={{
                      width: "68px",
                      height: "68px",
                      borderRadius: "50%",
                      background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                      margin: "0 auto 18px auto",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "0 0 0 8px rgba(16, 185, 129, 0.15), 0 10px 25px -5px rgba(16, 185, 129, 0.4)",
                      animation: "omnipromoBadgePulse 2s infinite ease-in-out",
                    }}
                  >
                    {" "}
                    <svg
                      width="34"
                      height="34"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      {" "}
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>{" "}
                  <h3
                    style={{
                      margin: "0 0 6px 0",
                      fontSize: "21px",
                      fontWeight: 800,
                      color: "#0f172a",
                      letterSpacing: "-0.02em",
                      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
                    }}
                  >
                    {successModalData.isEdit
                      ? lang === "en"
                        ? "Discount Updated Successfully! 🎉"
                        : "Diskon Berhasil Diperbarui! 🎉"
                      : lang === "en"
                        ? "Discount Saved & Active! 🎉"
                        : "Diskon Berhasil Disimpan & Aktif! 🎉"}
                  </h3>{" "}
                  <p
                    style={{
                      margin: "0 0 20px 0",
                      fontSize: "14px",
                      color: "#64748b",
                      lineHeight: "1.5",
                    }}
                  >
                    {lang === "en"
                      ? "Your promotional offer is saved and immediately live on your online storefront."
                      : "Penawaran promosi Anda telah tersimpan di Shopify dan langsung aktif di etalase toko."}
                  </p>{" "}
                  <div
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: "14px",
                      padding: "16px 18px",
                      marginBottom: "24px",
                      textAlign: "left",
                    }}
                  >
                    {" "}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: "10px",
                      }}
                    >
                      {" "}
                      <span
                        style={{
                          fontSize: "12px",
                          fontWeight: 700,
                          color: "#64748b",
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        {lang === "en" ? "Offer Details" : "Detail Promosi"}
                      </span>{" "}
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "#059669",
                          background: "#d1fae5",
                          padding: "3px 9px",
                          borderRadius: "20px",
                        }}
                      >
                        {" "}
                        <span
                          style={{
                            width: "6px",
                            height: "6px",
                            borderRadius: "50%",
                            background: "#10b981",
                            display: "inline-block",
                          }}
                        />
                        {lang === "en" ? "Live on Storefront" : "Aktif di Toko"}
                      </span>
                    </div>{" "}
                    <div
                      style={{
                        fontSize: "15px",
                        fontWeight: 700,
                        color: "#0f172a",
                        marginBottom: "10px",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        wordBreak: "break-word",
                      }}
                    >
                      {" "}
                      <span>🏷️</span>{" "}
                      <span>
                        {successModalData.title || title || (lang === "en" ? "Promotion Offer" : "Penawaran Promosi")}
                      </span>
                    </div>{" "}
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "6px",
                      }}
                    >
                      {successModalData.isAutomatic ? (
                        <span
                          style={{
                            background: "#e0f2fe",
                            color: "#0369a1",
                            fontSize: "12px",
                            fontWeight: 600,
                            padding: "3px 8px",
                            borderRadius: "6px",
                          }}
                        >
                          {"⚡ "}
                          {lang === "en" ? "Automatic Discount" : "Diskon Otomatis"}
                        </span>
                      ) : (
                        <span
                          style={{
                            background: "#fef3c7",
                            color: "#92400e",
                            fontSize: "12px",
                            fontWeight: 600,
                            padding: "3px 8px",
                            borderRadius: "6px",
                          }}
                        >
                          {"🎟️ "}
                          {lang === "en" ? "Code:" : "Kode:"} {successModalData.code || code}
                        </span>
                      )}{" "}
                      <span
                        style={{
                          background: "#f1f5f9",
                          color: "#334155",
                          fontSize: "12px",
                          fontWeight: 600,
                          padding: "3px 8px",
                          borderRadius: "6px",
                        }}
                      >
                        {"🌐 "}
                        {lang === "en" ? "All Channels" : "Semua Saluran"}
                      </span>
                      {successModalData.appliesTo === "all" ? (
                        <span
                          style={{
                            background: "#ede9fe",
                            color: "#6d28d9",
                            fontSize: "12px",
                            fontWeight: 600,
                            padding: "3px 8px",
                            borderRadius: "6px",
                          }}
                        >
                          {"📦 "}
                          {lang === "en" ? "All Store Products" : "Semua Produk Toko"}
                        </span>
                      ) : (
                        <span
                          style={{
                            background: "#ede9fe",
                            color: "#6d28d9",
                            fontSize: "12px",
                            fontWeight: 600,
                            padding: "3px 8px",
                            borderRadius: "6px",
                          }}
                        >
                          {"🎯 "}
                          {successModalData.targetProductsCount ||
                            (selectedProductIds == null ? void 0 : selectedProductIds.length) ||
                            0}{" "}
                          {lang === "en" ? "Products targeted" : "Produk dipilih"}
                        </span>
                      )}
                    </div>
                  </div>{" "}
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    {" "}
                    <a
                      href={successModalData.previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "8px",
                        width: "100%",
                        height: "44px",
                        background: "#009fe3",
                        color: "#ffffff",
                        borderRadius: "10px",
                        fontSize: "14px",
                        fontWeight: 700,
                        textDecoration: "none",
                        boxShadow: "0 4px 12px rgba(0, 159, 227, 0.3)",
                        transition: "all 0.15s ease",
                        boxSizing: "border-box",
                      }}
                      onMouseEnter={(t2) => {
                        ((t2.currentTarget.style.background = "#0087c2"),
                          (t2.currentTarget.style.transform = "translateY(-1px)"));
                      }}
                      onMouseLeave={(t2) => {
                        ((t2.currentTarget.style.background = "#009fe3"),
                          (t2.currentTarget.style.transform = "translateY(0)"));
                      }}
                    >
                      {" "}
                      <span>🛍️</span> <span>{lang === "en" ? "View Live on Storefront" : "Lihat Live di Toko Online"}</span>{" "}
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        {" "}
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />{" "}
                        <polyline points="15 3 21 3 21 9" /> <line x1="10" y1="14" x2="21" y2="3" />
                      </svg>
                    </a>{" "}
                    <button
                      type="button"
                      onClick={() => {
                        (setSuccessModalData(null), (() => setIsOfferDisplayModalOpen(true))());
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "8px",
                        width: "100%",
                        height: "42px",
                        background: "#ffffff",
                        color: "#0f172a",
                        border: "1px solid #cbd5e1",
                        borderRadius: "10px",
                        fontSize: "13.5px",
                        fontWeight: 600,
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                      onMouseEnter={(t2) => {
                        ((t2.currentTarget.style.background = "#f8fafc"), (t2.currentTarget.style.borderColor = "#94a3b8"));
                      }}
                      onMouseLeave={(t2) => {
                        ((t2.currentTarget.style.background = "#ffffff"), (t2.currentTarget.style.borderColor = "#cbd5e1"));
                      }}
                    >
                      {" "}
                      <span>🎨</span>{" "}
                      <span>{lang === "en" ? "Customize Widget Style & Badges" : "Kustomisasi Tampilan Widget & Badge"}</span>
                    </button>{" "}
                    <button
                      type="button"
                      onClick={() => {
                        (setSuccessModalData(null), setActiveTab("promotions"));
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        width: "100%",
                        height: "38px",
                        background: "transparent",
                        color: "#64748b",
                        border: "none",
                        borderRadius: "8px",
                        fontSize: "13px",
                        fontWeight: 600,
                        cursor: "pointer",
                        transition: "color 0.15s ease",
                      }}
                      onMouseEnter={(t2) => {
                        t2.currentTarget.style.color = "#0f172a";
                      }}
                      onMouseLeave={(t2) => {
                        t2.currentTarget.style.color = "#64748b";
                      }}
                    >
                      {" "}
                      <span>📋</span> <span>{lang === "en" ? "Back to All Offers List" : "Kembali ke Daftar Penawaran"}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
    </>
  );
}
