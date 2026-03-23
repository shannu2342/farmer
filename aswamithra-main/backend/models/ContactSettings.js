const mongoose = require("mongoose");

const contactSettingsSchema = new mongoose.Schema(
  {
    locationLabel: {
      type: String,
      default: "ASWAMITHRA Operations Center",
      trim: true,
      maxlength: 160,
    },
    addressLine1: {
      type: String,
      default: "123 Agricultural Park",
      trim: true,
      maxlength: 200,
    },
    addressLine2: {
      type: String,
      default: "Hyderabad, Telangana 500001",
      trim: true,
      maxlength: 200,
    },
    latitude: {
      type: Number,
      default: 17.385,
      min: -90,
      max: 90,
    },
    longitude: {
      type: Number,
      default: 78.4867,
      min: -180,
      max: 180,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("ContactSettings", contactSettingsSchema);
