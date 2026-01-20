import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { ShoppingCart, Check, MessageCircle } from 'lucide-react';
import { API } from '../context/AuthContext';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    try {
      const response = await axios.get(`${API}/products/${id}`);
      setProduct(response.data);
    } catch (error) {
      console.error('Failed to fetch product:', error);
      toast.error('Product not found');
      navigate('/products');
    } finally {
      setLoading(false);
    }
  };

  const addToCart = async () => {
    if (!token) {
      toast.error('Please login to add items to cart');
      navigate('/login');
      return;
    }

    try {
      await axios.post(
        `${API}/cart/add`,
        { product_id: product.id, quantity },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Added to cart!');
    } catch (error) {
      console.error('Failed to add to cart:', error);
      toast.error('Failed to add to cart');
    }
  };

  const buyNow = async () => {
    if (!token) {
      navigate('/login');
      return;
    }
    await addToCart();
    navigate('/cart');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black pt-24 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="aspect-square bg-zinc-900 rounded-lg loading-shimmer" />
            <div className="space-y-4">
              <div className="h-8 bg-zinc-900 rounded loading-shimmer" />
              <div className="h-4 bg-zinc-900 rounded w-2/3 loading-shimmer" />
              <div className="h-12 bg-zinc-900 rounded loading-shimmer" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) return null;

  return (
    <div className="min-h-screen bg-black pt-24 pb-16" data-testid="product-detail-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Image */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            className="aspect-square overflow-hidden rounded-lg border border-zinc-800"
          >
            <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
          </motion.div>

          {/* Details */}
          <motion.div initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
            <div>
              <h1
                className="text-4xl sm:text-5xl font-bold text-white uppercase mb-4"
                style={{ fontFamily: 'Teko, sans-serif' }}
                data-testid="product-name"
              >
                {product.name}
              </h1>
              <div className="flex items-center space-x-4 mb-4">
                <div className="flex items-center text-yellow-500">
                  <span className="text-2xl mr-1">★</span>
                  <span className="text-white font-semibold">{product.rating}</span>
                  <span className="text-zinc-400 ml-2">({product.reviews_count} reviews)</span>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <span className="text-primary font-bold text-4xl" data-testid="product-price">
                  ₹{product.price.toLocaleString()}
                </span>
                {product.original_price && (
                  <span className="text-zinc-500 line-through text-2xl">
                    ₹{product.original_price.toLocaleString()}
                  </span>
                )}
              </div>
            </div>

            {/* Stock */}
            <div className="flex items-center space-x-2">
              {product.stock > 0 ? (
                <>
                  <Check className="text-green-500" size={20} />
                  <span className="text-green-500 font-semibold">In Stock ({product.stock} units)</span>
                </>
              ) : (
                <span className="text-red-500 font-semibold">Out of Stock</span>
              )}
            </div>

            {/* Description */}
            <div>
              <h3 className="text-white font-semibold text-xl mb-2 uppercase" style={{ fontFamily: 'Teko, sans-serif' }}>
                Description
              </h3>
              <p className="text-zinc-300 leading-relaxed">{product.description}</p>
            </div>

            {/* Specifications */}
            <div>
              <h3 className="text-white font-semibold text-xl mb-2 uppercase" style={{ fontFamily: 'Teko, sans-serif' }}>
                Specifications
              </h3>
              <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
                {Object.entries(product.specifications).map(([key, value]) => (
                  <div key={key} className="flex justify-between py-2 border-b border-zinc-800 last:border-0">
                    <span className="text-zinc-400 capitalize">{key.replace('_', ' ')}:</span>
                    <span className="text-white font-semibold">{value}</span>
                  </div>
                ))}
                <div className="flex justify-between py-2 border-b border-zinc-800">
                  <span className="text-zinc-400">Installation:</span>
                  <span className="text-white font-semibold">{product.installation_difficulty}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-zinc-400">Warranty:</span>
                  <span className="text-white font-semibold">{product.warranty}</span>
                </div>
              </div>
            </div>

            {/* Compatibility */}
            {product.compatibility.length > 0 && (
              <div>
                <h3 className="text-white font-semibold text-xl mb-2 uppercase" style={{ fontFamily: 'Teko, sans-serif' }}>
                  Compatible Bikes
                </h3>
                <div className="flex flex-wrap gap-2">
                  {product.compatibility.map((bike, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-primary/10 border border-primary/30 text-primary text-sm rounded-sm"
                    >
                      {bike.brand} {bike.model} {bike.variant}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity & Actions */}
            <div className="space-y-4">
              <div className="flex items-center space-x-4">
                <span className="text-white font-semibold">Quantity:</span>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-10 h-10 bg-zinc-800 text-white rounded-sm hover:bg-zinc-700 transition-colors"
                    data-testid="decrease-quantity-btn"
                  >
                    -
                  </button>
                  <span className="w-12 text-center text-white font-bold" data-testid="quantity-display">{quantity}</span>
                  <button
                    onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                    className="w-10 h-10 bg-zinc-800 text-white rounded-sm hover:bg-zinc-700 transition-colors"
                    data-testid="increase-quantity-btn"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={addToCart}
                  disabled={product.stock === 0}
                  className="flex items-center justify-center space-x-2 px-6 py-4 bg-zinc-800 border border-zinc-700 text-white hover:border-primary hover:text-primary transition-all uppercase tracking-wider skew-button disabled:opacity-50 disabled:cursor-not-allowed"
                  data-testid="add-to-cart-btn"
                >
                  <ShoppingCart size={20} />
                  <span>Add to Cart</span>
                </button>
                <button
                  onClick={buyNow}
                  disabled={product.stock === 0}
                  className="px-6 py-4 bg-primary text-black font-bold uppercase tracking-wider hover:bg-orange-400 transition-all skew-button disabled:opacity-50 disabled:cursor-not-allowed"
                  data-testid="buy-now-btn"
                >
                  <span>Buy Now</span>
                </button>
              </div>

              {/* WhatsApp CTA */}
              <a
                href="https://wa.me/919876543210"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center space-x-2 px-6 py-4 bg-green-600 text-white rounded-sm hover:bg-green-500 transition-colors"
                data-testid="whatsapp-expert-btn"
              >
                <MessageCircle size={20} />
                <span className="font-semibold">Ask Garage Expert</span>
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
