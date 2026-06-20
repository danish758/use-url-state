import { useUrlState } from "use-url-state";

/**
 * Complex test case for useUrlState (the batched version)
 *
 * One useUrlState call manages all 6 fields. No custom serializers
 * needed here — the hook's default JSON serializer already handles
 * strings, numbers, booleans, objects, and arrays correctly.
 *
 * What to verify:
 * - "Apply Quick Filter" updates 3 fields in ONE click handler and
 *   produces ONE url update — all 3 should appear in the URL together.
 */

type Filters = {
  category: string;
  minPrice: number;
  maxPrice: number;
};

type QueryShape = {
  search: string;
  page: number;
  inStockOnly: boolean;
  sortBy: string;
  filters: Filters;
  tags: string[];
};

const defaults: QueryShape = {
  search: "",
  page: 1,
  inStockOnly: false,
  sortBy: "relevance",
  filters: { category: "all", minPrice: 0, maxPrice: 1000 },
  tags: [],
};

export default function ComplexFormTest() {
  const [state, setState] = useUrlState(defaults);
  const { search, page, inStockOnly, sortBy, filters, tags } = state;

  const toggleTag = (tag: string) => {
    if (tags.includes(tag)) {
      setState({ tags: tags.filter((t) => t !== tag) });
    } else {
      setState({ tags: [...tags, tag] });
    }
  };

  // THE FIX IN ACTION: all 3 updates merge into ONE url change.
  const applyQuickFilter = () => {
    setState({
      search: "running shoes",
      sortBy: "price-low-high",
      filters: { category: "shoes", minPrice: 20, maxPrice: 150 },
    });
  };

  const resetAll = () => {
    setState(defaults);
  };

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif", maxWidth: 600 }}>
      <h1>Complex Form — useUrlState (Batched) Test</h1>

      <section style={{ marginTop: "1.5rem" }}>
        <label>
          <strong>Search</strong>
          <br />
          <input
            value={search}
            onChange={(e) => setState({ search: e.target.value })}
            placeholder="Type fast to test history pollution..."
            style={{ padding: "0.5rem", width: "100%", marginTop: "0.25rem" }}
          />
        </label>
      </section>

      <section style={{ marginTop: "1rem" }}>
        <label>
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setState({ inStockOnly: e.target.checked })}
          />{" "}
          In stock only
        </label>
      </section>

      <section style={{ marginTop: "1rem" }}>
        <strong>Sort by</strong>
        <br />
        <select
          value={sortBy}
          onChange={(e) => setState({ sortBy: e.target.value })}
          style={{ padding: "0.5rem", marginTop: "0.25rem" }}
        >
          <option value="relevance">Relevance</option>
          <option value="price-low-high">Price: Low to High</option>
          <option value="price-high-low">Price: High to Low</option>
          <option value="newest">Newest</option>
        </select>
      </section>

      <section style={{ marginTop: "1rem" }}>
        <strong>Category Filter (object param)</strong>
        <br />
        <select
          value={filters.category}
          onChange={(e) =>
            setState({ filters: { ...filters, category: e.target.value } })
          }
          style={{ padding: "0.5rem", marginTop: "0.25rem" }}
        >
          <option value="all">All</option>
          <option value="shoes">Shoes</option>
          <option value="clothing">Clothing</option>
          <option value="accessories">Accessories</option>
        </select>
        <br />
        <label style={{ display: "block", marginTop: "0.5rem" }}>
          Min Price: {filters.minPrice}
          <input
            type="range"
            min={0}
            max={500}
            value={filters.minPrice}
            onChange={(e) =>
              setState({
                filters: { ...filters, minPrice: Number(e.target.value) },
              })
            }
          />
        </label>
        <label style={{ display: "block" }}>
          Max Price: {filters.maxPrice}
          <input
            type="range"
            min={0}
            max={1000}
            value={filters.maxPrice}
            onChange={(e) =>
              setState({
                filters: { ...filters, maxPrice: Number(e.target.value) },
              })
            }
          />
        </label>
      </section>

      <section style={{ marginTop: "1rem" }}>
        <strong>Tags (array param)</strong>
        <br />
        {["sale", "new", "trending", "limited"].map((tag) => (
          <button
            key={tag}
            onClick={() => toggleTag(tag)}
            style={{
              marginTop: "0.5rem",
              marginRight: "0.5rem",
              padding: "0.4rem 0.8rem",
              background: tags.includes(tag) ? "#0070f3" : "#eee",
              color: tags.includes(tag) ? "white" : "black",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
            }}
          >
            {tag}
          </button>
        ))}
      </section>

      <section style={{ marginTop: "1rem" }}>
        <strong>Page: {page}</strong>
        <br />
        <button
          onClick={() => setState({ page: Math.max(1, page - 1) })}
          style={{
            marginTop: "0.5rem",
            marginRight: "0.5rem",
            padding: "0.5rem 1rem",
          }}
        >
          ← Prev
        </button>
        <button
          onClick={() => setState({ page: page + 1 })}
          style={{ padding: "0.5rem 1rem" }}
        >
          Next →
        </button>
      </section>

      <section style={{ marginTop: "1.5rem" }}>
        <button
          onClick={applyQuickFilter}
          style={{
            padding: "0.6rem 1.2rem",
            background: "#16a34a",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
            marginRight: "0.5rem",
          }}
        >
          ⚡ Apply Quick Filter (3 fields in ONE batched update)
        </button>

        <button
          onClick={resetAll}
          style={{
            padding: "0.6rem 1.2rem",
            background: "#dc2626",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
          }}
        >
          Reset All (one batched update)
        </button>
      </section>

      <section
        style={{
          marginTop: "2rem",
          padding: "1rem",
          background: "#f5f5f5",
          borderRadius: "8px",
        }}
      >
        <strong>Live State:</strong>
        <pre>{JSON.stringify(state, null, 2)}</pre>
        <strong>Live URL:</strong>
        <pre>{typeof window !== "undefined" ? window.location.search : ""}</pre>
      </section>
    </div>
  );
}