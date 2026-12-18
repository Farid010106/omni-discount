// Helper to strip channel prefix tags like [ 💻 Web Only ], [ 🌐 All Channels ], [ 📱 Mobile App ], (Web Only), etc.
export function stripPromoChannelPrefix(title) {
  if (!title) return "";
  let clean = String(title).trim();
  // Strip all leading bracketed tags: [ 💻 Web Only ], [ 🌐 All Channels ], [ 📱 Mobile App ], [Web Only], (Web Only), etc.
  while (/^\s*(\[[^\]]*\]|\([^)]*\))\s*/.test(clean)) {
    clean = clean.replace(/^\s*(\[[^\]]*\]|\([^)]*\))\s*/, "");
  }
  // Strip residual channel keywords at the start like "Web Only -", "All Channels: ", "Mobile App •"
  clean = clean.replace(/^(web only|web online|mobile app|mobile only|all channels)\s*[-:•|~]?\s*/i, "");
  return clean.trim() || title;
}

export function buildBxgyData(disc, node, isAuto = true) {
  let cfg = null;
  try {
    cfg = node?.bxgyValueMeta?.value ? JSON.parse(node.bxgyValueMeta.value) : null;
  } catch {
    /* ignore malformed JSON */
  }
  const effectAmt = disc?.customerGets?.value?.effect?.amount?.amount;
  const pct = Math.round((disc?.customerGets?.value?.effect?.percentage ?? 1) * 100);
  let getDiscountType = pct >= 100 ? "free" : "percentage";
  let getAmount = "0";
  if (cfg?.type === "selling_price") {
    getDiscountType = "selling_price";
    getAmount = String(cfg.amount || "0");
  } else if (effectAmt) {
    getDiscountType = "amount";
    getAmount = String(parseFloat(effectAmt));
  }
  return {
    buyType: disc?.customerBuys?.value?.amount ? "amount" : "quantity",
    buyValue: String(disc?.customerBuys?.value?.amount || disc?.customerBuys?.value?.quantity || "1"),
    buyProductIds: (disc?.customerBuys?.items?.products?.nodes || []).map((p) => p.id),
    getQty: String(disc?.customerGets?.value?.quantity?.quantity || "1"),
    getDiscountType,
    getPercent: String(pct),
    getAmount,
    getProductIds: (disc?.customerGets?.items?.products?.nodes || []).map((p) => p.id),
    usesPerOrderLimit: isAuto && disc?.usesPerOrderLimit ? String(disc.usesPerOrderLimit) : "",
    autoAddGift: node?.giftAddMeta?.value !== "select",
  };
}

