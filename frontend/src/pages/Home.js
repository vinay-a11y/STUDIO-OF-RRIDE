import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ChevronRight, Zap, Shield, Package } from 'lucide-react';
import { API } from '../context/AuthContext';
import { useBike } from '../context/BikeContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

export default function Home() {
  const navigate = useNavigate();
  const { setBikeCompatibility } = useBike();
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedBrand, setSelectedBrand] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [selectedVariant, setSelectedVariant] = useState('');
  const [models, setModels] = useState([]);
  const [variants, setVariants] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedBrand) {
      fetchModels(selectedBrand);
    }
  }, [selectedBrand]);

  useEffect(() => {
    if (selectedBrand && selectedModel) {
      fetchVariants(selectedBrand, selectedModel);
    }
  }, [selectedModel]);

  const fetchData = async () => {
    try {
      const [brandsRes, categoriesRes, productsRes] = await Promise.all([
        axios.get(`${API}/bikes/brands`),
        axios.get(`${API}/categories`),
        axios.get(`${API}/products?best_sellers=true`)
      ]);
      setBrands(brandsRes.data);
      setCategories(categoriesRes.data);
      setProducts(productsRes.data.slice(0, 4));
    } catch (error) {
      console.error('Failed to fetch data:', error);
    }
  };

  const fetchModels = async (brand) => {
    try {
      const response = await axios.get(`${API}/bikes/models/${brand}`);
      setModels(response.data);
      setSelectedModel('');
      setSelectedVariant('');
    } catch (error) {
      console.error('Failed to fetch models:', error);
    }
  };

  const fetchVariants = async (brand, model) => {
    try {
      const response = await axios.get(`${API}/bikes/variants/${brand}/${model}`);
      setVariants(response.data);
      setSelectedVariant('');
    } catch (error) {
      console.error('Failed to fetch variants:', error);
    }
  };

  const handleExploreGear = () => {
    if (selectedBrand && selectedModel && selectedVariant) {
      setBikeCompatibility(selectedBrand, selectedModel, selectedVariant);
      navigate('/products');
    } else {
      navigate('/products');
    }
  };

  const handleBrandClick = (brandName) => {
    setSelectedBrand(brandName);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-black" data-testid="home-page">
      {/* Hero Section */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden noise-bg" data-testid="hero-section">
        {/* Background Image with Overlay */}
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1553940085-7c4bd7911c90?crop=entropy&cs=srgb&fm=jpg&q=85"
            alt="Hero Bike"
            className="w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
        </div>

        {/* Content */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1
              className="text-5xl sm:text-7xl lg:text-8xl font-bold mb-6 uppercase"
              style={{ fontFamily: 'Teko, sans-serif' }}
              data-testid="hero-title"
            >
              <span className="text-white">Level Up</span>
              <br />
              <span className="text-primary text-shadow-glow">Level The Ride.</span>
            </h1>
            <p className="text-zinc-300 text-lg sm:text-xl mb-12 max-w-2xl mx-auto" data-testid="hero-subtitle">
              Discover India's most trusted collection of genuine spares & Upgrades
            </p>

            {/* Bike Compatibility Selector */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.8 }}
              className="max-w-4xl mx-auto mb-8"
              data-testid="bike-selector-container"
            >
              <div className="backdrop-blur-xl bg-black/60 border border-white/10 p-6 sm:p-8 rounded-lg">
                <h3 className="text-white text-xl sm:text-2xl font-semibold mb-6 uppercase" style={{ fontFamily: 'Teko, sans-serif' }}>
                  Find Parts For Your Bike
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Select value={selectedBrand} onValueChange={setSelectedBrand}>
                    <SelectTrigger className="bg-zinc-900/80 border-zinc-700 text-white" data-testid="brand-select">
                      <SelectValue placeholder="Select Brand" />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-900 border-zinc-700">
                      {brands.map((brand) => (
                        <SelectItem key={brand.name} value={brand.name} className="text-white hover:bg-zinc-800">
                          {brand.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={selectedModel} onValueChange={setSelectedModel} disabled={!selectedBrand}>
                    <SelectTrigger className="bg-zinc-900/80 border-zinc-700 text-white" data-testid="model-select">
                      <SelectValue placeholder="Select Model" />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-900 border-zinc-700">
                      {models.map((model) => (
                        <SelectItem key={model} value={model} className="text-white hover:bg-zinc-800">
                          {model}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={selectedVariant} onValueChange={setSelectedVariant} disabled={!selectedModel}>
                    <SelectTrigger className="bg-zinc-900/80 border-zinc-700 text-white" data-testid="variant-select">
                      <SelectValue placeholder="Select Variant" />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-900 border-zinc-700">
                      {variants.map((variant) => (
                        <SelectItem key={variant} value={variant} className="text-white hover:bg-zinc-800">
                          {variant}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <button
                  onClick={handleExploreGear}
                  className="w-full mt-6 px-8 py-4 bg-primary text-black font-bold uppercase tracking-wider hover:bg-orange-400 transition-all skew-button text-lg glow-orange"
                  data-testid="explore-gear-btn"
                >
                  <span className="flex items-center justify-center">
                    Explore Gear
                    <ChevronRight className="ml-2" size={20} />
                  </span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Shop By Brand Section */}
      <section className="py-24 bg-gradient-to-b from-black to-zinc-950" data-testid="shop-by-brand-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl sm:text-6xl font-bold text-white uppercase mb-4" style={{ fontFamily: 'Teko, sans-serif' }}>
              Shop By <span className="text-primary">Bike Brand</span>
            </h2>
            <p className="text-zinc-400 text-lg">Choose your ride, we'll show you the perfect parts</p>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {brands.map((brand, index) => (
              <motion.div
                key={brand.name}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ scale: 1.05 }}
                onClick={() => handleBrandClick(brand.name)}
                className="relative group cursor-pointer"
                data-testid={`brand-card-${brand.name.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <div className="aspect-square rounded-full overflow-hidden border-4 border-zinc-800 group-hover:border-primary transition-all">
                  <img src={brand.logo} alt={brand.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/60 group-hover:bg-black/40 transition-all" />
                </div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span
                    className="text-2xl font-bold text-white uppercase tracking-wider"
                    style={{ fontFamily: 'Teko, sans-serif' }}
                  >
                    {brand.name}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-24 bg-zinc-950" data-testid="categories-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl sm:text-6xl font-bold text-white uppercase mb-4" style={{ fontFamily: 'Teko, sans-serif' }}>
              Shop By <span className="text-primary">Category</span>
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((category, index) => (
              <motion.div
                key={category.slug}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -8 }}
                onClick={() => navigate(`/products?category=${category.slug}`)}
                className="relative h-64 overflow-hidden group cursor-pointer border border-zinc-800 hover:border-primary/50 transition-all rounded-lg"
                data-testid={`category-card-${category.slug}`}
              >
                <img src={category.image} alt={category.name} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <h3
                    className="text-2xl font-bold text-white uppercase mb-2 group-hover:text-primary transition-colors"
                    style={{ fontFamily: 'Teko, sans-serif' }}
                  >
                    {category.name}
                  </h3>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Best Sellers Section */}
      <section className="py-24 bg-black" data-testid="best-sellers-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl sm:text-6xl font-bold text-white uppercase mb-4" style={{ fontFamily: 'Teko, sans-serif' }}>
              Best <span className="text-primary">Sellers</span>
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((product, index) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -8 }}
                onClick={() => navigate(`/products/${product.id}`)}
                className="bg-zinc-900 border border-zinc-800 hover:border-primary/50 transition-all cursor-pointer rounded-lg overflow-hidden product-card"
                data-testid={`product-card-${index}`}
              >
                <div className="aspect-square overflow-hidden">
                  <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                </div>
                <div className="p-4">
                  <h3 className="text-white font-semibold mb-2 uppercase" style={{ fontFamily: 'Teko, sans-serif' }}>
                    {product.name}
                  </h3>
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-primary font-bold text-xl">₹{product.price.toLocaleString()}</span>
                      {product.original_price && (
                        <span className="text-zinc-500 line-through ml-2 text-sm">
                          ₹{product.original_price.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 text-xs text-zinc-400">{product.category}</div>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="text-center mt-12">
            <button
              onClick={() => navigate('/products')}
              className="px-8 py-4 bg-primary text-black font-bold uppercase tracking-wider hover:bg-orange-400 transition-all skew-button"
              data-testid="view-all-btn"
            >
              <span>View All Products</span>
            </button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-zinc-950" data-testid="features-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center p-8 backdrop-blur-xl bg-black/40 border border-white/10 rounded-lg"
            >
              <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-full mb-4">
                <Zap className="text-primary" size={32} />
              </div>
              <h3 className="text-white font-bold text-xl mb-2 uppercase" style={{ fontFamily: 'Teko, sans-serif' }}>
                Performance Parts
              </h3>
              <p className="text-zinc-400">Upgrade your ride with premium performance parts</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-center p-8 backdrop-blur-xl bg-black/40 border border-white/10 rounded-lg"
            >
              <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-full mb-4">
                <Shield className="text-primary" size={32} />
              </div>
              <h3 className="text-white font-bold text-xl mb-2 uppercase" style={{ fontFamily: 'Teko, sans-serif' }}>
                Genuine Quality
              </h3>
              <p className="text-zinc-400">100% authentic parts with warranty</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="text-center p-8 backdrop-blur-xl bg-black/40 border border-white/10 rounded-lg"
            >
              <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-full mb-4">
                <Package className="text-primary" size={32} />
              </div>
              <h3 className="text-white font-bold text-xl mb-2 uppercase" style={{ fontFamily: 'Teko, sans-serif' }}>
                Fast Delivery
              </h3>
              <p className="text-zinc-400">Quick delivery across India</p>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}
