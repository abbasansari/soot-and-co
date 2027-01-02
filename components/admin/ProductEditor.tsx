"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  Copy,
  Eye,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { ConfirmDialog, OverflowMenu } from "@/components/admin/shared";
import {
  readApi,
  type AdminProduct,
} from "@/components/admin/types";
import {
  PRODUCT_CATEGORIES,
  PRODUCT_COLLECTION_TYPES,
  VARIANT_SIZES,
} from "@/lib/validation";
import type { ProductCollectionType, ProductStatus } from "@/lib/validation";

export interface AdminProductVariantInput {
  key: string;
  sku: string;
  colorName: string;
  colorHex: string;
  size: string;
  stock: number;
  selected: boolean;
}

export interface AdminProductImageItem {
  url: string;
  alt: string;
  colorName: string;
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
  images: AdminProductImageItem[];
  status: ProductStatus;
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

const COLLECTION_TYPE_LABELS: Record<ProductCollectionType, string> = {
  unstitched: "Unstitched",
  stitched: "Stitched",
  both: "Unstitched + Stitched",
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

function sizesFor(collectionType: ProductCollectionType): string[] {
  if (collectionType === "unstitched") return [...UNSTITCHED_SIZES];
  if (collectionType === "stitched") return [...STITCHED_SIZES];
  return [...VARIANT_SIZES];
}

/** Named swatches drawn from the brand's fabric world — cotton neutrals, pine, brass. */
const FABRIC_SWATCHES: Array<{ name: string; hex: string }> = [
  { name: "Ivory", hex: "#F4EFE3" },
  { name: "Sand", hex: "#E6DBC6" },
  { name: "Beige", hex: "#CDBFA2" },
  { name: "Brass", hex: "#B89B72" },
  { name: "Camel", hex: "#A67B4F" },
  { name: "Rust", hex: "#9A4A2F" },
  { name: "Maroon", hex: "#6E2E2A" },
  { name: "Olive", hex: "#6B6B45" },
  { name: "Sage", hex: "#9AA88F" },
  { name: "Deep Pine", hex: "#1B3B2B" },
  { name: "Sky", hex: "#9DB8C9" },
  { name: "Slate", hex: "#5C6B73" },
  { name: "Navy", hex: "#22314A" },
  { name: "Charcoal", hex: "#2B2B28" },
  { name: "Jet Black", hex: "#1A1A18" },
];

const inputClass =
  "w-full border border-brass/60 bg-kora px-3 py-2 text-sm text-charcoal outline-none placeholder:text-charcoal/45 focus:border-bottle disabled:bg-sand/60 disabled:text-charcoal/50";
const labelClass = "text-xs font-bold uppercase tracking-[0.14em] text-charcoal/70";
const helperClass = "mt-1 text-[11px] leading-4 text-charcoal/65";
const fieldErrorClass = "mt-1 text-[11px] font-semibold text-red-800";

const MAX_IMAGES = 12;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

let rowKeyCounter = 0;
function newRowKey(): string {
  rowKeyCounter += 1;
  return `vr-${rowKeyCounter}`;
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
    status: "draft",
    isActive: false,
    isFeatured: false,
    variants: [],
  };
}

export function productToForm(product: AdminProduct): AdminProductInput {
  const sizes = product.variants.map((variant) => variant.size);
  const hasUnstitched = sizes.some((size) => size.startsWith("Unstitched"));
  const hasStitched = sizes.some((size) => !size.startsWith("Unstitched"));
  const metaByUrl = new Map((product.imageMeta ?? []).map((meta) => [meta.url, meta]));

  return {
    name: product.name,
    slug: product.slug,
    urduName: product.urduTagline ?? "",
    category: product.category,
    collectionType:
      product.collectionType ??
      (hasUnstitched && hasStitched ? "both" : hasStitched ? "stitched" : "unstitched"),
    pricePkr: product.pricePkr,
    compareAtPricePkr: product.compareAtPricePkr ?? null,
    description: product.description ?? "",
    gsm: product.gsm ?? "",
    weave: product.weave ?? "",
    cutLength: product.cutLength ?? "4.5m",
    images: (product.images ?? []).map((url) => ({
      url,
      alt: metaByUrl.get(url)?.alt ?? "",
      colorName: metaByUrl.get(url)?.colorName ?? "",
    })),
    status: product.status === "draft" ? "draft" : "published",
    isActive: product.isActive,
    isFeatured: product.isFeatured ?? false,
    variants: product.variants.map((variant) => ({
      key: newRowKey(),
      sku: variant.sku,
      colorName: variant.colorName,
      colorHex: variant.colorHex,
      size: variant.size,
      stock: variant.stock,
      selected: false,
    })),
  };
}

/** Duplicate flow: clone as a new draft with unique-enough SKUs and no slug. */
export function duplicateForm(product: AdminProduct): AdminProductInput {
  const form = productToForm(product);
  form.name = `${product.name} (Copy)`.slice(0, 160);
  form.slug = "";
  form.status = "draft";
  form.isActive = false;
  form.isFeatured = false;
  form.variants = form.variants.map((variant) => ({
    ...variant,
    key: newRowKey(),
    sku: `${variant.sku}-COPY`.slice(0, 60),
    selected: false,
  }));
  return form;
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
    .map((word) => word.replace(/[^a-z0-9]/gi, "")[0] ?? "")
    .filter(Boolean)
    .join("")
    .toUpperCase()
    .slice(0, count);
}

function suggestSku(productName: string, variant: Pick<AdminProductVariantInput, "colorName" | "size">): string {
  const code = initials(productName, 3) || "PRD";
  const color = initials(variant.colorName, 3) || "CLR";
  const size = SIZE_SKU_CODES[variant.size] ?? variant.size.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  return `${code}-${color}-${size}`;
}

/** Keep generated SKUs unique within the form: first collision gains -2, then -3… */
function uniqueSku(base: string, variants: AdminProductVariantInput[]): string {
  const taken = new Set(variants.map((variant) => variant.sku.trim().toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  let suffix = 2;
  for (;;) {
    const candidate = `${base}-${suffix}`;
    if (!taken.has(candidate.toLowerCase())) return candidate;
    suffix += 1;
  }
}

/** Drop editor-only fields (row keys, selection) before comparing or saving. */
function serialize(form: AdminProductInput): string {
  return JSON.stringify({
    ...form,
    variants: form.variants.map((variant) => ({
      sku: variant.sku,
      colorName: variant.colorName,
      colorHex: variant.colorHex,
      size: variant.size,
      stock: variant.stock,
    })),
  });
}

type Errors = Record<string, string>;

function validateForm(form: AdminProductInput, isEdit: boolean): Errors {
  const errors: Errors = {};

  if (form.name.trim().length < 2) errors["name"] = "Title is required (2+ characters).";
  const slug = form.slug.trim();
  if (slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    errors["slug"] = "Lowercase letters, numbers and dashes only.";
  }
  if (isEdit && !slug) errors["slug"] = "Slug is required.";
  if (form.description.trim().length < 10) {
    errors["description"] = "Description needs at least 10 characters.";
  }
  if (!Number.isInteger(form.pricePkr) || form.pricePkr <= 0) {
    errors["pricePkr"] = "Enter a price in whole PKR.";
  }
  if (
    form.compareAtPricePkr !== null &&
    (!Number.isInteger(form.compareAtPricePkr) || form.compareAtPricePkr <= form.pricePkr)
  ) {
    errors["compareAtPricePkr"] = "Must be higher than the price.";
  }

  if (form.variants.length === 0) {
    errors["variants"] = "Add at least one variant.";
  }
  const allowed = sizesFor(form.collectionType);
  const seenSkus = new Map<string, number>();
  form.variants.forEach((variant, index) => {
    const key = variant.sku.trim().toLowerCase();
    if (key) seenSkus.set(key, (seenSkus.get(key) ?? 0) + 1);
    if (!variant.colorName.trim()) {
      errors[`variant-${index}-colorName`] = "Colour name is required.";
    }
    if (!variant.sku.trim()) {
      errors[`variant-${index}-sku`] = "SKU is required.";
    }
    if (!/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(variant.colorHex)) {
      errors[`variant-${index}-colorHex`] = "Use a hex colour like #B89B72.";
    }
    if (!Number.isInteger(variant.stock) || variant.stock < 0) {
      errors[`variant-${index}-stock`] = "Stock must be a whole number of 0 or more.";
    }
    if (!allowed.includes(variant.size)) {
      errors[`variant-${index}-size`] = `Not a ${form.collectionType} size.`;
    }
  });
  form.variants.forEach((variant, index) => {
    const key = variant.sku.trim().toLowerCase();
    if (key && (seenSkus.get(key) ?? 0) > 1) {
      errors[`variant-${index}-sku`] = "This SKU is used more than once.";
    }
  });

  return errors;
}

type SectionId =
  | "basics"
  | "images"
  | "variants"
  | "fabric"
  | "status"
  | "category"
  | "pricing"
  | "featured";

const SECTIONS: Array<{ id: SectionId; label: string; pattern: RegExp }> = [
  { id: "basics", label: "Basics", pattern: /^(name|slug|urduName|description|collectionType)/ },
  { id: "images", label: "Images", pattern: /^image/ },
  { id: "variants", label: "Variants", pattern: /^variant/ },
  { id: "fabric", label: "Fabric", pattern: /^(gsm|weave|cutLength)/ },
  { id: "status", label: "Status", pattern: /^status$/ },
  { id: "category", label: "Category", pattern: /^category/ },
  { id: "pricing", label: "Pricing", pattern: /^(pricePkr|compareAtPricePkr)/ },
  { id: "featured", label: "Featured", pattern: /^isFeatured/ },
];

interface UploadingFile {
  id: number;
  name: string;
  status: "uploading" | "error";
  progress: number;
  message?: string;
}

interface ColourPick {
  name: string;
  hex: string;
}

type PickerTarget = { kind: "generator" } | { kind: "variant"; index: number };

function uploadWithProgress(file: File, onProgress: (percent: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");
    xhr.responseType = "json";
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };
    xhr.onload = () => {
      const json = xhr.response as { success?: boolean; data?: { url?: string }; error?: string } | null;
      const url = json?.data?.url;
      if (xhr.status >= 200 && xhr.status < 300 && json?.success && url) {
        onProgress(100);
        resolve(url);
      } else {
        reject(new Error(json?.error ?? "Upload failed."));
      }
    };
    xhr.onerror = () => reject(new Error("Upload failed."));
    xhr.ontimeout = () => reject(new Error("Upload timed out."));
    const body = new FormData();
    body.append("file", file);
    xhr.send(body);
  });
}

/** Preset fabric swatches plus an optional custom hex fallback. */
function SwatchPopover({
  title,
  onPick,
  onClose,
}: {
  title: string;
  onPick: (hex: string, name: string) => void;
  onClose: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [customHex, setCustomHex] = useState("#B89B72");
  const [customName, setCustomName] = useState("");

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) onClose();
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-label={title}
      className="absolute left-0 top-full z-40 mt-2 w-72 border border-brass/40 bg-kora p-3 shadow-xl"
    >
      <p className={labelClass}>{title}</p>
      <div className="mt-3 grid grid-cols-5 gap-1.5" role="listbox" aria-label="Fabric colours">
        {FABRIC_SWATCHES.map((swatch) => (
          <button
            key={swatch.name}
            type="button"
            role="option"
            aria-selected={false}
            title={swatch.name}
            onClick={() => onPick(swatch.hex, swatch.name)}
            className="group flex flex-col items-center gap-1 p-0.5 transition hover:bg-sand"
          >
            <span
              className="h-8 w-full border border-charcoal/20 transition group-hover:border-bottle"
              style={{ backgroundColor: swatch.hex }}
            />
            <span className="w-full truncate text-center text-[9px] font-bold uppercase tracking-[0.06em] text-charcoal/70">
              {swatch.name}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-3 border-t border-brass/30 pt-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal/70">Custom hex</p>
        <div className="mt-2 flex items-center gap-2">
          <input
            type="color"
            value={customHex}
            onChange={(event) => setCustomHex(event.target.value)}
            aria-label="Pick a custom colour"
            className="h-9 w-9 shrink-0 cursor-pointer border border-brass/50 bg-kora p-0.5"
          />
          <input
            value={customHex}
            onChange={(event) => setCustomHex(event.target.value)}
            aria-label="Custom hex value"
            className={`${inputClass} w-24 font-mono text-xs`}
          />
          <input
            value={customName}
            onChange={(event) => setCustomName(event.target.value)}
            placeholder="Name"
            aria-label="Custom colour name"
            className={`${inputClass} min-w-0 flex-1`}
          />
          <button
            type="button"
            onClick={() => {
              if (/^#[0-9a-fA-F]{6}$/.test(customHex)) {
                onPick(customHex, customName.trim() || "Custom");
              }
            }}
            className="shrink-0 border border-bottle/30 bg-white/70 px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-bottle transition hover:bg-bottle hover:text-kora"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className={fieldErrorClass}>{message}</p>;
}

function SectionCard({
  id,
  title,
  hint,
  children,
}: {
  id: SectionId;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={`editor-${id}`} className="scroll-mt-36 border border-brass/40 bg-white/75 p-5">
      <h3 className={labelClass}>{title}</h3>
      {hint && <p className={`${helperClass} mt-1`}>{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

interface Props {
  product: AdminProduct | null;
  prefill?: AdminProductInput | null;
  onRequestClose: () => void;
  onSaved: (product: AdminProduct) => void;
  onError: (message: string) => void;
  onDirtyChange: (dirty: boolean) => void;
  onDuplicate?: (product: AdminProduct) => void;
}

export function ProductEditor({
  product,
  prefill,
  onRequestClose,
  onSaved,
  onError,
  onDirtyChange,
  onDuplicate,
}: Props) {
  const isEdit = product !== null;
  const [form, setForm] = useState<AdminProductInput>(() =>
    prefill ?? (product ? productToForm(product) : emptyProductForm())
  );
  const [baseline, setBaseline] = useState("");
  const [slugEdited, setSlugEdited] = useState(isEdit);
  const [slugEditing, setSlugEditing] = useState(false);
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [saving, setSaving] = useState<ProductStatus | null>(null);
  const [serverError, setServerError] = useState("");
  const [serverSkuConflicts, setServerSkuConflicts] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState<{
    title: string;
    body: string;
    confirmLabel: string;
    danger?: boolean;
    action: () => void;
  } | null>(null);
  const [genColors, setGenColors] = useState<ColourPick[]>([]);
  const [genSizes, setGenSizes] = useState<string[]>([]);
  const [bulkStock, setBulkStock] = useState("");
  const [bulkError, setBulkError] = useState("");
  const [picker, setPicker] = useState<PickerTarget | null>(null);
  const [imageDraft, setImageDraft] = useState("");
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const dragImageIndex = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadIdRef = useRef(0);
  const nameRef = useRef<HTMLInputElement>(null);

  // Re-initialise whenever a different product/prefill is mounted.
  useEffect(() => {
    const initial = prefill ?? (product ? productToForm(product) : emptyProductForm());
    setForm(initial);
    setBaseline(serialize(initial));
    setSlugEdited(!!product && !prefill);
    setSlugEditing(false);
    setTouched(new Set());
    setSubmitAttempted(false);
    setSaving(null);
    setServerError("");
    setServerSkuConflicts(new Set());
    setConfirm(null);
    setBulkStock("");
    setBulkError("");
    setPicker(null);
    setImageDraft("");
    setUploadingFiles([]);
    setIsDragging(false);
    const colors = new Map<string, ColourPick>();
    for (const variant of initial.variants) {
      if (variant.colorName && !colors.has(variant.colorName.toLowerCase())) {
        colors.set(variant.colorName.toLowerCase(), { name: variant.colorName, hex: variant.colorHex });
      }
    }
    setGenColors(Array.from(colors.values()));
    setGenSizes(sizesFor(initial.collectionType));
    const timer = window.setTimeout(() => nameRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product, prefill]);

  const dirty = useMemo(() => serialize(form) !== baseline, [form, baseline]);

  useEffect(() => {
    onDirtyChange(dirty);
    return () => onDirtyChange(false);
  }, [dirty, onDirtyChange]);

  useEffect(() => {
    if (!dirty) return;
    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !confirm && !picker) onRequestClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [confirm, picker, onRequestClose]);

  const liveErrors = useMemo(() => validateForm(form, isEdit), [form, isEdit]);
  const showError = useCallback(
    (id: string) => (submitAttempted || touched.has(id) ? liveErrors[id] : undefined),
    [submitAttempted, touched, liveErrors]
  );

  const sectionErrors = useMemo(() => {
    const counts = new Map<SectionId, number>();
    for (const section of SECTIONS) {
      const count = Object.keys(liveErrors).filter((key) => section.pattern.test(key)).length;
      counts.set(section.id, count);
    }
    return counts;
  }, [liveErrors]);

  const allowedSizes = useMemo(() => sizesFor(form.collectionType), [form.collectionType]);

  const colorNames = useMemo(() => {
    const names = new Map<string, string>();
    for (const variant of form.variants) {
      if (variant.colorName.trim() && !names.has(variant.colorName.trim().toLowerCase())) {
        names.set(variant.colorName.trim().toLowerCase(), variant.colorName.trim());
      }
    }
    return Array.from(names.values());
  }, [form.variants]);

  const missingCombos = useMemo(() => {
    const existing = new Set(
      form.variants.map((variant) => `${variant.colorName.trim().toLowerCase()}|${variant.size}`)
    );
    let count = 0;
    for (const color of genColors) {
      for (const size of genSizes) {
        if (!existing.has(`${color.name.toLowerCase()}|${size}`)) count += 1;
      }
    }
    return count;
  }, [form.variants, genColors, genSizes]);

  const selectedVariantCount = useMemo(
    () => form.variants.filter((variant) => variant.selected).length,
    [form.variants]
  );

  const displayStatus: "draft" | "published" | "inactive" = isEdit
    ? form.status === "draft"
      ? "draft"
      : form.isActive
        ? "published"
        : "inactive"
    : "draft";

  const savedSlug = product?.slug ?? "";

  function markTouched(id: string) {
    setTouched((current) => {
      if (current.has(id)) return current;
      const next = new Set(current);
      next.add(id);
      return next;
    });
  }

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

  function patchImage(index: number, values: Partial<AdminProductImageItem>) {
    setForm((current) => ({
      ...current,
      images: current.images.map((image, position) =>
        position === index ? { ...image, ...values } : image
      ),
    }));
  }

  function setCollectionType(type: ProductCollectionType) {
    patch("collectionType", type);
    setGenSizes(sizesFor(type));
    if (type !== "stitched" && !form.cutLength.trim()) {
      patch("cutLength", "4.5m");
    }
  }

  function scrollToSection(id: SectionId) {
    document.getElementById(`editor-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ---------- generator ----------

  function addGenColor(hex: string, name: string) {
    setGenColors((current) =>
      current.some((color) => color.name.toLowerCase() === name.toLowerCase() || color.hex === hex)
        ? current
        : [...current, { name, hex }]
    );
    setPicker(null);
  }

  function removeGenColor(name: string) {
    setGenColors((current) => current.filter((color) => color.name !== name));
  }

  function toggleGenSize(size: string) {
    setGenSizes((current) =>
      current.includes(size) ? current.filter((item) => item !== size) : [...current, size]
    );
  }

  function generateVariants() {
    setForm((current) => {
      const existing = new Set(
        current.variants.map((variant) => `${variant.colorName.trim().toLowerCase()}|${variant.size}`)
      );
      const additions: AdminProductVariantInput[] = [];
      for (const color of genColors) {
        for (const size of genSizes) {
          if (existing.has(`${color.name.toLowerCase()}|${size}`)) continue;
          const variant: AdminProductVariantInput = {
            key: newRowKey(),
            colorName: color.name,
            colorHex: color.hex,
            size,
            stock: 0,
            selected: true,
            sku: "",
          };
          variant.sku = uniqueSku(
            suggestSku(current.name, variant),
            [...current.variants, ...additions]
          );
          additions.push(variant);
        }
      }
      return { ...current, variants: [...current.variants, ...additions] };
    });
  }

  function applyBulkStock() {
    const value = Number(bulkStock);
    if (!Number.isInteger(value) || value < 0) {
      setBulkError("Enter a whole number of 0 or more.");
      return;
    }
    setBulkError("");
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant) =>
        variant.selected ? { ...variant, stock: value } : variant
      ),
    }));
  }

  // ---------- images ----------

  function addImage() {
    const url = imageDraft.trim();
    if (!url) return;
    if (!/^https?:\/\//.test(url)) {
      setServerError("Image URL must start with http:// or https://");
      return;
    }
    setForm((current) => ({
      ...current,
      images: [...current.images, { url, alt: "", colorName: "" }],
    }));
    setImageDraft("");
    setServerError("");
  }

  function removeImage(index: number) {
    setForm((current) => ({ ...current, images: current.images.filter((_, i) => i !== index) }));
  }

  function moveImage(from: number, to: number) {
    setForm((current) => {
      if (to < 0 || to >= current.images.length) return current;
      const images = [...current.images];
      [images[from], images[to]] = [images[to], images[from]];
      return { ...current, images };
    });
  }

  function dismissUpload(id: number) {
    setUploadingFiles((current) => current.filter((item) => item.id !== id));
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
      setUploadingFiles((current) => [
        ...current,
        { id, name: file.name, status: "uploading", progress: 0 },
      ]);
      void (async () => {
        try {
          const url = await uploadWithProgress(file, (progress) =>
            setUploadingFiles((current) =>
              current.map((item) => (item.id === id ? { ...item, progress } : item))
            )
          );
          setForm((current) =>
            current.images.length >= MAX_IMAGES
              ? current
              : { ...current, images: [...current.images, { url, alt: "", colorName: "" }] }
          );
          setUploadingFiles((current) => current.filter((item) => item.id !== id));
        } catch (err) {
          const message = err instanceof Error ? err.message : "Upload failed.";
          setUploadingFiles((current) =>
            current.map((item) =>
              item.id === id ? { ...item, status: "error", message } : item
            )
          );
          onError(`${file.name}: ${message}`);
        }
      })();
    }
  }

  // ---------- save ----------

  function buildPayload(intent: ProductStatus) {
    return {
      name: form.name.trim(),
      slug: form.slug.trim() || undefined,
      urduName: form.urduName.trim() || undefined,
      category: form.category,
      collectionType: form.collectionType,
      pricePkr: form.pricePkr,
      compareAtPricePkr: form.compareAtPricePkr,
      description: form.description.trim(),
      gsm: form.gsm.trim() || undefined,
      weave: form.weave.trim() || undefined,
      cutLength: form.cutLength.trim() || undefined,
      images: form.images.map((image) => image.url),
      imageMeta: form.images
        .filter((image) => image.alt.trim() || image.colorName.trim())
        .map((image) => ({
          url: image.url,
          alt: image.alt.trim() || undefined,
          colorName: image.colorName.trim() || undefined,
        })),
      status: intent,
      // Publishing a draft always takes it live; the "visible" checkbox only
      // governs products that were already published (i.e. the inactive flag).
      ...(intent === "published"
        ? { isActive: form.status === "draft" ? true : form.isActive }
        : {}),
      isFeatured: form.isFeatured,
      variants: form.variants.map((variant) => ({
        sku: variant.sku.trim(),
        colorName: variant.colorName.trim(),
        colorHex: variant.colorHex.trim(),
        size: variant.size,
        stock: variant.stock,
      })),
    };
  }

  async function doSave(intent: ProductStatus) {
    setSaving(intent);
    setServerError("");
    try {
      const res = await fetch(isEdit ? `/api/admin/products/${product._id}` : "/api/admin/products", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload(intent)),
      });
      const saved = await readApi<{ product: AdminProduct }>(res);
      onSaved(saved.product);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to save product.";
      setServerError(message);
      onError(message);
      const skuMatch = message.match(/SKUs already exist on another product: ([^.]+)\./);
      if (skuMatch) {
        setServerSkuConflicts(
          new Set(skuMatch[1].split(",").map((sku) => sku.trim().toLowerCase()))
        );
        scrollToSection("variants");
      }
    } finally {
      setSaving(null);
    }
  }

  function attemptSave(intent: ProductStatus) {
    setSubmitAttempted(true);
    if (Object.keys(liveErrors).length > 0) {
      const first = SECTIONS.find((section) => section.pattern.test(Object.keys(liveErrors)[0]));
      if (first) scrollToSection(first.id);
      return;
    }
    if (isEdit && product.status === "published" && form.slug.trim() && form.slug.trim() !== savedSlug) {
      setConfirm({
        title: "Change the product URL?",
        body: `The slug moves from /product/${savedSlug} to /product/${form.slug.trim()}. Any links or shares pointing at the old URL will break.`,
        confirmLabel: "Change URL",
        danger: true,
        action: () => void doSave(intent),
      });
      return;
    }
    if (isEdit && intent === "draft" && product.status !== "draft" && product.isActive) {
      setConfirm({
        title: "Unpublish this product?",
        body: "Saving as a draft hides it from the storefront until you publish it again.",
        confirmLabel: "Save as draft",
        danger: true,
        action: () => void doSave(intent),
      });
      return;
    }
    void doSave(intent);
  }

  function requestClose() {
    onRequestClose();
  }

  const overflowItems = [
    {
      label: "Preview",
      icon: Eye,
      disabled: !isEdit || !savedSlug,
      onSelect: () => window.open(`/admin/preview/${savedSlug}`, "_blank", "noopener,noreferrer"),
    },
    ...(isEdit && onDuplicate
      ? [{ label: "Duplicate product", icon: Copy, onSelect: () => onDuplicate(product) }]
      : []),
  ];

  return (
    <div className="pb-24 lg:pb-8">
      {/* Editor chrome: back, title, status, utility actions + section jumps. */}
      <div className="sticky top-0 z-30 border-b border-brass/40 bg-kora/95 backdrop-blur">
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={requestClose}
              aria-label="Back to inventory"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-brass/50 bg-white/70 text-charcoal transition hover:border-bottle hover:text-bottle touch-manipulation"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-brass">
                Soot &amp; Co. — Inventory
              </p>
              <h1 className="truncate font-serif text-xl leading-7 text-bottle sm:text-2xl">
                {isEdit ? form.name || "Edit Product" : "New Product"}
              </h1>
            </div>
            <span
              className={`hidden shrink-0 border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] sm:inline-flex ${
                displayStatus === "published"
                  ? "border-emerald-700/20 bg-emerald-50 text-emerald-800"
                  : displayStatus === "draft"
                    ? "border-brass/40 bg-brass/15 text-[#6f5a35]"
                    : "border-charcoal/15 bg-charcoal/5 text-charcoal/80"
              }`}
            >
              {displayStatus}
            </span>
          </div>
          <OverflowMenu
            items={overflowItems}
            label="Product actions"
          />
        </div>
        <nav
          aria-label="Editor sections"
          className="flex gap-2 overflow-x-auto px-4 pb-3 sm:px-6 lg:px-8"
        >
          {SECTIONS.map((section) => {
            const count = sectionErrors.get(section.id) ?? 0;
            return (
              <a
                key={section.id}
                href={`#editor-${section.id}`}
                onClick={(event) => {
                  event.preventDefault();
                  scrollToSection(section.id);
                }}
                className="inline-flex shrink-0 items-center gap-1.5 border border-brass/40 bg-white/60 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-charcoal/70 transition hover:border-bottle hover:text-bottle touch-manipulation"
              >
                {section.label}
                {submitAttempted && count > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-800 px-1 text-[9px] font-bold text-kora">
                    {count}
                  </span>
                )}
              </a>
            );
          })}
        </nav>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-6 lg:px-8">
        {/* ---------- main column ---------- */}
        <div className="space-y-5">
          {serverError && (
            <div className="border border-red-800/25 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
              {serverError}
            </div>
          )}

          <SectionCard id="basics" title="Basic Info">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="product-name" className={labelClass}>Title *</label>
                <input
                  id="product-name"
                  ref={nameRef}
                  value={form.name}
                  onChange={(event) => {
                    const name = event.target.value;
                    patch("name", name);
                    if (!slugEdited) patch("slug", slugify(name));
                  }}
                  onBlur={() => markTouched("name")}
                  placeholder="Saawan Egyptian Cotton Suit"
                  aria-invalid={!!showError("name")}
                  className={`${inputClass} mt-2 ${showError("name") ? "border-red-800/60" : ""}`}
                />
                {/* Slug lives directly under the title with an inline edit toggle. */}
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-charcoal/70">
                  <span className="font-mono">/product/</span>
                  {slugEditing || !isEdit ? (
                    <>
                      <input
                        value={form.slug}
                        onChange={(event) => {
                          setSlugEdited(true);
                          patch("slug", slugify(event.target.value));
                        }}
                        onBlur={() => markTouched("slug")}
                        placeholder="auto-generated"
                        aria-label="Product slug"
                        className="w-52 border border-brass/60 bg-kora px-2 py-1 font-mono text-xs text-charcoal outline-none focus:border-bottle"
                      />
                      {isEdit && (
                        <button
                          type="button"
                          onClick={() => setSlugEditing(false)}
                          className="text-[10px] font-bold uppercase tracking-[0.12em] text-bottle underline underline-offset-2"
                        >
                          Done
                        </button>
                      )}
                      {!isEdit && (
                        <span className="text-charcoal/60">Leave blank to auto-generate.</span>
                      )}
                    </>
                  ) : (
                    <>
                      <span className="font-mono text-charcoal">{form.slug}</span>
                      <button
                        type="button"
                        onClick={() => setSlugEditing(true)}
                        className="text-[10px] font-bold uppercase tracking-[0.12em] text-bottle underline underline-offset-2"
                      >
                        Edit
                      </button>
                    </>
                  )}
                </div>
                <FieldError message={showError("name")} />
                <FieldError message={showError("slug")} />
                {isEdit && product.status === "published" && (
                  <p className={helperClass}>Editing the slug changes the product URL — old links break.</p>
                )}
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
              <div className="sm:col-span-2">
                <span className={labelClass}>Fulfilment / Cut Type</span>
                <div className="mt-2 grid grid-cols-3 gap-2 sm:max-w-md" role="radiogroup" aria-label="Fulfilment type">
                  {PRODUCT_COLLECTION_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      role="radio"
                      aria-checked={form.collectionType === type}
                      onClick={() => setCollectionType(type)}
                      className={`border px-2 py-2 text-[11px] font-bold uppercase tracking-[0.08em] transition touch-manipulation ${
                        form.collectionType === type
                          ? "border-bottle bg-bottle text-kora"
                          : "border-brass/50 bg-kora text-charcoal/70 hover:border-bottle hover:text-bottle"
                      }`}
                    >
                      {COLLECTION_TYPE_LABELS[type]}
                    </button>
                  ))}
                </div>
                <p className={helperClass}>
                  Only the matching sizes are offered in the variants section.
                </p>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="product-description" className={labelClass}>Description *</label>
                <textarea
                  id="product-description"
                  value={form.description}
                  onChange={(event) => patch("description", event.target.value)}
                  onBlur={() => markTouched("description")}
                  rows={4}
                  placeholder="Fabric story, drape, and occasion…"
                  aria-invalid={!!showError("description")}
                  className={`${inputClass} mt-2 resize-y ${showError("description") ? "border-red-800/60" : ""}`}
                />
                <FieldError message={showError("description")} />
              </div>
            </div>
          </SectionCard>

          <SectionCard
            id="images"
            title="Images"
            hint="Upload photos or paste image URLs. First image is the cover; assign a colour to swap the gallery per variant."
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-charcoal/70">
                {form.images.length} image{form.images.length === 1 ? "" : "s"} · drag to reorder or use the arrow buttons
              </span>
            </div>

            {form.images.length > 0 && (
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {form.images.map((image, index) => (
                  <li
                    key={image.url}
                    draggable
                    onDragStart={(event) => {
                      dragImageIndex.current = index;
                      event.dataTransfer.effectAllowed = "move";
                    }}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      if (dragImageIndex.current !== null) {
                        moveImage(dragImageIndex.current, index);
                        dragImageIndex.current = null;
                      }
                    }}
                    onDragEnd={() => {
                      dragImageIndex.current = null;
                    }}
                    className="border border-brass/40 bg-kora p-2"
                  >
                    <div className="relative aspect-[4/5] overflow-hidden bg-sand">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={image.url} alt={image.alt || `Product image ${index + 1}`} className="h-full w-full object-cover" />
                      {index === 0 && (
                        <span className="absolute left-1 top-1 bg-bottle px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-kora">
                          Cover
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-1">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => moveImage(index, index - 1)}
                          disabled={index === 0}
                          aria-label={`Move image ${index + 1} up`}
                          className="border border-brass/50 p-1 text-charcoal transition hover:border-bottle hover:text-bottle disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveImage(index, index + 1)}
                          disabled={index === form.images.length - 1}
                          aria-label={`Move image ${index + 1} down`}
                          className="border border-brass/50 p-1 text-charcoal transition hover:border-bottle hover:text-bottle disabled:opacity-30"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        aria-label={`Remove image ${index + 1}`}
                        className="border border-red-800/30 p-1 text-red-800 transition hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                    <input
                      value={image.alt}
                      onChange={(event) => patchImage(index, { alt: event.target.value })}
                      placeholder="Alt text"
                      aria-label={`Alt text for image ${index + 1}`}
                      className={`${inputClass} mt-2 !px-2 !py-1.5 text-xs`}
                    />
                    <select
                      value={image.colorName}
                      onChange={(event) => patchImage(index, { colorName: event.target.value })}
                      aria-label={`Colour assignment for image ${index + 1}`}
                      className={`${inputClass} mt-2 !px-2 !py-1.5 text-xs`}
                    >
                      <option value="">All colours</option>
                      {colorNames.map((name) => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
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
                isDragging ? "border-bottle bg-bottle/5" : "border-brass/60 bg-kora hover:border-bottle/60"
              }`}
            >
              <Upload className="h-5 w-5 text-brass" />
              <p className="text-xs text-charcoal/70">Drag &amp; drop photos here, or</p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={form.images.length + uploadingFiles.filter((item) => item.status === "uploading").length >= MAX_IMAGES}
                className="inline-flex items-center gap-2 border border-bottle/30 bg-white/70 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-bottle transition hover:bg-bottle hover:text-kora disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ImagePlus className="h-4 w-4" />
                Upload Photos
              </button>
              <p className="text-[11px] text-charcoal/60">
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
                    className={`border px-3 py-2 text-xs ${
                      item.status === "error"
                        ? "border-red-800/30 bg-red-50 text-red-800"
                        : "border-brass/40 bg-kora text-charcoal/70"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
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
                      {item.status === "uploading" ? (
                        <span className="shrink-0 tabular-nums text-charcoal/70">{item.progress}%</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => dismissUpload(item.id)}
                          aria-label={`Dismiss ${item.name}`}
                          className="shrink-0 text-red-800/60 transition hover:text-red-800"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    {item.status === "uploading" && (
                      <div className="mt-2 h-1 w-full bg-sand" role="progressbar" aria-valuenow={item.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`Uploading ${item.name}`}>
                        <div className="h-1 bg-bottle transition-[width]" style={{ width: `${item.progress}%` }} />
                      </div>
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
          </SectionCard>

          <SectionCard
            id="variants"
            title="Variants"
            hint="Pick colours and sizes, then generate the missing rows. SKUs must be unique across the whole catalogue."
          >
            {/* Matrix generator */}
            <div className="border border-brass/40 bg-sand/50 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal/70">
                Variant generator
              </p>
              <div className="mt-3">
                <p className="text-[11px] font-semibold text-charcoal/75">Colours</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {genColors.map((color) => (
                    <span
                      key={color.name}
                      className="inline-flex items-center gap-2 border border-brass/50 bg-kora py-1 pl-1.5 pr-2 text-xs text-charcoal"
                    >
                      <span className="h-4 w-4 border border-charcoal/20" style={{ backgroundColor: color.hex }} />
                      {color.name}
                      <button
                        type="button"
                        onClick={() => removeGenColor(color.name)}
                        aria-label={`Remove ${color.name}`}
                        className="text-charcoal/60 transition hover:text-red-800"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  <span className="relative">
                    <button
                      type="button"
                      onClick={() => setPicker(picker?.kind === "generator" ? null : { kind: "generator" })}
                      aria-expanded={picker?.kind === "generator"}
                      className="inline-flex items-center gap-1.5 border border-dashed border-brass/60 bg-kora px-2.5 py-1.5 text-xs font-bold uppercase tracking-[0.1em] text-bottle transition hover:border-bottle"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add colour
                    </button>
                    {picker?.kind === "generator" && (
                      <SwatchPopover
                        title="Choose a colour"
                        onPick={addGenColor}
                        onClose={() => setPicker(null)}
                      />
                    )}
                  </span>
                </div>
              </div>
              <div className="mt-4">
                <p className="text-[11px] font-semibold text-charcoal/75">Sizes</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {allowedSizes.map((size) => (
                    <label
                      key={size}
                      className={`inline-flex cursor-pointer items-center gap-2 border px-2.5 py-1.5 text-xs transition ${
                        genSizes.includes(size)
                          ? "border-bottle bg-bottle/10 text-bottle"
                          : "border-brass/50 bg-kora text-charcoal/70 hover:border-bottle"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={genSizes.includes(size)}
                        onChange={() => toggleGenSize(size)}
                        className="h-3.5 w-3.5 accent-[#1B3B2B]"
                      />
                      {size}
                    </label>
                  ))}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={generateVariants}
                  disabled={genColors.length === 0 || genSizes.length === 0 || missingCombos === 0}
                  className="inline-flex items-center gap-2 border border-bottle/30 bg-kora px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-bottle transition hover:bg-bottle hover:text-kora disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  Generate {missingCombos > 0 ? `${missingCombos} ` : ""}missing
                </button>
                <p className="text-[11px] text-charcoal/65">
                  {genColors.length} colour{genColors.length === 1 ? "" : "s"} × {genSizes.length} size{genSizes.length === 1 ? "" : "s"} · existing rows are kept
                </p>
              </div>
            </div>

            {/* Bulk stock */}
            {form.variants.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border border-brass/30 bg-kora px-3 py-2">
                <label className="text-[11px] font-semibold text-charcoal/75" htmlFor="bulk-stock">
                  Set stock
                </label>
                <input
                  id="bulk-stock"
                  type="number"
                  min={0}
                  step={1}
                  value={bulkStock}
                  onChange={(event) => setBulkStock(event.target.value)}
                  placeholder="e.g. 10"
                  className={`${inputClass} w-24 !py-1.5`}
                />
                <button
                  type="button"
                  onClick={applyBulkStock}
                  disabled={selectedVariantCount === 0}
                  className="border border-bottle/30 bg-white/70 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-bottle transition hover:bg-bottle hover:text-kora disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Apply to {selectedVariantCount} selected
                </button>
                {bulkError && <span className="text-[11px] font-semibold text-red-800">{bulkError}</span>}
              </div>
            )}

            {liveErrors["variants"] && (submitAttempted || touched.has("variants")) && (
              <p className={`${fieldErrorClass} mt-3`}>{liveErrors["variants"]}</p>
            )}

            {/* Variant rows */}
            <div className="mt-4 space-y-2">
              {form.variants.length > 0 && (
                <div className="hidden grid-cols-[auto_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,0.7fr)_auto] items-center gap-3 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal/70 sm:grid">
                  <label className="flex items-center" aria-label="Select all variants">
                    <input
                      type="checkbox"
                      checked={selectedVariantCount === form.variants.length && form.variants.length > 0}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          variants: current.variants.map((variant) => ({
                            ...variant,
                            selected: event.target.checked,
                          })),
                        }))
                      }
                      className="h-3.5 w-3.5 accent-[#1B3B2B]"
                      aria-label="Select all variants"
                    />
                  </label>
                  <span>Colour</span>
                  <span>Size</span>
                  <span>SKU</span>
                  <span>Stock</span>
                  <span />
                </div>
              )}
              {form.variants.map((variant, index) => {
                const skuConflict = serverSkuConflicts.has(variant.sku.trim().toLowerCase());
                const rowHasError =
                  !!showError(`variant-${index}-colorName`) ||
                  !!showError(`variant-${index}-sku`) ||
                  !!showError(`variant-${index}-colorHex`) ||
                  !!showError(`variant-${index}-stock`) ||
                  !!showError(`variant-${index}-size`) ||
                  skuConflict;
                return (
                  <div
                    key={variant.key}
                    className={`border p-3 ${
                      rowHasError ? "border-red-800/40 bg-red-50/50" : "border-brass/40 bg-kora"
                    }`}
                  >
                    <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,0.7fr)_auto] sm:items-center">
                      <label className="flex items-center sm:justify-center" aria-label={`Select variant row ${index + 1}`}>
                        <input
                          type="checkbox"
                          checked={variant.selected}
                          onChange={(event) => patchVariant(index, { selected: event.target.checked })}
                          className="h-3.5 w-3.5 accent-[#1B3B2B]"
                        />
                      </label>
                      <div className="flex items-center gap-2">
                        <span className="relative shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setPicker(
                                picker?.kind === "variant" && picker.index === index
                                  ? null
                                  : { kind: "variant", index }
                              )
                            }
                            aria-expanded={picker?.kind === "variant" && picker.index === index}
                            aria-label={`Pick colour for row ${index + 1}`}
                            className="h-8 w-8 border border-charcoal/25 transition hover:border-bottle"
                            style={{ backgroundColor: variant.colorHex }}
                          />
                          {picker?.kind === "variant" && picker.index === index && (
                            <SwatchPopover
                              title="Variant colour"
                              onPick={(hex, name) => {
                                patchVariant(index, {
                                  colorHex: hex,
                                  ...(variant.colorName.trim() ? {} : { colorName: name }),
                                });
                                setPicker(null);
                              }}
                              onClose={() => setPicker(null)}
                            />
                          )}
                        </span>
                        <input
                          value={variant.colorName}
                          onChange={(event) => patchVariant(index, { colorName: event.target.value })}
                          onBlur={() => markTouched(`variant-${index}-colorName`)}
                          placeholder="Colour name"
                          aria-label={`Colour name for row ${index + 1}`}
                          className={`${inputClass} !py-1.5 ${showError(`variant-${index}-colorName`) ? "border-red-800/60" : ""}`}
                        />
                      </div>
                      <select
                        value={variant.size}
                        onChange={(event) => patchVariant(index, { size: event.target.value })}
                        aria-label={`Size for row ${index + 1}`}
                        className={`${inputClass} !py-1.5 ${showError(`variant-${index}-size`) ? "border-red-800/60" : ""}`}
                      >
                        {allowedSizes.map((size) => (
                          <option key={size} value={size}>{size}</option>
                        ))}
                        {!allowedSizes.includes(variant.size) && (
                          <option value={variant.size}>{variant.size} (other collection)</option>
                        )}
                      </select>
                      <div className="flex items-center gap-1.5">
                        <input
                          value={variant.sku}
                          onChange={(event) => {
                            patchVariant(index, { sku: event.target.value });
                            setServerSkuConflicts((current) => {
                              if (current.size === 0) return current;
                              const next = new Set(current);
                              next.delete(variant.sku.trim().toLowerCase());
                              return next;
                            });
                          }}
                          onBlur={() => {
                            markTouched(`variant-${index}-sku`);
                            if (!variant.sku.trim() && (variant.colorName.trim() || form.name.trim())) {
                              patchVariant(index, {
                                sku: uniqueSku(suggestSku(form.name, variant), form.variants),
                              });
                            }
                          }}
                          placeholder={suggestSku(form.name, variant)}
                          aria-label={`SKU for row ${index + 1}`}
                          className={`${inputClass} !py-1.5 font-mono text-xs ${
                            showError(`variant-${index}-sku`) || skuConflict ? "border-red-800/60" : ""
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            patchVariant(index, {
                              sku: uniqueSku(suggestSku(form.name, variant), form.variants),
                            })
                          }
                          aria-label={`Suggest SKU for row ${index + 1}`}
                          title="Suggest SKU"
                          className="shrink-0 border border-brass/50 p-1.5 text-charcoal transition hover:border-bottle hover:text-bottle"
                        >
                          <RefreshCw className="h-3 w-3" />
                        </button>
                      </div>
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={variant.stock}
                        onChange={(event) => patchVariant(index, { stock: Number(event.target.value) || 0 })}
                        onBlur={() => markTouched(`variant-${index}-stock`)}
                        aria-label={`Stock for row ${index + 1}`}
                        className={`${inputClass} !py-1.5 ${showError(`variant-${index}-stock`) ? "border-red-800/60" : ""}`}
                      />
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setForm((current) => ({
                              ...current,
                              variants: current.variants.filter((_, i) => i !== index),
                            }))
                          }
                          aria-label={`Remove variant row ${index + 1}`}
                          className="border border-red-800/30 p-1.5 text-red-800 transition hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    {(showError(`variant-${index}-colorName`) ||
                      showError(`variant-${index}-sku`) ||
                      showError(`variant-${index}-colorHex`) ||
                      showError(`variant-${index}-stock`) ||
                      showError(`variant-${index}-size`) ||
                      skuConflict) && (
                      <p className={`${fieldErrorClass} mt-2`}>
                        {showError(`variant-${index}-colorName`) ??
                          showError(`variant-${index}-sku`) ??
                          showError(`variant-${index}-colorHex`) ??
                          showError(`variant-${index}-stock`) ??
                          showError(`variant-${index}-size`) ??
                          "This SKU already exists on another product."}
                      </p>
                    )}
                  </div>
                );
              })}
              {form.variants.length === 0 && (
                <div className="border border-dashed border-brass/50 bg-kora px-4 py-8 text-center text-sm text-charcoal/65">
                  No variants yet — pick colours and sizes above, then generate the rows.
                </div>
              )}
            </div>
          </SectionCard>

          <SectionCard id="fabric" title="Fabric Specs">
            <div className="grid gap-4 sm:grid-cols-2">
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
                  placeholder={form.collectionType === "stitched" ? "S – XL" : "4.5m"}
                  className={`${inputClass} mt-2 sm:max-w-xs`}
                />
                <p className={helperClass}>Defaults to 4.5m for unstitched pieces.</p>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* ---------- side column ---------- */}
        <div className="mt-6 space-y-5 lg:sticky lg:top-36 lg:mt-0">
          <SectionCard id="status" title="Status">
            <span
              className={`inline-flex border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${
                displayStatus === "published"
                  ? "border-emerald-700/20 bg-emerald-50 text-emerald-800"
                  : displayStatus === "draft"
                    ? "border-brass/40 bg-brass/15 text-[#6f5a35]"
                    : "border-charcoal/15 bg-charcoal/5 text-charcoal/80"
              }`}
            >
              {displayStatus}
            </span>
            <p className={`${helperClass} mt-3`}>
              Drafts are hidden from the storefront. Publish to make the product available for sale.
            </p>
            {form.status === "published" && (
              <label className="mt-3 flex items-center gap-3 border border-brass/50 bg-kora px-3 py-3 text-sm text-charcoal">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(event) => patch("isActive", event.target.checked)}
                  className="h-4 w-4 accent-[#1B3B2B]"
                />
                Visible on storefront
              </label>
            )}
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => attemptSave("published")}
                disabled={saving !== null}
                className="inline-flex w-full items-center justify-center gap-2 bg-bottle px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-kora transition hover:bg-charcoal disabled:opacity-60"
              >
                {saving === "published" && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEdit && product.status !== "draft" ? "Save & Publish" : "Publish"}
              </button>
              <button
                type="button"
                onClick={() => attemptSave("draft")}
                disabled={saving !== null}
                className="inline-flex w-full items-center justify-center gap-2 border border-bottle/30 bg-white/70 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-bottle transition hover:bg-bottle hover:text-kora disabled:opacity-60"
              >
                {saving === "draft" && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Draft
              </button>
            </div>
          </SectionCard>

          <SectionCard id="category" title="Category">
            <select
              id="product-category"
              value={form.category}
              onChange={(event) => patch("category", event.target.value)}
              aria-label="Category"
              className={inputClass}
            >
              {PRODUCT_CATEGORIES.map((category) => (
                <option key={category} value={category}>{CATEGORY_LABELS[category]}</option>
              ))}
            </select>
          </SectionCard>

          <SectionCard id="pricing" title="Pricing (whole PKR)">
            <div className="space-y-4">
              <div>
                <label htmlFor="product-price" className={labelClass}>Price (PKR) *</label>
                <input
                  id="product-price"
                  type="number"
                  min={0}
                  step={1}
                  value={form.pricePkr || ""}
                  onChange={(event) => patch("pricePkr", Number(event.target.value) || 0)}
                  onBlur={() => markTouched("pricePkr")}
                  placeholder="8900"
                  aria-invalid={!!showError("pricePkr")}
                  className={`${inputClass} mt-2 ${showError("pricePkr") ? "border-red-800/60" : ""}`}
                />
                <FieldError message={showError("pricePkr")} />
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
                  onBlur={() => markTouched("compareAtPricePkr")}
                  placeholder="Shown struck-through on sale"
                  aria-invalid={!!showError("compareAtPricePkr")}
                  className={`${inputClass} mt-2 ${showError("compareAtPricePkr") ? "border-red-800/60" : ""}`}
                />
                <FieldError message={showError("compareAtPricePkr")} />
              </div>
            </div>
          </SectionCard>

          <SectionCard id="featured" title="Featured">
            <label className="flex items-center gap-3 border border-brass/50 bg-kora px-3 py-3 text-sm text-charcoal">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(event) => patch("isFeatured", event.target.checked)}
                className="h-4 w-4 accent-[#1B3B2B]"
              />
              Feature on the home page
            </label>
          </SectionCard>
        </div>
      </div>

      {/* Sticky save bar on small screens. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-brass/40 bg-kora/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={requestClose}
            aria-label="Back to inventory"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-brass/60 bg-white/70 text-charcoal transition hover:border-bottle hover:text-bottle touch-manipulation"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => attemptSave("draft")}
            disabled={saving !== null}
            className="inline-flex flex-1 items-center justify-center gap-2 border border-bottle/30 bg-white/70 px-3 py-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-bottle transition hover:bg-bottle hover:text-kora disabled:opacity-60"
          >
            {saving === "draft" && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Draft
          </button>
          <button
            type="button"
            onClick={() => attemptSave("published")}
            disabled={saving !== null}
            className="inline-flex flex-1 items-center justify-center gap-2 bg-bottle px-3 py-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-kora transition hover:bg-charcoal disabled:opacity-60"
          >
            {saving === "published" && <Loader2 className="h-4 w-4 animate-spin" />}
            Publish
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.title ?? ""}
        body={confirm?.body ?? ""}
        confirmLabel={confirm?.confirmLabel ?? "Confirm"}
        danger={confirm?.danger}
        onConfirm={() => {
          const action = confirm?.action;
          setConfirm(null);
          action?.();
        }}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
