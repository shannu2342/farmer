const mongoose = require("mongoose");

const HERO_ROLES = ["all", "farmer", "b2b", "customer"];

const dashboardHeroBannerSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: HERO_ROLES,
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      default: "",
      trim: true,
      maxlength: 120,
    },
    subtitle: {
      type: String,
      default: "",
      trim: true,
      maxlength: 220,
    },
    imageUrl: {
      type: String,
      default: "",
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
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

dashboardHeroBannerSchema.statics.HERO_ROLES = HERO_ROLES;

module.exports = mongoose.model("DashboardHeroBanner", dashboardHeroBannerSchema);
