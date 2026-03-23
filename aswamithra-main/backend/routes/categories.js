const express = require("express");
const Category = require("../models/Category");
const { auth, requireRole } = require("../middleware/auth");

const router = express.Router();

const DEFAULT_CATEGORY_NAMES = [
  "Vegetables",
  "Fruits",
  "Grains",
  "Spices",
  "Pulses",
  "Dairy",
  "Other",
];

const normalizeName = (value) => String(value || "").trim();

const toCategoryDto = (category) => ({
  _id: category._id,
  name: category.name,
  sortOrder: Number(category.sortOrder || 0),
  isActive: Boolean(category.isActive),
  createdAt: category.createdAt,
  updatedAt: category.updatedAt,
});

const ensureDefaultCategories = async () => {
  const existingCount = await Category.countDocuments();
  if (existingCount > 0) return;

  const defaults = DEFAULT_CATEGORY_NAMES.map((name, index) => ({
    name,
    normalizedName: name.toLowerCase(),
    sortOrder: index,
    isActive: true,
  }));

  await Category.insertMany(defaults, { ordered: false }).catch(() => {
    // Ignore duplicate race conditions during parallel startup requests.
  });
};

router.get("/", async (req, res) => {
  try {
    await ensureDefaultCategories();
    const categories = await Category.find({ isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    res.json(categories.map(toCategoryDto));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/admin", auth, requireRole("admin"), async (req, res) => {
  try {
    await ensureDefaultCategories();
    const categories = await Category.find()
      .sort({ isActive: -1, sortOrder: 1, name: 1 })
      .lean();

    res.json(categories.map(toCategoryDto));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/admin", auth, requireRole("admin"), async (req, res) => {
  try {
    const name = normalizeName(req.body?.name);
    if (!name) {
      return res.status(400).json({ error: "Category name is required." });
    }

    const normalizedName = name.toLowerCase();
    const existing = await Category.findOne({ normalizedName });

    if (existing) {
      existing.name = name;
      existing.isActive = true;
      existing.updatedBy = req.user?._id || null;
      if (req.body?.sortOrder !== undefined) {
        existing.sortOrder = Number(req.body.sortOrder) || 0;
      }
      await existing.save();
      return res.json(toCategoryDto(existing));
    }

    const highestSortOrder = await Category.findOne().sort({ sortOrder: -1 }).select("sortOrder");
    const nextSortOrder = Number(highestSortOrder?.sortOrder || 0) + 1;

    const category = await Category.create({
      name,
      sortOrder: req.body?.sortOrder !== undefined ? Number(req.body.sortOrder) || 0 : nextSortOrder,
      isActive: true,
      createdBy: req.user?._id || null,
      updatedBy: req.user?._id || null,
    });

    res.status(201).json(toCategoryDto(category));
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: "Category already exists." });
    }
    res.status(500).json({ error: err.message });
  }
});

router.put("/admin/:id", auth, requireRole("admin"), async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ error: "Category not found." });
    }

    if (req.body?.name !== undefined) {
      const name = normalizeName(req.body.name);
      if (!name) {
        return res.status(400).json({ error: "Category name cannot be empty." });
      }
      category.name = name;
      category.normalizedName = name.toLowerCase();
    }

    if (req.body?.sortOrder !== undefined) {
      category.sortOrder = Number(req.body.sortOrder) || 0;
    }

    if (req.body?.isActive !== undefined) {
      category.isActive = Boolean(req.body.isActive);
    }

    category.updatedBy = req.user?._id || null;
    await category.save();

    res.json(toCategoryDto(category));
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: "Category already exists." });
    }
    res.status(500).json({ error: err.message });
  }
});

router.delete("/admin/:id", auth, requireRole("admin"), async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ error: "Category not found." });
    }

    category.isActive = false;
    category.updatedBy = req.user?._id || null;
    await category.save();

    res.json({ message: "Category disabled successfully.", category: toCategoryDto(category) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
