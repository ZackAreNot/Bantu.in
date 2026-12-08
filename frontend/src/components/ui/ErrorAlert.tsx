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
      className="rounded-xl border border-destructive/30 bg-[color-mix(in_srgb,var(--destructive)_8%,var(--card))] p-4 text-sm text-destructive"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold leading-5">
              {isApiError ? `[${error.code}] ` : ""}
              {message}
            </p>
            {fieldErrors.length > 0 ? (
              <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs leading-5">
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
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-[10px] border border-destructive/35 bg-white px-3.5 text-xs font-semibold text-destructive transition-colors duration-150 hover:bg-red-50"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Coba lagi
          </button>
        ) : null}
      </div>
    </div>
  );
}
