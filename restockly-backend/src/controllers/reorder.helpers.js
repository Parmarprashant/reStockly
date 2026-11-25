// Small helpers that ONLY the reorder route needs.
// Why a separate file: the controller then stays short, and the "which items do
// we show" and "how do we group them" rules can be read on their own.
// Nothing here does forecast maths - the engine has already done that.

const { sortByUrgency } = require('../services/forecast/groupSuggestions');

// A small ranking so the supplier holding the most urgent item comes first.
const URGENCY_RANK = { critical: 0, soon: 1, ok: 2 };

// Turn one engine suggestion into the small object the phone receives.
// We pick only the fields the order screen needs, not the whole engine output.
function buildSuggestionItem(suggestion) {
  return {
    productId: suggestion.productId,
    name: suggestion.productName,
    currentStock: suggestion.currentStock,
    reorderPoint: suggestion.reorderPoint,
    suggestedQty: suggestion.suggestedQty,
    urgency: suggestion.urgency,
    reason: suggestion.reason,
    confidence: suggestion.confidence
  };
}

// Should this item appear in the list?
// "ok" items need no action, so they are hidden unless ?includeOk=true.
function shouldShowItem(suggestion, includeOk) {
  if (includeOk) {
    return true;
  }
  return suggestion.urgency !== 'ok';
}

// Count how many products fall into each urgency, for the small summary line.
function summariseUrgencies(suggestions) {
  const summary = { critical: 0, soon: 0, ok: 0 };
  for (const suggestion of suggestions) {
    if (summary[suggestion.urgency] !== undefined) {
      summary[suggestion.urgency] = summary[suggestion.urgency] + 1;
    }
  }
  return summary;
}

// Split the shown items into "grouped by supplier" and "no supplier yet".
// Items inside a supplier are sorted critical first, then soon.
function groupShownItems(items) {
  const groupsByKey = {};
  const noSupplierItems = [];

  // Sorting once keeps the groups AND the no-supplier list in urgency order.
  for (const suggestion of sortByUrgency(items)) {
    const item = buildSuggestionItem(suggestion);

    // A suggestion counts as "no supplier" when we have no supplier NAME to group
    // it under. That is also the case where the engine used the default lead time.
    const hasSupplier = suggestion.supplierId !== null && suggestion.supplierName !== null;
    if (!hasSupplier) {
      noSupplierItems.push(Object.assign(item, { noSupplier: true }));
      continue;
    }

    const groupKey = String(suggestion.supplierId);
    if (!groupsByKey[groupKey]) {
      groupsByKey[groupKey] = {
        supplierId: groupKey,
        supplierName: suggestion.supplierName,
        items: []
      };
    }
    groupsByKey[groupKey].items.push(item);
  }

  const suppliers = Object.keys(groupsByKey).map((key) => groupsByKey[key]);

  // The most urgent group first (items are already sorted inside each group).
  suppliers.sort(function (left, right) {
    return URGENCY_RANK[left.items[0].urgency] - URGENCY_RANK[right.items[0].urgency];
  });

  return { suppliers: suppliers, noSupplierItems: noSupplierItems };
}

module.exports = { buildSuggestionItem, shouldShowItem, summariseUrgencies, groupShownItems };

