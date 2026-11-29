// localStorage with a namespace and silent failure (private mode, quotas).
export const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(`klws.${key}`);
      return v === null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(`klws.${key}`, JSON.stringify(value));
    } catch {
      /* forget quietly */
    }
  }
};
