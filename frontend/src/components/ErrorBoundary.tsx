import { Component, type ErrorInfo, type ReactNode } from "react";
import { PhoneCall, RotateCcw, ShieldAlert, ExternalLink } from "lucide-react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Keep error handling safe without leaking user input into telemetry
  }

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl border border-rose-200 bg-white p-6 shadow-md space-y-4 text-center">
          <div className="h-12 w-12 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-bold text-slate-900">
              Something went wrong in the interface
            </h1>
            <p className="text-sm text-slate-600">
              If you suspect active fraud or already lost money, do not wait — call India&apos;s 24×7 cyber helpline right now.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <a
              href="tel:1930"
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 px-4 py-2 text-xs font-bold text-white transition"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span>Call 1930 Helpline</span>
            </a>
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition"
            >
              <span>cybercrime.gov.in</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:text-indigo-900 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reload KavachPay AI</span>
          </button>
        </div>
      </div>
    );
  }
}
