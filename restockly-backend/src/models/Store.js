// This file describes the shop itself, for example "Sharma Kirana Store".
// Every product belongs to a store, so this is the top of the family tree.

const mongoose = require('mongoose');

const storeSchema = new mongoose.Schema(
  {
    // The name the shopkeeper sees on screen, for example "Sharma Kirana Store".
    name: {
      type: String,
      required: true,
      trim: true
    },
    // Which user owns this shop.
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    // The town or city, used later to find nearby suppliers.
    city: {
      type: String,
      default: '',
      trim: true
    },
    // Which time zone this shop lives in, so "7:30 AM" means 7:30 AM for THIS
    // shop no matter where the server runs. Examples: Asia/Kolkata, Asia/Dubai.
    timezone: {
      type: String,
      default: 'Asia/Kolkata',
      trim: true
    },
    // What time the daily order alert should arrive, in 24-hour "HH:MM".
    alertTime: {
      type: String,
      default: '07:30',
      trim: true
    },
    // The shopkeeper can turn alerts off. We still keep the setting so the app
    // can show the switch in the right position.
    alertsEnabled: {
      type: Boolean,
      default: true
    },
    // The Expo push tokens of the phones that should receive this shop's alerts.
    // A shopkeeper may have a phone and a tablet, so this is a list. Tokens are
    // added when the app registers and removed when push says the token is dead.
    pushTokens: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Store', storeSchema);
