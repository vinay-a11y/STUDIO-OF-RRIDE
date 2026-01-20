import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Trash2, Plus, Minus } from 'lucide-react';
import { API } from '../context/AuthContext';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

export default function Cart() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [cart, setCart] = useState({ items: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    fetchCart();
  }, [token]);

  const fetchCart = async () => {
    try {
      const response = await axios.get(`${API}/cart`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCart(response.data);
    } catch (error) {
      console.error('Failed to fetch cart:', error);
      toast.error('Failed to load cart');
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (productId, newQuantity) => {
    if (newQuantity < 1) return;

    try {
      await axios.post(
        `${API}/cart/update`,
        { product_id: productId, quantity: newQuantity },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchCart();
    } catch (error) {
      console.error('Failed to update quantity:', error);
      toast.error('Failed to update quantity');
    }
  };

  const removeItem = async (productId) => {
    try {
      await axios.delete(`${API}/cart/remove/${productId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Item removed from cart');
      fetchCart();
    } catch (error) {
      console.error('Failed to remove item:', error);
      toast.error('Failed to remove item');
    }
  };

  const calculateTotal = () => {
    return cart.items.reduce((total, item) => total + item.product.price * item.quantity, 0);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black pt-24 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-8 bg-zinc-900 rounded w-48 mb-8 loading-shimmer" />
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 loading-shimmer h-32" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black pt-24 pb-16" data-testid="cart-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1
          className="text-5xl sm:text-6xl font-bold text-white uppercase mb-8"
          style={{ fontFamily: 'Teko, sans-serif' }}
          data-testid="cart-title"
        >
          Your <span className="text-primary">Cart</span>
        </h1>

        {cart.items.length === 0 ? (
          <div className="text-center py-20" data-testid="empty-cart">
            <p className="text-zinc-400 text-xl mb-6">Your cart is empty</p>
            <button
              onClick={() => navigate('/products')}
              className="px-8 py-4 bg-primary text-black font-bold uppercase tracking-wider hover:bg-orange-400 transition-all skew-button"
              data-testid="continue-shopping-btn"
            >
              <span>Continue Shopping</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4" data-testid="cart-items">
              {cart.items.map((item, index) => (
                <motion.div
                  key={item.product_id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 flex items-center space-x-4"
                  data-testid={`cart-item-${index}`}
                >
                  <img
                    src={item.product.image_url}
                    alt={item.product.name}
                    className="w-24 h-24 object-cover rounded-lg"
                  />
                  <div className="flex-1">
                    <h3
                      className="text-white font-semibold text-lg uppercase mb-1"
                      style={{ fontFamily: 'Teko, sans-serif' }}
                    >
                      {item.product.name}
                    </h3>
                    <p className="text-zinc-400 text-sm mb-2">{item.product.category}</p>
                    <div className="flex items-center space-x-4">
                      <span className="text-primary font-bold text-xl">
                        ₹{item.product.price.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                      className="w-8 h-8 bg-zinc-800 text-white rounded-sm hover:bg-zinc-700 transition-colors"
                      data-testid={`decrease-btn-${index}`}
                    >
                      <Minus size={16} className="mx-auto" />
                    </button>
                    <span className="w-12 text-center text-white font-bold" data-testid={`quantity-${index}`}>{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                      className="w-8 h-8 bg-zinc-800 text-white rounded-sm hover:bg-zinc-700 transition-colors"
                      data-testid={`increase-btn-${index}`}
                    >
                      <Plus size={16} className="mx-auto" />
                    </button>
                  </div>
                  <button
                    onClick={() => removeItem(item.product_id)}
                    className="p-2 text-zinc-400 hover:text-red-500 transition-colors"
                    data-testid={`remove-btn-${index}`}
                  >
                    <Trash2 size={20} />
                  </button>
                </motion.div>
              ))}
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <motion.div
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 sticky top-24"
                data-testid="order-summary"
              >
                <h2
                  className="text-2xl font-bold text-white uppercase mb-6"
                  style={{ fontFamily: 'Teko, sans-serif' }}
                >
                  Order Summary
                </h2>
                <div className="space-y-4 mb-6">
                  <div className="flex justify-between text-zinc-400">
                    <span>Subtotal ({cart.items.length} items)</span>
                    <span>₹{calculateTotal().toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Shipping</span>
                    <span className="text-green-500">FREE</span>
                  </div>
                  <div className="border-t border-zinc-800 pt-4">
                    <div className="flex justify-between text-white font-bold text-xl">
                      <span>Total</span>
                      <span className="text-primary" data-testid="cart-total">₹{calculateTotal().toLocaleString()}</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => navigate('/checkout')}
                  className="w-full px-6 py-4 bg-primary text-black font-bold uppercase tracking-wider hover:bg-orange-400 transition-all skew-button"
                  data-testid="proceed-checkout-btn"
                >
                  <span>Proceed to Checkout</span>
                </button>
              </motion.div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
