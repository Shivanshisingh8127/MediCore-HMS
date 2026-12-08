import React from "react";

export default function Pagination({ page, totalPages, totalElements, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;

  const pages = [];
  for (let i = 0; i < totalPages; i += 1) {
    pages.push(i);
  }

  return (
    <div className="pagination-bar">
      <span className="pagination-info">
        Page {page + 1} of {totalPages} ({totalElements} total)
      </span>
      <div className="pagination">
        <button type="button" disabled={page === 0} onClick={() => onPageChange(page - 1)}>
          Prev
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            className={p === page ? "active" : ""}
            onClick={() => onPageChange(p)}
          >
            {p + 1}
          </button>
        ))}
        <button type="button" disabled={page >= totalPages - 1} onClick={() => onPageChange(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}
