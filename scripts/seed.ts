/**
 * Seed script — populates the Product collection from lib/mockProducts.ts.
 *
 * Run:  npm run seed
 * Requires MONGODB_URI in .env.local (or the environment).
 * Upserts on `slug`, so it is safe to re-run.
 */

// Load env files before anything touches process.env (Node >= 20.12).
for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile?.(file);
  } catch {
    // file missing — ignore
  }
}

import mongoose from "mongoose";
import { connectDB } from "../lib/db";
import { mockProducts, URDU_CATEGORY_TAGLINES } from "../lib/mockProducts";
import { skuForSize } from "../lib/types";
import { Product, type ProductCategory, type VariantSize } from "../models/Product";

const CATEGORY_MAP: Record<string, ProductCategory> = {
  "Egyptian Cotton": "egyptian-cotton",
  "Summer Wash & Wear": "wash-and-wear",
  "Pure Lawn / Malmal": "lawn-malmal",
  "Festive & Eid": "festive-eid",
};

async function main() {
  await connectDB();
  console.log("Connected to MongoDB. Seeding products…");

  for (const p of mockProducts) {
    const category = CATEGORY_MAP[p.category];
    if (!category) {
      console.warn(`  ! skipping ${p.slug}: unknown category "${p.category}"`);
      continue;
    }

    const variants = p.variants.flatMap((v) =>
      p.sizes.map((s) => ({
        sku: skuForSize(v.sku, s.value),
        colorName: v.colorName,
        colorHex: v.hex,
        size: s.label as VariantSize,
        stock: v.stock,
        images: p.images,
      }))
    );

    await Product.findOneAndUpdate(
      { slug: p.slug },
      {
        $set: {
          name: p.name,
          slug: p.slug,
          category,
          description: p.description,
          urduTagline: URDU_CATEGORY_TAGLINES[p.category],
          pricePkr: p.price,
          gsm: p.gsm != null ? String(p.gsm) : undefined,
          cutLength: "4.5m",
          careNotes: p.careNotes.join("\n"),
          isFeatured: p.badge === "Best Seller" || p.badge === "New Drop",
          isActive: true,
          variants,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    console.log(`  ✓ ${p.slug} (${variants.length} variants)`);
  }

  console.log("Done.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