export function formatDiscountDisplayValues(disc, node, isBxgyNode, rawTitle) {
  let valueText = "Diskon";
  let discountType = "percentage";
  let appCfg = null;
  if (!isBxgyNode && disc.__typename === "DiscountAutomaticApp" && node?.channelConfigMeta?.value) {
    try {
      appCfg = JSON.parse(node.channelConfigMeta.value);
    } catch {
      appCfg = null;
    }
  }
  if (isBxgyNode) {
    let parsedBxgyCfg = null;
    try {
      parsedBxgyCfg = node.bxgyValueMeta?.value ? JSON.parse(node.bxgyValueMeta.value) : null;
    } catch {
      /* ignore malformed JSON */
    }
    const bxgyEffectAmt = disc.customerGets?.value?.effect?.amount?.amount;
    if (parsedBxgyCfg?.type === "selling_price") {
      valueText = `Rp ${Number(parsedBxgyCfg.amount || 0).toLocaleString("id-ID")} (Fixed Y)`;
    } else if (bxgyEffectAmt) {
      valueText = `Rp ${parseFloat(bxgyEffectAmt).toLocaleString("id-ID")} OFF (Y)`;
    } else {
      const bxgyPct = Math.round((disc.customerGets?.value?.effect?.percentage ?? 1) * 100);
      valueText = bxgyPct >= 100 ? "FREE GIFT" : `${bxgyPct}% OFF (Y)`;
    }
    discountType = "percentage";
  } else if (appCfg && typeof appCfg === "object") {
    if (String(appCfg.discountType || "").toLowerCase() === "fixed") {
      discountType = "fixed";
      valueText = `Rp ${Number(appCfg.value || 0).toLocaleString("id-ID")} OFF`;
    } else {
      discountType = "percentage";
      valueText = `${Math.round(Number(appCfg.value || 0))}% OFF`;
    }
  } else if (disc.customerGets?.value?.percentage) {
    discountType = "percentage";
    valueText = `${Math.round(disc.customerGets.value.percentage * 100)}% OFF`;
  } else if (disc.customerGets?.value?.amount?.amount) {
    discountType = "fixed";
    const amt = parseFloat(disc.customerGets.value.amount.amount).toLocaleString("id-ID");
    valueText = `Rp ${amt} OFF`;
  }

  let targetProducts = [];
  let isAllItems = true;
  if (appCfg?.appliesTo === "specific" && Array.isArray(appCfg?.productIds) && appCfg.productIds.length > 0) {
    isAllItems = false;
    targetProducts = appCfg.productIds.map((id) => ({
      id,
      title: String(id).split("/").pop() || String(id),
    }));
  } else if (disc.customerGets?.items?.products?.nodes?.length) {
    isAllItems = false;
    targetProducts = disc.customerGets.items.products.nodes.map((p) => ({
      id: p.id,
      title: p.title,
    }));
  }

  let promoType = "Order discount";
  const lowerRaw = (rawTitle || "").toLowerCase();
  if (isBxgyNode) {
    const bxgyPctVal = Math.round((disc.customerGets?.value?.effect?.percentage ?? 1) * 100);
    const hasBxgyAmount = Boolean(disc.customerGets?.value?.effect?.amount?.amount);
    if (lowerRaw.includes("checkout")) promoType = "Free gift on Checkout";
    else if (lowerRaw.includes("bogo") || lowerRaw.includes("buy 1 get 1")) promoType = "BOGO";
    else if (lowerRaw.includes("buy x get y") || lowerRaw.includes("get y") || (!lowerRaw.includes("gift") && (hasBxgyAmount || bxgyPctVal < 100))) promoType = "Buy X Get Y";
    else promoType = "Free gift";
  } else if (lowerRaw.includes("tiered") || lowerRaw.includes("beli banyak") || lowerRaw.includes("quantity break")) {
    promoType = "Tiered Discount";
  } else if (lowerRaw.includes("gift") || lowerRaw.includes("hadiah") || lowerRaw.includes("free gift")) {
    promoType = "Free gift";
  } else if (lowerRaw.includes("combined") || lowerRaw.includes("milestone") || lowerRaw.includes("spend more")) {
    promoType = "Combined discount";
  } else if (lowerRaw.includes("shipping") || lowerRaw.includes("ongkir")) {
    promoType = "Free Shipping";
  } else if (lowerRaw.includes("buy three") || lowerRaw.includes("order") || isAllItems) {
    promoType = "Order discount";
  } else if (!isAllItems) {
    promoType = "Product discount";
  }

  return { valueText, discountType, targetProducts, isAllItems, promoType };
}

/**
 * Comparator for sorting discount items by Name, Discount type, or Last edited date.
 */
export function compareDiscounts(a, b, sortBy = "last_edited", sortOrder = "desc") {
  const dir = sortOrder === "asc" ? 1 : -1;
  if (sortBy === "name") {
    const nameA = (a.cleanTitle || a.title || a.code || "").toLowerCase();
    const nameB = (b.cleanTitle || b.title || b.code || "").toLowerCase();
    const cmp = nameA.localeCompare(nameB);
    if (cmp !== 0) return cmp * dir;
  } else if (sortBy === "type") {
    const typeA = (a.promoType || "").toLowerCase();
    const typeB = (b.promoType || "").toLowerCase();
    const cmp = typeA.localeCompare(typeB);
    if (cmp !== 0) return cmp * dir;
  }

  const parseDate = (item) => {
    if (item.createdAtRaw) return new Date(item.createdAtRaw).getTime();
    if (item.startsAtRaw) return new Date(item.startsAtRaw).getTime();
    for (const raw of [item.createdAt, item.startsAt]) {
      if (raw && raw !== "-") {
        const parts = raw.split("/");
        if (parts.length === 3) return new Date(`${parts[2]}-${parts[1]}-${parts[0]}`).getTime();
      }
    }
    return 0;
  };
  const timeA = parseDate(a);
  const timeB = parseDate(b);
  if (timeA !== timeB) return (timeA - timeB) * dir;
  const idA = parseInt((a.id || "").split("/").pop() || "0", 10);
  const idB = parseInt((b.id || "").split("/").pop() || "0", 10);
  return (idA - idB) * dir;
}

