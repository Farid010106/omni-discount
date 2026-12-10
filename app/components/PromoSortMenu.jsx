import { useState, useRef, useEffect } from "react";

/**
 * Floating "Sort by" button + popover menu for the Promotions table.
 * Supports sorting by Name, Discount type, or Last edited with Oldest/Latest (or A-Z/Z-A) direction.
 */
export function PromoSortMenu({
  sortBy,
  setSortBy,
  sortOrder,
  setSortOrder,
  lang = "en",
  isDarkMode = false,
  theme = {},
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const isEn = lang === "en";

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [isOpen]);

  const cardBg = isDarkMode ? "#0F172A" : "#ffffff";
  const borderCol = theme.border || (isDarkMode ? "#334155" : "#d1d5db");
  const textCol = theme.textPrimary || (isDarkMode ? "#F8FAFC" : "#111827");
  const mutedCol = theme.textSecondary || (isDarkMode ? "#94A3B8" : "#6b7280");
  const activeBg = isDarkMode ? "#1E293B" : "#f3f4f6";
  const dotColor = isDarkMode ? "#38BDF8" : "#1f2937";

  const fieldOptions = [
    { key: "name", label: isEn ? "Name" : "Nama" },
    { key: "type", label: isEn ? "Discount type" : "Tipe diskon" },
    { key: "last_edited", label: isEn ? "Last edited" : "Terakhir diubah" },
  ];

  const isDateField = sortBy === "last_edited";
  const dirOptions = [
    {
      key: "asc",
      label: isDateField ? (isEn ? "Oldest" : "Terlama") : "A–Z",
      arrow: "↑",
    },
    {
      key: "desc",
      label: isDateField ? (isEn ? "Latest" : "Terbaru") : "Z–A",
      arrow: "↓",
    },
  ];

  return (
    <div ref={containerRef} style={{ position: "relative", flexShrink: 0 }}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isEn ? "Sort discounts" : "Urutkan diskon"}
        aria-expanded={isOpen}
        title={isEn ? "Sort by" : "Urutkan"}
        style={{
          width: "36px",
          height: "36px",
          borderRadius: "8px",
          border: `1px solid ${isOpen ? (isDarkMode ? "#38BDF8" : "#9ca3af") : borderCol}`,
          background: isOpen ? activeBg : (theme.inputBg || cardBg),
          color: textCol,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          transition: "all 0.15s ease",
        }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M7 15V4" />
          <path d="M3 8l4-4 4 4" />
          <path d="M17 9v11" />
          <path d="M21 16l-4 4-4-4" />
        </svg>
      </button>

      {isOpen && (
        <div
          style={{
            position: "absolute",
            top: "42px",
            right: 0,
            zIndex: 60,
            minWidth: "200px",
            background: cardBg,
            border: `1px solid ${borderCol}`,
            borderRadius: "12px",
            boxShadow: isDarkMode
              ? "0 10px 28px rgba(0, 0, 0, 0.45)"
              : "0 10px 28px rgba(15, 23, 42, 0.12)",
            padding: "10px 0 6px 0",
          }}
        >
          <div
            style={{
              padding: "4px 14px 8px 14px",
              fontSize: "12.5px",
              fontWeight: 600,
              color: mutedCol,
            }}
          >
            {isEn ? "Sort by" : "Urutkan"}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "2px", padding: "0 6px 8px 6px" }}>
            {fieldOptions.map((opt) => {
              const checked = sortBy === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSortBy(opt.key)}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "7px 8px",
                    border: "none",
                    borderRadius: "8px",
                    background: "transparent",
                    color: textCol,
                    fontSize: "13px",
                    fontWeight: checked ? 600 : 400,
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <span
                    style={{
                      width: "16px",
                      height: "16px",
                      borderRadius: "50%",
                      border: checked ? `5px solid ${dotColor}` : `1.5px solid ${mutedCol}`,
                      background: cardBg,
                      boxSizing: "border-box",
                      flexShrink: 0,
                    }}
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div
            style={{
              borderTop: `1px solid ${isDarkMode ? "#1E293B" : "#e5e7eb"}`,
              padding: "6px 6px 0 6px",
              display: "flex",
              flexDirection: "column",
              gap: "2px",
            }}
          >
            {dirOptions.map((dir) => {
              const active = sortOrder === dir.key;
              return (
                <button
                  key={dir.key}
                  type="button"
                  onClick={() => setSortOrder(dir.key)}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "7px 10px",
                    border: "none",
                    borderRadius: "8px",
                    background: active ? activeBg : "transparent",
                    color: active ? textCol : mutedCol,
                    fontSize: "13px",
                    fontWeight: active ? 600 : 400,
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <span style={{ fontSize: "13px", width: "14px", textAlign: "center" }}>{dir.arrow}</span>
                  <span>{dir.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
