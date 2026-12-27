import { ArrowLeft, Printer } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Link } from 'react-router-dom';
import { FloatingDemoTools } from '../components/FloatingDemoTools';
import { VALID_TABLES } from '../types/cafe';

export function QrStandeesPage() {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';

  return (
    <div className="min-h-screen bg-cream-50 p-6 text-espresso">
      <div className="print:hidden">
        <FloatingDemoTools />
      </div>

      <header className="mx-auto mb-8 flex max-w-5xl flex-wrap items-center justify-between gap-4 pr-28 print:hidden">
        <div>
          <Link
            to="/t/D5"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Table D5</span>
          </Link>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-espresso">
            Printable Table Standees
          </h1>
          <p className="text-sm text-espresso-500">
            Scan any QR code to open that table&apos;s contactless ordering session.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-full bg-espresso px-5 py-2.5 text-xs font-semibold text-cream-50 shadow-warm-md transition hover:bg-terracotta"
        >
          <Printer className="h-4 w-4" />
          <span>Print All Standees</span>
        </button>
      </header>

      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2">
        {VALID_TABLES.map((table) => {
          const url = `${origin}/t/${table}`;
          return (
            <div
              key={table}
              className="flex break-inside-avoid flex-col items-center rounded-3xl border border-espresso/15 bg-white p-6 text-center shadow-warm-sm"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-terracotta">
                Cafe Chalte Chalte
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-espresso">
                Table {table}
              </h2>
              <p className="mt-0.5 text-xs text-espresso-500">
                Scan to browse menu &amp; order
              </p>

              <div className="my-5 rounded-2xl border border-espresso/10 bg-cream-50 p-4">
                <QRCodeSVG
                  value={url}
                  size={156}
                  bgColor="#FAF6F0"
                  fgColor="#2B1B12"
                  level="M"
                />
              </div>

              <p className="break-all text-[11px] font-medium text-espresso-400">
                {url}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
