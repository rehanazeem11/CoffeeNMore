import confetti from 'canvas-confetti';
import {
  Award,
  CheckCircle2,
  Coffee,
  ExternalLink,
  Loader2,
  Sparkles,
  Star,
  Tag,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { usePlatformStore } from '../store/usePlatformStore';
import type { CustomerIdentity, KOTOrder, TableId } from '../types/cafe';

interface PayBillViewProps {
  tableId: TableId;
  orders: KOTOrder[];
  identity?: CustomerIdentity | null;
  onPaymentComplete: () => void;
  onBackToMenu: () => void;
}

export function PayBillView({
  tableId,
  orders,
  identity,
  onPaymentComplete,
  onBackToMenu,
}: PayBillViewProps) {
  const [phase, setPhase] = useState<
    'brewing' | 'summary' | 'processing' | 'paid'
  >(orders.length > 0 ? 'brewing' : 'summary');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | undefined>();
  const [couponMsg, setCouponMsg] = useState('');
  const [redeemPoints, setRedeemPoints] = useState(false);
  const [earnedPts, setEarnedPts] = useState(0);
  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  const coupons = usePlatformStore((s) => s.coupons);
  const customers = usePlatformStore((s) => s.customers);
  const settings = usePlatformStore((s) => s.settings);
  const recordQrCheckout = usePlatformStore((s) => s.recordQrCheckout);
  const submitQrFeedback = usePlatformStore((s) => s.submitQrFeedback);

  useEffect(() => {
    if (orders.length === 0) {
      setPhase('summary');
      return;
    }
    setPhase('brewing');
    const timer = window.setTimeout(() => {
      setPhase('summary');
    }, 3800);
    return () => window.clearTimeout(timer);
  }, [orders.length]);

  const consolidated = useMemo(() => {
    const map = new Map<
      string,
      { itemId: string; name: string; price: number; quantity: number }
    >();
    for (const order of orders) {
      for (const item of order.items) {
        const existing = map.get(item.itemId);
        if (existing) {
          existing.quantity += item.quantity;
        } else {
          map.set(item.itemId, {
            itemId: item.itemId,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
          });
        }
      }
    }
    return Array.from(map.values());
  }, [orders]);

  const subtotal = consolidated.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const gst = Math.round(subtotal * (settings.gstPct / 100));
  const serviceCharge = Math.round(
    subtotal * (settings.serviceChargePct / 100),
  );

  const matchedCustomer = useMemo(() => {
    if (!identity?.phone) return undefined;
    const clean = identity.phone.replace(/\D/g, '').slice(-10);
    return customers.find((c) => c.phone === clean);
  }, [customers, identity?.phone]);

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon) return 0;
    const cpn = coupons.find((c) => c.code === appliedCoupon);
    if (!cpn) return 0;
    return cpn.type === 'percent'
      ? Math.min(Math.round((subtotal * cpn.value) / 100), cpn.maxDiscount)
      : Math.min(cpn.value, cpn.maxDiscount);
  }, [appliedCoupon, coupons, subtotal]);

  const availablePoints = matchedCustomer?.loyaltyBalance ?? 0;
  const maxRedeemable =
    availablePoints >= settings.loyaltyMinRedeem ? availablePoints : 0;
  const loyaltyDiscount = redeemPoints
    ? Math.min(
        maxRedeemable * settings.loyaltyRedeemValuePerPoint,
        Math.max(0, subtotal - couponDiscount),
      )
    : 0;

  const grandTotal = Math.max(
    0,
    subtotal + gst + serviceCharge - couponDiscount - loyaltyDiscount,
  );
  const projectedEarn = Math.floor(
    (Math.max(0, subtotal - couponDiscount - loyaltyDiscount) / 100) *
      settings.loyaltyEarnPer100,
  );

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    const now = Date.now();
    const cpn = coupons.find((c) => c.code.toUpperCase() === code);
    if (!cpn || !cpn.active || cpn.expiresAt <= now) {
      setCouponMsg('Invalid or expired coupon code.');
      setAppliedCoupon(undefined);
      return;
    }
    if (cpn.usedCount >= cpn.usageLimit) {
      setCouponMsg('Coupon usage limit reached.');
      setAppliedCoupon(undefined);
      return;
    }
    if (subtotal < cpn.minBill) {
      setCouponMsg(`Minimum bill of ₹${cpn.minBill} required.`);
      setAppliedCoupon(undefined);
      return;
    }
    setAppliedCoupon(cpn.code);
    setCouponMsg(`Applied ${cpn.code}!`);
  };

  const handlePayUpi = () => {
    setPhase('processing');
    const invoiceId = `INV-QR-${tableId}-${Date.now()}`;
    window.setTimeout(() => {
      const result = recordQrCheckout({
        invoiceId,
        tableId,
        customerName: identity?.name ?? orders[0]?.customerName ?? 'Walk-in Guest',
        customerPhone: identity?.phone ?? orders[0]?.customerPhone ?? '9999999999',
        items: consolidated.map((c) => ({
          productId: c.itemId,
          name: c.name,
          price: c.price,
          quantity: c.quantity,
        })),
        paymentMethod: 'UPI',
        couponCode: appliedCoupon,
        redeemPoints: redeemPoints ? maxRedeemable : 0,
      });
      setEarnedPts(result.pointsEarned);
      setPhase('paid');
      confetti({
        particleCount: 85,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#C8553D', '#7A8F6B', '#D99B26', '#2B1B12'],
      });
    }, 2000);
  };

  const handleFinishSession = () => {
    if (!feedbackSent) {
      submitQrFeedback({
        customerName: identity?.name ?? orders[0]?.customerName ?? 'Table Guest',
        rating,
        comment: feedbackComment.trim() || `Rated ${rating}/5 from Table ${tableId}`,
        categoryTag: 'Coffee & Food',
      });
      setFeedbackSent(true);
    }
    onPaymentComplete();
  };

  if (orders.length === 0) {
    return (
      <div className="rounded-3xl border border-espresso/10 bg-white p-8 text-center shadow-warm-sm">
        <Coffee className="mx-auto h-10 w-10 text-espresso-300" />
        <h3 className="mt-3 font-serif text-xl font-semibold text-espresso">
          No active bill for Table {tableId}
        </h3>
        <p className="mt-1 text-sm text-espresso-500">
          Place an order from the menu first to generate your table check.
        </p>
        <button
          type="button"
          onClick={onBackToMenu}
          className="mt-5 rounded-full bg-terracotta px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-terracotta-hover"
        >
          Browse Menu
        </button>
      </div>
    );
  }

  if (phase === 'brewing') {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-espresso/10 bg-white px-6 py-14 text-center shadow-warm-md">
        <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-cream-100">
          <div className="absolute -top-3 flex gap-1.5">
            <span className="h-4 w-1 animate-steam rounded-full bg-espresso-400/60" />
            <span className="h-5 w-1 animate-steam rounded-full bg-espresso-400/70 [animation-delay:350ms]" />
            <span className="h-4 w-1 animate-steam rounded-full bg-espresso-400/60 [animation-delay:700ms]" />
          </div>
          <Coffee className="h-9 w-9 text-terracotta" />
        </div>
        <h3 className="mt-5 font-serif text-2xl font-semibold text-espresso">
          Preparing your table check…
        </h3>
        <p className="mt-1.5 text-sm text-espresso-500">
          Consolidating {orders.length} KOT{orders.length > 1 ? 's' : ''} for Table {tableId}
        </p>
      </div>
    );
  }

  if (phase === 'paid') {
    return (
      <div className="space-y-4 rounded-3xl border border-sage/30 bg-white p-6 text-center shadow-warm-md">
        <CheckCircle2 className="mx-auto h-12 w-12 text-sage-dark" />
        <div>
          <h3 className="font-serif text-2xl font-semibold text-espresso">
            Payment Received — Thank you!
          </h3>
          <p className="mt-1 text-sm text-espresso-600">
            ₹{grandTotal} settled via UPI. You earned{' '}
            <span className="font-bold text-terracotta">
              +{earnedPts} loyalty points
            </span>
            !
          </p>
        </div>

        <div className="rounded-2xl border border-espresso/10 bg-cream-50 p-4 text-left">
          <p className="text-xs font-semibold uppercase tracking-wider text-espresso-500">
            Quick Experience Feedback
          </p>
          <div className="mt-2 flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="p-1"
                aria-label={`Rate ${star} stars`}
              >
                <Star
                  className={`h-6 w-6 ${
                    star <= rating
                      ? 'fill-egg text-egg'
                      : 'text-espresso-300'
                  }`}
                />
              </button>
            ))}
          </div>
          <textarea
            rows={2}
            value={feedbackComment}
            onChange={(e) => setFeedbackComment(e.target.value)}
            placeholder="Share a quick note about our coffee, food, or service…"
            className="mt-2.5 w-full rounded-xl border border-espresso/15 bg-white px-3 py-2 text-xs text-espresso outline-none focus:border-terracotta"
          />
          <div className="mt-2.5 flex items-center justify-between text-[11px] text-espresso-500">
            <a
              href="https://g.page/r/soocoffee/review"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-terracotta hover:underline"
            >
              <span>Review us on Google</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <span>Optional for all guests</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleFinishSession}
          className="w-full rounded-2xl bg-espresso py-3 text-sm font-semibold text-cream-50 transition hover:bg-terracotta"
        >
          Submit &amp; Close Table Session
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-espresso/10 bg-white p-6 shadow-warm-md">
      <div className="flex items-center justify-between border-b border-dashed border-espresso/15 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-espresso-500">
            Cafe Chalte Chalte • Table {tableId}
          </p>
          <h3 className="font-serif text-2xl font-semibold text-espresso">
            Table Check
          </h3>
        </div>
        <span className="rounded-full bg-cream-100 px-3 py-1 text-xs font-semibold text-espresso-700">
          {orders.length} Round{orders.length > 1 ? 's' : ''}
        </span>
      </div>

      <div className="divide-y divide-espresso/10 py-3">
        {consolidated.map((item) => (
          <div
            key={item.itemId}
            className="flex items-center justify-between py-2.5 text-sm"
          >
            <div>
              <span className="font-medium text-espresso">{item.name}</span>
              <span className="ml-2 text-xs text-espresso-500">
                × {item.quantity}
              </span>
            </div>
            <span className="font-semibold text-espresso">
              ₹{item.price * item.quantity}
            </span>
          </div>
        ))}
      </div>

      {/* Coupon & Loyalty Integration */}
      <div className="space-y-3 border-t border-dashed border-espresso/15 py-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Tag className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-espresso-400" />
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="Coupon (e.g. WELCOME15)"
              className="w-full rounded-xl border border-espresso/15 bg-cream-50 py-2 pl-8 pr-3 text-xs uppercase text-espresso outline-none focus:border-terracotta"
            />
          </div>
          <button
            type="button"
            onClick={handleApplyCoupon}
            className="rounded-xl border border-espresso/15 bg-white px-3.5 py-2 text-xs font-semibold text-espresso hover:bg-cream-100"
          >
            Apply
          </button>
        </div>
        {couponMsg && (
          <p
            className={`text-[11px] font-medium ${
              appliedCoupon ? 'text-sage-dark' : 'text-meat'
            }`}
          >
            {couponMsg}
          </p>
        )}

        <div className="flex items-center justify-between rounded-xl bg-cream-50 px-3 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-terracotta" />
            <div>
              <p className="font-semibold text-espresso">
                Loyalty Balance: {availablePoints} pts
              </p>
              <p className="text-[11px] text-espresso-500">
                You will earn +{projectedEarn} pts on this bill
              </p>
            </div>
          </div>
          {maxRedeemable > 0 && (
            <button
              type="button"
              onClick={() => setRedeemPoints((r) => !r)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                redeemPoints
                  ? 'bg-sage text-white'
                  : 'border border-espresso/15 bg-white text-espresso'
              }`}
            >
              {redeemPoints ? 'Redeemed' : 'Redeem'}
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2 border-t border-dashed border-espresso/15 pt-4 text-sm text-espresso-600">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>₹{subtotal}</span>
        </div>
        <div className="flex justify-between">
          <span>GST ({settings.gstPct}%)</span>
          <span>₹{gst}</span>
        </div>
        <div className="flex justify-between">
          <span>Service Charge ({settings.serviceChargePct}%)</span>
          <span>₹{serviceCharge}</span>
        </div>
        {couponDiscount > 0 && (
          <div className="flex justify-between text-sage-dark">
            <span>Coupon ({appliedCoupon})</span>
            <span>-₹{couponDiscount}</span>
          </div>
        )}
        {loyaltyDiscount > 0 && (
          <div className="flex justify-between text-sage-dark">
            <span>Loyalty Points Redeemed</span>
            <span>-₹{loyaltyDiscount}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-espresso/10 pt-2.5 text-base font-bold text-espresso">
          <span>Grand Total</span>
          <span>₹{grandTotal}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={handlePayUpi}
        disabled={phase === 'processing'}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-terracotta py-3.5 text-sm font-semibold text-white shadow-warm-md transition hover:bg-terracotta-hover disabled:opacity-70"
      >
        {phase === 'processing' ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Processing UPI Payment…</span>
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            <span>Pay ₹{grandTotal} via UPI (Demo)</span>
          </>
        )}
      </button>
    </div>
  );
}
