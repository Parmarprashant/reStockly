// This file decides what a user looks like in an API reply.
// Why: we must never send password-like fields (passwordHash) or internal
// details to the phone. Every controller uses this so all replies look the same.

// Build the small, safe object that goes to the mobile app.
function buildUserReply(user) {
  return {
    id: String(user._id),
    phone: user.phone,
    name: user.name,
    language: user.language,
    storeId: user.storeId ? String(user.storeId) : null
  };
}

module.exports = { buildUserReply };
