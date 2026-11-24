// Turn a flat list of suggestions into the "Today's order list" the shopkeeper
// sees: most urgent first, grouped by the supplier who will deliver it.
// Why: a shopkeeper orders per supplier (one phone call, one delivery), not per
// product, so the screen and the WhatsApp message both need this shape.

const URGENCY_RANK = { critical: 0, soon: 1, ok: 2 };

// Sort by urgency, then by how few days of stock are left, then by name.
function sortByUrgency(suggestions) {
  return suggestions.slice().sort(function (left, right) {
    const urgencyDifference = URGENCY_RANK[left.urgency] - URGENCY_RANK[right.urgency];
    if (urgencyDifference !== 0) {
      return urgencyDifference;
    }

    // Products with no sales have no "days left", so they go last.
    const leftDays = left.daysOfStockLeft === null ? Number.MAX_VALUE : left.daysOfStockLeft;
    const rightDays = right.daysOfStockLeft === null ? Number.MAX_VALUE : right.daysOfStockLeft;
    if (leftDays !== rightDays) {
      return leftDays - rightDays;
    }

    return String(left.productName).localeCompare(String(right.productName));
  });
}

// Group the suggestions that actually need an order.
// Returns { groups, notNeededCount, criticalCount, soonCount }.
function groupSuggestions(suggestions) {
  const needsOrder = suggestions.filter((suggestion) => suggestion.suggestedQty > 0);
  const groupsByKey = {};

  for (const suggestion of sortByUrgency(needsOrder)) {
    const groupKey = suggestion.supplierId === null ? 'no-supplier' : suggestion.supplierId;

    if (!groupsByKey[groupKey]) {
      groupsByKey[groupKey] = {
        supplierId: suggestion.supplierId,
        supplierName: suggestion.supplierName,
        leadTimeDays: suggestion.leadTimeDays,
        minOrderValue: suggestion.minOrderValue,
        minOrderValueMet: true,
        orderValue: 0,
        itemCount: 0,
        items: []
      };
    }

    const group = groupsByKey[groupKey];
    group.items.push(suggestion);
    group.itemCount = group.items.length;
    group.orderValue = Math.round((group.orderValue + suggestion.estimatedCost) * 100) / 100;
  }

  const groups = Object.keys(groupsByKey).map((key) => groupsByKey[key]);

  for (const group of groups) {
    group.minOrderValueMet = group.minOrderValue === 0 || group.orderValue >= group.minOrderValue;
  }

  // Suppliers holding the most urgent item come first.
  groups.sort(function (left, right) {
    const leftRank = URGENCY_RANK[left.items[0].urgency];
    const rightRank = URGENCY_RANK[right.items[0].urgency];
    if (leftRank !== rightRank) {
      return leftRank - rightRank;
    }
    return String(left.supplierName).localeCompare(String(right.supplierName));
  });

  return {
    groups: groups,
    notNeededCount: suggestions.length - needsOrder.length,
    criticalCount: suggestions.filter((suggestion) => suggestion.urgency === 'critical').length,
    soonCount: suggestions.filter((suggestion) => suggestion.urgency === 'soon').length
  };
}

module.exports = { groupSuggestions, sortByUrgency };
