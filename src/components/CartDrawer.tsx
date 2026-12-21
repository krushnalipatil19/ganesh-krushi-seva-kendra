import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, MessageCircle, Minus, Plus, Trash2, X } from 'lucide-react';
import { CartItem, Order, PaymentMethod, Product } from '../types/store';
import { buildOrderWhatsAppUrl, formatINR } from '../utils/storage';
import { ShopImage } from './ShopImage';

interface CartDrawerProps {
  isOpen: boolean;
  cartItems: CartItem[];
  products: Product[];
  whatsappNumber: string;
  onClose: () => void;
  onUpdateQty: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onPlaceOrder: (payload: {
    name: string;
    phone: string;
    address: string;
    notes: string;
    paymentMethod: PaymentMethod;
  }) => Order | null;
}

export function CartDrawer({
  isOpen,
  cartItems,
  products,
  whatsappNumber,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.PICKUP);
  const [formError, setFormError] = useState('');
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      // Reset to cart step only after drawer closes unless user just placed an order
      if (step === 'success') {
        setStep('cart');
        setPlacedOrder(null);
      } else if (step === 'checkout' && cartItems.length === 0) {
        setStep('cart');
      }
    }
  }, [isOpen, step, cartItems.length]);

  if (!isOpen) return null;

  const resolvedItems = cartItems
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      return { ...item, product };
    })
    .filter((entry): entry is { productId: string; quantity: number; product: Product } =>
      Boolean(entry)
    );

  const subtotal = resolvedItems.reduce(
    (sum, entry) => sum + entry.product.price * entry.quantity,
    0
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedName = name.trim();
    const cleanedPhone = phone.replace(/\D/g, '');
    const cleanedAddress = address.trim();

    if (cleanedName.length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (cleanedPhone.length < 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (cleanedAddress.length < 6) {
      setFormError('Please enter your village and delivery address.');
      return;
    }

    setFormError('');
    const order = onPlaceOrder({
      name: cleanedName,
      phone: cleanedPhone.slice(-10),
      address: cleanedAddress,
      notes: notes.trim(),
      paymentMethod,
    });

    if (order) {
      setPlacedOrder(order);
      setStep('success');
      setName('');
      setPhone('');
      setAddress('');
      setNotes('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1A231C]/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart and order checkout"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-md bg-[#FFFFFF] h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#DFE3DA] flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#1A231C]">
              {step === 'cart'
                ? 'Your Order Cart'
                : step === 'checkout'
                ? 'Customer Details'
                : 'Order Submitted'}
            </h2>
            {step === 'cart' && resolvedItems.length > 0 && (
              <p className="text-xs text-[#566159] tabular-nums">
                {resolvedItems.reduce((acc, i) => acc + i.quantity, 0)} items selected
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#1A231C] hover:bg-[#EFF2EC] transition-colors cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'success' && placedOrder ? (
            <div className="space-y-5">
              <div className="flex items-start gap-3 pb-5 border-b border-[#DFE3DA]">
                <CheckCircle2 className="w-6 h-6 text-[#1F4E35] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-base font-semibold text-[#1A231C]">
                    Order {placedOrder.id} Confirmed for Processing
                  </h3>
                  <p className="text-sm text-[#566159] mt-1">
                    Thank you, {placedOrder.customer.name}. Your order has been saved with the
                    shopkeeper. You can also share the order details directly on WhatsApp for faster
                    confirmation.
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <p className="font-semibold text-[#1A231C]">Order Summary</p>
                <div className="divide-y divide-[#EFF2EC] border border-[#DFE3DA] rounded-md">
                  {placedOrder.items.map((item) => (
                    <div
                      key={`${item.productId}-${item.unitLabel}`}
                      className="px-3 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-[#1A231C] font-medium">{item.name}</p>
                        <p className="text-xs text-[#566159] tabular-nums">
                          {item.unitLabel} × {item.quantity}
                        </p>
                      </div>
                      <span className="font-medium text-[#1A231C] tabular-nums shrink-0">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                  <div className="px-3 py-2.5 flex items-center justify-between bg-[#F8F9F6] font-semibold">
                    <span>Total Amount</span>
                    <span className="tabular-nums">{formatINR(placedOrder.subtotal)}</span>
                  </div>
                </div>
                <p className="text-xs text-[#566159] pt-1">
                  {placedOrder.paymentMethod} · Mobile: {placedOrder.customer.phone}
                </p>
              </div>

              <div className="space-y-2.5 pt-2">
                <a
                  href={buildOrderWhatsAppUrl(whatsappNumber, placedOrder)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#1F4E35] rounded-md hover:bg-[#163B27] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send Order on WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setPlacedOrder(null);
                    setStep('cart');
                    onClose();
                  }}
                  className="w-full px-5 py-2.5 text-sm font-medium text-[#1A231C] border border-[#DFE3DA] rounded-md hover:bg-[#EFF2EC] transition-colors cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : step === 'checkout' ? (
            <form id="checkout-form" onSubmit={handleSubmit} className="space-y-4">
              {formError && (
                <div className="p-3 rounded-md bg-[#FDF2F2] border border-[#F5C2C2] text-sm text-[#9B2C2C]">
                  {formError}
                </div>
              )}

              <div>
                <label htmlFor="customer-name" className="block text-sm font-medium text-[#1A231C] mb-1">
                  Full Name *
                </label>
                <input
                  id="customer-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DFE3DA] rounded-md bg-[#FFFFFF] text-[#1A231C]"
                />
              </div>

              <div>
                <label htmlFor="customer-phone" className="block text-sm font-medium text-[#1A231C] mb-1">
                  Mobile Number *
                </label>
                <input
                  id="customer-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DFE3DA] rounded-md bg-[#FFFFFF] text-[#1A231C] tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="customer-address" className="block text-sm font-medium text-[#1A231C] mb-1">
                  Village / Delivery Address *
                </label>
                <textarea
                  id="customer-address"
                  required
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Village name, landmark, taluka"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DFE3DA] rounded-md bg-[#FFFFFF] text-[#1A231C] resize-none"
                />
              </div>

              <div>
                <span className="block text-sm font-medium text-[#1A231C] mb-2">
                  Fulfillment Option
                </span>
                <div className="space-y-2">
                  {[PaymentMethod.PICKUP, PaymentMethod.COD].map((method) => (
                    <label
                      key={method}
                      className={`flex items-center gap-3 px-3.5 py-2.5 border rounded-md text-sm cursor-pointer transition-colors ${
                        paymentMethod === method
                          ? 'border-[#1F4E35] bg-[#E8F0EA] text-[#1A231C] font-medium'
                          : 'border-[#DFE3DA] text-[#566159] hover:border-[#9CA69F]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === method}
                        onChange={() => setPaymentMethod(method)}
                        className="accent-[#1F4E35]"
                      />
                      <span>{method}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="customer-notes" className="block text-sm font-medium text-[#1A231C] mb-1">
                  Order Notes (Optional)
                </label>
                <input
                  id="customer-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred pickup time or crop advice needed"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DFE3DA] rounded-md bg-[#FFFFFF] text-[#1A231C]"
                />
              </div>

              <div className="pt-3 border-t border-[#DFE3DA] space-y-1.5 text-sm">
                <div className="flex justify-between text-[#566159]">
                  <span>Items ({resolvedItems.reduce((a, b) => a + b.quantity, 0)})</span>
                  <span className="tabular-nums">{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between font-semibold text-[#1A231C] text-base">
                  <span>Order Total</span>
                  <span className="tabular-nums">{formatINR(subtotal)}</span>
                </div>
              </div>
            </form>
          ) : resolvedItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <p className="text-base font-medium text-[#1A231C]">Your cart is empty</p>
              <p className="text-sm text-[#566159] mt-1">
                Browse seeds, fertilizers, pesticides, and equipment to start an order.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 px-5 py-2.5 text-sm font-medium text-white bg-[#1F4E35] rounded-md hover:bg-[#163B27] transition-colors cursor-pointer"
              >
                Explore Products
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#EFF2EC]">
              {resolvedItems.map(({ productId, quantity, product }) => (
                <div key={productId} className="py-4 flex gap-4">
                  <div className="w-20 h-20 rounded-md overflow-hidden bg-[#EFF2EC] shrink-0">
                    <ShopImage
                      src={product.imageUrl}
                      alt={product.name}
                      fallbackLabel={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#1A231C] leading-snug line-clamp-2">
                        {product.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(productId)}
                        className="text-[#566159] hover:text-[#9B2C2C] p-1 transition-colors cursor-pointer"
                        aria-label={`Remove ${product.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#566159] mt-0.5">
                      {product.brand} · {product.unitLabel}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="inline-flex items-center border border-[#DFE3DA] rounded-md">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(productId, quantity - 1)}
                          className="w-8 h-8 inline-flex items-center justify-center text-[#1A231C] hover:bg-[#EFF2EC] cursor-pointer"
                          aria-label={`Decrease quantity of ${product.name}`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQty(productId, Math.min(product.stock, quantity + 1))
                          }
                          disabled={quantity >= product.stock}
                          className="w-8 h-8 inline-flex items-center justify-center text-[#1A231C] hover:bg-[#EFF2EC] disabled:opacity-40 cursor-pointer"
                          aria-label={`Increase quantity of ${product.name}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-[#1A231C] tabular-nums">
                        {formatINR(product.price * quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer actions */}
        {step === 'cart' && resolvedItems.length > 0 && (
          <div className="px-6 py-4 border-t border-[#DFE3DA] bg-[#F8F9F6] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#566159]">Subtotal</span>
              <span className="text-xl font-semibold text-[#1A231C] tabular-nums">
                {formatINR(subtotal)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setStep('checkout')}
              className="w-full px-5 py-3 text-sm font-medium text-white bg-[#1F4E35] rounded-md hover:bg-[#163B27] transition-colors cursor-pointer"
            >
              Proceed to Place Order
            </button>
            <p className="text-xs text-center text-[#566159]">
              Pay on pickup at Mengaon shop or cash on delivery.
            </p>
          </div>
        )}

        {step === 'checkout' && (
          <div className="px-6 py-4 border-t border-[#DFE3DA] bg-[#F8F9F6] flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setStep('cart');
              }}
              className="px-4 py-3 text-sm font-medium text-[#1A231C] border border-[#DFE3DA] rounded-md hover:bg-[#EFF2EC] transition-colors cursor-pointer whitespace-nowrap"
            >
              Back
            </button>
            <button
              type="submit"
              form="checkout-form"
              className="flex-1 px-5 py-3 text-sm font-medium text-white bg-[#1F4E35] rounded-md hover:bg-[#163B27] transition-colors cursor-pointer"
            >
              Submit Order · {formatINR(subtotal)}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
