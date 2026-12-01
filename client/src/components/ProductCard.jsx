import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Star, Check, PackageX, ArrowLeftRight, ShoppingBag, Heart, Eye } from 'lucide-react';
import { OrderProductModal } from './OrderProductModal';
import { useStore } from '../context/StoreContext';
import { fromExpressProduct } from '../data/catalogData';

export function ProductCard({ product, onAskAI, onToggleCompare, isCompared }) {
  const [orderOpen, setOrderOpen] = useState(false);
  const navigate = useNavigate();
  const { isInWishlist, toggleWishlist } = useStore();
  const wishlisted = isInWishlist(product.id);
  const discount =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const detailUrl = `/products/${encodeURIComponent(product.id)}`;

  function handleCardClick() {
    navigate(detailUrl);
  }

  return (
    <div
      onClick={handleCardClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleCardClick();
        }
      }}
      className="bg-white rounded-2xl border border-cyan-200/80 overflow-hidden shadow-sm hover:shadow-md hover:border-cyan-200/80 transition flex flex-col cursor-pointer group"
    >
      <div className="relative h-48 bg-[#F8FAFF] overflow-hidden">
        <img
          src={
            product.image_url ||
            'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80'
          }
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
        />
        <span className="absolute top-3 left-3 bg-gradient-to-br from-[#101D3A] via-[#13284D] to-[#17365A] backdrop-blur text-white text-xs font-medium px-2.5 py-1 rounded-full">
          {product.category}
        </span>
        {discount > 0 && (
          <span className="absolute top-3 right-12 bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white text-xs font-semibold px-2.5 py-1 rounded-full">
            {discount}% OFF
          </span>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(fromExpressProduct(product));
          }}
          aria-label={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
          className={`absolute top-2.5 right-2.5 p-1.5 rounded-full backdrop-blur border transition ${
            wishlisted
              ? 'bg-[#F8FAFF] border-cyan-200/80 text-[#101D3A]'
              : 'bg-white/90 border-cyan-200/80 text-slate-500 hover:text-[#101D3A]'
          }`}
        >
          <Heart className={`w-4 h-4 ${wishlisted ? 'fill-amber-400' : ''}`} />
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
          <span className="font-semibold text-[#101D3A]">{product.brand}</span>
          <span className="inline-flex items-center gap-1 font-medium text-[#101D3A]">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-cyan-200" />
            {product.rating ?? 'N/A'} ({product.review_count ?? 0})
          </span>
        </div>

        <h3 className="font-semibold text-[#101D3A] group-hover:text-[#101D3A] text-base leading-snug mb-1.5 transition">
          {product.name}
        </h3>
        <p className="text-xs text-slate-500 line-clamp-2 mb-3">{product.description}</p>

        <div className="flex flex-wrap gap-1.5 mb-4">
          {(product.features || []).slice(0, 3).map((f) => (
            <span
              key={f}
              className="inline-flex items-center gap-1 text-[11px] bg-[#F8FAFF] text-slate-700 px-2 py-0.5 rounded-md"
            >
              <Check className="w-3 h-3 text-[#101D3A]" />
              {f}
            </span>
          ))}
        </div>

        <div className="mt-auto pt-3 border-t border-cyan-100 flex items-center justify-between gap-2">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-[#101D3A]">
                ₹{Number(product.price).toLocaleString('en-IN')}
              </span>
              {product.mrp > product.price && (
                <span className="text-xs text-slate-500 line-through">
                  ₹{Number(product.mrp).toLocaleString('en-IN')}
                </span>
              )}
            </div>
            <p className="text-[11px] mt-0.5">
              {product.stock_quantity > 0 ? (
                <span className="text-[#101D3A] font-medium">
                  In stock ({product.stock_quantity} left)
                </span>
              ) : (
                <span className="text-[#101D3A] font-medium inline-flex items-center gap-1">
                  <PackageX className="w-3 h-3" /> Out of stock
                </span>
              )}
            </p>
          </div>

          <div
            className="flex items-center gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            {onToggleCompare && (
              <button
                type="button"
                onClick={() => onToggleCompare(product)}
                className={`p-2 rounded-xl border text-xs font-medium transition ${
                  isCompared
                    ? 'bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white border-cyan-200/80'
                    : 'bg-white text-slate-500 border-cyan-200/80 hover:bg-[#F8FAFF]'
                }`}
                title="Compare product"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
            )}
            <Link
              to={detailUrl}
              className="px-2.5 py-2 rounded-xl bg-[#F8FAFF] hover:bg-[#F8FAFF] text-[#101D3A] text-xs font-semibold inline-flex items-center gap-1 transition"
            >
              <Eye className="w-3.5 h-3.5" />
              Details
            </Link>
            {onAskAI && (
              <button
                type="button"
                onClick={() => onAskAI(product)}
                className="px-2.5 py-2 rounded-xl bg-[#F8FAFF] hover:bg-[#DDFBFF] text-[#101D3A] text-xs font-semibold transition"
              >
                Ask AI
              </button>
            )}
            <button
              type="button"
              onClick={() => setOrderOpen(true)}
              className="px-2.5 py-2 rounded-xl bg-gradient-to-br from-[#101D3A] via-[#13284D] to-[#17365A] hover:bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white text-xs font-semibold inline-flex items-center gap-1 transition"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              {product.stock_quantity > 0 ? 'Order' : 'View'}
            </button>
          </div>
        </div>
      </div>

      {orderOpen && (
        <div onClick={(e) => e.stopPropagation()}>
          <OrderProductModal product={product} onClose={() => setOrderOpen(false)} />
        </div>
      )}
    </div>
  );
}
