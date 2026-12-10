(function () {
  if (window.__omniPromoAutoGiftInit) return;
  window.__omniPromoAutoGiftInit = true;

  var rules = [];
  var dataEl = document.getElementById('omnipromo-free-gifts-data');
  try {
    if (dataEl) {
      var parsed = JSON.parse(dataEl.textContent || '[]');
      rules = typeof parsed === 'string' ? JSON.parse(parsed) : parsed;
    }
  } catch (e) {
    rules = [];
  }
  if (!Array.isArray(rules)) rules = [];

  var scriptTag = document.currentScript || document.querySelector('script[data-omnipromo-auto-gift]');
  var shopBaseCurrency = (scriptTag && scriptTag.getAttribute('data-shop-currency')) || 'IDR';
  var syncingPromise = null;
  var lastKnownCart = null;
  var DISMISSED_KEY = 'omnipromo_dismissed_gifts';
  var CHECK_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
  var LOCK_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#16a34a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>';

  function getDismissedMap() {
    try {
      var raw = window.sessionStorage ? window.sessionStorage.getItem(DISMISSED_KEY) : null;
      return raw ? (JSON.parse(raw) || {}) : {};
    } catch (e) {
      return {};
    }
  }

  function saveDismissedMap(map) {
    try {
      if (window.sessionStorage) window.sessionStorage.setItem(DISMISSED_KEY, JSON.stringify(map || {}));
    } catch (e) {
      /* ignore storage failure */
    }
  }

  function clearDismissedMap() {
    try {
      if (window.sessionStorage) window.sessionStorage.removeItem(DISMISSED_KEY);
    } catch (e) {
      /* ignore storage failure */
    }
  }

  function getFxRate(cartCurrency) {
    if (!cartCurrency || cartCurrency === shopBaseCurrency) return 1;
    var rate = Number((window.Shopify && window.Shopify.currency && window.Shopify.currency.rate) || 1);
    return rate > 0 ? rate : 1;
  }

  function renderBadgeState(el, statusHtml, unlocked) {
    el.setAttribute('data-unlocked', unlocked ? 'true' : 'false');
    var st = el.querySelector('.omnipromo-fg-status');
    var bg = el.querySelector('.omnipromo-fg-badge');
    if (st && statusHtml != null) st.innerHTML = statusHtml;
    if (bg) {
      bg.style.background = unlocked ? '#38b249' : '#ffffff';
      bg.style.border = unlocked ? 'none' : '3px solid #a7c99f';
      bg.innerHTML = unlocked ? CHECK_SVG : LOCK_SVG;
    }
  }

  function updatePdpGiftCards(cart) {
    var cartCurr = (cart && cart.currency) || (window.Shopify && window.Shopify.currency && window.Shopify.currency.active) || shopBaseCurrency;
    var effectiveRate = getFxRate(cartCurr);
    var nonGiftCents = 0;
    ((cart && cart.items) || []).forEach(function (ci) {
      if (ci.properties && ci.properties._omnipromo_free_gift) return;
      nonGiftCents += Number(ci.final_line_price || 0);
    });

    document.querySelectorAll('[data-omnipromo-fg]').forEach(function (el) {
      if (el.getAttribute('data-is-bogo') === 'true') {
        var bogoPid = String(el.getAttribute('data-gift-pid') || '');
        var buyQ = Number(el.getAttribute('data-buy-qty') || 1);
        var getQ = Number(el.getAttribute('data-get-qty') || 1);
        var bogoTotal = 0;
        ((cart && cart.items) || []).forEach(function (ci) {
          if (String(ci.product_id) === bogoPid) bogoTotal += Number(ci.quantity || 0);
        });
        var bogoUnlocked = bogoTotal >= buyQ + getQ;
        var bogoHtml = '<span>Buy </span><span style="color:#16a34a;font-weight:700;">' + buyQ + '</span><span> and get </span><span style="color:#16a34a;font-weight:700;">' + getQ + '</span><span> free</span>' + (bogoUnlocked ? '<span style="color:#16a34a;font-weight:700;"> • Unlocked</span>' : '');
        renderBadgeState(el, bogoHtml, bogoUnlocked);
        return;
      }
      if (el.getAttribute('data-buy-type') !== 'amount') return;
      var buyCents = Number(el.getAttribute('data-buy-amt-cents') || 0);
      var unlocked = buyCents <= 0 || nonGiftCents >= buyCents * effectiveRate;
      var reqLabel = el.getAttribute('data-req-label') || '';
      var fgHtml = unlocked
        ? (reqLabel ? '<span>' + reqLabel + ' • </span>' : '') + '<span style="color:#16a34a;font-weight:700;">Free gift unlocked</span>'
        : (reqLabel ? '<strong style="color:#111827;">' + reqLabel + '</strong><span> to get it FREE</span>' : '<span>Eligible for FREE gift</span>');
      renderBadgeState(el, fgHtml, unlocked);
    });
  }

  function isRuleQualified(rule, cart) {
    var items = (cart && cart.items) || [];
    if (!items.length) return false;
    var cartCurr = cart.currency || (window.Shopify && window.Shopify.currency && window.Shopify.currency.active) || shopBaseCurrency;
    var effectiveRate = getFxRate(cartCurr);
    var qualCents = 0;
    var qualQty = 0;

    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.properties && it.properties._omnipromo_free_gift) continue;
      if (rule.isAllBuyScope && String(it.product_id) === String(rule.giftNumericProductId)) continue;
      if (!rule.isAllBuyScope) {
        var pidStr = String(it.product_id);
        if (!Array.isArray(rule.buyProductIds) || rule.buyProductIds.indexOf(pidStr) === -1) continue;
      }
      qualCents += Number(it.final_line_price || 0);
      qualQty += Number(it.quantity || 0);
    }

    if (rule.buyType === 'amount') {
      var thresholdCents = Number(rule.buyAmount || 0) * 100 * effectiveRate;
      return thresholdCents > 0 ? qualCents >= thresholdCents : qualQty > 0;
    }
    return qualQty >= Number(rule.buyQty || 1);
  }

  function collectCartSectionIds() {
    var ids = [];
    document.querySelectorAll('cart-items-component').forEach(function (el) {
      if (el.dataset && el.dataset.sectionId && ids.indexOf(el.dataset.sectionId) === -1) {
        ids.push(el.dataset.sectionId);
      }
    });
    return ids;
  }

  async function postCartMutation(endpoint, payload) {
    var res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload)
    });
    if (!res.ok) return null;
    var data = await res.json();
    return data && data.sections ? data.sections : null;
  }

  async function runSync() {
    var cartRes = await fetch('/cart.js', { headers: { 'Accept': 'application/json' }, credentials: 'same-origin' });
    if (!cartRes.ok) return null;
    var cart = await cartRes.json();
    lastKnownCart = cart;
    updatePdpGiftCards(cart);

    if (!cart.items || cart.items.length === 0) {
      clearDismissedMap();
      return cart;
    }

    var dismissed = getDismissedMap();
    var dismissedDirty = false;
    var toAdd = [];
    var updates = {};
    var needsRemove = false;
    var activeRuleIds = {};

    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      if (!r || !r.giftVariantId) continue;
      var ruleId = String(r.id);
      activeRuleIds[ruleId] = true;
      var qualified = isRuleQualified(r, cart);
      var existingGift = null;
      var autoGiftLine = null;
      var totalProdQty = 0;

      (cart.items || []).forEach(function (it) {
        var isSameProd = String(it.variant_id) === String(r.giftVariantId) || String(it.product_id) === String(r.giftNumericProductId);
        if (isSameProd) {
          totalProdQty += Number(it.quantity || 0);
          if (!r.isBogo) existingGift = it;
        }
        if (it.properties && String(it.properties._omnipromo_free_gift) === ruleId) {
          autoGiftLine = it;
          existingGift = it;
        }
      });

      var needsGiftAdd = r.isBogo
        ? (qualified && !autoGiftLine && totalProdQty < (Number(r.buyQty || 1) + Number(r.giftQty || 1)))
        : (qualified && !existingGift);

      if (needsGiftAdd) {
        if (!dismissed[ruleId]) {
          toAdd.push({
            id: Number(r.giftVariantId),
            quantity: Number(r.giftQty || 1),
            properties: { _omnipromo_free_gift: ruleId }
          });
        }
      } else if (!qualified) {
        if (dismissed[ruleId]) {
          delete dismissed[ruleId];
          dismissedDirty = true;
        }
        if (autoGiftLine) {
          updates[autoGiftLine.key] = 0;
          needsRemove = true;
        }
      }
    }
    if (dismissedDirty) saveDismissedMap(dismissed);

    (cart.items || []).forEach(function (it) {
      var taggedId = it.properties && it.properties._omnipromo_free_gift ? String(it.properties._omnipromo_free_gift) : '';
      if (taggedId && !activeRuleIds[taggedId]) {
        updates[it.key] = 0;
        needsRemove = true;
      }
    });

    if (!needsRemove && !toAdd.length) return cart;

    var sectionIds = collectCartSectionIds();
    var lastSections = null;
    window.__omniPromoSelfSync = true;
    try {
      if (needsRemove) {
        var updPayload = { updates: updates };
        if (sectionIds.length) {
          updPayload.sections = sectionIds.join(',');
          updPayload.sections_url = window.location.pathname;
        }
        lastSections = (await postCartMutation('/cart/update.js', updPayload)) || lastSections;
      }
      if (toAdd.length) {
        var addPayload = { items: toAdd };
        if (sectionIds.length) {
          addPayload.sections = sectionIds.join(',');
          addPayload.sections_url = window.location.pathname;
        }
        lastSections = (await postCartMutation('/cart/add.js', addPayload)) || lastSections;
      }
    } finally {
      window.__omniPromoSelfSync = false;
    }

    var freshRes = await fetch('/cart.js', { headers: { 'Accept': 'application/json' }, credentials: 'same-origin' });
    if (freshRes.ok) {
      cart = await freshRes.json();
      lastKnownCart = cart;
      updatePdpGiftCards(cart);
      document.dispatchEvent(new CustomEvent('cart:update', {
        detail: {
          resource: cart,
          sourceId: 'omnipromo-free-gift',
          data: { source: 'omnipromo-free-gift', itemCount: cart.item_count, sections: lastSections || {} }
        },
        bubbles: true
      }));
    }
    return cart;
  }

  window.omniPromoSyncFreeGifts = function (forceResetDismissed) {
    if (forceResetDismissed) clearDismissedMap();
    if (syncingPromise) return syncingPromise;
    syncingPromise = runSync()
      .catch(function (e) { console.warn('[OmniPromo] Gift sync error:', e); })
      .finally(function () { syncingPromise = null; });
    return syncingPromise;
  };

  var origFetch = window.fetch;
  if (typeof origFetch === 'function') {
    window.fetch = function (input) {
      var url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
      var match = url.match(/\/cart\/(add|change|update|clear)(\.js)?(\?|$)/);
      var action = match ? match[1] : '';
      var prevItemsSnapshot = (action && lastKnownCart && Array.isArray(lastKnownCart.items)) ? lastKnownCart.items : null;
      var p = origFetch.apply(this, arguments);
      if (action && !window.__omniPromoSelfSync && !window.__omniPromoSkipAutoSync) {
        p.then(function (res) {
          if (!res || !res.ok) return;
          if (action === 'add' || action === 'clear') {
            clearDismissedMap();
            setTimeout(function () { window.omniPromoSyncFreeGifts(); }, 100);
            return;
          }
          res.clone().json().then(function (newCart) {
            if (newCart && Array.isArray(newCart.items) && prevItemsSnapshot) {
              var newProdSet = {};
              newCart.items.forEach(function (ni) { newProdSet[String(ni.product_id)] = true; });
              var dismissed = getDismissedMap();
              var changedDismissed = false;
              rules.forEach(function (r) {
                if (!r) return;
                var giftPid = String(r.giftNumericProductId);
                var wasPresent = prevItemsSnapshot.some(function (pi) { return String(pi.product_id) === giftPid; });
                if (wasPresent && !newProdSet[giftPid] && isRuleQualified(r, newCart)) {
                  dismissed[String(r.id)] = true;
                  changedDismissed = true;
                }
              });
              if (changedDismissed) saveDismissedMap(dismissed);
              lastKnownCart = newCart;
            }
            setTimeout(function () { window.omniPromoSyncFreeGifts(); }, 100);
          }).catch(function () {
            setTimeout(function () { window.omniPromoSyncFreeGifts(); }, 100);
          });
        }).catch(function () {});
      }
      return p;
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { window.omniPromoSyncFreeGifts(); });
  } else {
    window.omniPromoSyncFreeGifts();
  }
})();
