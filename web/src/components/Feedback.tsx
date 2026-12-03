import type { Toast } from "../types";

export function LoadingOverlay({
  visible,
  message,
}: {
  visible: boolean;
  message: string;
}) {
  if (!visible) {
    return null;
  }
  return (
    <div className="loading-overlay">
      <div className="loading-spinner" />
      <p>{message}</p>
    </div>
  );
}

export function ToastMessage({ toast }: { toast: Toast | null }) {
  if (!toast) {
    return null;
  }
  return (
    <div className={`toast toast-${toast.kind}`} role="alert">
      {toast.message}
    </div>
  );
}
