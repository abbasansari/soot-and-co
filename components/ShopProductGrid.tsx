"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Grid, useGridRef, type CellComponentProps } from "react-window";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/lib/types";

/**
 * Below this count the plain CSS grid is cheaper to render than a virtualized
 * one, so it stays as the fallback for small filtered sets.
 */
const VIRTUALIZE_MIN_ITEMS = 16;

/**
 * Column count mirrors the fallback grid's viewport breakpoints
 * (grid-cols-2 md:grid-cols-3 xl:grid-cols-4). The container itself is capped
 * at max-w-6xl, so the breakpoints are tracked on the viewport while the
 * ResizeObserver-measured container width drives card geometry.
 */
function columnCountForViewport(viewportWidth: number): number {
  if (viewportWidth >= 1280) return 4;
  if (viewportWidth >= 768) return 3;
  return 2;
}

const GAP_X_WIDE = 24; // sm:gap-x-6
const GAP_X_NARROW = 16; // gap-x-4
const GAP_Y = 40; // gap-y-10

/**
 * Space a ProductCard needs below its aspect-[3/4] media block: swatch row,
 * a name that can wrap to two lines, fabric label and price. Slightly
 * generous so tall cards never clip into the row gutter.
 */
const CARD_DETAILS_HEIGHT = 172;
/**
 * Top padding inside each cell so focus rings, hover shadows and the card's
 * media lift (-2px translate) never clip against the cell boundary. The cell's
 * bottom padding is GAP_Y minus this, so top + bottom exactly equal the row
 * gutter — the visual rhythm stays identical and cells never overflow into
 * the next row's hit area.
 */
const CELL_TOP_PAD = 8;

interface CellData {
  products: Product[];
  columns: number;
  gapX: number;
}

function ProductCell({
  columnIndex,
  rowIndex,
  style,
  ariaAttributes,
  products,
  columns,
  gapX,
}: CellComponentProps<CellData>) {
  const product = products[rowIndex * columns + columnIndex];
  if (!product) return null;
  return (
    <div {...ariaAttributes} style={style}>
      <div style={{ padding: `${CELL_TOP_PAD}px ${gapX / 2}px ${GAP_Y - CELL_TOP_PAD}px` }}>
        <ProductCard product={product} />
      </div>
    </div>
  );
}

function PlainProductGrid({ products }: { products: Product[] }) {
  return (
    <ul className="mt-6 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10">
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}

/**
 * Product grid that virtualizes with react-window once the result set is
 * large. The Grid scrolls with the window (scrollElement="window"), so page
 * scroll, keyboard navigation and the content below behave exactly like the
 * CSS grid — only mounted DOM differs.
 *
 * Until the container is measured (SSR + first paint) and for small sets it
 * renders the identical plain <ul>, so hydration is a byte-for-byte match.
 */
export default function ShopProductGrid({ products }: { products: Product[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gridRef = useGridRef(null);
  const skipInitialScrollReset = useRef(true);
  const [containerWidth, setContainerWidth] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(0);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setContainerWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const update = () => setViewportWidth(window.innerWidth);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Filters/sort produce a new products array — bring row 0 back into view.
  useEffect(() => {
    if (skipInitialScrollReset.current) {
      skipInitialScrollReset.current = false;
      return;
    }
    gridRef.current?.scrollToRow({ index: 0, align: "auto", behavior: "instant" });
  }, [products, gridRef]);

  const measured = containerWidth > 0 && viewportWidth > 0;
  const columns = columnCountForViewport(viewportWidth);
  const gapX = viewportWidth >= 640 ? GAP_X_WIDE : GAP_X_NARROW;
  const cardWidth = containerWidth / columns - gapX;
  const rowHeight = Math.ceil(cardWidth * (4 / 3) + CARD_DETAILS_HEIGHT + GAP_Y);
  const rowCount = Math.ceil(products.length / columns);

  const cellProps = useMemo<CellData>(
    () => ({ products, columns, gapX }),
    [products, columns, gapX]
  );

  const virtualize = products.length >= VIRTUALIZE_MIN_ITEMS && measured;

  return (
    <div ref={containerRef}>
      {virtualize ? (
        // Cell padding contributes half of each gutter per side, so the
        // wrapper pulls the outer edges back flush and trims the trailing
        // row gutter (bottom pad = GAP_Y - CELL_TOP_PAD).
        <div
          className="mt-6"
          style={{ marginInline: -gapX / 2, marginBottom: -(GAP_Y - CELL_TOP_PAD) }}
        >
          <Grid
            gridRef={gridRef}
            cellComponent={ProductCell}
            cellProps={cellProps}
            columnCount={columns}
            columnWidth={containerWidth / columns}
            rowCount={rowCount}
            rowHeight={rowHeight}
            overscanCount={2}
            scrollElement="window"
            defaultWidth={containerWidth}
            defaultHeight={800}
            aria-label="Products"
          />
        </div>
      ) : (
        <PlainProductGrid products={products} />
      )}
    </div>
  );
}