// Internationalization (i18n) dictionary supporting formal English (default) and Indonesian
export const I18N = {
  en: {
    active: "Active",
    subtitle: "Omnichannel Discounts",
    tabPromotions: "Promotions",
    tabCatalog: "Discount Types",
    tabAnalytics: "Analytics",
    tabSimulator: "Simulator",
    tabSettings: "Channel Settings",
    createPromoBtn: "Create promotion",
    lightMode: "Light Mode (Click to switch to Dark Mode)",
    darkMode: "Dark Mode (Click to switch to Light Mode)",
    changeLang: "Change language",

    // Promotions View
    promoTitle: "Promotions",
    promoDesc: "Manage code and automatic discounts synchronized directly with Shopify Admin.",
    bulkCodesBtn: "Bulk discount codes",
    allDiscounts: "All discounts",
    showingDiscounts: (count) => `Showing ${count} discounts across channels`,
    filterAll: "All channels",
    filterMobile: "Mobile App only",
    filterWeb: "Web only",
    searchPlaceholder: "Filter by discount title or promo code...",
    colTitleCode: "Title & Code",
    colChannel: "Channel",
    colType: "Type",
    colAppliesTo: "Applies To",
    colStatus: "Status",
    colCreated: "Created",
    colActions: "Actions",
    statusActive: "Active",
    statusDraft: "Draft",
    statusTestMode: "Test mode",
    statusAutomatic: "Automatic",
    btnDeactivate: "Deactivate",
    btnActivate: "Activate",
    btnDelete: "Delete",
    btnCopy: "Copy",
    btnCopied: "Copied!",
    btnEditOffer: "Edit offer",
    btnDuplicateOffer: "Duplicate offer",
    btnToggleOffer: "Toggle offer status",
    updatePromoBtn: "Update offer",
    allProducts: "All products",
    specificItems: (n) => `${n} Specific ${n === 1 ? "item" : "items"}`,
    channelMobile: "Mobile App",
    channelWeb: "Web Online",
    channelAll: "All Channels",
    noDiscountsMatch: "No discounts match your filter. Click '+ Create promotion' to launch a new discount rule.",
    pageOf: (curr, total) => `Page ${curr} of ${total}`,

    // Analytics View
    analyticsTitle: "Analytics & Channel Performance",
    analyticsDesc: "Real-time performance metrics and cart protection logs powered by Shopify Function WASM.",
    liveData: "Live Data",
    btnRefresh: "Refresh",
    metricMobileTitle: "Exclusive Mobile Orders",
    metricMobileSubtitle: "active mobile-only promotions",
    metricMobileTag: "Mobile Only",
    metricWebTitle: "Global Web & Combined Orders",
    metricWebSubtitle: "registered promotions",
    metricWebTag: "Web & Global",
    metricShieldTitle: "Cart Shield Interceptions",
    metricShieldSubtitle: "Active protection via Shopify Function",
    metricShieldTag: "Cart Shield",
    metricShieldUnit: "Blocked",
    metricRulesTitle: "Store Promotion Status",
    metricRulesSubtitle: "Active promotions running at checkout",
    metricRulesTag: "Live Promo",
    tableUsageTitle: "Discount Usage Breakdown",
    tableUsageSubtitle: "Real usage count synced from Shopify Orders (discountApplications) and Admin API asyncUsageCount.",
    tableLogsTitle: "Cart Validation Enforcement Logs",
    tableLogsSubtitle: "Real-time history of promo voucher attempts intercepted by checkout engine (Cart Validation Function).",
    btnOpenSimulator: "Open Simulator",
    colPromoCode: "Promotion & Code",
    colTypeAttr: "Type",
    colTargetChannel: "Target Channel",
    colStatusAttr: "Status",
    colRealUsage: "Real Usage",
    colProtection: "Channel Protection",
    statusProtected: "Protected",
    statusOpen: "Open",
    colTimestamp: "Timestamp",
    colAttemptedChannel: "Attempted Channel",
    colReason: "Enforcement Reason",
    colEnforcementStatus: "Status",
    statusBlocked: "Blocked",
    reasonMobileOnly: "Exclusive to Mobile App",
    reasonWebOnly: "Exclusive to Website",

    // Simulator View
    simTitle: "Sandbox Simulator: Real-Time Channel Separation Test",
    simDesc: "Simulate and verify how the checkout engine (Shopify Function) validates promo codes on Web browsers vs. Native Mobile Apps.",
    simStep1: "1. Select Shopper Device",
    simDeviceWeb: "Browser Website",
    simDeviceMobile: "Native Mobile App (iOS / Android)",
    simStep2: "2. Enter Promo Code",
    simCodePlaceholder: "e.g. ATMOBILE20",
    simRunBtn: "Test Checkout Validation",

    // Settings View
    settingsTitle: "Channel Integration Settings",
    settingsDesc: "Configuration parameters for Mobile App developers (Flutter / React Native / iOS / Android) to pass channel identity.",
    setting1Title: "1. Cart Attribute Key",
    setting1Desc: "Attribute required when creating or updating cart via Storefront API:",
    setting2Title: "2. Customer Tagging",
    setting2Desc: "Customer tag to identify authenticated mobile app users:",
    setting3Title: "3. Shopify Function WASM Status",
    setting3Status: "Compiled & Deployed (target: cart.validations.generate.run)",

    // Delete Modal
    deleteTitle: "Delete promotion discount?",
    deleteDesc: "This promotion rule will be permanently deleted from your store's Shopify Admin.",
    btnCancel: "Cancel",
    btnConfirmDelete: "Delete discount",

    // Catalog View
    catalogTitle: "Select promotion type",
    catalogDesc: "Choose a template to configure channel-targeted discounts and offers for your store.",
    catalogExpertBtn: "Connect with discount expert",
    backToPromotions: "Back to promotions",
    configureTemplate: "Configure template →",

    // Catalog Cards
    cardOrderTitle: "Order Discount",
    cardOrderDesc: "Instant cart-wide discount (% or fixed amount) targeted for web or mobile app channels.",
    cardTieredTitle: "Tiered Discount",
    cardTieredDesc: "Buy more, save more. Incentivize shoppers to purchase extra luggage and accessories.",
    cardCombinedTitle: "Combined Discount",
    cardCombinedDesc: "Milestone tiered discounts combining free gift, percentage discount, and free shipping in 1 promo.",
    cardShippingTitle: "Shipping Discount",
    cardShippingDesc: "Eliminate shipping costs with a specific minimum spending threshold.",
    cardBuilderTitle: "Custom Discount Builder",
    cardBuilderDesc: "Flexible combination of promotional rules targeted across Web & Mobile App channels.",

    // Create Form
    backToCatalog: "← Back to promotion types",
    draftConfig: "Draft configuration",
    discardBtn: "Discard",
    savePromoBtn: "Save discount",
    savingBtn: "Saving...",
    instantHelpBtn: "Get instant help",
    disableBtn: "Disable",
    offerSetup: "Offer setup",
    offerDisplay: "Offer display",

    // Bulk Modal
    generateCodesTitle: "Generate codes",
    noCodeDiscountsAlert: "No active code discounts found. Create a discount code in Shopify first.",
    selectActiveCode: "Select active discount code...",
    codeTypeLabel: "Code type",
    randomCodesOption: "Random codes",
    numberOfCodesLabel: "Number of codes",
    maxCodesHint: "Maximum 100,000 codes per job",
    prefixLabel: "Prefix",
    suffixLabel: "Suffix",
    codeLengthLabel: "Code length",
    notificationEmailLabel: "Notification email (optional)",
    btnGenerate: "Generate",
  },
  id: {
    active: "Aktif",
    subtitle: "Diskon Saluran Toko",
    tabPromotions: "Promosi",
    tabCatalog: "Tipe Diskon",
    tabAnalytics: "Analitik",
    tabSimulator: "Simulator",
    tabSettings: "Pengaturan Saluran",
    createPromoBtn: "Buat promosi",
    lightMode: "Mode Terang (Klik untuk ganti ke Mode Gelap)",
    darkMode: "Mode Gelap (Klik untuk ganti ke Mode Terang)",
    changeLang: "Ubah bahasa",

    // Promotions View
    promoTitle: "Promosi Diskon",
    promoDesc: "Kelola kupon kode promo dan diskon otomatis yang tersinkronisasi langsung dengan Shopify Admin.",
    bulkCodesBtn: "Kode diskon massal",
    allDiscounts: "Semua diskon",
    showingDiscounts: (count) => `Menampilkan ${count} diskon di semua saluran`,
    filterAll: "Semua saluran",
    filterMobile: "Hanya Aplikasi Mobile",
    filterWeb: "Hanya Web",
    searchPlaceholder: "Cari berdasarkan judul diskon atau kode promo...",
    colTitleCode: "Judul & Kode",
    colChannel: "Saluran",
    colType: "Tipe",
    colAppliesTo: "Berlaku Untuk",
    colStatus: "Status",
    colCreated: "Dibuat",
    colActions: "Aksi",
    statusActive: "Aktif",
    statusDraft: "Draf",
    statusTestMode: "Test mode",
    statusAutomatic: "Otomatis",
    btnDeactivate: "Nonaktifkan",
    btnActivate: "Aktifkan",
    btnDelete: "Hapus",
    btnCopy: "Salin",
    btnCopied: "Tersalin!",
    btnEditOffer: "Edit penawaran",
    btnDuplicateOffer: "Duplikat penawaran",
    btnToggleOffer: "Ubah status penawaran",
    updatePromoBtn: "Perbarui penawaran",
    allProducts: "Semua produk",
    specificItems: (n) => `${n} Produk Spesifik`,
    channelMobile: "Aplikasi Mobile",
    channelWeb: "Web Online",
    channelAll: "Semua Saluran",
    noDiscountsMatch: "Tidak ada diskon yang cocok dengan filter. Klik '+ Buat promosi' untuk membuat diskon baru.",
    pageOf: (curr, total) => `Halaman ${curr} dari ${total}`,

    // Analytics View
    analyticsTitle: "Analitik & Performa Saluran",
    analyticsDesc: "Laporan analitik real-time penggunaan voucher dan penegakan saluran kasir langsung dari Shopify API.",
    liveData: "Data Langsung",
    btnRefresh: "Segarkan Data",
    metricMobileTitle: "Transaksi Mobile App",
    metricMobileSubtitle: "promosi khusus mobile aktif",
    metricMobileTag: "Khusus Mobile",
    metricWebTitle: "Transaksi Website & Global",
    metricWebSubtitle: "promosi terdaftar",
    metricWebTag: "Web & Global",
    metricShieldTitle: "Intersepsi Cart Shield",
    metricShieldSubtitle: "Proteksi aktif via Shopify Function",
    metricShieldTag: "Cart Shield",
    metricShieldUnit: "Dicegat",
    metricRulesTitle: "Status Promosi Toko",
    metricRulesSubtitle: "Diskon aktif berjalan di kasir",
    metricRulesTag: "Promosi Aktif",
    tableUsageTitle: "Rincian Penggunaan Diskon",
    tableUsageSubtitle: "Data penggunaan riil disinkronkan dari Orders Shopify (discountApplications) dan Admin API asyncUsageCount.",
    tableLogsTitle: "Log Intersepsi Cart Validation",
    tableLogsSubtitle: "Riwayat percobaan penggunaan voucher yang dicegat oleh mesin kasir (Cart Validation Function).",
    btnOpenSimulator: "Buka Simulator",
    colPromoCode: "Promosi & Kode",
    colTypeAttr: "Tipe",
    colTargetChannel: "Target Saluran",
    colStatusAttr: "Status",
    colRealUsage: "Penggunaan Riil",
    colProtection: "Proteksi Saluran",
    statusProtected: "Terproteksi",
    statusOpen: "Terbuka",
    colTimestamp: "Waktu Kejadian",
    colAttemptedChannel: "Saluran Pengakses",
    colReason: "Alasan Penegakan",
    colEnforcementStatus: "Hasil Validasi",
    statusBlocked: "Dicegat",
    reasonMobileOnly: "Eksklusif Aplikasi Mobile",
    reasonWebOnly: "Eksklusif Website",

    // Simulator View
    simTitle: "Sandbox Simulator: Tes Pemisahan Saluran Real-time",
    simDesc: "Uji langsung bagaimana mesin kasir Shopify Function memvalidasi kode promo pada browser Web vs Aplikasi Mobile.",
    simStep1: "1. Pilih Perangkat Pembeli",
    simDeviceWeb: "Browser Website",
    simDeviceMobile: "Aplikasi Mobile Native (iOS / Android)",
    simStep2: "2. Masukkan Kode Promo",
    simCodePlaceholder: "cth: ATMOBILE20",
    simRunBtn: "Uji Validasi Kasir",

    // Settings View
    settingsTitle: "Pengaturan Integrasi Saluran",
    settingsDesc: "Konfigurasi parameter identifikasi transaksi untuk tim developer Mobile App (Flutter / React Native / iOS / Android).",
    setting1Title: "1. Kunci Atribut Keranjang (Cart Attribute)",
    setting1Desc: "Atribut yang harus dikirim aplikasi mobile saat membuat keranjang belanja (Storefront API):",
    setting2Title: "2. Tag Pelanggan (Customer Tagging)",
    setting2Desc: "Tag customer untuk menandai pengguna terverifikasi aplikasi mobile:",
    setting3Title: "3. Status Shopify Function WASM",
    setting3Status: "Terkompilasi & Aktif (target: cart.validations.generate.run)",

    // Delete Modal
    deleteTitle: "Hapus Promosi Diskon?",
    deleteDesc: "Aturan promosi ini akan dihapus permanen dari sistem Shopify Admin toko Anda.",
    btnCancel: "Batal",
    btnConfirmDelete: "Hapus diskon",

    // Catalog View
    catalogTitle: "Pilih tipe promosi",
    catalogDesc: "Pilih template untuk konfigurasi diskon dan promo berbatas saluran belanja toko Anda.",
    catalogExpertBtn: "Konsultasi ahli diskon",
    backToPromotions: "Kembali ke promosi",
    configureTemplate: "Atur template →",

    // Catalog Cards
    cardOrderTitle: "Diskon Pesanan",
    cardOrderDesc: "Potongan langsung untuk seluruh isi keranjang belanja (% atau nominal tetap) di channel web atau mobile.",
    cardTieredTitle: "Diskon Bertingkat",
    cardTieredDesc: "Beli lebih banyak, hemat lebih besar. Menstimulasi pelanggan membeli produk dan aksesoris ekstra.",
    cardCombinedTitle: "Diskon Gabungan",
    cardCombinedDesc: "Diskon bertingkat milestone gabungan hadiah gratis, potongan persen, dan gratis ongkir dalam 1 promo.",
    cardShippingTitle: "Diskon Pengiriman",
    cardShippingDesc: "Hilangkan biaya ongkir pengiriman produk dengan batas minimum transaksi belanja tertentu.",
    cardBuilderTitle: "Pembuat Diskon Kustom",
    cardBuilderDesc: "Kombinasi bebas aturan promo belanja bertarget channel Web & Mobile App secara fleksibel.",

    // Create Form
    backToCatalog: "← Kembali ke tipe promosi",
    draftConfig: "Konfigurasi draf",
    discardBtn: "Batalkan",
    savePromoBtn: "Simpan promosi",
    savingBtn: "Menyimpan...",
    instantHelpBtn: "Bantuan langsung",
    disableBtn: "Nonaktifkan",
    offerSetup: "Pengaturan penawaran",
    offerDisplay: "Tampilan penawaran",

    // Bulk Modal
    generateCodesTitle: "Buat kode massal",
    noCodeDiscountsAlert: "Tidak ditemukan diskon kode aktif. Buat kode diskon di Shopify terlebih dahulu.",
    selectActiveCode: "Pilih diskon kupon aktif...",
    codeTypeLabel: "Tipe kode",
    randomCodesOption: "Kode acak",
    numberOfCodesLabel: "Jumlah kode",
    maxCodesHint: "Maksimal 100.000 kode per proses",
    prefixLabel: "Awalan (Prefix)",
    suffixLabel: "Akhiran (Suffix)",
    codeLengthLabel: "Panjang kode",
    notificationEmailLabel: "Email notifikasi (opsional)",
    btnGenerate: "Generate Kode",
  }
};
