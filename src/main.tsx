import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Polyfill CanvasRenderingContext2D.prototype.roundRect for older mobile browsers / WebViews
if (
  typeof CanvasRenderingContext2D !== 'undefined' &&
  typeof CanvasRenderingContext2D.prototype.roundRect !== 'function'
) {
  CanvasRenderingContext2D.prototype.roundRect = function (
    x: number,
    y: number,
    w: number,
    h: number,
    radii?: number | DOMPointInit | (number | DOMPointInit)[]
  ) {
    const rawR = Array.isArray(radii)
      ? typeof radii[0] === 'number'
        ? radii[0]
        : 0
      : typeof radii === 'number'
      ? radii
      : 0;
    const width = w < 0 ? -w : w;
    const height = h < 0 ? -h : h;
    const sx = w < 0 ? x + w : x;
    const sy = h < 0 ? y + h : y;
    const r = Math.max(0, Math.min(rawR, width / 2, height / 2));

    this.moveTo(sx + r, sy);
    this.arcTo(sx + width, sy, sx + width, sy + height, r);
    this.arcTo(sx + width, sy + height, sx, sy + height, r);
    this.arcTo(sx, sy + height, sx, sy, r);
    this.arcTo(sx, sy, sx + width, sy, r);
    this.closePath();
  };
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class GameErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected error while loading Sunny Dash.',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Sunny Dash runtime error:', error, info);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReload = () => {
    try {
      localStorage.removeItem('sunny_dash_save_v2');
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  override render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex items-center justify-center bg-sky-400 p-6 text-slate-900">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-2xl">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Sunny Dash Hit a Bump
            </h1>
            <p className="mt-2 text-sm text-slate-600">{this.state.message}</p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full min-h-[44px] rounded-xl bg-orange-500 px-4 py-2 font-bold text-white cursor-pointer"
              >
                Reload Game
              </button>
              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="w-full min-h-[44px] rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                Reset Save Data & Reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <GameErrorBoundary>
      <App />
    </GameErrorBoundary>
  );
}
