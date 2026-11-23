// This file describes one shopkeeper. One phone number = one login = one User.

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    // The phone number is the login name, so it must be unique.
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    name: {
      type: String,
      default: '',
      trim: true
    },
    // Which language the app should speak to this shopkeeper.
    // en = English, hi = Hindi, gu = Gujarati.
    language: {
      type: String,
      enum: ['en', 'hi', 'gu'],
      default: 'en'
    },
    // The shop this person owns. Empty until they finish the store setup screen.
    storeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Store',
      default: null
    },
    // The password, saved as a salted fingerprint (see password.service.js) so
    // nobody can read the real password by opening the database. select:false
    // keeps it out of normal queries. It is null until the account gets one,
    // which is how the first sign in knows to claim an older account.
    passwordHash: {
      type: String,
      default: null,
      select: false
    }
  },
  {
    // Adds createdAt and updatedAt automatically.
    timestamps: true
  }
);

module.exports = mongoose.model('User', userSchema);

