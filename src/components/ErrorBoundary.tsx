import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export default class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Terjadi kesalahan tak terduga saat merender halaman.',
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Uncaught UI error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
          <div className="bg-white max-w-md w-full rounded-3xl border border-slate-200 shadow-xl p-8 text-center">
            <h1 className="text-xl font-extrabold text-slate-900 mb-2">
              Terjadi Gangguan Tampilan
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Aplikasi mengalami kesalahan saat memuat halaman:
            </p>
            <pre className="text-[11px] text-left bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl overflow-x-auto mb-6 whitespace-pre-wrap">
              {this.state.errorMessage}
            </pre>
            <button
              onClick={() => window.location.reload()}
              className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

