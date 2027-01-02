"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  PRODUCT_CATEGORIES,
  PRODUCT_COLLECTION_TYPES,
  VARIANT_SIZES,
} from "@/lib/validation";
import type { ProductCollectionType } from "@/lib/validation";

export interface AdminProductVariantInput {
  sku: string;
  colorName: string;
  colorHex: string;
  size: string;
  stock: number;
}

export interface AdminProductInput {
  name: string;
  slug: string;
  urduName: string;
  category: string;
  collectionType: ProductCollectionType;
  pricePkr: number;
  compareAtPricePkr: number | null;
  description: string;
  gsm: string;
  weave: string;
  cutLength: string;
  images: string[];
  isActive: boolean;
  isFeatured: boolean;
  variants: AdminProductVariantInput[];
}

export interface AdminProductRecord {
  _id: string;
  name: string;
  slug: string;
  category: string;
  collectionType?: ProductCollectionType;
  pricePkr: number;
  compareAtPricePkr?: number | null;
  description?: string;
  urduTagline?: string;
  gsm?: string;
  weave?: string;
  cutLength?: string;
  images?: string[];
  isActive: boolean;
  isFeatured: boolean;
  variants: AdminProductVariantInput[];
}

const CATEGORY_LABELS: Record<(typeof PRODUCT_CATEGORIES)[number], string> = {
  "egyptian-cotton": "Egyptian Cotton",
  "wash-and-wear": "Summer Wash & Wear",
  "lawn-malmal": "Pure Lawn / Malmal",
  "festive-eid": "Festive & Eid",
};

const SIZE_SKU_CODES: Record<string, string> = {
  "Unstitched 4.5m": "U45",
  "Unstitched 4.75m": "U475",
  S: "S",
  M: "M",
  L: "L",
  XL: "XL",
};

const UNSTITCHED_SIZES = VARIANT_SIZES.filter((size) => size.startsWith("Unstitched"));
const STITCHED_SIZES = VARIANT_SIZES.filter((size) => !size.startsWith("Unstitched"));

const inputClass =
  "w-full border border-brass/60 bg-kora px-3 py-2 text-sm text-charcoal outline-none placeholder:text-charcoal/35 focus:border-bottle disabled:bg-sand/60 disabled:text-charcoal/45";
const labelClass = "text-xs font-bold uppercase tracking-[0.14em] text-charcoal/55";

const MAX_IMAGES = 12;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

interface UploadingFile {
  id: number;
  name: string;
  status: "uploading" | "error";
  message?: string;
}

export function emptyProductForm(): AdminProductInput {
  return {
    name: "",
    slug: "",
    urduName: "",
    category: PRODUCT_CATEGORIES[0],
    collectionType: "unstitched",
    pricePkr: 0,
    compareAtPricePkr: null,
    description: "",
    gsm: "",
    weave: "",
    cutLength: "4.5m",
    images: [],
    isActive: true,
    isFeatured: false,
    variants: [
      {
        sku: "",
        colorName: "",
        colorHex: "#B89B72",
        size: "Unstitched 4.5m",
        stock: 10,
      },
    ],
  };
}

export function productToForm(product: AdminProductRecord): AdminProductInput {
  const sizes = product.variants.map((variant) => variant.size);
  const hasUnstitched = sizes.some((size) => size.startsWith("Unstitched"));
  const hasStitched = sizes.some((size) => !size.startsWith("Unstitched"));

  return {
    name: product.name,
    slug: product.slug,
    urduName: product.urduTagline ?? "",
    category: product.category,
    collectionType:
      product.collectionType ?? (hasUnstitched && !hasStitched ? "unstitched" : hasStitched && !hasUnstitched ? "stitched" : "unstitched"),
    pricePkr: product.pricePkr,
    compareAtPricePkr: product.compareAtPricePkr ?? null,
    description: product.description ?? "",
    gsm: product.gsm ?? "",
    weave: product.weave ?? "",
    cutLength: product.cutLength ?? "4.5m",
    images: product.images ?? [],
    isActive: product.isActive,
    isFeatured: product.isFeatured ?? false,
    variants: product.variants.map((variant) => ({ ...variant })),
  };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function initials(value: string, count = 2): string {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, count);
}

