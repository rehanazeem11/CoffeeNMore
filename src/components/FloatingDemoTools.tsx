import { AnimatePresence, motion } from 'framer-motion';
import { ChefHat, LayoutDashboard, QrCode, RotateCcw, Sparkles, Table2, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCafeStore } from '../store/useCafeStore';
import { VALID_TABLES, type TableId } from '../types/cafe';

interface FloatingDemoToolsProps {
  currentTableId?: TableId;
  onResetNotice?: () => void;
}

export function FloatingDemoTools({
  currentTableId,
  onResetNotice,
}: FloatingDemoToolsProps) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const resetTableSession = useCafeStore((s) => s.resetTableSession);
  const resetAllSessions = useCafeStore((s) => s.resetAllSessions);

  const handleReset = () => {
    if (currentTableId) {
      resetTableSession(currentTableId);
    } else {
      resetAllSessions();
    }
    onResetNotice?.();
    setOpen(false);
  };

  return (
    <div className="fixed right-4 top-4 z-50 print:hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-1.5 rounded-full border border-espresso/15 bg-white/90 px-3.5 py-2 text-xs font-semibold text-espresso shadow-warm-md backdrop-blur-md transition hover:bg-cream-100"
      >
        <Sparkles className="h-3.5 w-3.5 text-terracotta" />
        <span>Demo Tools</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className="mt-2 w-72 rounded-2xl border border-espresso/10 bg-cream-50/95 p-4 shadow-float backdrop-blur-lg"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-espresso-500">
                Cafe Chalte Chalte Demo Controls
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full p-1 text-espresso-500 hover:bg-cream-200"
                aria-label="Close demo tools"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-espresso-700">
                <Table2 className="h-3.5 w-3.5" />
                <span>Switch Table</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {VALID_TABLES.map((table) => {
                  const active = table === currentTableId;
                  return (
                    <button
                      key={table}
                      type="button"
                      onClick={() => {
                        navigate(`/t/${table}`);
                        setOpen(false);
                      }}
                      className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-espresso text-cream-50'
                          : 'border border-espresso/10 bg-white text-espresso-700 hover:bg-cream-100'
                      }`}
                    >
                      {table}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5 border-t border-espresso/10 pt-3">
              <button
                type="button"
                onClick={() => {
                  navigate('/admin');
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl bg-espresso px-3 py-2 text-left text-xs font-semibold text-cream-50 transition hover:bg-terracotta"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Owner Admin SaaS (/admin)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  window.open('/kitchen', '_blank', 'noopener,noreferrer');
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl bg-white px-3 py-2 text-left text-xs font-medium text-espresso transition hover:bg-cream-100"
              >
                <ChefHat className="h-4 w-4 text-terracotta" />
                <span>Open Kitchen Display (/kitchen)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  navigate('/qr');
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl bg-white px-3 py-2 text-left text-xs font-medium text-espresso transition hover:bg-cream-100"
              >
                <QrCode className="h-4 w-4 text-sage-dark" />
                <span>Printable QR Standees (/qr)</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="flex w-full items-center gap-2 rounded-xl bg-terracotta-light px-3 py-2 text-left text-xs font-semibold text-terracotta-dark transition hover:bg-terracotta/15"
              >
                <RotateCcw className="h-4 w-4" />
                <span>
                  {currentTableId
                    ? `Reset Table ${currentTableId} Session & Orders`
                    : 'Reset All Table Sessions'}
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
