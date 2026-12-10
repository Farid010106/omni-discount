import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

export default async () => {
  render(<Extension />, document.body);
};

function parseCheckoutGifts(metafieldEntries) {
  const entry = (metafieldEntries || []).find(
    (item) =>
      item?.target?.type === "shop" &&
      item?.metafield?.namespace === "$app" &&
      item?.metafield?.key === "checkout_gifts",
  );
  if (!entry?.metafield?.value) return {};
  try {
    const parsed = JSON.parse(entry.metafield.value);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function Extension() {
  const settings = shopify.settings.value || {};
  const extensionId = String(settings.checkout_extension_id || "").trim();
  const isEditor = Boolean(shopify.extension?.editor);
  const lines = shopify.lines.value || [];
  const discountCodes = shopify.discountCodes.value || [];
  const instructions = shopify.instructions.value;
  const giftsMap = parseCheckoutGifts(shopify.appMetafields.value);

  const offer = extensionId ? giftsMap[extensionId] || null : null;

  const [isSyncingGift, setIsSyncingGift] = useState(false);
  const [syncError, setSyncError] = useState("");
  const lastAddAttemptRef = useRef("");
  const lastCodeAttemptRef = useRef("");

  const nonGiftLines = offer
    ? lines.filter((line) => {
        const isMatchedGiftAttr = (line.attributes || []).some(
          (attr) => attr.key === "_omnipromo_checkout_gift" && attr.value === extensionId,
        );
        return !isMatchedGiftAttr && line.merchandise?.id !== offer.giftVariantId;
      })
    : lines;

  const qualifyingLines = offer
    ? Array.isArray(offer.buyProductIds) && offer.buyProductIds.length > 0
      ? nonGiftLines.filter((line) => offer.buyProductIds.includes(line.merchandise?.product?.id))
      : nonGiftLines
    : [];

  const qualifyingQty = qualifyingLines.reduce((sum, line) => sum + (line.quantity || 0), 0);
  const qualifyingSubtotal = qualifyingLines.reduce(
    (sum, line) => sum + (parseFloat(String(line.cost?.totalAmount?.amount ?? "0")) || 0),
    0,
  );
  const checkoutCurrency =
    qualifyingLines[0]?.cost?.totalAmount?.currencyCode ||
    shopify.cost?.subtotalAmount?.value?.currencyCode ||
    "";

  const requiredQty = Math.max(1, Number(offer?.buyValue || 1));
  const requiredAmount = Math.max(0, Number(offer?.buyValue || 0));

  const isEligible = Boolean(
    offer &&
      offer.giftVariantId &&
      nonGiftLines.length > 0 &&
      (offer.buyType === "amount"
        ? !offer.currencyCode || !checkoutCurrency || checkoutCurrency === offer.currencyCode
          ? qualifyingSubtotal >= requiredAmount
          : qualifyingSubtotal > 0
        : qualifyingQty >= requiredQty),
  );

  const targetGiftQty = Math.max(1, Number(offer?.getQty || 1));
  const existingGiftLine = offer
    ? lines.find((line) => line.merchandise?.id === offer.giftVariantId) || null
    : null;
  const existingGiftQty = existingGiftLine?.quantity || 0;
  const wasAddedByThisBlock = Boolean(
    existingGiftLine?.attributes?.some(
      (attr) => attr.key === "_omnipromo_checkout_gift" && attr.value === extensionId,
    ),
  );

  useEffect(() => {
    if (isEditor || !offer || !extensionId) return;

    async function syncGiftAndCode() {
      if (isEligible && offer.code) {
        const normalizedCode = String(offer.code).trim().toUpperCase();
        const hasCodeApplied = discountCodes.some(
          (dc) => String(dc.code || "").trim().toUpperCase() === normalizedCode,
        );
        if (
          !hasCodeApplied &&
          instructions?.discounts?.canUpdateDiscountCodes &&
          lastCodeAttemptRef.current !== `${extensionId}:${normalizedCode}`
        ) {
          lastCodeAttemptRef.current = `${extensionId}:${normalizedCode}`;
          await shopify.applyDiscountCodeChange({
            type: "addDiscountCode",
            code: normalizedCode,
          });
        }
      }

      if (offer.autoAddGift === false) return;

      if (isEligible && existingGiftQty < targetGiftQty) {
        if (!instructions?.lines?.canAddCartLine && !instructions?.lines?.canUpdateCartLine) {
          return;
        }
        const attemptKey = `${extensionId}:${offer.giftVariantId}:${targetGiftQty}:${existingGiftQty}`;
        if (lastAddAttemptRef.current === attemptKey) return;
        lastAddAttemptRef.current = attemptKey;

        setIsSyncingGift(true);
        setSyncError("");
        try {
          const result = existingGiftLine
            ? await shopify.applyCartLinesChange({
                type: "updateCartLine",
                id: existingGiftLine.id,
                quantity: targetGiftQty,
                attributes: [{ key: "_omnipromo_checkout_gift", value: extensionId }],
              })
            : await shopify.applyCartLinesChange({
                type: "addCartLine",
                merchandiseId: offer.giftVariantId,
                quantity: targetGiftQty,
                attributes: [{ key: "_omnipromo_checkout_gift", value: extensionId }],
              });

          if (result?.type === "error") {
            setSyncError(result.message || "Unable to add free gift");
          }
        } finally {
          setIsSyncingGift(false);
        }
      } else if (!isEligible && wasAddedByThisBlock && existingGiftLine) {
        if (!instructions?.lines?.canRemoveCartLine) return;
        lastAddAttemptRef.current = "";
        setIsSyncingGift(true);
        try {
          await shopify.applyCartLinesChange({
            type: "removeCartLine",
            id: existingGiftLine.id,
            quantity: existingGiftLine.quantity,
          });
        } finally {
          setIsSyncingGift(false);
        }
      }
    }

    syncGiftAndCode();
  }, [
    isEditor,
    extensionId,
    offer,
    discountCodes,
    instructions?.discounts?.canUpdateDiscountCodes,
    instructions?.lines?.canAddCartLine,
    instructions?.lines?.canUpdateCartLine,
    instructions?.lines?.canRemoveCartLine,
    isEligible,
    existingGiftLine,
    existingGiftQty,
    targetGiftQty,
    wasAddedByThisBlock,
  ]);

  if (!extensionId) {
    if (!isEditor) return null;
    return (
      <s-banner tone="info" heading={shopify.i18n.translate("missingExtensionIdTitle")}>
        <s-text>{shopify.i18n.translate("missingExtensionIdBody")}</s-text>
      </s-banner>
    );
  }

  if (!offer) {
    if (!isEditor) return null;
    return (
      <s-banner tone="warning" heading={shopify.i18n.translate("offerNotFoundTitle")}>
        <s-text>
          {shopify.i18n.translate("offerNotFoundBody", { id: extensionId })}
        </s-text>
      </s-banner>
    );
  }

  if (isEditor) {
    return (
      <s-box padding="base" border="base" borderRadius="base" background="subdued">
        <s-stack direction="inline" gap="base" alignItems="center" justifyContent="space-between">
          <s-stack direction="inline" gap="base" alignItems="center">
            <s-product-thumbnail
              src={offer.giftImageUrl || ""}
              alt={offer.giftTitle || "Free gift"}
              size="small"
            />
            <s-stack direction="block" gap="none">
              <s-text type="strong">{shopify.i18n.translate("addingFreeGift")}</s-text>
              <s-text tone="neutral">{offer.giftTitle || offer.title}</s-text>
            </s-stack>
          </s-stack>
          <s-spinner size="base" />
        </s-stack>
      </s-box>
    );
  }

  if (!isEligible) return null;

  if (isSyncingGift || (offer.autoAddGift !== false && existingGiftQty < targetGiftQty && !syncError)) {
    return (
      <s-box padding="base" border="base" borderRadius="base">
        <s-stack direction="inline" gap="base" alignItems="center" justifyContent="space-between">
          <s-stack direction="inline" gap="base" alignItems="center">
            <s-product-thumbnail
              src={offer.giftImageUrl || ""}
              alt={offer.giftTitle || "Free gift"}
              size="small"
            />
            <s-stack direction="block" gap="none">
              <s-text type="strong">{shopify.i18n.translate("addingFreeGift")}</s-text>
              <s-text tone="neutral">{offer.giftTitle}</s-text>
            </s-stack>
          </s-stack>
          <s-spinner size="base" />
        </s-stack>
      </s-box>
    );
  }

  if (offer.autoAddGift === false && existingGiftQty < targetGiftQty) {
    return (
      <s-box padding="base" border="base" borderRadius="base">
        <s-stack direction="inline" gap="base" alignItems="center" justifyContent="space-between">
          <s-stack direction="inline" gap="base" alignItems="center">
            <s-product-thumbnail
              src={offer.giftImageUrl || ""}
              alt={offer.giftTitle || "Free gift"}
              size="small"
            />
            <s-stack direction="block" gap="none">
              <s-text type="strong">{offer.giftTitle}</s-text>
              <s-text tone="success">FREE GIFT</s-text>
            </s-stack>
          </s-stack>
          <s-button
            variant="secondary"
            loading={isSyncingGift}
            disabled={!instructions?.lines?.canAddCartLine}
            onClick={async () => {
              setIsSyncingGift(true);
              setSyncError("");
              try {
                const res = await shopify.applyCartLinesChange({
                  type: "addCartLine",
                  merchandiseId: offer.giftVariantId,
                  quantity: targetGiftQty,
                  attributes: [{ key: "_omnipromo_checkout_gift", value: extensionId }],
                });
                if (res?.type === "error") {
                  setSyncError(res.message || "Unable to add free gift");
                }
              } finally {
                setIsSyncingGift(false);
              }
            }}
          >
            {shopify.i18n.translate("claimFreeGift")}
          </s-button>
        </s-stack>
      </s-box>
    );
  }

  if (existingGiftQty >= targetGiftQty) {
    return (
      <s-banner tone="success" heading={shopify.i18n.translate("freeGiftAdded")}>
        <s-text>{offer.giftTitle}</s-text>
      </s-banner>
    );
  }

  if (syncError) {
    return (
      <s-banner tone="warning" heading={offer.giftTitle || "Free Gift"}>
        <s-text>{syncError}</s-text>
      </s-banner>
    );
  }

  return null;
}