function suggestSku(productName: string, variant: AdminProductVariantInput): string {
  const code = initials(productName, 3) || "PRD";
  const color = initials(variant.colorName, 3) || "CLR";
  const size = SIZE_SKU_CODES[variant.size] ?? variant.size.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  return `${code}-${color}-${size}`;
}

function toNumber(value: string): number | null {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

interface Props {
  open: boolean;
  product: AdminProductRecord | null;
  onClose: () => void;
  onSaved: (product: AdminProductRecord) => void;
  onError: (message: string) => void;
}

export function ProductFormModal({ open, product, onClose, onSaved, onError }: Props) {
  const isEdit = product !== null;
  const [form, setForm] = useState<AdminProductInput>(() => (product ? productToForm(product) : emptyProductForm()));
  const [slugEdited, setSlugEdited] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [imageDraft, setImageDraft] = useState("");
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadIdRef = useRef(0);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setForm(product ? productToForm(product) : emptyProductForm());
    setSlugEdited(!!product);
    setError("");
    setImageDraft("");
    setUploadingFiles([]);
    setIsDragging(false);
    setSaving(false);
    const timer = window.setTimeout(() => nameRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [open, product]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  const allowedSizes = useMemo(
    () => (form.collectionType === "unstitched" ? UNSTITCHED_SIZES : STITCHED_SIZES),
    [form.collectionType]
  );

  const duplicateSkus = useMemo(() => {
    const seen = new Map<string, number>();
    form.variants.forEach((variant) => {
      const key = variant.sku.trim().toLowerCase();
      if (key) seen.set(key, (seen.get(key) ?? 0) + 1);
    });
    return new Set(
      Array.from(seen.entries())
        .filter(([, count]) => count > 1)
        .map(([sku]) => sku)
    );
  }, [form.variants]);

  const sizeMismatch = useMemo(() => {
    if (form.collectionType === "unstitched") {
      return form.variants.some((variant) => !UNSTITCHED_SIZES.includes(variant.size as (typeof UNSTITCHED_SIZES)[number]));
    }
    return form.variants.some((variant) => !STITCHED_SIZES.includes(variant.size as (typeof STITCHED_SIZES)[number]));
  }, [form.collectionType, form.variants]);

  if (!open) return null;

  function patch<K extends keyof AdminProductInput>(key: K, value: AdminProductInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function patchVariant(index: number, values: Partial<AdminProductVariantInput>) {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant, position) =>
        position === index ? { ...variant, ...values } : variant
      ),
    }));
  }

  function addVariant() {
    setForm((current) => {
      const size = current.collectionType === "unstitched" ? "Unstitched 4.5m" : "M";
      const variant: AdminProductVariantInput = {
        sku: "",
        colorName: "",
        colorHex: "#B89B72",
        size,
        stock: 10,
      };
      return { ...current, variants: [...current.variants, { ...variant, sku: suggestSku(current.name, variant) }] };
    });
  }

  function removeVariant(index: number) {
    setForm((current) => ({
      ...current,
      variants: current.variants.filter((_, position) => position !== index),
    }));
  }

  function moveVariant(index: number, direction: -1 | 1) {
    setForm((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.variants.length) return current;
      const variants = [...current.variants];
      [variants[index], variants[target]] = [variants[target], variants[index]];
      return { ...current, variants };
    });
  }

  function addImage() {
    const url = imageDraft.trim();
    if (!url) return;
    if (!/^https?:\/\//.test(url)) {
      setError("Image URL must start with http:// or https://");
      return;
    }
    setForm((current) => ({ ...current, images: [...current.images, url] }));
    setImageDraft("");
    setError("");
  }

  function removeImage(index: number) {
    setForm((current) => ({ ...current, images: current.images.filter((_, position) => position !== index) }));
  }

  function moveImage(index: number, direction: -1 | 1) {
    setForm((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.images.length) return current;
      const images = [...current.images];
      [images[index], images[target]] = [images[target], images[index]];
      return { ...current, images };
    });
  }

  async function uploadFile(file: File, entryId: number) {
    const body = new FormData();
    body.append("file", file);
    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body });
      const json = (await res.json().catch(() => null)) as
        | { success: boolean; data?: { url?: string }; error?: string }
        | null;
      const url = json?.data?.url;
      if (!res.ok || !json?.success || !url) {
        throw new Error(json?.error ?? "Upload failed.");
      }
      setForm((current) =>
        current.images.length >= MAX_IMAGES
          ? current
          : { ...current, images: [...current.images, url] }
      );
      setUploadingFiles((current) => current.filter((item) => item.id !== entryId));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Upload failed.";
      setUploadingFiles((current) =>
        current.map((item) =>
          item.id === entryId ? { ...item, status: "error", message } : item
        )
      );
      onError(`${file.name}: ${message}`);
    }
  }

  function handleFiles(fileList: FileList | File[] | null) {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const pending = uploadingFiles.filter((item) => item.status === "uploading").length;
    let remaining = MAX_IMAGES - form.images.length - pending;

    for (const file of files) {
      if (remaining <= 0) {
        onError(`Image limit is ${MAX_IMAGES} — extra files were skipped.`);
        break;
      }
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        onError(`${file.name}: only JPEG, PNG, WebP, or AVIF images are allowed.`);
        continue;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        onError(`${file.name}: image must be 5 MB or smaller.`);
        continue;
      }
      remaining -= 1;
      const id = ++uploadIdRef.current;
      setUploadingFiles((current) => [...current, { id, name: file.name, status: "uploading" }]);
      void uploadFile(file, id);
    }
  }

  function dismissUpload(id: number) {
    setUploadingFiles((current) => current.filter((item) => item.id !== id));
  }

  async function save() {
    setError("");

    const price = toNumber(String(form.pricePkr));
    const compareAt = form.compareAtPricePkr === null ? null : Number(form.compareAtPricePkr);

    if (!form.name.trim()) return setError("Title is required.");
    if (form.description.trim().length < 10) return setError("Description must be at least 10 characters.");
    if (price === null || !Number.isInteger(price) || price < 0) return setError("Price must be a whole PKR amount.");
    if (compareAt !== null && (!Number.isInteger(compareAt) || compareAt <= price)) {
      return setError("Compare-at price must be a whole PKR amount higher than the price.");
    }
    if (form.variants.length === 0) return setError("Add at least one variant.");

    for (const [index, variant] of form.variants.entries()) {
      if (!variant.colorName.trim()) return setError(`Variant ${index + 1}: color name is required.`);
      if (!variant.sku.trim()) return setError(`Variant ${index + 1}: SKU is required.`);
      if (!/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(variant.colorHex)) {
        return setError(`Variant ${index + 1}: use a hex color like #B89B72.`);
      }
      if (!Number.isInteger(variant.stock) || variant.stock < 0) {
        return setError(`Variant ${index + 1}: stock must be a whole number of 0 or more.`);
      }
    }
    if (duplicateSkus.size > 0) {
      return setError(`Duplicate SKU(s): ${Array.from(duplicateSkus).join(", ")}.`);
    }

    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      ...(isEdit ? {} : { slug: form.slug.trim() || undefined }),
      urduName: form.urduName.trim() || undefined,
      category: form.category,
      collectionType: form.collectionType,
      pricePkr: price,
      compareAtPricePkr: compareAt,
      description: form.description.trim(),
      gsm: form.gsm.trim() || undefined,
      weave: form.weave.trim() || undefined,
      cutLength: form.cutLength.trim() || undefined,
      images: form.images,
      isActive: form.isActive,
      isFeatured: form.isFeatured,
      variants: form.variants.map((variant) => ({
        sku: variant.sku.trim(),
        colorName: variant.colorName.trim(),
        colorHex: variant.colorHex.trim(),
        size: variant.size,
        stock: variant.stock,
      })),
    };

    setSaving(true);
    try {
      const res = await fetch(isEdit ? `/api/admin/products/${product._id}` : "/api/admin/products", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => null)) as
        | { success: boolean; data?: { product: AdminProductRecord }; error?: string }
        | null;
      if (!res.ok || !json?.success || !json.data) {
        throw new Error(json?.error ?? "Unable to save product.");
      }
      onSaved(json.data.product);
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to save product.";
      setError(message);
      onError(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-charcoal/45" role="dialog" aria-modal="true" aria-label={isEdit ? "Edit product" : "Add product"}>
      <div className="flex h-full w-full max-w-3xl flex-col bg-kora shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-brass/40 bg-kora px-5 py-5 sm:px-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-brass">Soot &amp; Co.</p>
            <h2 className="mt-1 font-serif text-2xl text-bottle sm:text-3xl">
              {isEdit ? "Edit Product" : "Add Product"}
            </h2>
            <p className="mt-1 text-xs text-charcoal/55">
              {isEdit ? `Slug: /product/${form.slug || product?.slug}` : "New catalogue entry — appears on the storefront once active."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product form"
            className="border border-brass/50 bg-white/60 p-2 text-charcoal transition hover:border-bottle hover:text-bottle"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">
          <div className="space-y-6">
            {error && (
              <div className="border border-red-800/25 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>
            )}

            <section className="border border-brass/40 bg-white/75 p-5">
              <h3 className={labelClass}>Basic Info</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="product-name" className={labelClass}>Title</label>
                  <input
                    id="product-name"
                    ref={nameRef}
                    value={form.name}
                    onChange={(event) => {
                      const name = event.target.value;
                      patch("name", name);
                      if (!slugEdited) patch("slug", slugify(name));
                    }}
                    placeholder="Saawan Egyptian Cotton Suit"
                    className={`${inputClass} mt-2`}
                  />
                </div>
                <div>
                  <label htmlFor="product-urdu" className={labelClass}>Urdu Name (optional)</label>
                  <input
                    id="product-urdu"
                    dir="rtl"
                    value={form.urduName}
                    onChange={(event) => patch("urduName", event.target.value)}
                    placeholder="سواں مصری کاٹن سوٹ"
                    className={`${inputClass} mt-2 font-urdu`}
                  />
                </div>
                <div>
                  <label htmlFor="product-slug" className={labelClass}>Slug</label>
                  <input
                    id="product-slug"
                    value={form.slug}
                    disabled={isEdit}
                    onChange={(event) => {
                      setSlugEdited(true);
                      patch("slug", slugify(event.target.value));
                    }}
                    placeholder="saawan-egyptian-cotton-suit"
                    className={`${inputClass} mt-2 font-mono text-xs`}
                  />
                  <p className="mt-1 text-[11px] text-charcoal/50">
                    {isEdit
                      ? "Slug is permanent — it is the product URL."
                      : "Auto-filled from the title. Leave blank on create to generate a unique slug."}
                  </p>
                </div>
                <div>
                  <label htmlFor="product-category" className={labelClass}>Category</label>
                  <select
                    id="product-category"
                    value={form.category}
                    onChange={(event) => patch("category", event.target.value)}
                    className={`${inputClass} mt-2`}
                  >
                    {PRODUCT_CATEGORIES.map((category) => (
                      <option key={category} value={category}>{CATEGORY_LABELS[category]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className={labelClass}>Collection Type</span>
                  <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Collection type">
                    {PRODUCT_COLLECTION_TYPES.map((type) => (
                      <button
                        key={type}
                        type="button"
                        role="radio"
                        aria-checked={form.collectionType === type}
                        onClick={() => patch("collectionType", type)}
                        className={`border px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] transition ${
                          form.collectionType === type
                            ? "border-bottle bg-bottle text-kora"
                            : "border-brass/50 bg-kora text-charcoal/70 hover:border-bottle hover:text-bottle"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="product-description" className={labelClass}>Description</label>
                  <textarea
                    id="product-description"
                    value={form.description}
                    onChange={(event) => patch("description", event.target.value)}
                    rows={4}
                    placeholder="Fabric story, drape, and occasion…"
                    className={`${inputClass} mt-2 resize-y`}
                  />
                </div>
              </div>
            </section>

            <section className="border border-brass/40 bg-white/75 p-5">
              <h3 className={labelClass}>Pricing (whole PKR)</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="product-price" className={labelClass}>Price (PKR)</label>
                  <input
                    id="product-price"
                    type="number"
                    min={0}
                    step={1}
                    value={form.pricePkr || ""}
                    onChange={(event) => patch("pricePkr", Number(event.target.value) || 0)}
                    placeholder="8900"
                    className={`${inputClass} mt-2`}
                  />
                </div>
                <div>
                  <label htmlFor="product-compare" className={labelClass}>Compare-at Price (optional)</label>
                  <input
                    id="product-compare"
                    type="number"
                    min={0}
                    step={1}
                    value={form.compareAtPricePkr ?? ""}
                    onChange={(event) => {
                      const raw = event.target.value;
                      patch("compareAtPricePkr", raw === "" ? null : Number(raw));
                    }}
                    placeholder="Shown struck-through on sale"
                    className={`${inputClass} mt-2`}
                  />
                </div>
              </div>
            </section>

            <section className="border border-brass/40 bg-white/75 p-5">
              <h3 className={labelClass}>Storefront Flags</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="flex items-center gap-3 border border-brass/50 bg-kora px-3 py-3 text-sm text-charcoal">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(event) => patch("isActive", event.target.checked)}
                    className="h-4 w-4 accent-[#1B3B2B]"
                  />
                  Active on Storefront
                </label>
                <label className="flex items-center gap-3 border border-brass/50 bg-kora px-3 py-3 text-sm text-charcoal">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(event) => patch("isFeatured", event.target.checked)}
                    className="h-4 w-4 accent-[#1B3B2B]"
                  />
                  Featured on Home
                </label>
              </div>
            </section>

            <section className="border border-brass/40 bg-white/75 p-5">
              <h3 className={labelClass}>Fabric Specs</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="product-gsm" className={labelClass}>GSM</label>
                  <input
                    id="product-gsm"
                    value={form.gsm}
                    onChange={(event) => patch("gsm", event.target.value)}
                    placeholder="120"
                    className={`${inputClass} mt-2`}
                  />
                </div>
                <div>
                  <label htmlFor="product-weave" className={labelClass}>Weave / Fabric Note</label>
                  <input
                    id="product-weave"
                    value={form.weave}
                    onChange={(event) => patch("weave", event.target.value)}
                    placeholder="Featherlight Giza 87 weave"
                    className={`${inputClass} mt-2`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="product-cut" className={labelClass}>Cut Length</label>
                  <input
                    id="product-cut"
                    value={form.cutLength}
                    onChange={(event) => patch("cutLength", event.target.value)}
                    placeholder={form.collectionType === "unstitched" ? "4.5m" : "S – XL"}
                    className={`${inputClass} mt-2 sm:max-w-xs`}
                  />
                  <p className="mt-1 text-[11px] text-charcoal/50">
                    Defaults to 4.5m for unstitched pieces.
                  </p>
                </div>
              </div>
            </section>

            <section className="border border-brass/40 bg-white/75 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className={labelClass}>Images</h3>
                  <p className="mt-1 text-[11px] text-charcoal/55">
                    Upload photos or paste image URLs. First image is the cover.
                  </p>
                </div>
                <span className="text-xs text-charcoal/55">{form.images.length} image{form.images.length === 1 ? "" : "s"}</span>
              </div>

              {form.images.length > 0 && (
                <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {form.images.map((image, index) => (
                    <li key={`${image}-${index}`} className="border border-brass/40 bg-kora p-2">
                      <div className="relative aspect-[4/5] overflow-hidden bg-sand">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={image} alt="" className="h-full w-full object-cover" />
                        {index === 0 && (
                          <span className="absolute left-1 top-1 bg-bottle px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-kora">
                            Cover
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-1">
                        <div className="flex gap-1">
                          <button type="button" onClick={() => moveImage(index, -1)} disabled={index === 0} aria-label="Move image up" className="border border-brass/50 p-1 text-charcoal transition hover:border-bottle hover:text-bottle disabled:opacity-30">
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button type="button" onClick={() => moveImage(index, 1)} disabled={index === form.images.length - 1} aria-label="Move image down" className="border border-brass/50 p-1 text-charcoal transition hover:border-bottle hover:text-bottle disabled:opacity-30">
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                        <button type="button" onClick={() => removeImage(index)} aria-label="Remove image" className="border border-red-800/30 p-1 text-red-800 transition hover:bg-red-50">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={(event) => {
                  if (event.currentTarget === event.target) setIsDragging(false);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  setIsDragging(false);
                  handleFiles(event.dataTransfer.files);
                }}
                className={`mt-4 flex flex-col items-center justify-center gap-2 border border-dashed px-4 py-6 text-center transition ${
                  isDragging
                    ? "border-bottle bg-bottle/5"
                    : "border-brass/60 bg-kora hover:border-bottle/60"
                }`}
              >
                <Upload className="h-5 w-5 text-brass" />
                <p className="text-xs text-charcoal/60">
                  Drag &amp; drop photos here, or
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={form.images.length + uploadingFiles.filter((item) => item.status === "uploading").length >= MAX_IMAGES}
                  className="inline-flex items-center gap-2 border border-bottle/30 bg-white/70 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-bottle transition hover:bg-bottle hover:text-kora disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ImagePlus className="h-4 w-4" />
                  Upload Photos
                </button>
                <p className="text-[11px] text-charcoal/45">
                  JPEG, PNG, WebP, or AVIF · max 5 MB each · up to {MAX_IMAGES} images
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    handleFiles(event.target.files);
                    event.target.value = "";
                  }}
                />
              </div>

              {uploadingFiles.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {uploadingFiles.map((item) => (
                    <li
                      key={item.id}
                      className={`flex items-center justify-between gap-3 border px-3 py-2 text-xs ${
                        item.status === "error"
                          ? "border-red-800/30 bg-red-50 text-red-800"
                          : "border-brass/40 bg-kora text-charcoal/70"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {item.status === "uploading" ? (
                          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-bottle" />
                        ) : (
                          <X className="h-3.5 w-3.5 shrink-0 text-red-800" />
                        )}
                        <span className="truncate">{item.name}</span>
                        {item.status === "error" && item.message && (
                          <span className="truncate text-red-800/80">— {item.message}</span>
                        )}
                      </span>
                      {item.status === "error" && (
                        <button
                          type="button"
                          onClick={() => dismissUpload(item.id)}
                          aria-label={`Dismiss ${item.name}`}
                          className="shrink-0 text-red-800/60 transition hover:text-red-800"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-4 flex gap-2">
                <input
                  value={imageDraft}
                  onChange={(event) => setImageDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addImage();
                    }
                  }}
                  placeholder="https://res.cloudinary.com/.../image.jpg"
                  className={`${inputClass} font-mono text-xs`}
                  aria-label="Image URL"
                />
                <button
                  type="button"
                  onClick={addImage}
                  className="inline-flex shrink-0 items-center gap-2 border border-bottle/30 bg-kora px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-bottle transition hover:bg-bottle hover:text-kora"
                >
                  <ImagePlus className="h-4 w-4" />
                  Add
                </button>
              </div>
            </section>

            <section className="border border-brass/40 bg-white/75 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className={labelClass}>Variants</h3>
                  <p className="mt-1 text-[11px] text-charcoal/55">
                    One row per colour × size. SKUs must be unique across the whole catalogue.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addVariant}
                  className="inline-flex items-center gap-2 border border-bottle/30 bg-kora px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-bottle transition hover:bg-bottle hover:text-kora"
                >
                  <Plus className="h-4 w-4" />
                  Add Variant
                </button>
              </div>

              {sizeMismatch && (
                <p className="mt-3 border border-amber-700/25 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  Some rows use a size that does not belong to the {form.collectionType} collection. Update them before saving.
                </p>
              )}

              <div className="mt-4 space-y-3">
                {form.variants.map((variant, index) => {
                  const skuKey = variant.sku.trim().toLowerCase();
                  const isDuplicate = skuKey !== "" && duplicateSkus.has(skuKey);
                  return (
                    <div key={index} className={`border p-3 ${isDuplicate ? "border-red-800/40 bg-red-50/50" : "border-brass/40 bg-kora"}`}>
                      <div className="grid gap-3 sm:grid-cols-[1.2fr_1fr_0.9fr_1.2fr_0.8fr_auto]">
                        <div>
                          <label className={labelClass}>Color Name</label>
                          <input
                            value={variant.colorName}
                            onChange={(event) => patchVariant(index, { colorName: event.target.value })}
                            placeholder="Ivory"
                            className={`${inputClass} mt-1.5`}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Color Hex</label>
                          <div className="mt-1.5 flex items-center gap-2">
                            <input
                              type="color"
                              value={/^#[0-9a-fA-F]{6}$/.test(variant.colorHex) ? variant.colorHex : "#B89B72"}
                              onChange={(event) => patchVariant(index, { colorHex: event.target.value })}
                              className="h-9 w-9 shrink-0 cursor-pointer border border-brass/50 bg-kora p-0.5"
                              aria-label={`Color picker for variant ${index + 1}`}
                            />
                            <input
                              value={variant.colorHex}
                              onChange={(event) => patchVariant(index, { colorHex: event.target.value })}
                              placeholder="#B89B72"
                              className={`${inputClass} font-mono text-xs`}
                            />
                          </div>
                        </div>
                        <div>
                          <label className={labelClass}>Size</label>
                          <select
                            value={variant.size}
                            onChange={(event) => patchVariant(index, { size: event.target.value })}
                            className={`${inputClass} mt-1.5`}
                          >
                            {allowedSizes.map((size) => (
                              <option key={size} value={size}>{size}</option>
                            ))}
                            {!allowedSizes.includes(variant.size as (typeof allowedSizes)[number]) && (
                              <option value={variant.size}>{variant.size} (other collection)</option>
                            )}
                          </select>
                        </div>
                        <div>
                          <label className={labelClass}>SKU</label>
                          <input
                            value={variant.sku}
                            onChange={(event) => patchVariant(index, { sku: event.target.value })}
                            onBlur={() => {
                              if (!variant.sku.trim() && (variant.colorName.trim() || form.name.trim())) {
                                patchVariant(index, { sku: suggestSku(form.name, variant) });
                              }
                            }}
                            placeholder={suggestSku(form.name, variant)}
                            className={`${inputClass} mt-1.5 font-mono text-xs ${isDuplicate ? "border-red-800/60" : ""}`}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Stock</label>
                          <input
                            type="number"
                            min={0}
                            step={1}
                            value={variant.stock}
                            onChange={(event) => patchVariant(index, { stock: Number(event.target.value) || 0 })}
                            className={`${inputClass} mt-1.5`}
                          />
                        </div>
                        <div className="flex items-end justify-end gap-1">
                          <button type="button" onClick={() => moveVariant(index, -1)} disabled={index === 0} aria-label="Move variant up" className="border border-brass/50 p-2 text-charcoal transition hover:border-bottle hover:text-bottle disabled:opacity-30">
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => moveVariant(index, 1)} disabled={index === form.variants.length - 1} aria-label="Move variant down" className="border border-brass/50 p-2 text-charcoal transition hover:border-bottle hover:text-bottle disabled:opacity-30">
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeVariant(index)}
                            disabled={form.variants.length === 1}
                            aria-label="Remove variant"
                            className="border border-red-800/30 p-2 text-red-800 transition hover:bg-red-50 disabled:opacity-30"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      {isDuplicate && (
                        <p className="mt-2 text-[11px] font-semibold text-red-800">
                          This SKU is duplicated within the product.
                        </p>
                      )}
                    </div>
                  );
                })}
                {form.variants.length === 0 && (
                  <div className="border border-dashed border-brass/50 bg-kora px-4 py-8 text-center text-sm text-charcoal/55">
                    No variants yet — add at least one colour/size row.
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>

        <footer className="flex flex-col gap-3 border-t border-brass/40 bg-kora px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 border border-brass/60 bg-white/70 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-charcoal transition hover:border-bottle hover:text-bottle disabled:opacity-60"
          >
            <ChevronLeft className="h-4 w-4" />
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 bg-bottle px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-kora transition hover:bg-charcoal disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? "Save Changes" : "Create Product"}
          </button>
        </footer>
      </div>
    </div>
  );
}
