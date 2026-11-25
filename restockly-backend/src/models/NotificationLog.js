// One row per store per day: the record of the daily alert we tried to send.
// Why we need it: (1) the shopkeeper can see what was sent, (2) it is the
// "already done today?" guard that makes the job idempotent, so a server
// restart or a double cron tick can never send the same alert twice.

const mongoose = require('mongoose');

const notificationLogSchema = new mongoose.Schema(
  {
    // Which shop this alert belongs to.
    storeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Store',
      required: true,
      index: true
    },
    // The shop's own calendar day, "2026-11-26". Together with storeId this is
    // the unique key, so one alert per shop per day - no more.
    localDateKey: {
      type: String,
      required: true
    },
    // pending = claimed but not finished, sent/skipped/failed = finished.
    status: {
      type: String,
      enum: ['pending', 'sent', 'skipped', 'failed'],
      default: 'pending'
    },
    // Which road the message took. 'none' means nothing was delivered.
    channel: {
      type: String,
      enum: ['push', 'whatsapp', 'none'],
      default: 'none'
    },
    // The exact text we sent, so it can be shown in the app later.
    message: {
      type: String,
      default: ''
    },
    // How many items the alert asked to order.
    itemCount: {
      type: Number,
      default: 0
    },
    // How many times we have tried today (capped by MAX_ALERT_ATTEMPTS).
    attempts: {
      type: Number,
      default: 0
    },
    // The last problem, if any, so we can debug without guessing.
    error: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

// The idempotency guard: one alert document per shop per local day.
notificationLogSchema.index({ storeId: 1, localDateKey: 1 }, { unique: true });

module.exports = mongoose.model('NotificationLog', notificationLogSchema);
