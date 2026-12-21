import { FormEvent, useEffect, useState } from 'react';
import { MessageCircle, Search, X } from 'lucide-react';
import { Order } from '../types/store';
import {
  buildOrderWhatsAppUrl,
  formatINR,
  formatShortDate,
  getStatusLabelClasses,
} from '../utils/storage';

interface OrderLookupModalProps {
  isOpen: boolean;
  orders: Order[];
  whatsappNumber: string;
  onClose: () => void;
}

export function OrderLookupModal({
  isOpen,
  orders,
  whatsappNumber,
  onClose,
}: OrderLookupModalProps) {
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const trimmed = query.trim().toLowerCase();
  const digits = query.replace(/\D/g, '');

  const matches = trimmed
    ? orders.filter((order) => {
        const idMatch = order.id.toLowerCase().includes(trimmed);
        const phoneMatch = digits.length >= 4 && order.customer.phone.includes(digits);
        return idMatch || phoneMatch;
      })
    : [];

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setSearched(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1A231C]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-lookup-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#FFFFFF] rounded-lg shadow-xl overflow-hidden max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#DFE3DA] flex items-center justify-between">
          <h2 id="order-lookup-title" className="text-lg font-semibold text-[#1A231C]">
            Check Order Status
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#1A231C] hover:bg-[#EFF2EC] cursor-pointer"
            aria-label="Close order lookup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#566159] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (!searched) setSearched(true);
                }}
                placeholder="Order ID (e.g. GK-1001) or mobile number"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-[#DFE3DA] rounded-md bg-[#FFFFFF] text-[#1A231C]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 text-sm font-medium text-white bg-[#1F4E35] rounded-md hover:bg-[#163B27] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Find Order
            </button>
          </form>

          {!trimmed ? (
            <p className="text-sm text-[#566159]">
              Enter your order ID (such as GK-1001) or the mobile number used when placing your
              order to view its current status.
            </p>
          ) : matches.length === 0 && searched ? (
            <p className="text-sm text-[#566159]">
              No matching order found for "{query}". Please check the order ID or call 7020074815.
            </p>
          ) : (
            <div className="space-y-4">
              {matches.map((order) => (
                <div key={order.id} className="border border-[#DFE3DA] rounded-md p-4 space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[#EFF2EC]">
                    <div>
                      <span className="text-sm font-semibold text-[#1A231C] tabular-nums">
                        {order.id}
                      </span>
                      <span className="text-xs text-[#566159] ml-2">
                        {formatShortDate(order.createdAt)}
                      </span>
                    </div>
                    <span className={`text-xs ${getStatusLabelClasses(order.status)}`}>
                      Status: {order.status}
                    </span>
                  </div>

                  <div className="space-y-1 text-sm">
                    {order.items.map((item) => (
                      <div
                        key={`${order.id}-${item.productId}`}
                        className="flex justify-between gap-2 text-[#3A433D]"
                      >
                        <span className="tabular-nums">
                          {item.name} × {item.quantity}
                        </span>
                        <span className="tabular-nums font-medium">
                          {formatINR(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-[#EFF2EC] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-[#1A231C] tabular-nums">
                      Total: {formatINR(order.subtotal)}
                    </span>
                    <a
                      href={buildOrderWhatsAppUrl(whatsappNumber, order)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1F4E35] hover:underline"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Ask about this order on WhatsApp</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
