import { AlertCircle, RefreshCw } from "lucide-react";
import { ApiClientError } from "../../lib/api";

interface ErrorAlertProps {
  error: unknown;
  onRetry?: () => void;
}

export function ErrorAlert({ error, onRetry }: ErrorAlertProps) {
  if (!error) return null;

  const isApiError = error instanceof ApiClientError;
  const message =
    error instanceof Error ? error.message : "Terjadi kesalahan yang tidak diketahui.";
  const fieldErrors = isApiError ? Object.entries(error.fieldErrors) : [];

  return (
    <div
      role="alert"
      className="rounded-xl border border-red-200 bg-[#FEE2E2] p-4 text-sm text-[#991B1B]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">
              {isApiError ? `[${error.code}] ` : ""}
              {message}
            </p>
            {fieldErrors.length > 0 ? (
              <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs">
                {fieldErrors.map(([field, messages]) => (
                  <li key={field}>
                    <span className="font-semibold">{field}:</span> {messages.join(", ")}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#991B1B] hover:bg-red-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Coba Lagi
          </button>
        ) : null}
      </div>
    </div>
  );
}
