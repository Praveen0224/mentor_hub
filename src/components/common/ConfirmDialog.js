"use client";

import { AlertTriangle } from "lucide-react";

/**
 * Reusable confirmation modal for destructive or sensitive actions.
 */
export default function ConfirmDialog({
  id,
  title = "Confirm Action",
  message = "Are you sure you want to proceed?",
  confirmLabel = "Confirm",
  confirmVariant = "danger",
  loading = false,
  onConfirm,
}) {
  return (
    <div
      className="modal fade"
      id={id}
      tabIndex={-1}
      aria-labelledby={`${id}-label`}
      aria-hidden="true"
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow">
          <div className="modal-header border-bottom-0 pb-0">
            <div className="d-flex align-items-center gap-2">
              <AlertTriangle size={18} className={`text-${confirmVariant}`} />
              <h5 className="modal-title h6 fw-bold" id={`${id}-label`}>
                {title}
              </h5>
            </div>
            <button
              type="button"
              className="btn-close"
              data-bs-dismiss="modal"
              aria-label="Close"
            />
          </div>
          <div className="modal-body text-secondary small">{message}</div>
          <div className="modal-footer border-top-0 pt-0">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              data-bs-dismiss="modal"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="button"
              className={`btn btn-sm btn-${confirmVariant}`}
              onClick={onConfirm}
              disabled={loading}
            >
              {loading ? "Processing..." : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
