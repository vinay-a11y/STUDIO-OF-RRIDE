import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShoppingCart, User, Menu, X, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useBike } from '../context/BikeContext';

export const Navbar = ({ cartCount = 0 }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const { selectedBike, clearBikeCompatibility } = useBike();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className="fixed top-0 w-full z-50 backdrop-blur-xl bg-black/80 border-b border-white/5"
      data-testid="navbar"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-3" data-testid="logo-link">
            <div className="text-2xl font-bold text-primary" style={{ fontFamily: 'Teko, sans-serif' }}>
              <span className="text-white">RRIDE</span>
              <span className="text-primary ml-1">GARAGE</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <Link
              to="/products"
              className="text-sm font-medium text-zinc-400 hover:text-primary transition-colors uppercase tracking-widest"
              data-testid="shop-link"
            >
              Shop By Bike
            </Link>
            <Link
              to="/products?category=performance"
              className="text-sm font-medium text-zinc-400 hover:text-primary transition-colors uppercase tracking-widest"
              data-testid="performance-link"
            >
              Performance
            </Link>
            <Link
              to="/products?category=safety_gear"
              className="text-sm font-medium text-zinc-400 hover:text-primary transition-colors uppercase tracking-widest"
              data-testid="rider-gear-link"
            >
              Rider Gear
            </Link>
          </div>

          {/* Right Side */}
          <div className="flex items-center space-x-4">
            {/* Bike Compatibility Badge */}
            {selectedBike && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="hidden md:flex items-center px-3 py-2 bg-zinc-900 border border-primary/30 rounded-sm"
                data-testid="bike-compatibility-badge"
              >
                <span className="text-xs text-zinc-400 mr-2">Showing for:</span>
                <span className="text-sm font-semibold text-primary">
                  {selectedBike.brand} {selectedBike.model}
                </span>
                <button
                  onClick={clearBikeCompatibility}
                  className="ml-2 text-zinc-400 hover:text-white"
                  data-testid="clear-bike-compatibility-btn"
                >
                  <X size={16} />
                </button>
              </motion.div>
            )}

            {/* Cart */}
            <Link to="/cart" className="relative p-2 text-zinc-400 hover:text-primary transition-colors" data-testid="cart-link">
              <ShoppingCart size={24} />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-primary text-black text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center" data-testid="cart-count">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* User Menu */}
            {user ? (
              <div className="relative group">
                <button className="p-2 text-zinc-400 hover:text-primary transition-colors" data-testid="user-menu-btn">
                  <User size={24} />
                </button>
                <div className="absolute right-0 mt-2 w-48 bg-zinc-900 border border-zinc-800 rounded-sm opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                  <Link
                    to="/orders"
                    className="block px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-primary transition-colors"
                    data-testid="orders-link"
                  >
                    My Orders
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="block w-full text-left px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-primary transition-colors"
                    data-testid="logout-btn"
                  >
                    Logout
                  </button>
                </div>
              </div>
            ) : (
              <Link
                to="/login"
                className="px-4 py-2 bg-primary text-black font-bold uppercase tracking-wider hover:bg-orange-400 transition-all skew-button"
                data-testid="login-link"
              >
                <span>Login</span>
              </Link>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 text-zinc-400 hover:text-primary"
              data-testid="mobile-menu-btn"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden pb-4"
            data-testid="mobile-menu"
          >
            <div className="flex flex-col space-y-4">
              <Link
                to="/products"
                className="text-sm font-medium text-zinc-400 hover:text-primary transition-colors uppercase tracking-widest"
                onClick={() => setIsMenuOpen(false)}
              >
                Shop By Bike
              </Link>
              <Link
                to="/products?category=performance"
                className="text-sm font-medium text-zinc-400 hover:text-primary transition-colors uppercase tracking-widest"
                onClick={() => setIsMenuOpen(false)}
              >
                Performance
              </Link>
              <Link
                to="/products?category=safety_gear"
                className="text-sm font-medium text-zinc-400 hover:text-primary transition-colors uppercase tracking-widest"
                onClick={() => setIsMenuOpen(false)}
              >
                Rider Gear
              </Link>
              {selectedBike && (
                <div className="flex items-center justify-between p-3 bg-zinc-900 border border-primary/30 rounded-sm">
                  <span className="text-sm font-semibold text-primary">
                    {selectedBike.brand} {selectedBike.model}
                  </span>
                  <button onClick={clearBikeCompatibility} className="text-zinc-400 hover:text-white">
                    <X size={16} />
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </div>
    </motion.nav>
  );
};
