import { useEffect, useState } from 'react';
import { MessageCircle, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { CATEGORY_META, Product } from '../types/store';
import { buildProductEnquiryUrl, formatINR } from '../utils/storage';
import { ShopImage } from './ShopImage';

interface ProductModalProps {
  product: Product | null;
  whatsappNumber: string;
  onClose: () => void;
  onAddToCart: (productId: string, quantity: number) => void;
}

export function ProductModal({
  product,
  whatsappNumber,
  onClose,
  onAddToCart,
}: ProductModalProps) {
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setQuantity(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;

  const isOutOfStock = product.stock <= 0;
  const maxQty = Math.max(1, product.stock);
  const categoryMeta = CATEGORY_META[product.category];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1A231C]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl bg-[#FFFFFF] rounded-lg overflow-hidden shadow-xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-10 inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#FFFFFF]/90 text-[#1A231C] hover:bg-[#EFF2EC] transition-colors cursor-pointer"
          aria-label="Close product details"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 items-stretch">
          <div className="bg-[#EFF2EC] aspect-[4/3] md:aspect-auto md:min-h-[380px]">
            <ShopImage
              src={product.imageUrl}
              alt={product.name}
              fallbackLabel={product.name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="text-xs font-medium text-[#566159] mb-2">
                <span>{product.brand}</span>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span>
                  {product.category} ({categoryMeta.marathi})
                </span>
              </div>

              <h2
                id="product-modal-title"
                className="font-display text-2xl font-semibold text-[#1A231C] leading-tight"
              >
                {product.name}
              </h2>
              {product.marathiName && (
                <p className="text-sm text-[#566159] mt-1">{product.marathiName}</p>
              )}

              <div className="mt-4 flex items-baseline gap-3">
                <span className="text-2xl font-semibold text-[#1A231C] tabular-nums">
                  {formatINR(product.price)}
                </span>
                <span className="text-sm text-[#566159]">/ {product.unitLabel}</span>
              </div>

              <p className="mt-2 text-sm">
                {isOutOfStock ? (
                  <span className="font-medium text-[#9B2C2C]">Currently out of stock</span>
                ) : product.stock <= 8 ? (
                  <span className="font-medium text-[#A36319] tabular-nums">
                    Limited stock · {product.stock} available
                  </span>
                ) : (
                  <span className="font-medium text-[#1F4E35] tabular-nums">
                    In stock · {product.stock} available
                  </span>
                )}
              </p>

              <div className="mt-5 pt-5 border-t border-[#DFE3DA]">
                <p className="text-sm leading-relaxed text-[#3A433D]">{product.description}</p>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              {!isOutOfStock && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-medium text-[#1A231C]">Quantity</span>
                  <div className="inline-flex items-center border border-[#DFE3DA] rounded-md">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      className="w-10 h-10 inline-flex items-center justify-center text-[#1A231C] hover:bg-[#EFF2EC] disabled:opacity-40 cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-12 text-center text-sm font-semibold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                      disabled={quantity >= maxQty}
                      className="w-10 h-10 inline-flex items-center justify-center text-[#1A231C] hover:bg-[#EFF2EC] disabled:opacity-40 cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => {
                  onAddToCart(product.id, quantity);
                  onClose();
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#1F4E35] rounded-md hover:bg-[#163B27] disabled:bg-[#9CA69F] disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="tabular-nums">
                  {isOutOfStock
                    ? 'Out of Stock'
                    : `Add to Cart · ${formatINR(product.price * quantity)}`}
                </span>
              </button>

              <a
                href={buildProductEnquiryUrl(whatsappNumber, product, quantity)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-[#1F4E35] bg-[#E8F0EA] rounded-md hover:bg-[#D8E7DC] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Enquire on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
