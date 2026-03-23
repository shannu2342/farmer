const express = require("express");
const ContactSettings = require("../models/ContactSettings");
const { auth, requireRole } = require("../middleware/auth");

const router = express.Router();

const toSettingsDto = (settings) => ({
  _id: settings._id,
  locationLabel: settings.locationLabel,
  addressLine1: settings.addressLine1,
  addressLine2: settings.addressLine2,
  latitude: Number(settings.latitude || 0),
  longitude: Number(settings.longitude || 0),
  updatedAt: settings.updatedAt,
});

const getOrCreateSettings = async () => {
  let settings = await ContactSettings.findOne();
  if (!settings) {
    settings = await ContactSettings.create({});
  }
  return settings;
};

router.get("/", async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.json(toSettingsDto(settings));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/admin", auth, requireRole("admin"), async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.json(toSettingsDto(settings));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/admin", auth, requireRole("admin"), async (req, res) => {
  try {
    const settings = await getOrCreateSettings();

    if (req.body?.locationLabel !== undefined) {
      settings.locationLabel = String(req.body.locationLabel || "").trim();
    }

    if (req.body?.addressLine1 !== undefined) {
      settings.addressLine1 = String(req.body.addressLine1 || "").trim();
    }

    if (req.body?.addressLine2 !== undefined) {
      settings.addressLine2 = String(req.body.addressLine2 || "").trim();
    }

    if (req.body?.latitude !== undefined) {
      const latitude = Number(req.body.latitude);
      if (Number.isNaN(latitude) || latitude < -90 || latitude > 90) {
        return res.status(400).json({ error: "Latitude must be between -90 and 90." });
      }
      settings.latitude = latitude;
    }

    if (req.body?.longitude !== undefined) {
      const longitude = Number(req.body.longitude);
      if (Number.isNaN(longitude) || longitude < -180 || longitude > 180) {
        return res.status(400).json({ error: "Longitude must be between -180 and 180." });
      }
      settings.longitude = longitude;
    }

    settings.updatedBy = req.user?._id || null;
    await settings.save();

    res.json({ message: "Contact map location updated successfully.", settings: toSettingsDto(settings) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
