import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Phone, ShieldCheck, X } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
} from 'react';

interface OtpSheetProps {
  open: boolean;
  onClose: () => void;
  onVerified: (name: string, phone: string) => void;
}

export function OtpSheet({ open, onClose, onVerified }: OtpSheetProps) {
  const [step, setStep] = useState<'details' | 'otp'>('details');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(30);
  const [error, setError] = useState('');
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (!open) {
      setStep('details');
      setOtp(['', '', '', '', '', '']);
      setError('');
      return;
    }
  }, [open]);

  useEffect(() => {
    if (!open || step !== 'otp' || countdown <= 0) return;
    const timer = window.setInterval(() => {
      setCountdown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, step, countdown]);

  const handleDetailsSubmit = (e: FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (digits.length !== 10) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setError('');
    setCountdown(30);
    setStep('otp');
    window.setTimeout(() => inputRefs.current[0]?.focus(), 80);
  };

  const completeIfReady = (nextOtp: string[]) => {
    if (nextOtp.every((d) => /^\d$/.test(d))) {
      const digits = phone.replace(/\D/g, '');
      onVerified(name.trim(), digits);
    }
  };

  const handleOtpChange = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[index] = digit;
    setOtp(next);
    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
    completeIfReady(next);
  };

  const handleOtpKeyDown = (index: number, key: string) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, 6);
    if (!pasted) return;
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i] ?? '';
    }
    setOtp(next);
    const focusIdx = Math.min(pasted.length, 5);
    inputRefs.current[focusIdx]?.focus();
    completeIfReady(next);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-espresso/45 backdrop-blur-xs sm:items-center"
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="w-full max-w-md rounded-t-3xl bg-cream-50 p-6 shadow-float sm:rounded-3xl"
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-sage-light px-2.5 py-0.5 text-[11px] font-semibold text-sage-dark">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  One-time Table Verification
                </span>
                <h2 className="mt-2 font-serif text-2xl font-semibold text-espresso">
                  {step === 'details'
                    ? 'Who should we serve?'
                    : 'Enter 6-digit OTP'}
                </h2>
                <p className="mt-1 text-xs text-espresso-500">
                  {step === 'details'
                    ? 'Verify once for this table session — your order places automatically.'
                    : `Demo mode: enter any 6 digits sent to +91 ${phone}.`}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-1.5 text-espresso-500 hover:bg-cream-200"
                aria-label="Close verification"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {step === 'details' ? (
              <form onSubmit={handleDetailsSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-espresso-700">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav"
                    className="w-full rounded-xl border border-espresso/15 bg-white px-3.5 py-2.5 text-sm text-espresso outline-none focus:border-terracotta"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-espresso-700">
                    Mobile Number
                  </label>
                  <div className="flex items-center overflow-hidden rounded-xl border border-espresso/15 bg-white focus-within:border-terracotta">
                    <span className="flex items-center gap-1 border-r border-espresso/10 bg-cream-100 px-3 py-2.5 text-sm font-semibold text-espresso-700">
                      <Phone className="h-3.5 w-3.5 text-terracotta" />
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={phone}
                      onChange={(e) =>
                        setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                      }
                      placeholder="98765 43210"
                      className="w-full px-3.5 py-2.5 text-sm text-espresso outline-none"
                    />
                  </div>
                </div>

                {error && (
                  <p className="text-xs font-medium text-meat">{error}</p>
                )}

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-terracotta py-3.5 text-sm font-semibold text-white shadow-warm-md transition hover:bg-terracotta-hover"
                >
                  <span>Send Demo OTP</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <div className="space-y-5">
                <div className="flex justify-between gap-2">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        inputRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e.key)}
                      onPaste={handleOtpPaste}
                      className="h-12 w-11 rounded-xl border border-espresso/20 bg-white text-center text-lg font-bold text-espresso outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/20"
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between text-xs text-espresso-500">
                  <button
                    type="button"
                    onClick={() => setStep('details')}
                    className="font-medium text-espresso-700 underline underline-offset-2"
                  >
                    Change number
                  </button>
                  {countdown > 0 ? (
                    <span>Resend in {countdown}s</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCountdown(30)}
                      className="font-semibold text-terracotta"
                    >
                      Resend OTP
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => completeIfReady(otp)}
                  disabled={!otp.every((d) => /^\d$/.test(d))}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-espresso py-3.5 text-sm font-semibold text-cream-50 transition disabled:opacity-40"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Verify & Place Order</span>
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
