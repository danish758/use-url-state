import { useCallback, useEffect, useState as useReactState } from "react";

type Serializer<T> = {
  parse: (value: string) => T;
  stringify: (value: T) => string;
};

type SerializerMap<T extends Record<string, unknown>> = {
  [K in keyof T]?: Serializer<T[K]>;
};

// Smarter default serialization, chosen per-value rather than
// blindly JSON-stringifying everything:
//
// - plain strings stay as-is (no quotes in the URL)
// - numbers/booleans use their natural string form
// - arrays of strings/numbers become comma-separated (e.g. ?tags=sale,new)
// - objects and nested arrays fall back to JSON (only path that needs it)
function smartStringify(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value) && value.every((v) => typeof v !== "object")) {
    return value.join(",");
  }
  return JSON.stringify(value);
}

function smartParse(raw: string, defaultValue: unknown): unknown {
  if (typeof defaultValue === "string") return raw;
  if (typeof defaultValue === "number") {
    const n = Number(raw);
    return Number.isNaN(n) ? defaultValue : n;
  }
  if (typeof defaultValue === "boolean") return raw === "true";
  if (Array.isArray(defaultValue)) {
    // Arrays of objects were JSON-encoded; plain arrays were comma-joined
    const looksLikeJSON = raw.startsWith("[") || raw.startsWith("{");
    if (looksLikeJSON) {
      try {
        return JSON.parse(raw);
      } catch {
        return defaultValue;
      }
    }
    return raw === "" ? [] : raw.split(",");
  }
  // Objects
  try {
    return JSON.parse(raw);
  } catch {
    return defaultValue;
  }
}

/**
 * useUrlState
 *
 * Syncs state to URL search params — one field or many, as a
 * single state object with a single source of truth and a single
 * URL update per change.
 *
 * Works for a single field just as well as many:
 *
 * @example
 * // Single field
 * const [state, setState] = useUrlState({ search: "" });
 * setState({ search: "shoes" });
 *
 * @example
 * // Multiple fields — updated together in ONE url change, so a
 * // multi-field update can never partially overwrite itself the
 * // way separate independent hooks reading/writing the URL would.
 * const [state, setState] = useUrlState({
 *   search: "",
 *   page: 1,
 *   sortBy: "relevance",
 * });
 * setState({ search: "shoes", sortBy: "price-low-high" });
 */
function useUrlState<T extends Record<string, unknown>>(
  defaults: T,
  serializers?: SerializerMap<T>
): [T, (updates: Partial<T>) => void] {
  const getSerializer = useCallback(
    <K extends keyof T>(key: K): Serializer<T[K]> | null => {
      return (serializers?.[key] as Serializer<T[K]>) || null;
    },
    [serializers]
  );

  // Read all keys from the URL at once, falling back to defaults
  const getStateFromURL = useCallback((): T => {
    if (typeof window === "undefined") return defaults;

    const params = new URLSearchParams(window.location.search);
    const result = { ...defaults };

    (Object.keys(defaults) as Array<keyof T>).forEach((key) => {
      const raw = params.get(String(key));
      if (raw === null) return;

      const customSerializer = getSerializer(key);

      try {
        result[key] = customSerializer
          ? customSerializer.parse(raw)
          : (smartParse(raw, defaults[key]) as T[typeof key]);
      } catch {
        // Malformed param — silently fall back to default for this key
      }
    });

    return result;
  }, [defaults, getSerializer]);

  const [state, setReactState] = useReactState<T>(getStateFromURL);

  // Keep state in sync with back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      setReactState(getStateFromURL());
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [getStateFromURL]);

  // The key fix: ONE function that merges all updates into
  // ONE URLSearchParams object, then ONE pushState call.
  const setState = useCallback(
    (updates: Partial<T>) => {
      const params = new URLSearchParams(window.location.search);

      const nextState = { ...state, ...updates };

      (Object.keys(updates) as Array<keyof T>).forEach((key) => {
        const value = nextState[key];
        const isDefault =
          JSON.stringify(value) === JSON.stringify(defaults[key]);

        if (isDefault || value === null || value === undefined) {
          params.delete(String(key));
        } else {
          const customSerializer = getSerializer(key);
          params.set(
            String(key),
            customSerializer
              ? customSerializer.stringify(value)
              : smartStringify(value)
          );
        }
      });

      const newURL = `${window.location.pathname}?${params
        .toString()
        .replace(/%2C/g, ",")}`;
      window.history.pushState({}, "", newURL);
      setReactState(nextState);
    },
    [state, defaults, getSerializer]
  );

  return [state, setState];
}

export { useUrlState };
export type { SerializerMap, Serializer };