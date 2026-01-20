import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Filter, X } from 'lucide-react';
import { API } from '../context/AuthContext';
import { useBike } from '../context/BikeContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

export default function Products() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { selectedBike } = useBike();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    category: searchParams.get('category') || '',
    brand: '',
    minPrice: '',
    maxPrice: '',
    sortBy: ''
  });
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, [filters, selectedBike]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.category) params.append('category', filters.category);
      if (filters.brand) params.append('brand', filters.brand);
      if (filters.minPrice) params.append('min_price', filters.minPrice);
      if (filters.maxPrice) params.append('max_price', filters.maxPrice);
      if (filters.sortBy) params.append('sort_by', filters.sortBy);
      if (selectedBike) {
        params.append('bike_brand', selectedBike.brand);
        params.append('bike_model', selectedBike.model);
      }

      const response = await axios.get(`${API}/products?${params.toString()}`);
      setProducts(response.data);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      category: '',
      brand: '',
      minPrice: '',
      maxPrice: '',
      sortBy: ''
    });
  };

  return (
    <div className="min-h-screen bg-black pt-24 pb-16" data-testid="products-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1
            className="text-5xl sm:text-6xl font-bold text-white uppercase mb-4"
            style={{ fontFamily: 'Teko, sans-serif' }}
            data-testid="products-title"
          >
            Shop <span className="text-primary">Parts</span>
          </h1>
          {selectedBike && (
            <p className="text-zinc-400 text-lg" data-testid="selected-bike-info">
              Showing parts compatible with {selectedBike.brand} {selectedBike.model} {selectedBike.variant}
            </p>
          )}
        </div>

        {/* Filters Bar */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 mb-8">
          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center space-x-2 text-white hover:text-primary transition-colors"
              data-testid="toggle-filters-btn"
            >
              <Filter size={20} />
              <span className="font-semibold">Filters</span>
            </button>

            <Select value={filters.category} onValueChange={(val) => updateFilter('category', val)}>
              <SelectTrigger className="w-40 bg-zinc-800 border-zinc-700 text-white" data-testid="category-filter">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-zinc-700">
                <SelectItem value="all" className="text-white">All Categories</SelectItem>
                <SelectItem value="performance" className="text-white">Performance</SelectItem>
                <SelectItem value="safety_gear" className="text-white">Safety Gear</SelectItem>
                <SelectItem value="pro_spares" className="text-white">Pro Spares</SelectItem>
                <SelectItem value="accessories" className="text-white">Accessories</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.sortBy} onValueChange={(val) => updateFilter('sortBy', val)}>
              <SelectTrigger className="w-40 bg-zinc-800 border-zinc-700 text-white" data-testid="sort-filter">
                <SelectValue placeholder="Sort By" />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-zinc-700">
                <SelectItem value="newest" className="text-white">Newest</SelectItem>
                <SelectItem value="price_low" className="text-white">Price: Low to High</SelectItem>
                <SelectItem value="price_high" className="text-white">Price: High to Low</SelectItem>
                <SelectItem value="popularity" className="text-white">Popularity</SelectItem>
              </SelectContent>
            </Select>

            {(filters.category || filters.brand || filters.sortBy) && (
              <button
                onClick={clearFilters}
                className="flex items-center space-x-2 text-zinc-400 hover:text-primary transition-colors"
                data-testid="clear-filters-btn"
              >
                <X size={16} />
                <span className="text-sm">Clear Filters</span>
              </button>
            )}

            <div className="ml-auto text-zinc-400 text-sm" data-testid="products-count">
              {products.length} Products
            </div>
          </div>
        </div>

        {/* Products Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden">
                <div className="aspect-square bg-zinc-800 loading-shimmer" />
                <div className="p-4">
                  <div className="h-4 bg-zinc-800 rounded mb-2 loading-shimmer" />
                  <div className="h-4 bg-zinc-800 rounded w-2/3 loading-shimmer" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20" data-testid="no-products">
            <p className="text-zinc-400 text-lg">No products found matching your criteria</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" data-testid="products-grid">
            {products.map((product, index) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ y: -8 }}
                onClick={() => navigate(`/products/${product.id}`)}
                className="bg-zinc-900 border border-zinc-800 hover:border-primary/50 transition-all cursor-pointer rounded-lg overflow-hidden product-card"
                data-testid={`product-${product.id}`}
              >
                <div className="aspect-square overflow-hidden relative">
                  <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                  {product.is_best_seller && (
                    <div className="absolute top-2 right-2 bg-primary text-black px-2 py-1 text-xs font-bold uppercase">
                      Best Seller
                    </div>
                  )}
                  {product.is_new_arrival && (
                    <div className="absolute top-2 left-2 bg-green-600 text-white px-2 py-1 text-xs font-bold uppercase">
                      New
                    </div>
                  )}
                  {selectedBike && product.compatibility.some(
                    (c) => c.brand === selectedBike.brand && c.model === selectedBike.model
                  ) && (
                    <div className="absolute bottom-2 left-2 bg-primary/90 text-black px-2 py-1 text-xs font-bold uppercase">
                      Compatible
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3
                    className="text-white font-semibold mb-2 uppercase line-clamp-2"
                    style={{ fontFamily: 'Teko, sans-serif' }}
                  >
                    {product.name}
                  </h3>
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <span className="text-primary font-bold text-xl">₹{product.price.toLocaleString()}</span>
                      {product.original_price && (
                        <span className="text-zinc-500 line-through ml-2 text-sm">
                          ₹{product.original_price.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-zinc-400 mb-2">{product.category}</div>
                  <div className="flex items-center text-xs text-zinc-500">
                    <span className="text-yellow-500 mr-1">★</span>
                    {product.rating} ({product.reviews_count})
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
