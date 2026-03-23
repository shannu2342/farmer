const express = require("express");
const multer = require("multer");
const path = require("path");
const DashboardHeroBanner = require("../models/DashboardHeroBanner");
const { auth, requireRole } = require("../middleware/auth");

const router = express.Router();
const HERO_ROLES = ["all", "farmer", "b2b", "customer"];

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const ALLOWED_IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

const sanitizeBaseFilename = (value = "") =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-_]/g, "")
    .slice(0, 80) || "hero-image";

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/hero-banners"),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const safeExt = ALLOWED_IMAGE_EXTENSIONS.has(ext) ? ext : ".jpg";
    const base = sanitizeBaseFilename(path.basename(file.originalname || "", ext));
    cb(null, `${Date.now()}-${base}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 6 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype) && ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
      cb(null, true);
      return;
    }
    cb(new Error("Only JPG, PNG, WEBP, and GIF image files are allowed."));
  },
});

const toAbsoluteUploadUrl = (req, value) => {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw) || raw.startsWith("data:")) return raw;
  const normalized = raw.startsWith("/") ? raw : `/${raw}`;
  return `${req.protocol}://${req.get("host")}${normalized}`;
};

const toBannerDto = (banner) => ({
  _id: banner._id,
  role: banner.role,
  title: banner.title,
  subtitle: banner.subtitle,
  imageUrl: banner.imageUrl,
  isActive: Boolean(banner.isActive),
  createdAt: banner.createdAt,
  updatedAt: banner.updatedAt,
});

router.get("/", async (req, res) => {
  try {
    const banners = await DashboardHeroBanner.find({ isActive: true }).sort({ role: 1 }).lean();
    res.json(banners.map(toBannerDto));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/admin", auth, requireRole("admin"), async (req, res) => {
  try {
    const banners = await DashboardHeroBanner.find().sort({ role: 1 }).lean();
    res.json(banners.map(toBannerDto));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/admin/:role", auth, requireRole("admin"), upload.single("image"), async (req, res) => {
  try {
    const role = String(req.params.role || "").trim().toLowerCase();
    if (!HERO_ROLES.includes(role)) {
      return res.status(400).json({ error: "Invalid role. Use all, farmer, b2b, or customer." });
    }

    let banner = await DashboardHeroBanner.findOne({ role });
    if (!banner) {
      banner = new DashboardHeroBanner({ role, createdBy: req.user?._id || null });
    }

    if (req.body?.title !== undefined) {
      banner.title = String(req.body.title || "").trim();
    }
    if (req.body?.subtitle !== undefined) {
      banner.subtitle = String(req.body.subtitle || "").trim();
    }
    if (req.body?.isActive !== undefined) {
      banner.isActive = ["true", "1", "yes"].includes(String(req.body.isActive).toLowerCase());
    }
    if (req.body?.removeImage !== undefined) {
      const shouldRemove = ["true", "1", "yes"].includes(String(req.body.removeImage).toLowerCase());
      if (shouldRemove) {
        banner.imageUrl = "";
      }
    }

    if (req.file) {
      banner.imageUrl = toAbsoluteUploadUrl(req, `/uploads/hero-banners/${req.file.filename}`);
    }

    banner.updatedBy = req.user?._id || null;
    await banner.save();

    res.json(toBannerDto(banner));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
