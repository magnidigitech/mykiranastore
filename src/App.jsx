import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  MapPin,
  Phone,
  Mail,
  Clock,
  Info,
  Calendar,
  X,
  ChevronLeft,
  ChevronRight,
  Plus,
  Edit2,
  Trash2,
  Upload,
  ArrowLeft,
  FileSpreadsheet,
  Layers,
  SlidersHorizontal,
  Home,
  ShoppingBag,
  Star,
  ClipboardList,
  Check,
  Copy,
  Undo,
  Menu,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Truck,
  ArrowRight,
  ZoomIn
} from 'lucide-react';
import deliveryPostalCodes from './data/deliveryPostalCodes.json';
import {
  ITEMS_PER_PAGE,
  STORE_WHATSAPP_NUMBER,
  DEFAULT_ORDER_DETAILS
} from './constants/store';
import WhatsAppOrderCard from './components/WhatsAppOrderCard';
import TrackOrderPage from './components/TrackOrderPage';
import AdminOrdersDashboard from './components/AdminOrdersDashboard';
import ContactPage from './components/ContactPage';
import LocationPage from './components/LocationPage';
import OffersPage from './components/OffersPage';
import StoreFooter from './components/StoreFooter';
import InstagramLightboxModal from './components/InstagramLightboxModal';

export default function App() {
  // Products and active states
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // PWA Shopping List States
  const [shoppingList, setShoppingList] = useState(() => {
    try {
      const saved = localStorage.getItem('kiranstore_shopping_list');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [orderDetails, setOrderDetails] = useState(() => {
    try {
      const saved = localStorage.getItem('kiranstore_order_details');
      return saved ? { ...DEFAULT_ORDER_DETAILS, ...JSON.parse(saved) } : DEFAULT_ORDER_DETAILS;
    } catch (e) {
      return DEFAULT_ORDER_DETAILS;
    }
  });
  const [orderFormError, setOrderFormError] = useState(null);
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [whatsappOrderStatus, setWhatsappOrderStatus] = useState(null);
  const [postalDropdownOpen, setPostalDropdownOpen] = useState(false);
  const [postalActiveIdx, setPostalActiveIdx] = useState(-1);
  const [addressSuggestions, setAddressSuggestions] = useState([]);
  const [addressDropdownOpen, setAddressDropdownOpen] = useState(false);
  const [addressSearching, setAddressSearching] = useState(false);
  const [addressActiveIdx, setAddressActiveIdx] = useState(-1);
  const [locatingAddress, setLocatingAddress] = useState(false);

  useEffect(() => {
    if (orderDetails.fulfillment !== 'delivery') {
      setAddressSuggestions([]);
      setAddressSearching(false);
      return;
    }
    const query = (orderDetails.address || '').trim();
    if (query.length < 2) {
      setAddressSuggestions([]);
      setAddressSearching(false);
      return;
    }
    const controller = new AbortController();
    setAddressSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/addresses/search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal
        });
        if (res.ok) {
          const data = await res.json();
          setAddressSuggestions(Array.isArray(data.results) ? data.results : []);
          setAddressActiveIdx(-1);
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setAddressSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setAddressSearching(false);
        }
      }
    }, 100);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [orderDetails.address, orderDetails.fulfillment]);

  const normalizedPostalInput = (orderDetails.postalCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

  const postalSuggestions = useMemo(() => {
    if (!normalizedPostalInput) return [];
    const results = [];
    const list = deliveryPostalCodes.codes || [];
    for (let i = 0; i < list.length; i++) {
      const [code, city] = list[i];
      if (code.replace(/\s+/g, '').startsWith(normalizedPostalInput)) {
        const fsa = code.slice(0, 3);
        results.push({
          code,
          city,
          area: deliveryPostalCodes.areas[fsa] || city
        });
        if (results.length >= 8) break;
      }
    }
    return results;
  }, [normalizedPostalInput]);

  const matchedPostalInfo = useMemo(() => {
    if (normalizedPostalInput.length < 3) return null;
    const fsa = normalizedPostalInput.slice(0, 3);
    const area = deliveryPostalCodes.areas[fsa];
    if (!area) {
      return { eligible: false, fsa };
    }
    const formatted = normalizedPostalInput.length === 6
      ? `${fsa} ${normalizedPostalInput.slice(3)}`
      : fsa;
    const exactMatch = normalizedPostalInput.length === 6
      ? (deliveryPostalCodes.codes || []).find(([c]) => c === formatted)
      : null;
    return {
      eligible: true,
      fsa,
      area,
      city: exactMatch ? exactMatch[1] : null,
      exact: Boolean(exactMatch)
    };
  }, [normalizedPostalInput]);

  const [toast, setToast] = useState(null);
  const [cardSwipeId, setCardSwipeId] = useState(null);
  const [cardSwipeOffset, setCardSwipeOffset] = useState(0);

  const cardTouchStart = React.useRef({ x: 0, y: 0 });
  const cardSwipeActive = React.useRef(false);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast(null);
    }, 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Live Google Reviews state
  const [googleReviewsData, setGoogleReviewsData] = useState({
    placeName: "My Kirana Store",
    rating: 4.7,
    totalReviews: 106,
    googleMapsUrl: "https://maps.app.goo.gl/CcYCfES5xPNcnS6w7",
    lastSynced: null,
    reviews: []
  });
  const [syncingReviews, setSyncingReviews] = useState(false);
  const [syncMessage, setSyncMessage] = useState(null);
  const [showAllReviews, setShowAllReviews] = useState(false);

  // Live Instagram Feed state
  const [instagramFeedData, setInstagramFeedData] = useState({
    username: "mykiranastore_ca",
    name: "mykiranastore",
    bio: "Indian grocery store in Calgary • Weekly in-store deals & fresh arrivals",
    profileUrl: "https://www.instagram.com/mykiranastore_ca/",
    followers: "859+ followers",
    posts: []
  });
  const [activeFlyerIndex, setActiveFlyerIndex] = useState(null);

  // Routing & Authentication states
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAdminPath, setIsAdminPath] = useState(window.location.pathname === '/admin');
  const [adminToken, setAdminToken] = useState(() => sessionStorage.getItem('adminToken') || '');
  const [isLoggedIn, setIsLoggedIn] = useState(() => Boolean(sessionStorage.getItem('adminToken')));
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState(null);
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [adminTab, setAdminTab] = useState('orders');
  const [adminOrders, setAdminOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [orderSearchTerm, setOrderSearchTerm] = useState('');

  // Public Track Order state (/track)
  const [trackOrderInput, setTrackOrderInput] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('id') || '';
  });
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [trackOrderLoading, setTrackOrderLoading] = useState(false);
  const [trackOrderError, setTrackOrderError] = useState(null);

  // Contact Form states
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');

  // Sync window.location.pathname
  useEffect(() => {
    const handleLocationChange = () => {
      const isPathAdmin = window.location.pathname === '/admin';
      setIsAdminPath(isPathAdmin);
      setCurrentPath(window.location.pathname);
      if (!isPathAdmin) {
        setLoginUsername('');
        setLoginPassword('');
        setLoginError(null);
      }
    };
    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  // Always reset scroll position to top whenever route changes
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });

    let title = "Indian Grocery Store in Calgary NE | My Kirana Store";
    let metaDesc = "Visit My Kirana Store at 6520 36 St NE, Unit 1125, Calgary. Explore our grocery selection, check current offers, and find store hours and directions.";

    if (currentPath === '/location') {
      title = "Location & Store Hours | My Kirana Store Calgary NE";
      metaDesc = "Find directions, store hours, holiday hours, storefront details, and contact information for My Kirana Store at 6520 36 St NE Unit 1125, Calgary.";
    } else if (currentPath === '/offers') {
      title = "Weekly Grocery Offers & Deals | My Kirana Store Calgary";
      metaDesc = "Browse current weekly grocery deals, flyer promotions, and special in-store offers at My Kirana Store in Calgary, Alberta.";
    } else if (currentPath === '/products') {
      title = "Indian Grocery Products & Catalogue | My Kirana Store Calgary";
      metaDesc = "Browse basmati rice, authentic atta flour, Indian spices, snacks, frozen foods, and puja items at My Kirana Store in Calgary NE.";
    } else if (currentPath === '/contact') {
      title = "Contact Us & Directions | My Kirana Store Calgary NE";
      metaDesc = "Get in touch with My Kirana Store at 6520 36 St NE Unit 1125, Calgary. Call +1 (403) 497-2777 or send us a message.";
    } else if (currentPath === '/mylist') {
      title = "My Shopping List | My Kirana Store Calgary";
      metaDesc = "View your saved Indian grocery shopping list for My Kirana Store in Calgary NE.";
    } else if (currentPath === '/track') {
      title = "Track Your Order | My Kirana Store Calgary";
      metaDesc = "Track your My Kirana Store order status and expected delivery date.";
    }

    document.title = title;
    const metaTag = document.querySelector('meta[name="description"]');
    if (metaTag) {
      metaTag.setAttribute('content', metaDesc);
    }
  }, [currentPath]);

  const navigateTo = (path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new Event('popstate'));
    setIsMobileMenuOpen(false);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  // Helper to filter and navigate to products while guaranteeing scroll-to-top
  const applyProductFilter = (term = '', category = 'All', brand = 'All') => {
    setSearchTerm(term);
    setSelectedCategory(category);
    setSelectedBrand(brand);
    setCurrentPage(1);
    setSelectedProductIds([]);
    navigateTo('/products');
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  const getAdminAuthHeaders = (extra = {}) => {
    const token = adminToken || sessionStorage.getItem('adminToken') || '';
    return {
      ...extra,
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginSubmitting(true);
    setLoginError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUsername.trim(),
          password: loginPassword
        })
      });
      const data = await res.json();
      if (res.ok && data.token) {
        sessionStorage.setItem('adminToken', data.token);
        setAdminToken(data.token);
        setIsLoggedIn(true);
        setLoginPassword('');
        setLoginError(null);
      } else {
        setLoginError(data.error || 'Invalid username or password.');
      }
    } catch (err) {
      setLoginError('Unable to reach authentication server. Please try again.');
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('adminToken');
    setAdminToken('');
    setIsLoggedIn(false);
    setLoginUsername('');
    setLoginPassword('');
    setLoginError(null);
    navigateTo('/');
  };

  useEffect(() => {
    if (!isAdminPath || !adminToken) return;
    fetch('/api/admin/verify', {
      headers: { Authorization: `Bearer ${adminToken}` }
    })
      .then(res => {
        if (!res.ok) handleLogout();
      })
      .catch(() => {});
  }, [isAdminPath, adminToken]);

  // Shop View filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Lightbox state
  const [lightboxIndex, setLightboxIndex] = useState(null);

  // Admin View state
  const [adminSearchTerm, setAdminSearchTerm] = useState('');
  const [adminCurrentPage, setAdminCurrentPage] = useState(1);
  const [adminSelectedCategory, setAdminSelectedCategory] = useState('All');
  const [adminItemsPerPage, setAdminItemsPerPage] = useState(25);
  const [categorySearchTerm, setCategorySearchTerm] = useState('');
  const [bulkCategorySearchTerm, setBulkCategorySearchTerm] = useState('');

  // Admin Form Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [activeProductToEdit, setActiveProductToEdit] = useState(null);

  // Form fields
  const [formName, setFormName] = useState('');
  const [formBrand, setFormBrand] = useState('');
  const [formCategories, setFormCategories] = useState([]);
  const [formInStock, setFormInStock] = useState(true);
  const [formImage, setFormImage] = useState('');

  const [isUploading, setIsUploading] = useState(false);

  // Bulk selection states
  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [isBulkCatOpen, setIsBulkCatOpen] = useState(false);
  const [bulkCategories, setBulkCategories] = useState([]);
  const [isBulkStockOpen, setIsBulkStockOpen] = useState(false);
  const [bulkInStock, setBulkInStock] = useState(true);

  // 1. Fetch products from API on mount
  const fetchProducts = async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      const response = await fetch('/api/products');
      if (!response.ok) {
        throw new Error('Failed to load products');
      }
      const data = await response.json();
      setProducts(data);
      setError(null);
    } catch (err) {
      console.error('Error fetching products:', err);
      setError('Could not fetch products. Make sure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async () => {
    try {
      const response = await fetch('/api/reviews');
      if (response.ok) {
        const data = await response.json();
        setGoogleReviewsData(data);
      }
    } catch (err) {
      console.error('Error fetching Google reviews:', err);
    }
  };

  const handleSyncGoogleReviews = async () => {
    setSyncingReviews(true);
    setSyncMessage('Syncing live reviews with Google Maps...');
    try {
      const response = await fetch('/api/reviews/sync', { method: 'POST' });
      if (response.ok) {
        const result = await response.json();
        if (result.data) {
          setGoogleReviewsData(result.data);
          setSyncMessage('Successfully synced with Google profile!');
          setTimeout(() => setSyncMessage(null), 4000);
        }
      } else {
        setSyncMessage('Sync temporarily unavailable. Using cached Google reviews.');
        setTimeout(() => setSyncMessage(null), 4000);
      }
    } catch (err) {
      console.error('Error syncing reviews:', err);
      setSyncMessage('Error syncing with Google. Using cached reviews.');
      setTimeout(() => setSyncMessage(null), 4000);
    } finally {
      setSyncingReviews(false);
    }
  };

  const fetchInstagramFeed = async () => {
    try {
      const response = await fetch('/api/instagram');
      if (response.ok) {
        const data = await response.json();
        setInstagramFeedData(data);
      }
    } catch (err) {
      console.error('Error fetching Instagram feed:', err);
    }
  };

  const fetchOrders = async (silent = false) => {
    if (!silent) setOrdersLoading(true);
    try {
      const res = await fetch('/api/orders', { headers: getAdminAuthHeaders() });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setAdminOrders(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      if (!silent) setOrdersLoading(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: getAdminAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ status: newStatus })
      });
      if (res.status === 401) { handleLogout(); return; }
      if (res.ok) {
        const updated = await res.json();
        setAdminOrders(prev => prev.map(o => (o.id === orderId ? updated : o)));
        setToast({ message: `Order ${updated.orderRef} marked as ${newStatus}` });
      }
    } catch (err) {
      console.error('Error updating order status:', err);
    }
  };

  const handleDeleteOrder = async (orderId, orderRef) => {
    if (!window.confirm(`Delete order ${orderRef}?`)) return;
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'DELETE',
        headers: getAdminAuthHeaders()
      });
      if (res.status === 401) { handleLogout(); return; }
      if (res.ok) {
        setAdminOrders(prev => prev.filter(o => o.id !== orderId));
        setToast({ message: `Deleted order ${orderRef}` });
      }
    } catch (err) {
      console.error('Error deleting order:', err);
    }
  };

  const handleNotifyCustomerWhatsApp = (order) => {
    const digits = String(order.customerPhone || '').replace(/\D/g, '');
    if (!digits) return;
    const phoneWithCountry = digits.length === 10 ? `1${digits}` : digits;
    const statusText = order.status === 'Ready'
      ? (order.fulfillment === 'delivery' ? 'is packed and ready for delivery!' : 'is ready for in-store pickup at 6520 36 St NE, Unit 1125!')
      : order.status === 'Out for Delivery'
        ? 'is out for delivery!'
        : `status has been updated to: *${order.status}*.`;
    const dateLine = order.expectedDeliveryDate
      ? `\nExpected Delivery Date: *${new Date(`${order.expectedDeliveryDate}T12:00:00`).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' })}*`
      : '';
    const msg = `Hi ${order.customerName}, your My Kirana Store order *${order.orderRef}* ${statusText}${dateLine}`;
    window.open(`https://wa.me/${phoneWithCountry}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const handleUpdateDeliveryDate = async (orderId, expectedDeliveryDate) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/delivery-date`, {
        method: 'PATCH',
        headers: getAdminAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ expectedDeliveryDate })
      });
      if (res.status === 401) { handleLogout(); return; }
      if (res.ok) {
        const updated = await res.json();
        setAdminOrders(prev => prev.map(o => (o.id === orderId ? updated : o)));
        setToast({
          message: expectedDeliveryDate
            ? `Expected delivery date saved for ${updated.orderRef}`
            : `Cleared delivery date for ${updated.orderRef}`
        });
      }
    } catch (err) {
      console.error('Error updating delivery date:', err);
    }
  };

  const lookupOrderByRef = async (refQuery) => {
    const cleaned = String(refQuery || '').trim();
    if (!cleaned) {
      setTrackOrderError('Please enter your tracking ID (e.g. MKS-1234).');
      setTrackedOrder(null);
      return;
    }
    setTrackOrderLoading(true);
    setTrackOrderError(null);
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(cleaned)}`);
      const data = await res.json();
      if (res.ok) {
        setTrackedOrder(data);
      } else {
        setTrackedOrder(null);
        setTrackOrderError(data.error || 'Order not found.');
      }
    } catch (err) {
      setTrackedOrder(null);
      setTrackOrderError('Unable to check order status right now. Please try again.');
    } finally {
      setTrackOrderLoading(false);
    }
  };

  useEffect(() => {
    if (currentPath === '/track') {
      const params = new URLSearchParams(window.location.search);
      const idFromUrl = params.get('id');
      if (idFromUrl) {
        setTrackOrderInput(idFromUrl);
        lookupOrderByRef(idFromUrl);
      }
    }
  }, [currentPath]);

  useEffect(() => {
    fetchProducts(true);
    fetchReviews();
    fetchInstagramFeed();
  }, []);

  useEffect(() => {
    if (isAdminPath && isLoggedIn) {
      fetchOrders();
    }
  }, [isAdminPath, isLoggedIn]);

  // Keyboard navigation & scroll locking for Instagram Flyer Lightbox Modal
  useEffect(() => {
    if (activeFlyerIndex === null) return;
    const handleKeyDown = (e) => {
      const count = instagramFeedData.posts?.length || 0;
      if (count === 0) return;
      if (e.key === 'Escape') {
        setActiveFlyerIndex(null);
      } else if (e.key === 'ArrowLeft') {
        setActiveFlyerIndex(prev => (prev > 0 ? prev - 1 : count - 1));
      } else if (e.key === 'ArrowRight') {
        setActiveFlyerIndex(prev => (prev < count - 1 ? prev + 1 : 0));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [activeFlyerIndex, instagramFeedData.posts]);

  // Helper for flexible category matching (handles exact tags, aliases, composite tags & multi-word filters)
  const isCategoryMatch = (productCategories, targetCategory) => {
    if (!targetCategory || targetCategory === 'All') return true;
    if (!Array.isArray(productCategories) || productCategories.length === 0) return false;

    const target = targetCategory.toLowerCase().trim();

    return productCategories.some(c => {
      const cat = c.toLowerCase().trim();
      if (cat === target) return true;
      if (target.includes(cat) || cat.includes(target)) return true;

      // Smart category aliases for department cards & popular search chips
      if ((target.includes('rice') || target.includes('staple')) && (cat.includes('rice') || cat.includes('atta') || cat.includes('dal') || cat.includes('flour') || cat.includes('lentil'))) return true;
      if ((target.includes('spice') || target.includes('masala')) && (cat.includes('spice') || cat.includes('masala') || cat.includes('chili') || cat.includes('powder'))) return true;
      if ((target.includes('snack') || target.includes('sweet') || target.includes('namkeen')) && (cat.includes('snack') || cat.includes('sweet') || cat.includes('namkeen') || cat.includes('tea') || cat.includes('biscuit') || cat.includes('farsan'))) return true;
      if ((target.includes('frozen') || target.includes('import') || target.includes('pooja')) && (cat.includes('frozen') || cat.includes('pooja') || cat.includes('pickle') || cat.includes('paneer') || cat.includes('specialty'))) return true;

      return false;
    });
  };

  // 2. Compute unique categories and brands (cached)
  const categories = useMemo(() => {
    const allCats = new Set();
    products.forEach(p => {
      if (Array.isArray(p.categories)) {
        p.categories.forEach(c => allCats.add(c));
      }
    });
    return ['All', ...Array.from(allCats).sort()];
  }, [products]);

  const brands = useMemo(() => {
    const productsInSelectedCategory = selectedCategory === 'All'
      ? products
      : products.filter(p => isCategoryMatch(p.categories, selectedCategory));
    const allBrands = new Set(productsInSelectedCategory.map(p => p.brand).filter(Boolean));
    return ['All', ...Array.from(allBrands).sort()];
  }, [products, selectedCategory]);

  // 3. Shop View: Filtered & Paginated Products
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = !searchTerm.trim() || (
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.brand && p.brand.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (p.categories && p.categories.some(c => c.toLowerCase().includes(searchTerm.toLowerCase())))
      );
      const matchesCategory = isCategoryMatch(p.categories, selectedCategory);
      const matchesBrand = selectedBrand === 'All' || (p.brand && p.brand.toLowerCase() === selectedBrand.toLowerCase());

      return matchesSearch && matchesCategory && matchesBrand;
    });
  }, [products, searchTerm, selectedCategory, selectedBrand]);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);

  // 4. Admin View: Filtered & Paginated Products
  const adminFilteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(adminSearchTerm.toLowerCase()) ||
        (p.brand && p.brand.toLowerCase().includes(adminSearchTerm.toLowerCase())) ||
        (p.categories && p.categories.some(c => c.toLowerCase().includes(adminSearchTerm.toLowerCase())));
      const matchesCategory = adminSelectedCategory === 'All' || (p.categories && p.categories.includes(adminSelectedCategory));
      return matchesSearch && matchesCategory;
    });
  }, [products, adminSearchTerm, adminSelectedCategory]);

  const adminPaginatedProducts = useMemo(() => {
    const start = (adminCurrentPage - 1) * adminItemsPerPage;
    return adminFilteredProducts.slice(start, start + adminItemsPerPage);
  }, [adminFilteredProducts, adminCurrentPage, adminItemsPerPage]);

  const adminTotalPages = Math.ceil(adminFilteredProducts.length / adminItemsPerPage);

  // Reset pagination when filters change and scroll to top
  const handleCategorySelect = (cat) => {
    setSelectedCategory(cat);
    setSelectedBrand('All');
    setCurrentPage(1);
    setSelectedProductIds([]);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  const handleBrandSelect = (brand) => {
    setSelectedBrand(brand);
    setCurrentPage(1);
    setSelectedProductIds([]);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    setCurrentPage(1);
    setSelectedProductIds([]);
    if (window.location.pathname !== '/products') {
      navigateTo('/products');
    }
  };

  // Scroll to top when page changes in products catalogue
  useEffect(() => {
    if (currentPage > 1) {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    }
  }, [currentPage]);

  // --- PWA SHOPPING LIST METHODS & GESTURES ---

  const getListItem = (id) => shoppingList.find(item => item.id === id);

  const renderListControls = (product, { compact = false } = {}) => {
    const listItem = getListItem(product.id);
    if (!listItem) {
      return (
        <button
          onClick={(e) => {
            e.stopPropagation();
            addProductToList(product);
          }}
          className="btn-add-list"
          style={compact ? { padding: '0.5rem 1rem', fontSize: '0.85rem', width: 'auto' } : { width: '100%', justifyContent: 'center' }}
        >
          <Plus size={16} />
          <span>Add to List</span>
        </button>
      );
    }

    return (
      <div
        className={`card-list-controls ${compact ? 'compact' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="card-qty-group">
          <button
            type="button"
            className="card-qty-btn"
            onClick={() => updateProductQuantity(product.id, -1)}
            aria-label={`Decrease quantity of ${product.name}`}
            disabled={listItem.quantity <= 1}
          >
            -
          </button>
          <span className="card-qty-value" aria-live="polite">{listItem.quantity}</span>
          <button
            type="button"
            className="card-qty-btn"
            onClick={() => updateProductQuantity(product.id, 1)}
            aria-label={`Increase quantity of ${product.name}`}
          >
            +
          </button>
        </div>
        <button
          type="button"
          className="card-remove-btn"
          onClick={() => removeProductFromList(product.id)}
          aria-label={`Remove ${product.name} from list`}
        >
          <X size={14} />
          <span>Remove from List</span>
        </button>
      </div>
    );
  };

  const addProductToList = (product) => {
    const previousList = [...shoppingList];
    const existingIndex = shoppingList.findIndex(item => item.id === product.id);
    let newList;
    if (existingIndex >= 0) {
      newList = shoppingList.map((item, idx) =>
        idx === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
      );
    } else {
      newList = [
        ...shoppingList,
        {
          id: product.id,
          name: product.name,
          brand: product.brand,
          image: product.image,
          inStock: product.inStock,
          checked: false,
          quantity: 1
        }
      ];
    }

    setShoppingList(newList);
    localStorage.setItem('kiranstore_shopping_list', JSON.stringify(newList));

    setToast({
      message: `Added "${product.name}" to your shopping list.`,
      actionText: 'Undo',
      onAction: () => {
        setShoppingList(previousList);
        localStorage.setItem('kiranstore_shopping_list', JSON.stringify(previousList));
        setToast(null);
      }
    });
  };

  const removeProductFromList = (id) => {
    const previousList = [...shoppingList];
    const itemToRemove = shoppingList.find(item => item.id === id);
    if (!itemToRemove) return;

    const newList = shoppingList.filter(item => item.id !== id);
    setShoppingList(newList);
    localStorage.setItem('kiranstore_shopping_list', JSON.stringify(newList));

    setToast({
      message: `Removed "${itemToRemove.name}" from your shopping list.`,
      actionText: 'Undo',
      onAction: () => {
        setShoppingList(previousList);
        localStorage.setItem('kiranstore_shopping_list', JSON.stringify(previousList));
        setToast(null);
      }
    });
  };

  const toggleProductChecked = (id) => {
    const newList = shoppingList.map(item =>
      item.id === id ? { ...item, checked: !item.checked } : item
    );
    setShoppingList(newList);
    localStorage.setItem('kiranstore_shopping_list', JSON.stringify(newList));
  };

  const updateProductQuantity = (id, change) => {
    const newList = shoppingList.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.quantity + change);
        return { ...item, quantity: newQty };
      }
      return item;
    });
    setShoppingList(newList);
    localStorage.setItem('kiranstore_shopping_list', JSON.stringify(newList));
  };

  const clearCheckedItems = () => {
    const previousList = [...shoppingList];
    const newList = shoppingList.filter(item => !item.checked);
    if (newList.length === shoppingList.length) return;

    setShoppingList(newList);
    localStorage.setItem('kiranstore_shopping_list', JSON.stringify(newList));

    setToast({
      message: 'Cleared checked items.',
      actionText: 'Undo',
      onAction: () => {
        setShoppingList(previousList);
        localStorage.setItem('kiranstore_shopping_list', JSON.stringify(previousList));
        setToast(null);
      }
    });
  };

  const clearAllItems = () => {
    if (shoppingList.length === 0) return;
    if (!window.confirm('Are you sure you want to clear your entire shopping list?')) return;

    const previousList = [...shoppingList];
    setShoppingList([]);
    localStorage.setItem('kiranstore_shopping_list', JSON.stringify([]));

    setToast({
      message: 'Cleared all items.',
      actionText: 'Undo',
      onAction: () => {
        setShoppingList(previousList);
        localStorage.setItem('kiranstore_shopping_list', JSON.stringify(previousList));
        setToast(null);
      }
    });
  };

  const updateOrderDetail = (field, value) => {
    setOrderFormError(null);
    setOrderDetails(prev => {
      const next = { ...prev, [field]: value };
      try {
        localStorage.setItem('kiranstore_order_details', JSON.stringify(next));
      } catch (e) { }
      return next;
    });
  };

  const handleAddressInputChange = (rawVal) => {
    const postalMatch = rawVal.match(/\b([A-Z]\d[A-Z])\s*(\d[A-Z]\d)\b/i);
    if (postalMatch) {
      const extractedPostal = `${postalMatch[1].toUpperCase()} ${postalMatch[2].toUpperCase()}`;
      let stripped = rawVal
        .replace(postalMatch[0], ' ')
        .replace(/,?\s*\b(?:AB|Alberta)\b/gi, ' ')
        .replace(/,?\s*\bCanada\b/gi, ' ')
        .replace(/\s*,\s*,+/g, ',')
        .replace(/^[,\s]+|[,\s]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      let extractedUnit = null;
      const unitMatch = stripped.match(/^((?:unit|apt|apartment|suite|ste|lot|bay|bldg|#)\s*[a-z0-9-]+)(?:\s*[-,]\s*|\s+)(.+)$/i);
      if (unitMatch) {
        extractedUnit = unitMatch[1].trim();
        stripped = unitMatch[2].trim();
      }

      setOrderFormError(null);
      setOrderDetails(prev => {
        const next = {
          ...prev,
          address: stripped,
          postalCode: extractedPostal,
          unit: extractedUnit !== null ? extractedUnit : prev.unit
        };
        try {
          localStorage.setItem('kiranstore_order_details', JSON.stringify(next));
        } catch (e) { }
        return next;
      });
      setAddressDropdownOpen(true);
      return;
    }

    updateOrderDetail('address', rawVal);
    setAddressDropdownOpen(true);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setOrderFormError('Geolocation is not supported by your browser.');
      return;
    }
    setOrderFormError(null);
    setLocatingAddress(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const res = await fetch(`/api/addresses/reverse?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`);
          const data = await res.json();
          if (res.ok && data.found) {
            setOrderDetails(prev => {
              const next = {
                ...prev,
                address: data.address || prev.address,
                postalCode: data.postalCode || prev.postalCode
              };
              try {
                localStorage.setItem('kiranstore_order_details', JSON.stringify(next));
              } catch (e) { }
              return next;
            });
            setAddressDropdownOpen(false);
            setPostalDropdownOpen(false);
            setToast({ message: `Location detected: ${data.address}` });
          } else {
            setOrderFormError(data.message || 'Could not match your location to a Calgary or Airdrie delivery address.');
          }
        } catch (err) {
          setOrderFormError('Unable to look up your address right now. Please enter it manually.');
        } finally {
          setLocatingAddress(false);
        }
      },
      (err) => {
        setLocatingAddress(false);
        if (err.code === 1) {
          setOrderFormError('Location permission denied. Please allow location access or enter your address manually.');
        } else {
          setOrderFormError('Could not get your current location. Please enter your address manually.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleSendWhatsAppOrder = async (e) => {
    e.preventDefault();
    if (shoppingList.length === 0 || orderSubmitting) return;

    const name = orderDetails.customerName.trim();
    const phone = orderDetails.customerPhone.trim();
    const postalCode = (orderDetails.postalCode || '').trim().toUpperCase();
    const address = orderDetails.address.trim();
    const notes = orderDetails.notes.trim();

    if (!name) {
      setOrderFormError('Please enter your name so we can prepare your order.');
      return;
    }
    if (!phone) {
      setOrderFormError('Please enter your phone number so our team can confirm.');
      return;
    }
    if (orderDetails.fulfillment === 'delivery') {
      if (normalizedPostalInput.length < 6) {
        setOrderFormError('Please enter a valid 6-character delivery postal code (e.g. T3J 2L3).');
        return;
      }
      if (!matchedPostalInfo?.eligible) {
        setOrderFormError('Sorry, this postal code is outside our Calgary NE / Downtown / Airdrie delivery areas.');
        return;
      }
      if (!address) {
        setOrderFormError('Please enter your street address for delivery.');
        return;
      }
    }

    const formattedPostal = normalizedPostalInput.length === 6
      ? `${normalizedPostalInput.slice(0, 3)} ${normalizedPostalInput.slice(3)}`
      : postalCode;

    const unitText = (orderDetails.unit || '').trim();
    const fullDeliveryAddress = unitText
      ? `${/^(unit|apt|suite|ste|#)/i.test(unitText) ? unitText : `Unit ${unitText}`}, ${address}`
      : address;

    const orderRef = `#MKS-${String(Date.now()).slice(-4)}`;
    const itemsSnapshot = [...shoppingList];
    const itemsText = itemsSnapshot
      .map((item, idx) => {
        const stockNote = item.inStock === false ? ' [Check Availability]' : '';
        return `${idx + 1}. ${item.quantity}x ${item.name} (${item.brand})${stockNote}`;
      })
      .join('\n');

    const mapsQuery = `${address}, ${formattedPostal}`.trim();
    const googleMapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`;

    const fulfillmentLine = orderDetails.fulfillment === 'delivery'
      ? `Delivery: ${fullDeliveryAddress}\nPostal Code: ${formattedPostal} (${matchedPostalInfo?.area || 'Eligible Area'})\nMap: ${googleMapsLink}`
      : 'In-Store Pickup (6520 36 St NE, Unit 1125)';

    const lines = [
      `*New Order - My Kirana Store*`,
      `Order Ref: ${orderRef}`,
      `Name: ${name}`,
      `Phone: ${phone}`,
      fulfillmentLine,
      ``,
      `*Items (${itemsSnapshot.length}):*`,
      itemsText
    ];

    if (notes) {
      lines.push('', `Notes: ${notes}`);
    }

    const whatsappUrl = `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;

    setOrderSubmitting(true);
    setOrderFormError(null);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderRef,
          customerName: name,
          customerPhone: phone,
          fulfillment: orderDetails.fulfillment,
          address: orderDetails.fulfillment === 'delivery' ? address : '',
          unit: orderDetails.fulfillment === 'delivery' ? unitText : '',
          postalCode: orderDetails.fulfillment === 'delivery' ? formattedPostal : '',
          deliveryArea: orderDetails.fulfillment === 'delivery' ? (matchedPostalInfo?.area || '') : '',
          googleMapsLink: orderDetails.fulfillment === 'delivery' ? googleMapsLink : '',
          notes,
          items: itemsSnapshot
        })
      });

      if (!res.ok) {
        throw new Error('Failed to save order');
      }

      setShoppingList([]);
      localStorage.setItem('kiranstore_shopping_list', JSON.stringify([]));
      setWhatsappOrderStatus({
        stage: 'completed',
        showPopup: true,
        orderRef,
        whatsappUrl,
        itemCount: itemsSnapshot.length,
        fulfillment: orderDetails.fulfillment,
        customerName: name
      });
      setToast({ message: `Order ${orderRef} saved! Send WhatsApp to notify the store.` });
    } catch (err) {
      console.error('Order submit failed:', err);
      setOrderFormError('Could not save your order right now. Please try again.');
    } finally {
      setOrderSubmitting(false);
    }
  };

  // Card Touch Swipe Gestures for Mobile Add to List
  const handleCardTouchStart = (e, product) => {
    if (e.touches.length !== 1) return;
    cardTouchStart.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY
    };
    cardSwipeActive.current = false;
    setCardSwipeId(product.id);
    setCardSwipeOffset(0);
  };

  const handleCardTouchMove = (e) => {
    if (!cardTouchStart.current || e.touches.length !== 1) return;
    const diffX = e.touches[0].clientX - cardTouchStart.current.x;
    const diffY = e.touches[0].clientY - cardTouchStart.current.y;

    if (!cardSwipeActive.current) {
      if (Math.abs(diffX) > 10 && Math.abs(diffX) > Math.abs(diffY)) {
        cardSwipeActive.current = true;
      }
    }

    if (cardSwipeActive.current) {
      if (e.cancelable) e.preventDefault();
      const offset = Math.max(0, Math.min(diffX, 150));
      setCardSwipeOffset(offset);
    }
  };

  const handleCardTouchEnd = (e, product) => {
    const isSwipeTriggered = cardSwipeActive.current;
    const currentOffset = cardSwipeOffset;

    cardTouchStart.current = null;
    cardSwipeActive.current = false;
    setCardSwipeId(null);
    setCardSwipeOffset(0);

    if (isSwipeTriggered && currentOffset > 80) {
      addProductToList(product);
    }
  };

  // 5. Lightbox Nav
  const openLightbox = (product) => {
    const idx = filteredProducts.findIndex(p => p.id === product.id);
    if (idx !== -1) {
      setLightboxIndex(idx);
    }
  };

  const navigateLightbox = (direction) => {
    if (lightboxIndex === null) return;
    const n = filteredProducts.length;
    let nextIdx = (lightboxIndex + direction) % n;
    if (nextIdx < 0) {
      nextIdx = n - 1;
    }
    setLightboxIndex(nextIdx);
  };

  // Swipe Touch Navigation for Lightbox
  const [swipeOffset, setSwipeOffset] = useState(0);
  const touchStartX = React.useRef(0);
  const touchEndX = React.useRef(0);
  const isSwiping = React.useRef(false);
  const isTransitionDisabled = React.useRef(false);

  const handleTouchStart = (e) => {
    touchStartX.current = e.targetTouches[0].clientX;
    touchEndX.current = e.targetTouches[0].clientX;
    isSwiping.current = false;
    isTransitionDisabled.current = false;
    setSwipeOffset(0);
  };

  const handleTouchMove = (e) => {
    if (touchStartX.current === 0) return;
    touchEndX.current = e.targetTouches[0].clientX;
    const diffX = touchEndX.current - touchStartX.current;

    // Set offset for swipe tracking
    setSwipeOffset(diffX);

    if (Math.abs(diffX) > 10) {
      isSwiping.current = true;
    }
  };

  const triggerSwipeTransition = (direction) => {
    // 1. Enable transitions
    touchStartX.current = 0;
    isTransitionDisabled.current = false;

    // 2. Animate old card out (direction 1 = swipe left, card goes left)
    const slideOutOffset = direction === 1 ? -600 : 600;
    setSwipeOffset(slideOutOffset);

    setTimeout(() => {
      // 3. Increment/decrement product index
      const n = filteredProducts.length;
      let nextIdx = (lightboxIndex + direction) % n;
      if (nextIdx < 0) nextIdx = n - 1;
      setLightboxIndex(nextIdx);

      // 4. Instantly teleport new card to opposite side (disable transition)
      isTransitionDisabled.current = true;
      const slideInOffset = direction === 1 ? 600 : -600;
      setSwipeOffset(slideInOffset);

      // 5. In next tick, enable transitions and slide back to center (0px)
      setTimeout(() => {
        isTransitionDisabled.current = false;
        setSwipeOffset(0);
      }, 50);
    }, 200);
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === 0) return;
    const diffX = touchEndX.current - touchStartX.current;
    const threshold = 80;

    if (diffX < -threshold) {
      triggerSwipeTransition(1);
    } else if (diffX > threshold) {
      triggerSwipeTransition(-1);
    } else {
      // Snap back to center
      setSwipeOffset(0);
      touchStartX.current = 0;
    }
  };

  const handleOverlayClick = (e) => {
    if (!isSwiping.current) {
      setLightboxIndex(null);
    }
  };

  // Keyboard navigation for Lightbox
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (lightboxIndex === null) return;
      if (e.key === 'ArrowLeft') navigateLightbox(-1);
      if (e.key === 'ArrowRight') navigateLightbox(1);
      if (e.key === 'Escape') setLightboxIndex(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, filteredProducts]);

  const activeLightboxProduct = useMemo(() => {
    if (lightboxIndex === null) return null;
    return filteredProducts[lightboxIndex];
  }, [lightboxIndex, filteredProducts]);

  // 6. Admin Actions
  const handleOpenAddForm = () => {
    setActiveProductToEdit(null);
    setFormName('');
    setFormBrand('Kiran Store');
    setFormCategories([]);
    setCategorySearchTerm('');
    setFormInStock(true);
    setFormImage('');
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (product) => {
    setActiveProductToEdit(product);
    setFormName(product.name);
    setFormBrand(product.brand || '');
    setFormCategories(product.categories ? [...product.categories] : []);
    setCategorySearchTerm('');
    setFormInStock(product.inStock);
    setFormImage(product.image || '');
    setIsFormOpen(true);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);
    // Pass name hint for clean filename naming
    formData.append('productName', formName || 'product');

    try {
      setIsUploading(true);
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: getAdminAuthHeaders(),
        body: formData
      });
      if (res.status === 401) { handleLogout(); return; }
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      setFormImage(data.imageUrl);
    } catch (err) {
      console.error(err);
      alert('Failed to upload image. Make sure server is running.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!formName.trim()) {
      alert('Product name is required');
      return;
    }

    const payload = {
      name: formName.trim(),
      brand: formBrand.trim() || 'Kiran Store',
      categories: formCategories.filter(Boolean),
      inStock: formInStock,
      image: formImage || '/images/placeholder.png'
    };

    try {
      let res;
      if (activeProductToEdit) {
        res = await fetch(`/api/products/${activeProductToEdit.id}`, {
          method: 'PUT',
          headers: getAdminAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch('/api/products', {
          method: 'POST',
          headers: getAdminAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(payload)
        });
      }
      if (res.status === 401) { handleLogout(); return; }

      if (!res.ok) throw new Error('Failed to save product');

      setIsFormOpen(false);
      fetchProducts(); // Refresh list
    } catch (err) {
      console.error(err);
      alert('Failed to save product information.');
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product? This action will permanently remove it from the catalogue.')) {
      return;
    }

    try {
      const res = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
        headers: getAdminAuthHeaders()
      });
      if (res.status === 401) { handleLogout(); return; }
      if (!res.ok) throw new Error('Delete failed');
      fetchProducts(); // Refresh list
    } catch (err) {
      console.error(err);
      alert('Failed to delete product.');
    }
  };

  // Bulk selection operations
  const toggleSelectProduct = (id) => {
    if (selectedProductIds.includes(id)) {
      setSelectedProductIds(prev => prev.filter(x => x !== id));
    } else {
      setSelectedProductIds(prev => [...prev, id]);
    }
  };

  const toggleSelectAll = () => {
    const visibleIds = adminPaginatedProducts.map(p => p.id);
    const allSelected = visibleIds.every(id => selectedProductIds.includes(id));
    if (allSelected) {
      setSelectedProductIds(prev => prev.filter(id => !visibleIds.includes(id)));
    } else {
      setSelectedProductIds(prev => [...new Set([...prev, ...visibleIds])]);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedProductIds.length === 0) return;
    if (!window.confirm(`Are you sure you want to delete the ${selectedProductIds.length} selected products?`)) {
      return;
    }

    try {
      const res = await fetch('/api/products/bulk-delete', {
        method: 'POST',
        headers: getAdminAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ ids: selectedProductIds })
      });
      if (res.status === 401) { handleLogout(); return; }
      if (!res.ok) throw new Error('Bulk delete failed');
      setSelectedProductIds([]);
      fetchProducts();
    } catch (err) {
      console.error(err);
      alert('Failed to delete selected products.');
    }
  };

  const handleBulkCategoryUpdate = async (e) => {
    e.preventDefault();
    if (selectedProductIds.length === 0) return;

    try {
      const res = await fetch('/api/products/bulk-update-categories', {
        method: 'POST',
        headers: getAdminAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          ids: selectedProductIds,
          categories: bulkCategories
        })
      });
      if (res.status === 401) { handleLogout(); return; }
      if (!res.ok) throw new Error('Bulk category update failed');
      setIsBulkCatOpen(false);
      setBulkCategories([]);
      setSelectedProductIds([]);
      fetchProducts();
    } catch (err) {
      console.error(err);
      alert('Failed to update categories for selected products.');
    }
  };

  const handleBulkStockUpdate = async (e) => {
    e.preventDefault();
    if (selectedProductIds.length === 0) return;

    try {
      const res = await fetch('/api/products/bulk-update-stock', {
        method: 'POST',
        headers: getAdminAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          ids: selectedProductIds,
          inStock: bulkInStock
        })
      });
      if (res.status === 401) { handleLogout(); return; }
      if (!res.ok) throw new Error('Bulk stock update failed');
      setIsBulkStockOpen(false);
      setSelectedProductIds([]);
      fetchProducts();
    } catch (err) {
      console.error(err);
      alert('Failed to update stock status for selected products.');
    }
  };

  // Stats calculation
  const stats = useMemo(() => {
    const total = products.length;
    const outOfStock = products.filter(p => !p.inStock).length;
    const activeBrands = new Set(products.map(p => p.brand).filter(Boolean)).size;
    const activeCats = categories.length - 1; // Subtract 'All'
    return { total, outOfStock, activeBrands, activeCats };
  }, [products, categories]);

  const isTrackPage = currentPath === '/track';

  return (
    <div className="app-container">
      {/* Global Ambient Motion Background */}
      <div className="app-bg-motion" aria-hidden="true">
        <span className="app-orb app-orb-1" />
        <span className="app-orb app-orb-2" />
        <span className="app-orb app-orb-3" />
      </div>

      {/* Top Info Bar */}
      {!isTrackPage && (
        <div className="top-info-bar" style={{
          background: 'linear-gradient(90deg, #15803d, #22c55e)',
          color: 'white',
          fontSize: '0.825rem',
          fontWeight: '600',
          padding: '0.5rem 1rem',
          textAlign: 'center',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '0.5rem',
          flexWrap: 'wrap'
        }}>
          <Info size={14} />
          <span>In-Store Shopping Only | Visit us in Calgary or Call (403) 497-2777 to check real-time stock availability</span>
        </div>
      )}

      {/* Dynamic Header */}
      <header className="header">
        <div className="header-inner">
          <div
            className="logo-container"
            onClick={() => { navigateTo('/'); setSelectedCategory('All'); setSelectedBrand('All'); setSearchTerm(''); }}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <img
              src="/logo-icon.png"
              alt="Logo Icon"
              style={{ height: '45px', objectFit: 'contain' }}
              onError={(e) => { e.target.style.display = 'none'; }}
            />
            <img
              src="/logo-text.png"
              alt="Logo Text"
              style={{ height: '42px', objectFit: 'contain' }}
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          </div>

          {/* Search bar (desktop header version) */}
          {!isAdminPath && !isTrackPage && (
            <div className="search-container header-search-desktop">
              <Search className="search-icon-left" size={18} />
              <input
                type="text"
                className="search-input"
                placeholder="Search 500+ premium Indian spices, rices, lentils..."
                value={searchTerm}
                onChange={handleSearchChange}
              />
            </div>
          )}

          {/* Actions */}
          <div className="header-actions" style={{ display: 'flex', gap: '1.25rem', alignItems: 'center' }}>
            {isAdminPath || isTrackPage ? (
              <button className="cart-button-trigger" onClick={() => navigateTo('/')}>
                <ArrowLeft size={16} />
                <span>{isAdminPath ? 'Back to Catalogue' : 'Back to Store'}</span>
              </button>
            ) : (
              <>
                <a href="tel:+14034972777" className="header-phone-desktop" style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  textDecoration: 'none',
                  color: 'hsl(var(--color-text-dark))',
                  fontWeight: '600',
                  fontSize: '0.9rem'
                }}>
                  <Phone size={18} style={{ color: 'hsl(var(--color-primary-dark))' }} />
                  <span>+1 (403) 497-2777</span>
                </a>
                <button
                  className="hamburger-menu-btn"
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  aria-label="Toggle navigation menu"
                  style={{
                    display: 'none',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '0.5rem',
                    color: 'hsl(var(--color-text-dark))'
                  }}
                >
                  {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Search Bar Container (only shown on non-landing pages on mobile) */}
      {!isAdminPath && !isTrackPage && currentPath !== '/' && (
        <div className="mobile-search-bar-container">
          <div className="search-container mobile-search">
            <Search className="search-icon-left" size={18} />
            <input
              type="text"
              className="search-input"
              placeholder="Search 500+ premium Indian spices, rices, lentils..."
              value={searchTerm}
              onChange={handleSearchChange}
            />
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {!isAdminPath && isMobileMenuOpen && (
        <div className="mobile-menu-overlay" onClick={() => setIsMobileMenuOpen(false)}>
          <div className="mobile-menu-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-menu-header">
              <span className="mobile-menu-title">My Kiranastore</span>
              <button className="mobile-menu-close" onClick={() => setIsMobileMenuOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <nav className="mobile-menu-nav">
              <button
                className={`mobile-menu-nav-link ${currentPath === '/' ? 'active' : ''}`}
                onClick={() => navigateTo('/')}
              >
                <Home size={20} />
                <span>Home</span>
              </button>
              <button
                className={`mobile-menu-nav-link ${currentPath === '/products' ? 'active' : ''}`}
                onClick={() => navigateTo('/products')}
              >
                <ShoppingBag size={20} />
                <span>Products</span>
              </button>
              <button
                className={`mobile-menu-nav-link ${currentPath === '/offers' ? 'active' : ''}`}
                onClick={() => navigateTo('/offers')}
              >
                <Sparkles size={20} />
                <span>Weekly Offers</span>
              </button>
              <button
                className={`mobile-menu-nav-link ${currentPath === '/location' ? 'active' : ''}`}
                onClick={() => navigateTo('/location')}
              >
                <MapPin size={20} />
                <span>Location & Hours</span>
              </button>
              <button
                className={`mobile-menu-nav-link ${currentPath === '/contact' ? 'active' : ''}`}
                onClick={() => navigateTo('/contact')}
              >
                <Phone size={20} />
                <span>Contact Us</span>
              </button>
              <button
                className={`mobile-menu-nav-link ${currentPath === '/mylist' ? 'active' : ''}`}
                onClick={() => navigateTo('/mylist')}
                style={{ position: 'relative' }}
              >
                <ClipboardList size={20} />
                <span>My Shopping List</span>
                {shoppingList.length > 0 && (
                  <span className="mobile-badge-list-count">{shoppingList.length}</span>
                )}
              </button>
              <button
                className={`mobile-menu-nav-link ${currentPath === '/track' ? 'active' : ''}`}
                onClick={() => navigateTo('/track')}
              >
                <Truck size={20} />
                <span>Track Order</span>
              </button>
            </nav>

            <div className="mobile-menu-footer">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'hsl(var(--color-text-dark))', fontWeight: '700', marginBottom: '0.5rem' }}>
                <Phone size={16} />
                <span>+1 (403) 497-2777</span>
              </div>
              <span style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-muted))' }}>
                6520 36 St NE Unit 1125, Calgary, AB T3J 2L3
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Sub-Navigation Bar for storefront views */}
      {!isAdminPath && !isTrackPage && (
        <nav className="sub-nav">
          <button
            className={`sub-nav-link ${currentPath === '/' ? 'active' : ''}`}
            onClick={() => navigateTo('/')}
          >
            <Home size={16} />
            <span>Home</span>
          </button>
          <button
            className={`sub-nav-link ${currentPath === '/products' ? 'active' : ''}`}
            onClick={() => navigateTo('/products')}
          >
            <ShoppingBag size={16} />
            <span>Products</span>
          </button>
          <button
            className={`sub-nav-link ${currentPath === '/offers' ? 'active' : ''}`}
            onClick={() => navigateTo('/offers')}
          >
            <Sparkles size={16} />
            <span>Weekly Offers</span>
          </button>
          <button
            className={`sub-nav-link ${currentPath === '/location' ? 'active' : ''}`}
            onClick={() => navigateTo('/location')}
          >
            <MapPin size={16} />
            <span>Location</span>
          </button>
          <button
            className={`sub-nav-link ${currentPath === '/contact' ? 'active' : ''}`}
            onClick={() => navigateTo('/contact')}
          >
            <Phone size={16} />
            <span>Contact</span>
          </button>
          <button
            className={`sub-nav-link ${currentPath === '/mylist' ? 'active' : ''}`}
            onClick={() => navigateTo('/mylist')}
            style={{ position: 'relative' }}
          >
            <ClipboardList size={16} />
            <span>My List</span>
            {shoppingList.length > 0 && (
              <span className="badge-list-count">{shoppingList.length}</span>
            )}
          </button>
          <button
            className={`sub-nav-link ${currentPath === '/track' ? 'active' : ''}`}
            onClick={() => navigateTo('/track')}
          >
            <Truck size={16} />
            <span>Track Order</span>
          </button>
        </nav>
      )}

      {/* ERROR MESSAGE IF SERVER DISCONNECTED */}
      {error && (
        <div style={{
          backgroundColor: '#fef2f2',
          borderBottom: '1px solid #fee2e2',
          color: '#ef4444',
          padding: '0.75rem 1rem',
          textAlign: 'center',
          fontSize: '0.9rem',
          fontWeight: 500
        }}>
          {error}
        </div>
      )}

      {/* FULL SCREEN LOADER OVERLAY */}
      {loading && (
        <div className="full-screen-loader">
          <div className="loader-card">
            <div className="loader-logo-wrap">
              <img
                src="/logo-icon.png"
                alt="My Kirana Store Logo"
                className="loader-logo-icon"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
              <img
                src="/logo-text.png"
                alt="My Kirana Store Text"
                className="loader-logo-text"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            </div>
            <div className="loader-spinner-bar">
              <div className="loader-progress-fill"></div>
            </div>
            <span className="loader-caption">
              Loading Calgary's Indian Store Catalogue...
            </span>
          </div>
        </div>
      )}

      <>
        {/* ==================== ADMIN HOME LANDING PAGE ==================== */}
        {currentPath === '/' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            {/* Hero Banner Section */}
            <section className="landing-hero-pro">
              <div className="landing-hero-pro-container">
                {/* Left Column: Hero Content & Search */}
                <div className="hero-pro-content">
                  {/* Location & Google rating badge */}
                  <div className="hero-trust-pill">
                    <span className="hero-trust-city">
                      <MapPin size={14} className="hero-pin-icon" /> Calgary, Alberta
                    </span>
                    <span className="hero-trust-divider">•</span>
                    <a
                      href={googleReviewsData.googleMapsUrl || 'https://maps.app.goo.gl/CcYCfES5xPNcnS6w7'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hero-trust-rating"
                      title="View Google Maps Profile"
                    >
                      <div className="hero-stars-mini">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} size={13} fill="#f59e0b" color="#f59e0b" />
                        ))}
                      </div>
                      <strong>{googleReviewsData.rating || 4.7}</strong>
                      <span>({googleReviewsData.totalReviews || 106}+ Google Reviews)</span>
                    </a>
                  </div>

                  {/* Main Headline */}
                  <h1 className="hero-pro-title">
                    Authentic Indian Groceries,
                    <span className="hero-pro-highlight"> Spices & Fresh Produce</span>
                    <span className="hero-pro-city"> Right in Calgary</span>
                  </h1>

                  {/* Description */}
                  <p className="hero-pro-desc">
                    Your trusted neighbourhood Indian supermarket in Calgary for premium basmati rice, hand-ground spices, traditional atta flours, organic lentils, homestyle pickles, snacks, and fresh produce.
                  </p>

                  {/* Live Hero Search Bar */}
                  <div className="hero-search-wrapper">
                    <form
                      className="hero-search-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        applyProductFilter(searchTerm, 'All', 'All');
                      }}
                    >
                      <Search size={19} className="hero-search-icon" />
                      <input
                        type="text"
                        placeholder="Search rice, atta, spices, snacks..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="hero-search-input"
                      />
                      <button type="submit" className="hero-search-btn">
                        <span>Search</span>
                        <ArrowRight size={15} />
                      </button>
                    </form>

                    {/* Trending Chips */}
                    <div className="hero-quick-chips">
                      <span className="chips-label">Popular:</span>
                      {['Basmati Rice', 'Atta Flour', 'MDH Spices', 'Pickles', 'Sweets'].map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          className="chip-tag-btn"
                          onClick={() => applyProductFilter(tag, 'All', 'All')}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Primary CTAs & Highlights */}
                  <div className="hero-action-stack">
                    <button
                      className="btn-hero-primary"
                      onClick={() => applyProductFilter('', 'All', 'All')}
                    >
                      <ShoppingBag size={18} />
                      <span>Browse Products</span>
                    </button>

                    {/* Trust Highlights Strip in middle */}
                    <div className="hero-feature-pills">
                      <div className="hero-feat-item">
                        <ShieldCheck size={18} className="feat-icon" />
                        <div>
                          <strong>100% Authentic</strong>
                          <span>Direct Indian Brands</span>
                        </div>
                      </div>
                      <div className="hero-feat-item">
                        <Sparkles size={18} className="feat-icon" />
                        <div>
                          <strong>Fresh Arrivals</strong>
                          <span>Weekly Vegetables</span>
                        </div>
                      </div>
                      <div className="hero-feat-item">
                        <Truck size={18} className="feat-icon" />
                        <div>
                          <strong>Free Delivery</strong>
                          <span>In Calgary Area</span>
                        </div>
                      </div>
                    </div>

                    <button
                      className="btn-hero-secondary"
                      onClick={() => navigateTo('/contact')}
                    >
                      <Clock size={18} />
                      <span>Hours & Directions</span>
                    </button>
                  </div>
                </div>

                {/* Right Column: Visual Showcase Collage with Floating Badges */}
                <div className="hero-pro-visual">
                  <div className="hero-visual-card-main">
                    <div className="hero-showcase-grid">
                      <div
                        className="hero-showcase-item item-daawat"
                        onClick={() => applyProductFilter('Basmati Rice', 'All', 'All')}
                      >
                        <img src="/images/DAAWAT%20TRADITIONAL%20BASMATI%20RICE%2010LBS.jpg" alt="Daawat Traditional Basmati Rice" />
                        <span className="item-label">Aged Basmati Rice</span>
                      </div>

                      <div
                        className="hero-showcase-item item-aashirvaad"
                        onClick={() => applyProductFilter('Atta', 'All', 'All')}
                      >
                        <img src="/images/AASHIRVAAD%20WHOLE%20WHEAT%20FLOUR%2020LBS.jpg" alt="Aashirvaad Whole Wheat Atta" />
                        <span className="item-label">Chakki Atta</span>
                      </div>

                      <div
                        className="hero-showcase-item item-mdh"
                        onClick={() => applyProductFilter('Masala', 'All', 'All')}
                      >
                        <img src="/images/MDH%20Garam%20Masala%20100g.jpg" alt="MDH Garam Masala" />
                        <span className="item-label">Authentic Masalas</span>
                      </div>

                      <div
                        className="hero-showcase-item item-haldiram"
                        onClick={() => applyProductFilter('Soan Papdi', 'All', 'All')}
                      >
                        <img src="/images/Haldirams%20Soan%20Papdi%20-%20Blended%20with%20Natural%20Cardamom,%20250g%20Pack.jpg" alt="Haldiram's Soan Papdi" />
                        <span className="item-label">Indian Sweets</span>
                      </div>
                    </div>

                    {/* Floating Trust & Rating Badges */}
                    <div className="hero-badges-wrap">
                      <div className="floating-badge badge-google">
                        <div className="badge-google-header">
                          <svg viewBox="0 0 24 24" width="18" height="18">
                            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" />
                            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z" />
                            <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.14-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                          </svg>
                          <div className="badge-stars">
                            {[...Array(5)].map((_, i) => (
                              <Star key={i} size={12} fill="#f59e0b" color="#f59e0b" />
                            ))}
                          </div>
                        </div>
                        <div className="badge-rating-text">
                          <strong>{googleReviewsData.rating || 4.7} / 5.0 Rating</strong>
                          <span>Verified by {googleReviewsData.totalReviews || 106}+ Calgary shoppers</span>
                        </div>
                      </div>

                      <div className="floating-badge badge-store-status">
                        <div className="live-dot-green"></div>
                        <div>
                          <strong>Open 7 Days a Week</strong>
                          <span>6520 36 St NE, Calgary</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Core Features / Departments Section */}
            <section className="landing-features">
              <div className="section-header">
                <div className="departments-pill-badge">
                  <Sparkles size={16} />
                  <span>Curated Indian Grocery Selection</span>
                </div>
                <h2 className="section-title">Our Store Departments</h2>
                <p className="section-desc">We stock over 500+ premium authentic imports to bring you the rich tastes of home</p>
              </div>

              <div className="features-grid">
                <div className="feature-card" onClick={() => applyProductFilter('', 'Atta, Rice & Dals')} style={{ cursor: 'pointer' }}>
                  <div className="feature-card-header">
                    <div className="feature-icon-wrapper icon-staples">
                      <ShoppingBag size={26} />
                    </div>
                    <span className="feature-tag-badge">50+ Rice & Dals</span>
                  </div>
                  <h3 className="feature-title">Premium Staples & Atta</h3>
                  <p className="feature-desc">High-quality Royal & Sher Basmati rice, organic dals, premium lentils, and traditional chakki fresh wheat flours for daily home cooking.</p>
                  <div className="feature-card-footer">
                    <span className="feature-link-text">Browse Staples & Flours ➔</span>
                  </div>
                </div>

                <div className="feature-card" onClick={() => applyProductFilter('', 'Spices & Masalas')} style={{ cursor: 'pointer' }}>
                  <div className="feature-card-header">
                    <div className="feature-icon-wrapper icon-spices">
                      <Sparkles size={26} />
                    </div>
                    <span className="feature-tag-badge tag-spices">Pure & Aromatic</span>
                  </div>
                  <h3 className="feature-title">Authentic Spices & Masalas</h3>
                  <p className="feature-desc">Pure whole and ground spices, authentic MDH & Everest masalas, Kashmiri chili, turmeric, and aromatic blends to elevate your dishes.</p>
                  <div className="feature-card-footer">
                    <span className="feature-link-text">Browse Spices & Blends ➔</span>
                  </div>
                </div>

                <div className="feature-card" onClick={() => applyProductFilter('', 'Snacks & Sweets')} style={{ cursor: 'pointer' }}>
                  <div className="feature-card-header">
                    <div className="feature-icon-wrapper icon-snacks">
                      <Layers size={26} />
                    </div>
                    <span className="feature-tag-badge tag-snacks">Fresh & Crispy</span>
                  </div>
                  <h3 className="feature-title">Snacks & Namkeen</h3>
                  <p className="feature-desc">Haldiram's bhujia, crispy South Indian murukku, Gujarati farsan, sweets, biscuits, and authentic masala chai teas.</p>
                  <div className="feature-card-footer">
                    <span className="feature-link-text">Browse Snacks & Sweets ➔</span>
                  </div>
                </div>

                <div className="feature-card" onClick={() => applyProductFilter('', 'Frozen & Specialty')} style={{ cursor: 'pointer' }}>
                  <div className="feature-card-header">
                    <div className="feature-icon-wrapper icon-imports">
                      <Truck size={26} />
                    </div>
                    <span className="feature-tag-badge tag-imports">Frozen & Pooja</span>
                  </div>
                  <h3 className="feature-title">Frozen & Traditional Imports</h3>
                  <p className="feature-desc">Homestyle spicy pickles, fresh paneer, frozen parathas, samosas, sweets, gulab jamun, and traditional pooja essentials.</p>
                  <div className="feature-card-footer">
                    <span className="feature-link-text">Browse Frozen & Specialty ➔</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Instagram Feed Section (Placed Above Reviews) */}
            <section className="instagram-section">
              <div className="section-header">
                <div className="instagram-pill-badge">
                  <svg className="instagram-gradient-icon" viewBox="0 0 24 24" width="18" height="18">
                    <defs>
                      <radialGradient id="ig-pill-grad" r="150%" cx="30%" cy="107%">
                        <stop stopColor="#fdf497" offset="0%" />
                        <stop stopColor="#fdf497" offset="5%" />
                        <stop stopColor="#fd5949" offset="45%" />
                        <stop stopColor="#d6249f" offset="60%" />
                        <stop stopColor="#285AEB" offset="90%" />
                      </radialGradient>
                    </defs>
                    <rect x="2" y="2" width="20" height="20" rx="5.5" fill="url(#ig-pill-grad)" />
                    <circle cx="12" cy="12" r="4.2" stroke="#fff" strokeWidth="1.8" fill="none" />
                    <circle cx="17.2" cy="6.8" r="1.1" fill="#fff" />
                  </svg>
                  <span>@mykiranastore_ca</span>
                  <span className="ig-followers-tag">{instagramFeedData.followers || '859+ followers'}</span>
                </div>

                <h2 className="section-title">Weekly In-Store Deals & Updates</h2>
                <p className="section-desc">
                  Follow our official Instagram for weekly grocery flyers, festive specials, and fresh arrivals
                </p>

                <div className="instagram-action-bar">
                  <a
                    href={instagramFeedData.profileUrl || 'https://www.instagram.com/mykiranastore_ca/'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-follow-instagram"
                  >
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                    </svg>
                    <span>Follow @mykiranastore_ca</span>
                    <ExternalLink size={14} />
                  </a>
                </div>
              </div>

              <div className="instagram-grid">
                {(instagramFeedData.posts && instagramFeedData.posts.length > 0
                  ? instagramFeedData.posts
                  : []
                ).map((post, idx) => (
                  <div
                    key={post.id || idx}
                    className="instagram-post-card"
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveFlyerIndex(idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveFlyerIndex(idx);
                      }
                    }}
                    aria-label={`View flyer: ${post.caption || 'Weekly deal'}`}
                  >
                    <div className="instagram-img-wrapper">
                      <img
                        src={post.imageUrl}
                        alt={post.caption || "Instagram update from My Kirana Store"}
                        loading="lazy"
                        onError={(e) => {
                          if (post.originalImageUrl && e.currentTarget.src !== post.originalImageUrl) {
                            e.currentTarget.src = post.originalImageUrl;
                          }
                        }}
                      />
                      <div className="instagram-card-overlay">
                        <div className="instagram-overlay-icon">
                          <ZoomIn size={24} color="white" />
                        </div>
                        <span className="instagram-overlay-text">Click to View Image</span>
                      </div>
                    </div>
                    <div className="instagram-card-caption">
                      <p className="instagram-caption-text">
                        {post.caption ? (post.caption.length > 85 ? post.caption.slice(0, 85) + '...' : post.caption) : 'Weekly In-Store Deal'}
                      </p>
                      <div className="instagram-card-footer">
                        <span className="instagram-view-cta">View Full Image ↗</span>
                        <span className="instagram-post-badge">In-Store Deal</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Customer Google Reviews Section */}
            <section className="testimonials-section google-reviews-section">
              <div className="section-header">
                <div className="google-pill-badge">
                  <svg className="google-g-icon" viewBox="0 0 24 24" width="18" height="18">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z" />
                    <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.14-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                  </svg>
                  <span>Google Business Reviews</span>
                  <span className="live-pulse-indicator">
                    <span className="live-pulse-dot"></span> Live Synced
                  </span>
                </div>

                <h2 className="section-title">Loved by the Calgary Community</h2>
                <p className="section-desc">
                  Verified customer feedback live from our Google Maps profile
                </p>

                <div className="google-rating-banner">
                  <div className="google-score-block">
                    <span className="google-score-number">{googleReviewsData.rating || 4.7}</span>
                    <div className="google-score-stars-wrap">
                      <div className="google-stars-row">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} size={18} fill="#f59e0b" color="#f59e0b" />
                        ))}
                      </div>
                      <span className="google-score-subtext">
                        Based on <strong>{googleReviewsData.totalReviews || 106}+</strong> Google reviews
                      </span>
                    </div>
                  </div>

                  <div className="google-banner-actions">
                    <a
                      href={googleReviewsData.googleMapsUrl || 'https://maps.app.goo.gl/CcYCfES5xPNcnS6w7'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-review-google"
                    >
                      <svg viewBox="0 0 24 24" width="16" height="16">
                        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" />
                        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z" />
                        <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.14-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                      </svg>
                      <span>Review Us on Google</span>
                      <ExternalLink size={14} />
                    </a>

                    <button
                      onClick={handleSyncGoogleReviews}
                      disabled={syncingReviews}
                      className="btn-sync-reviews"
                      title="Sync with Google Maps profile"
                    >
                      <RefreshCw size={14} className={syncingReviews ? "spin-sync-icon" : ""} />
                      <span>{syncingReviews ? "Syncing..." : "Sync Live Reviews"}</span>
                    </button>
                  </div>
                </div>

                {syncMessage && (
                  <div className="google-sync-alert">
                    {syncMessage}
                  </div>
                )}
              </div>

              <div className="testimonials-grid google-reviews-grid">
                {(showAllReviews
                  ? (googleReviewsData.reviews || [])
                  : (googleReviewsData.reviews || []).slice(0, 6)
                ).map((rev, idx) => (
                  <div key={rev.id || idx} className="testimonial-card google-review-card">
                    <div className="google-review-header">
                      <div className="google-review-profile">
                        {rev.authorPhotoUrl ? (
                          <img
                            src={rev.authorPhotoUrl}
                            alt={rev.authorName}
                            className="google-reviewer-img"
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                          />
                        ) : (
                          <div className="google-reviewer-initial">
                            {(rev.authorName || 'C').charAt(0)}
                          </div>
                        )}
                        <div className="google-reviewer-meta">
                          <div className="testimonial-author">
                            {rev.authorName}
                            {rev.isLocalGuide && (
                              <span className="local-guide-badge">Local Guide</span>
                            )}
                          </div>
                          <span className="review-timestamp">{rev.relativeTime}</span>
                        </div>
                      </div>

                      <svg className="google-card-badge-icon" viewBox="0 0 24 24" width="20" height="20" title="Google Verified">
                        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" />
                        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z" />
                        <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.14-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                      </svg>
                    </div>

                    <div className="testimonial-stars">
                      {[...Array(Math.round(rev.rating || 5))].map((_, starIdx) => (
                        <Star key={starIdx} size={16} fill="currentColor" />
                      ))}
                    </div>

                    <p className="testimonial-text">"{rev.text}"</p>
                  </div>
                ))}
              </div>

              <div className="google-reviews-footer-actions">
                {googleReviewsData.reviews && googleReviewsData.reviews.length > 6 && (
                  <button
                    className="btn-toggle-reviews"
                    onClick={() => setShowAllReviews(!showAllReviews)}
                  >
                    {showAllReviews
                      ? "Show Less"
                      : `Show All Synced Reviews (${googleReviewsData.reviews.length})`}
                  </button>
                )}
                <a
                  href={googleReviewsData.googleMapsUrl || 'https://maps.app.goo.gl/CcYCfES5xPNcnS6w7'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-view-all-google"
                >
                  <span>Read all {googleReviewsData.totalReviews || 106}+ reviews on Google Maps</span>
                  <ExternalLink size={14} />
                </a>
              </div>
            </section>

            {/* Premium Interactive Promo Banner */}
            <section className="promo-banner">
              <div className="promo-banner-backdrop-glow"></div>
              <div className="promo-banner-inner">
                <div className="promo-badge">
                  <MapPin size={16} />
                  <span>Northeast Calgary • 6520 36 St NE Unit 1125</span>
                </div>

                <h2 className="promo-title">Visit Us In-Store Today</h2>

                <p className="promo-desc">
                  Experience a clean, organized, and friendly shopping environment. Check out our physical storefront in Calgary NE for fresh arrivals, weekly in-store specials, and daily savings on all your Indian grocery essentials!
                </p>

                <div className="promo-features-row">
                  <div className="promo-feature-item">
                    <Clock size={18} />
                    <span>Open 7 Days a Week</span>
                  </div>
                  <div className="promo-feature-divider"></div>
                  <div className="promo-feature-item">
                    <Sparkles size={18} />
                    <span>Fresh Stock Received Weekly</span>
                  </div>
                  <div className="promo-feature-divider"></div>
                  <div className="promo-feature-item">
                    <Phone size={18} />
                    <span>(403) 497-2777</span>
                  </div>
                </div>

                <div className="promo-actions">
                  <button
                    className="promo-primary-btn"
                    onClick={() => navigateTo('/location')}
                  >
                    <MapPin size={18} />
                    <span>Get Store Directions & Hours</span>
                    <ArrowRight size={18} />
                  </button>

                  <button
                    className="promo-secondary-btn"
                    onClick={() => navigateTo('/offers')}
                  >
                    <Sparkles size={18} />
                    <span>View Weekly Offers</span>
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ==================== CONTACT PAGE ==================== */}
        {currentPath === '/contact' && <ContactPage />}

        {/* ==================== SHOP FRONT VIEW ==================== */}
        {currentPath === '/products' && (
          <>
            {/* Hero Banner */}
            <section className="hero-banner">
              <h1 className="hero-title">Browse Our <span>Product Catalogue</span></h1>
              <p className="hero-desc">
                Explore Calgary's best selection of authentic Indian flours, premium basmati rices, hand-ground spices, traditional pickles, and frozen delicacies. Click any product to view its image in full-screen size.
              </p>
            </section>

            {/* Shop Layout Two-Column Container */}
            <div className="shop-layout-container">
              {/* Left Sidebar Filter Column */}
              <aside className="shop-sidebar">
                {/* Categories List */}
                <div>
                  <h3 className="sidebar-section-title">Categories</h3>
                  <div className="sidebar-category-list">
                    {categories.map(cat => (
                      <button
                        key={cat}
                        className={`sidebar-category-btn ${selectedCategory === cat ? 'active' : ''}`}
                        onClick={() => handleCategorySelect(cat)}
                      >
                        <span>{cat === 'All' ? '🌟 All Items' : cat}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Brand Filter */}
                <div>
                  <h3 className="sidebar-section-title">Filter by Brand</h3>
                  <div className="sidebar-category-list" style={{ maxHeight: '250px', overflowY: 'auto' }}>
                    {brands.map(b => (
                      <button
                        key={b}
                        className={`sidebar-category-btn ${selectedBrand === b ? 'active' : ''}`}
                        onClick={() => handleBrandSelect(b)}
                      >
                        <span>{b === 'All' ? '🏷️ All Brands' : b}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </aside>

              {/* Right Content Column */}
              <main className="shop-content">
                {/* Results Header */}
                <div className="results-header">
                  <div className="results-title">
                    {selectedCategory === 'All' ? 'All Products' : selectedCategory}
                    <span>({filteredProducts.length} items found)</span>
                  </div>
                </div>

                {/* Product Grid */}
                {filteredProducts.length > 0 ? (
                  <>
                    <div className="product-grid">
                      {paginatedProducts.map(product => {
                        return (
                          <div className="product-card-container" key={product.id}>
                            {/* Swipe background behind card */}
                            {cardSwipeId === product.id && cardSwipeOffset > 0 && (
                              <div className="card-swipe-bg">
                                <Plus size={24} style={{
                                  transform: `scale(${Math.min(1.5, 0.5 + cardSwipeOffset / 100)})`,
                                  transition: 'transform 0.1s ease-out'
                                }} />
                                <span style={{ marginLeft: '0.75rem', fontWeight: '600' }}>Add to List</span>
                              </div>
                            )}
                            <article
                              className="product-card"
                              onClick={() => {
                                if (!cardSwipeActive.current) {
                                  openLightbox(product);
                                }
                              }}
                              onTouchStart={(e) => handleCardTouchStart(e, product)}
                              onTouchMove={handleCardTouchMove}
                              onTouchEnd={(e) => handleCardTouchEnd(e, product)}
                              style={{
                                transform: cardSwipeId === product.id ? `translateX(${cardSwipeOffset}px)` : 'translateX(0)',
                                transition: cardSwipeId === product.id ? 'none' : 'transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)',
                                position: 'relative',
                                zIndex: 2,
                                backgroundColor: 'white'
                              }}
                            >
                              <div className="card-img-container">
                                <img
                                  src={product.image}
                                  alt={product.name}
                                  className="card-img"
                                  loading="lazy"
                                  decoding="async"
                                  onError={(e) => { e.target.src = '/images/placeholder.png'; }}
                                />
                                <span className="badge-brand">{product.brand}</span>
                                <span className={`badge-stock ${product.inStock ? 'in-stock' : 'out-of-stock'}`}>
                                  {product.inStock ? 'In Stock' : 'Out of Stock'}
                                </span>
                              </div>

                              <div className="card-content">
                                <span className="product-category">{product.categories.join(', ')}</span>
                                <h3 className="product-name" title={product.name}>{product.name}</h3>
                                <div className="card-footer" style={{
                                  borderTop: '1px solid hsl(var(--color-border) / 0.5)',
                                  paddingTop: '0.75rem',
                                  marginTop: '0.5rem',
                                  display: 'flex',
                                  justifyContent: 'center',
                                  alignItems: 'center',
                                  width: '100%'
                                }}>
                                  {renderListControls(product)}
                                </div>
                              </div>
                            </article>
                          </div>
                        );
                      })}
                    </div>

                    {/* Pagination Controls */}
                    {totalPages > 1 && (
                      <div className="pagination">
                        <button
                          className="page-btn"
                          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                          disabled={currentPage === 1}
                        >
                          &lt;
                        </button>
                        {Array.from({ length: totalPages }, (_, i) => i + 1)
                          .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 2)
                          .map((p, idx, arr) => {
                            const elements = [];
                            if (idx > 0 && arr[idx - 1] !== p - 1) {
                              elements.push(<span key={`dots-${p}`} style={{ color: 'hsl(var(--color-text-muted))' }}>...</span>);
                            }
                            elements.push(
                              <button
                                key={p}
                                className={`page-btn ${currentPage === p ? 'active' : ''}`}
                                onClick={() => setCurrentPage(p)}
                              >
                                {p}
                              </button>
                            );
                            return elements;
                          })}
                        <button
                          className="page-btn"
                          onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                          disabled={currentPage === totalPages}
                        >
                          &gt;
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="empty-state">
                    <Search size={48} style={{ color: 'hsl(var(--color-text-muted))' }} />
                    <h3 className="empty-title">No products found</h3>
                    <p className="empty-desc">We couldn't find anything matching your search. Try checking spelling or using different keywords.</p>
                  </div>
                )}
              </main>

              {/* Mobile Bottom Filter & My List Action Bar */}
              <div className="mobile-bottom-bar">
                <button type="button" className="mobile-filter-btn" onClick={() => setIsMobileFilterOpen(true)}>
                  <SlidersHorizontal size={16} />
                  <span>FILTER &amp; SORT</span>
                </button>
                <button type="button" className="mobile-mylist-btn" onClick={() => navigateTo('/mylist')}>
                  <ClipboardList size={16} />
                  <span>MY LIST</span>
                  <span className="mobile-bottom-count">{shoppingList.length}</span>
                </button>
              </div>

              {/* Mobile Filter Bottom Sheet */}
              {isMobileFilterOpen && (
                <div className="bottom-sheet-overlay" onClick={() => setIsMobileFilterOpen(false)}>
                  <div className="bottom-sheet-container" onClick={(e) => e.stopPropagation()}>
                    <div className="bottom-sheet-header">
                      <span className="bottom-sheet-title">Filter & Sort</span>
                      <button className="bottom-sheet-close" onClick={() => setIsMobileFilterOpen(false)}>
                        <X size={20} />
                      </button>
                    </div>

                    <div className="bottom-sheet-body">
                      {/* Categories List */}
                      <div style={{ marginBottom: '1.75rem' }}>
                        <h4 style={{ fontSize: '0.85rem', textTransform: 'uppercase', color: 'hsl(var(--color-text-muted))', marginBottom: '0.75rem', fontWeight: 800, letterSpacing: '0.5px' }}>Categories</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', maxHeight: '240px', overflowY: 'auto' }}>
                          {categories.map(cat => (
                            <button
                              key={cat}
                              className={`sidebar-category-btn ${selectedCategory === cat ? 'active' : ''}`}
                              onClick={() => { handleCategorySelect(cat); setIsMobileFilterOpen(false); }}
                            >
                              <span>{cat === 'All' ? '🌟 All Items' : cat}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Brand List */}
                      <div>
                        <h4 style={{ fontSize: '0.85rem', textTransform: 'uppercase', color: 'hsl(var(--color-text-muted))', marginBottom: '0.75rem', fontWeight: 800, letterSpacing: '0.5px' }}>Filter by Brand</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', maxHeight: '200px', overflowY: 'auto' }}>
                          {brands.map(b => (
                            <button
                              key={b}
                              className={`sidebar-category-btn ${selectedBrand === b ? 'active' : ''}`}
                              onClick={() => { handleBrandSelect(b); setIsMobileFilterOpen(false); }}
                            >
                              <span>{b === 'All' ? '🏷️ All Brands' : b}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="bottom-sheet-footer">
                      <button className="admin-btn admin-btn-primary" style={{ width: '100%', height: '44px', display: 'flex', justifyContent: 'center', alignItems: 'center' }} onClick={() => setIsMobileFilterOpen(false)}>
                        Apply Filters
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Full-Screen Lightbox Modal */}
            {activeLightboxProduct && (
              <div
                className="lightbox-overlay"
                onClick={handleOverlayClick}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
              >
                <button className="lightbox-close" onClick={() => setLightboxIndex(null)}>
                  <X size={24} />
                </button>

                <button
                  className="lightbox-arrow left"
                  onClick={(e) => { e.stopPropagation(); navigateLightbox(-1); }}
                  title="Previous Image (Left Arrow)"
                >
                  <ChevronLeft size={36} />
                </button>

                <div
                  className="lightbox-content"
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    transform: `translateX(${swipeOffset}px) rotate(${swipeOffset * 0.05}deg)`,
                    transition: (touchStartX.current !== 0 || isTransitionDisabled.current)
                      ? 'none'
                      : 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), opacity 0.3s',
                    opacity: Math.max(0.4, 1 - Math.abs(swipeOffset) / 450)
                  }}
                >
                  <div className="lightbox-swipe-pill">
                    <span className="swipe-arrow-left">‹</span>
                    <span className="swipe-hand-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18 11V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0" />
                        <path d="M14 10V4a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v6" />
                        <path d="M10 10.5V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v8" />
                        <path d="M18 8a2 2 0 0 1 2 2v4a6 6 0 0 1-6 6h-2a6 6 0 0 1-6-6v-1.5" />
                      </svg>
                    </span>
                    <span>Swipe left or right to view items</span>
                    <span className="swipe-arrow-right">›</span>
                  </div>

                  <div className="lightbox-img-wrapper">
                    <img
                      src={activeLightboxProduct.image}
                      alt={activeLightboxProduct.name}
                      className="lightbox-img"
                      onError={(e) => { e.target.src = '/images/placeholder.png'; }}
                    />
                  </div>

                  <div className="lightbox-details">
                    <span className="lightbox-meta">
                      {activeLightboxProduct.brand} | {activeLightboxProduct.categories.join(', ')}
                    </span>
                    <h2 className="lightbox-title">{activeLightboxProduct.name}</h2>
                    <div className="lightbox-status-row">
                      <span className={`lightbox-stock-status ${activeLightboxProduct.inStock ? 'in-stock' : 'out-of-stock'}`}>
                        {activeLightboxProduct.inStock ? '● Available In-Store' : '● Temporarily Out of Stock'}
                      </span>
                      {renderListControls(activeLightboxProduct, { compact: true })}
                    </div>
                  </div>
                </div>

                <button
                  className="lightbox-arrow right"
                  onClick={(e) => { e.stopPropagation(); navigateLightbox(1); }}
                  title="Next Image (Right Arrow)"
                >
                  <ChevronRight size={36} />
                </button>
              </div>
            )}
          </>
        )}

        {/* ==================== SHOPPING LIST VIEW ==================== */}
        {currentPath === '/mylist' && (
          <div className="mylist-layout">
            {/* Header Card */}
            <div className="mylist-header-card">
              <div className="mylist-title-row">
                <h1 className="mylist-title">
                  <ClipboardList size={32} style={{ color: 'hsl(var(--color-primary))' }} />
                  <span>My Shopping List</span>
                </h1>
                <span style={{
                  fontSize: '0.85rem',
                  fontWeight: '700',
                  color: 'white',
                  background: 'hsl(var(--color-primary))',
                  padding: '0.35rem 0.75rem',
                  borderRadius: 'var(--radius-sm)'
                }}>
                  {shoppingList.length} {shoppingList.length === 1 ? 'Item' : 'Items'}
                </span>
              </div>
              <p className="mylist-subtitle">
                Build your checklist offline before visiting us in Calgary. Check off items as you drop them in your basket. Your list is saved automatically.
              </p>
            </div>

            {whatsappOrderStatus?.stage === 'completed' ? (
              <div className="whatsapp-success-card" role="status" aria-live="polite">
                <div className="wa-checkmark-circle">
                  <svg className="wa-checkmark-svg" viewBox="0 0 52 52" aria-hidden="true">
                    <circle className="wa-checkmark-ring" cx="26" cy="26" r="24" fill="none" />
                    <path className="wa-checkmark-check" fill="none" d="M14 27l7.5 7.5L38 18" />
                  </svg>
                </div>
                <span className="whatsapp-badge">Order Confirmed {whatsappOrderStatus.orderRef || ''}</span>
                <h2 className="wa-success-title">Thank you! We received your message</h2>
                <p className="wa-success-desc">
                  Thanks{whatsappOrderStatus.customerName ? `, ${whatsappOrderStatus.customerName}` : ''}! Your {whatsappOrderStatus.fulfillment === 'delivery' ? 'delivery' : 'in-store pickup'} order ({whatsappOrderStatus.itemCount || 0} {whatsappOrderStatus.itemCount === 1 ? 'item' : 'items'}) has been sent to our Calgary store team and your shopping list is now cleared.
                </p>
                <div className="wa-success-actions">
                  {whatsappOrderStatus.orderRef && (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => {
                        const ref = whatsappOrderStatus.orderRef;
                        setWhatsappOrderStatus(null);
                        navigateTo(`/track?id=${encodeURIComponent(ref)}`);
                      }}
                      style={{ padding: '0.75rem 1.75rem', fontSize: '0.95rem' }}
                    >
                      Track Order ({whatsappOrderStatus.orderRef})
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-wa-secondary"
                    onClick={() => {
                      setWhatsappOrderStatus(null);
                      navigateTo('/products');
                    }}
                  >
                    Browse More Products
                  </button>
                </div>
              </div>
            ) : shoppingList.length > 0 ? (
              <>
                {/* WhatsApp Order Card */}
                <WhatsAppOrderCard
                  shoppingListCount={shoppingList.length}
                  orderDetails={orderDetails}
                  orderFormError={orderFormError}
                  orderSubmitting={orderSubmitting}
                  onUpdateOrderDetail={updateOrderDetail}
                  onAddressInputChange={handleAddressInputChange}
                  onSendOrder={handleSendWhatsAppOrder}
                  onUseCurrentLocation={handleUseCurrentLocation}
                  locatingAddress={locatingAddress}
                  addressSuggestions={addressSuggestions}
                  setAddressSuggestions={setAddressSuggestions}
                  addressDropdownOpen={addressDropdownOpen}
                  setAddressDropdownOpen={setAddressDropdownOpen}
                  addressSearching={addressSearching}
                  addressActiveIdx={addressActiveIdx}
                  setAddressActiveIdx={setAddressActiveIdx}
                  postalSuggestions={postalSuggestions}
                  postalDropdownOpen={postalDropdownOpen}
                  setPostalDropdownOpen={setPostalDropdownOpen}
                  postalActiveIdx={postalActiveIdx}
                  setPostalActiveIdx={setPostalActiveIdx}
                  normalizedPostalInput={normalizedPostalInput}
                  matchedPostalInfo={matchedPostalInfo}
                />

                {/* Share & Clear Action Card */}
                <div className="mylist-actions-card">
                  <div className="mylist-share-group">
                    <button
                      className="btn-share btn-share-copy"
                      onClick={() => {
                        const listText = shoppingList
                          .map(item => `${item.checked ? '[x]' : '[ ]'} ${item.quantity}x ${item.name} (${item.brand})`)
                          .join('\n');
                        const fullText = `My Kiranastore Shopping List:\n\n${listText}\n\nBuild your list offline at: ${window.location.origin}/mylist`;
                        navigator.clipboard.writeText(fullText)
                          .then(() => {
                            setToast({ message: 'List copied to clipboard!' });
                          })
                          .catch(err => {
                            console.error('Failed to copy: ', err);
                          });
                      }}
                    >
                      <Copy size={16} />
                      <span>Copy List</span>
                    </button>
                    <button
                      className="btn-share btn-share-email"
                      onClick={() => {
                        const listText = shoppingList
                          .map(item => `${item.checked ? '[x]' : '[ ]'} ${item.quantity}x ${item.name} (${item.brand})`)
                          .join('%0D%0A');
                        const subject = encodeURIComponent('My Kiranastore Shopping List');
                        const body = encodeURIComponent('Here is my shopping list for My Kiranastore:\n\n') + listText;
                        window.location.href = `mailto:?subject=${subject}&body=${body}`;
                      }}
                    >
                      <Mail size={16} />
                      <span>Email List</span>
                    </button>
                  </div>

                  <div className="btn-clear-group">
                    <button
                      className="btn-clear btn-clear-checked"
                      onClick={clearCheckedItems}
                      disabled={!shoppingList.some(item => item.checked)}
                    >
                      Clear Checked
                    </button>
                    <button
                      className="btn-clear btn-clear-all"
                      onClick={clearAllItems}
                    >
                      Clear All
                    </button>
                  </div>
                </div>

                {/* Checklist Grid */}
                <div className="mylist-card">
                  <div className="mylist-items-list">
                    {shoppingList.map(item => (
                      <div className={`mylist-item ${item.checked ? 'checked' : ''}`} key={item.id}>
                        <div className="mylist-checkbox-wrapper">
                          <input
                            type="checkbox"
                            className="mylist-checkbox"
                            checked={item.checked}
                            onChange={() => toggleProductChecked(item.id)}
                          />
                        </div>

                        <div className="mylist-item-img-container">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="mylist-item-img"
                            onError={(e) => { e.target.src = '/images/placeholder.png'; }}
                          />
                        </div>

                        <div className="mylist-item-details">
                          <span className="mylist-item-brand">{item.brand}</span>
                          <span className="mylist-item-name">{item.name}</span>
                          {!item.inStock && (
                            <span className="badge-stock-warning">
                              Temporarily Out of Stock
                            </span>
                          )}
                        </div>

                        <div className="mylist-qty-selector">
                          <button
                            className="qty-btn"
                            onClick={() => updateProductQuantity(item.id, -1)}
                          >
                            -
                          </button>
                          <span className="qty-value">{item.quantity}</span>
                          <button
                            className="qty-btn"
                            onClick={() => updateProductQuantity(item.id, 1)}
                          >
                            +
                          </button>
                        </div>

                        <button
                          className="btn-remove-item"
                          onClick={() => removeProductFromList(item.id)}
                          title="Remove item"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="empty-list-state">
                <div className="empty-list-icon-wrapper">
                  <ClipboardList size={40} />
                </div>
                <h2 className="empty-list-title">Your list is empty</h2>
                <p className="empty-list-desc">
                  Browse our collection of 500+ premium Indian spices, rices, flours, and frozen delicacies to build your shopping checklist.
                </p>
                <button
                  className="btn-primary"
                  onClick={() => navigateTo('/products')}
                  style={{ padding: '0.75rem 2rem', fontSize: '0.95rem' }}
                >
                  Start Browsing
                </button>
              </div>
            )}

            {/* Offline note */}
            <div className="mylist-offline-note">
              <Info size={18} />
              <span>This list is saved locally. It will remain accessible inside the store even if you lose network connection.</span>
            </div>
          </div>
        )}

        {/* ==================== TRACK ORDER VIEW ==================== */}
        {currentPath === '/track' && (
          <TrackOrderPage
            trackOrderInput={trackOrderInput}
            setTrackOrderInput={setTrackOrderInput}
            trackedOrder={trackedOrder}
            trackOrderLoading={trackOrderLoading}
            trackOrderError={trackOrderError}
            onLookupOrder={lookupOrderByRef}
          />
        )}

        {/* ==================== LOCATION & HOURS PAGE ==================== */}
        {currentPath === '/location' && <LocationPage />}

        {/* ==================== WEEKLY OFFERS PAGE ==================== */}
        {currentPath === '/offers' && (
          <OffersPage
            posts={instagramFeedData.posts}
            onSelectFlyer={setActiveFlyerIndex}
            onNavigateLocation={() => navigateTo('/location')}
          />
        )}

        {/* ==================== ADMIN LOGIN PAGE ==================== */}
        {isAdminPath && !isLoggedIn && (
          <div style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '6rem 2rem',
            background: 'hsl(var(--color-bg-main))'
          }}>
            <div style={{
              background: 'white',
              border: '1px solid hsl(var(--color-border))',
              borderRadius: 'var(--radius-lg)',
              padding: '2.5rem 2rem',
              width: '100%',
              maxWidth: '400px',
              boxShadow: 'var(--shadow-premium)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.75rem'
            }}>
              <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                <img
                  src="/logo-icon.png"
                  alt="Store Icon"
                  style={{ height: '54px', objectFit: 'contain' }}
                />
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'hsl(var(--color-text-dark))', marginTop: '0.5rem' }}>Admin Dashboard</h2>
                <p style={{ fontSize: '0.85rem', color: 'hsl(var(--color-text-muted))' }}>Sign in to manage products & stock availability</p>
              </div>

              {loginError && (
                <div style={{
                  background: '#fef2f2',
                  border: '1px solid #fee2e2',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.75rem 1rem',
                  color: '#ef4444',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  textAlign: 'center'
                }}>
                  {loginError}
                </div>
              )}

              <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div className="form-group">
                  <label className="form-label">Username</label>
                  <input
                    type="text"
                    className="form-input-text"
                    placeholder="Enter username"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Password</label>
                  <input
                    type="password"
                    className="form-input-text"
                    placeholder="Enter password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="admin-btn admin-btn-primary"
                  style={{ height: '46px', width: '100%', marginTop: '0.5rem', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '0.95rem' }}
                >
                  Log In
                </button>
              </form>

              <button
                type="button"
                onClick={() => navigateTo('/')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'hsl(var(--color-text-muted))',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  textAlign: 'center',
                  marginTop: '-0.5rem'
                }}
              >
                Cancel and Return to Catalog
              </button>
            </div>
          </div>
        )}

        {/* ==================== BACKEND ADMIN VIEW ==================== */}
        {isAdminPath && isLoggedIn && (() => {
          const pendingCount = adminOrders.filter(o => o.status === 'Pending' || o.status === 'Packing').length;
          const readyCount = adminOrders.filter(o => o.status === 'Ready' || o.status === 'Out for Delivery').length;
          const completedCount = adminOrders.filter(o => o.status === 'Completed').length;

          const filteredOrders = adminOrders.filter(o => {
            const matchesStatus = orderStatusFilter === 'All' || o.status === orderStatusFilter;
            const q = orderSearchTerm.trim().toLowerCase();
            if (!q) return matchesStatus;
            const hay = `${o.orderRef} ${o.customerName} ${o.customerPhone} ${o.address} ${o.postalCode}`.toLowerCase();
            return matchesStatus && hay.includes(q);
          });

          return (
          <div className="admin-dashboard">
            <div className="admin-header-bar">
              <div className="admin-title">
                <span>Backoffice Panel</span>
                {adminTab === 'orders' ? 'Orders Tracker' : 'Catalogue Manager'}
              </div>

              <div className="admin-tab-switcher" role="tablist" aria-label="Admin sections">
                <button
                  type="button"
                  role="tab"
                  aria-selected={adminTab === 'orders'}
                  className={`admin-tab-btn ${adminTab === 'orders' ? 'active' : ''}`}
                  onClick={() => { setAdminTab('orders'); fetchOrders(true); }}
                >
                  <ClipboardList size={16} />
                  <span>Orders</span>
                  {pendingCount > 0 && <span className="admin-tab-badge">{pendingCount}</span>}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={adminTab === 'products'}
                  className={`admin-tab-btn ${adminTab === 'products' ? 'active' : ''}`}
                  onClick={() => setAdminTab('products')}
                >
                  <ShoppingBag size={16} />
                  <span>Catalogue ({stats.total})</span>
                </button>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                {adminTab === 'orders' ? (
                  <button className="admin-btn admin-btn-primary" onClick={() => fetchOrders()} disabled={ordersLoading}>
                    <RefreshCw size={16} className={ordersLoading ? 'spin-sync-icon' : ''} />
                    <span>{ordersLoading ? 'Refreshing...' : 'Refresh Orders'}</span>
                  </button>
                ) : (
                  <button className="admin-btn admin-btn-primary" onClick={handleOpenAddForm}>
                    <Plus size={18} />
                    <span>Add New Product</span>
                  </button>
                )}
                <button
                  className="admin-btn admin-btn-secondary"
                  onClick={handleLogout}
                  style={{ background: 'white', color: 'hsl(var(--color-text-dark))', border: '1px solid hsl(var(--color-border))' }}
                >
                  Logout
                </button>
              </div>
            </div>

            {adminTab === 'orders' ? (
              <AdminOrdersDashboard
                orders={adminOrders}
                ordersLoading={ordersLoading}
                orderStatusFilter={orderStatusFilter}
                setOrderStatusFilter={setOrderStatusFilter}
                orderSearchTerm={orderSearchTerm}
                setOrderSearchTerm={setOrderSearchTerm}
                onUpdateStatus={handleUpdateOrderStatus}
                onUpdateDeliveryDate={handleUpdateDeliveryDate}
                onNotifyCustomer={handleNotifyCustomerWhatsApp}
                onDeleteOrder={handleDeleteOrder}
              />
            ) : (
              <>

            {/* Overview Stats Cards */}
            <div className="admin-stats">
              <div className="admin-stat-card">
                <div className="admin-stat-icon"><FileSpreadsheet size={22} /></div>
                <div className="admin-stat-info">
                  <span className="admin-stat-value">{stats.total}</span>
                  <span className="admin-stat-label">Total Products</span>
                </div>
              </div>

              <div className="admin-stat-card">
                <div className="admin-stat-icon" style={{ color: '#ef4444', background: '#fee2e2' }}><X size={22} /></div>
                <div className="admin-stat-info">
                  <span className="admin-stat-value">{stats.outOfStock}</span>
                  <span className="admin-stat-label">Out of Stock</span>
                </div>
              </div>

              <div className="admin-stat-card">
                <div className="admin-stat-icon" style={{ color: '#2563eb', background: '#eff6ff' }}><Layers size={22} /></div>
                <div className="admin-stat-info">
                  <span className="admin-stat-value">{stats.activeCats}</span>
                  <span className="admin-stat-label">Active Categories</span>
                </div>
              </div>
            </div>

            {/* Actions Bar: Search & Filters */}
            <div className="admin-actions-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: '1rem', flex: 1, maxWidth: '700px', flexWrap: 'wrap' }}>
                {/* Search Input */}
                <div style={{ position: 'relative', minWidth: '240px', flex: 1 }}>
                  <Search style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--color-text-muted))' }} size={16} />
                  <input
                    type="text"
                    className="form-input-text"
                    placeholder="Search admin list..."
                    value={adminSearchTerm}
                    onChange={(e) => { setAdminSearchTerm(e.target.value); setAdminCurrentPage(1); setSelectedProductIds([]); }}
                    style={{ width: '100%', paddingLeft: '2.5rem' }}
                  />
                </div>

                {/* Category Filter Dropdown */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.825rem', fontWeight: 700, color: 'hsl(var(--color-text-muted))' }}>Category:</label>
                  <select
                    value={adminSelectedCategory}
                    onChange={(e) => { setAdminSelectedCategory(e.target.value); setAdminCurrentPage(1); setSelectedProductIds([]); }}
                    style={{
                      padding: '0.5rem 1rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid hsl(var(--color-border))',
                      backgroundColor: 'white',
                      fontFamily: 'var(--font-family-body)',
                      fontSize: '0.85rem',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    {categories.map(c => (
                      <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>
                    ))}
                  </select>
                </div>

                {/* Page Limit Dropdown */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.825rem', fontWeight: 700, color: 'hsl(var(--color-text-muted))' }}>Show:</label>
                  <select
                    value={adminItemsPerPage}
                    onChange={(e) => { setAdminItemsPerPage(Number(e.target.value)); setAdminCurrentPage(1); }}
                    style={{
                      padding: '0.5rem 1rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid hsl(var(--color-border))',
                      backgroundColor: 'white',
                      fontFamily: 'var(--font-family-body)',
                      fontSize: '0.85rem',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    {[25, 50, 75, 100].map(limit => (
                      <option key={limit} value={limit}>{limit} per page</option>
                    ))}
                  </select>
                </div>
              </div>

              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'hsl(var(--color-text-muted))' }}>
                Showing {adminFilteredProducts.length} of {products.length} products
              </span>
            </div>

            {/* Bulk Operations Toolbar */}
            {selectedProductIds.length > 0 && (
              <div style={{
                background: '#eff6ff',
                border: '1.5px solid #bfdbfe',
                borderRadius: 'var(--radius-md)',
                padding: '1rem 1.5rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1rem'
              }}>
                <div style={{ fontWeight: 700, color: '#1e40af', fontSize: '0.95rem' }}>
                  ⚡ {selectedProductIds.length} products selected
                </div>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button
                    className="admin-btn admin-btn-primary"
                    onClick={() => { setBulkCategories([]); setBulkCategorySearchTerm(''); setIsBulkCatOpen(true); }}
                    style={{ background: '#2563eb' }}
                  >
                    Change Categories
                  </button>
                  <button
                    className="admin-btn admin-btn-primary"
                    onClick={() => { setBulkInStock(true); setIsBulkStockOpen(true); }}
                    style={{ background: '#10b981' }}
                  >
                    Update Stock
                  </button>
                  <button
                    className="admin-btn admin-btn-delete"
                    onClick={handleBulkDelete}
                    style={{ background: '#dc2626', color: 'white' }}
                  >
                    Delete Selected
                  </button>
                  <button
                    className="admin-btn admin-btn-secondary"
                    onClick={() => setSelectedProductIds([])}
                  >
                    Deselect All
                  </button>
                </div>
              </div>
            )}

            {/* Products Admin Table */}
            {adminFilteredProducts.length > 0 ? (
              <>
                <div className="admin-table-container">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th style={{ width: '40px', paddingRight: 0 }}>
                          <input
                            type="checkbox"
                            className="form-checkbox"
                            checked={adminPaginatedProducts.length > 0 && adminPaginatedProducts.every(p => selectedProductIds.includes(p.id))}
                            onChange={toggleSelectAll}
                          />
                        </th>
                        <th>Product details</th>
                        <th>Brand</th>
                        <th>Categories</th>
                        <th>Availability</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adminPaginatedProducts.map(product => (
                        <tr key={product.id} className={selectedProductIds.includes(product.id) ? 'selected-row' : ''} style={{ background: selectedProductIds.includes(product.id) ? '#f8fafc' : '' }}>
                          <td style={{ paddingRight: 0 }}>
                            <input
                              type="checkbox"
                              className="form-checkbox"
                              checked={selectedProductIds.includes(product.id)}
                              onChange={() => toggleSelectProduct(product.id)}
                            />
                          </td>
                          <td>
                            <div className="admin-product-row-info">
                              <img
                                src={product.image}
                                alt={product.name}
                                className="admin-product-thumb"
                                onError={(e) => { e.target.src = '/images/placeholder.png'; }}
                              />
                              <div className="admin-product-name" title={product.name}>
                                {product.name}
                              </div>
                            </div>
                          </td>
                          <td style={{ fontWeight: 600 }}>{product.brand}</td>
                          <td>{product.categories.join(', ')}</td>
                          <td>
                            <span style={{
                              fontSize: '0.75rem',
                              fontWeight: '700',
                              padding: '0.25rem 0.5rem',
                              borderRadius: '4px',
                              color: product.inStock ? 'hsl(var(--color-success))' : '#dc2626',
                              background: product.inStock ? 'hsl(var(--color-success-bg))' : '#fef2f2'
                            }}>
                              {product.inStock ? 'In Stock' : 'Out of Stock'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                              <button className="admin-btn admin-btn-edit" onClick={() => handleOpenEditForm(product)}>
                                <Edit2 size={14} /> Edit
                              </button>
                              <button className="admin-btn admin-btn-delete" onClick={() => handleDeleteProduct(product.id)}>
                                <Trash2 size={14} /> Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Admin Pagination */}
                {adminTotalPages > 1 && (
                  <div className="pagination" style={{ marginTop: '1.5rem' }}>
                    <button
                      className="page-btn"
                      onClick={() => setAdminCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={adminCurrentPage === 1}
                    >
                      &lt;
                    </button>
                    {Array.from({ length: adminTotalPages }, (_, i) => i + 1)
                      .filter(p => p === 1 || p === adminTotalPages || Math.abs(p - adminCurrentPage) <= 2)
                      .map((p, idx, arr) => {
                        const elements = [];
                        if (idx > 0 && arr[idx - 1] !== p - 1) {
                          elements.push(<span key={`dots-admin-${p}`} style={{ color: 'hsl(var(--color-text-muted))' }}>...</span>);
                        }
                        elements.push(
                          <button
                            key={p}
                            className={`page-btn ${adminCurrentPage === p ? 'active' : ''}`}
                            onClick={() => setAdminCurrentPage(p)}
                          >
                            {p}
                          </button>
                        );
                        return elements;
                      })}
                    <button
                      className="page-btn"
                      onClick={() => setAdminCurrentPage(prev => Math.min(prev + 1, adminTotalPages))}
                      disabled={adminCurrentPage === adminTotalPages}
                    >
                      &gt;
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="empty-state">
                <FileSpreadsheet size={48} style={{ color: 'hsl(var(--color-text-muted))' }} />
                <h3 className="empty-title">No matching products</h3>
                <p className="empty-desc">No products fit your search criteria in the admin catalog list.</p>
              </div>
            )}
              </>
            )}
          </div>
          );
        })()}
      </>

      {/* ==================== CREATE / EDIT MODAL ==================== */}
      {isFormOpen && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <span className="modal-title">
                {activeProductToEdit ? 'Edit Product Details' : 'Add New Product'}
              </span>
              <button
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--color-text-muted))' }}
                onClick={() => setIsFormOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitForm}>
              <div className="modal-body">
                {/* 1. Product Name */}
                <div className="form-group">
                  <label className="form-label">Product Title *</label>
                  <input
                    type="text"
                    className="form-input-text"
                    placeholder="Enter product title (e.g. Basmati Rice)"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                  />
                </div>

                {/* 2. Brand */}
                <div className="form-group">
                  <label className="form-label">Brand</label>
                  <input
                    type="text"
                    className="form-input-text"
                    placeholder="Brand name (default: Kiran Store)"
                    value={formBrand}
                    onChange={(e) => setFormBrand(e.target.value)}
                  />
                </div>

                {/* 3. Categories Multi-Select List */}
                <div className="form-group">
                  <label className="form-label">Categories (Select one or more) *</label>

                  {/* Category Search Input */}
                  <input
                    type="text"
                    className="form-input-text"
                    placeholder="🔍 Filter categories list..."
                    value={categorySearchTerm}
                    onChange={(e) => setCategorySearchTerm(e.target.value)}
                    style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem', marginBottom: '0.5rem' }}
                  />

                  <div style={{
                    border: '1px solid hsl(var(--color-border))',
                    borderRadius: 'var(--radius-sm)',
                    maxHeight: '130px',
                    overflowY: 'auto',
                    padding: '0.75rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                    background: 'hsl(var(--color-bg-main) / 0.2)'
                  }}>
                    {categories
                      .filter(c => c !== 'All')
                      .filter(cat => cat.toLowerCase().includes(categorySearchTerm.toLowerCase()))
                      .map(cat => (
                        <label key={cat} className="form-checkbox-row" style={{ gap: '0.5rem', fontSize: '0.875rem' }}>
                          <input
                            type="checkbox"
                            className="form-checkbox"
                            checked={formCategories.includes(cat)}
                            onChange={() => {
                              if (formCategories.includes(cat)) {
                                setFormCategories(formCategories.filter(x => x !== cat));
                              } else {
                                setFormCategories([...formCategories, cat]);
                              }
                            }}
                          />
                          <span>{cat}</span>
                        </label>
                      ))}
                  </div>

                  {/* Create New Category Field */}
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <input
                      type="text"
                      className="form-input-text"
                      placeholder="Or create new category name..."
                      id="new-category-input"
                      style={{ flex: 1, padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const val = e.target.value.trim();
                          if (val && !formCategories.includes(val)) {
                            setFormCategories([...formCategories, val]);
                            e.target.value = '';
                          }
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}
                      onClick={() => {
                        const input = document.getElementById('new-category-input');
                        const val = input.value.trim();
                        if (val && !formCategories.includes(val)) {
                          setFormCategories([...formCategories, val]);
                          input.value = '';
                        }
                      }}
                    >
                      Add
                    </button>
                  </div>
                </div>

                {/* 4. Availability checkbox */}
                <label className="form-checkbox-row">
                  <input
                    type="checkbox"
                    className="form-checkbox"
                    checked={formInStock}
                    onChange={(e) => setFormInStock(e.target.checked)}
                  />
                  <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Mark as In Stock</span>
                </label>

                {/* 5. Image Upload and preview */}
                <div className="form-group">
                  <label className="form-label">Product Image</label>

                  <div className="form-image-preview-box">
                    {formImage ? (
                      <>
                        <img
                          src={formImage}
                          alt="Form Preview"
                          className="form-image-preview"
                          onError={(e) => { e.target.src = '/images/placeholder.png'; }}
                        />
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary"
                          onClick={() => setFormImage('')}
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                        >
                          Remove Image
                        </button>
                      </>
                    ) : (
                      <>
                        <Upload size={24} style={{ color: 'hsl(var(--color-text-muted))' }} />
                        <span style={{ fontSize: '0.825rem', color: 'hsl(var(--color-text-muted))' }}>
                          Upload an image file (Recommended)
                        </span>

                        <input
                          type="file"
                          accept="image/*"
                          id="file-upload"
                          style={{ display: 'none' }}
                          onChange={handleFileUpload}
                          disabled={isUploading}
                        />
                        <label
                          htmlFor="file-upload"
                          className="admin-btn admin-btn-primary"
                          style={{ cursor: 'pointer', padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                        >
                          {isUploading ? 'Uploading...' : 'Choose File'}
                        </label>

                        <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: '0.5rem 0' }}>
                          <hr style={{ flex: 1, border: 'none', borderTop: '1px solid hsl(var(--color-border))' }} />
                          <span style={{ fontSize: '0.75rem', color: 'hsl(var(--color-text-muted))' }}>OR</span>
                          <hr style={{ flex: 1, border: 'none', borderTop: '1px solid hsl(var(--color-border))' }} />
                        </div>

                        <input
                          type="text"
                          className="form-input-text"
                          placeholder="Or paste image URL here..."
                          value={formImage}
                          onChange={(e) => setFormImage(e.target.value)}
                          style={{ width: '100%', fontSize: '0.85rem', padding: '0.5rem' }}
                        />
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => setIsFormOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-btn admin-btn-primary"
                  disabled={isUploading}
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== BULK CATEGORIES UPDATE MODAL ==================== */}
      {isBulkCatOpen && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <span className="modal-title">Bulk Update Categories</span>
              <button
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--color-text-muted))' }}
                onClick={() => setIsBulkCatOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleBulkCategoryUpdate}>
              <div className="modal-body">
                <div style={{
                  background: '#f8fafc',
                  border: '1px solid hsl(var(--color-border))',
                  borderRadius: 'var(--radius-sm)',
                  padding: '1rem',
                  fontSize: '0.9rem',
                  color: 'hsl(var(--color-text-muted))',
                  lineHeight: 1.5
                }}>
                  You are setting categories for <strong>{selectedProductIds.length} selected products</strong>.
                  This will replace their current categories with the selection below.
                  <div className="form-group">
                    <label className="form-label">Select Categories *</label>

                    {/* Bulk Category Search Input */}
                    <input
                      type="text"
                      className="form-input-text"
                      placeholder="🔍 Filter categories list..."
                      value={bulkCategorySearchTerm}
                      onChange={(e) => setBulkCategorySearchTerm(e.target.value)}
                      style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem', marginBottom: '0.5rem' }}
                    />

                    <div style={{
                      border: '1px solid hsl(var(--color-border))',
                      borderRadius: 'var(--radius-sm)',
                      maxHeight: '135px',
                      overflowY: 'auto',
                      padding: '0.75rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.5rem',
                      background: 'white'
                    }}>
                      {categories
                        .filter(c => c !== 'All')
                        .filter(cat => cat.toLowerCase().includes(bulkCategorySearchTerm.toLowerCase()))
                        .map(cat => (
                          <label key={cat} className="form-checkbox-row" style={{ gap: '0.5rem', fontSize: '0.875rem' }}>
                            <input
                              type="checkbox"
                              className="form-checkbox"
                              checked={bulkCategories.includes(cat)}
                              onChange={() => {
                                if (bulkCategories.includes(cat)) {
                                  setBulkCategories(bulkCategories.filter(x => x !== cat));
                                } else {
                                  setBulkCategories([...bulkCategories, cat]);
                                }
                              }}
                            />
                            <span>{cat}</span>
                          </label>
                        ))}
                    </div>   </div>

                  {/* Bulk Create Category option */}
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <input
                      type="text"
                      className="form-input-text"
                      placeholder="Or create new category name..."
                      id="bulk-new-category-input"
                      style={{ flex: 1, padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const val = e.target.value.trim();
                          if (val && !bulkCategories.includes(val)) {
                            setBulkCategories([...bulkCategories, val]);
                            e.target.value = '';
                          }
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}
                      onClick={() => {
                        const input = document.getElementById('bulk-new-category-input');
                        const val = input.value.trim();
                        if (val && !bulkCategories.includes(val)) {
                          setBulkCategories([...bulkCategories, val]);
                          input.value = '';
                        }
                      }}
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => setIsBulkCatOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-btn admin-btn-primary"
                  style={{ background: '#2563eb' }}
                >
                  Apply Categories
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== BULK STOCK UPDATE MODAL ==================== */}
      {isBulkStockOpen && (
        <div className="modal-overlay">
          <div className="modal-container" style={{ maxWidth: '420px' }}>
            <div className="modal-header">
              <span className="modal-title">Bulk Update Stock Status</span>
              <button
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--color-text-muted))' }}
                onClick={() => setIsBulkStockOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleBulkStockUpdate}>
              <div className="modal-body">
                <div style={{
                  background: '#f8fafc',
                  border: '1px solid hsl(var(--color-border))',
                  borderRadius: 'var(--radius-sm)',
                  padding: '1rem',
                  fontSize: '0.9rem',
                  color: 'hsl(var(--color-text-muted))',
                  lineHeight: 1.5,
                  marginBottom: '0.5rem'
                }}>
                  Update stock status for <strong>{selectedProductIds.length} selected products</strong>.
                </div>

                <div className="form-group">
                  <label className="form-label">Availability Status</label>
                  <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.5rem' }}>
                    <label className="form-checkbox-row" style={{ cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="bulk-stock"
                        className="form-checkbox"
                        checked={bulkInStock === true}
                        onChange={() => setBulkInStock(true)}
                        style={{ width: '20px', height: '20px' }}
                      />
                      <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'hsl(var(--color-success))' }}>In Stock (Available)</span>
                    </label>

                    <label className="form-checkbox-row" style={{ cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="bulk-stock"
                        className="form-checkbox"
                        checked={bulkInStock === false}
                        onChange={() => setBulkInStock(false)}
                        style={{ width: '20px', height: '20px' }}
                      />
                      <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#dc2626' }}>Out of Stock</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => setIsBulkStockOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-btn admin-btn-primary"
                  style={{ background: '#10b981' }}
                >
                  Update Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Premium Footer */}
      {!isTrackPage && <StoreFooter />}

      {/* Floating Wishlist / My List Button */}
      {!isAdminPath && !isTrackPage && currentPath !== '/mylist' && (
        <button
          type="button"
          className={`floating-wishlist-btn ${currentPath === '/products' ? 'hide-on-products-mobile' : ''}`}
          onClick={() => navigateTo('/mylist')}
          aria-label={`Open shopping list (${shoppingList.length} items)`}
          title="View My Shopping List"
        >
          <ClipboardList size={20} />
          <span className="floating-wishlist-label">My List</span>
          <span className="floating-wishlist-count">{shoppingList.length}</span>
        </button>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="toast-notification">
          <div className="toast-content">
            <span className="toast-message">{toast.message}</span>
            {toast.actionText && toast.onAction && (
              <button
                className="toast-action-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  toast.onAction();
                }}
              >
                {toast.actionText}
              </button>
            )}
            <button className="toast-close-btn" onClick={() => setToast(null)}>
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* WhatsApp Store Message Popup (shown after Send Order saves to Admin & Google Sheets) */}
      {whatsappOrderStatus?.showPopup && (
        <div
          className="wa-popup-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wa-popup-title"
          onClick={() => setWhatsappOrderStatus(prev => prev ? { ...prev, showPopup: false } : null)}
        >
          <div className="wa-popup-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="wa-popup-close"
              aria-label="Close popup"
              onClick={() => setWhatsappOrderStatus(prev => prev ? { ...prev, showPopup: false } : null)}
            >
              <X size={18} />
            </button>
            <div className="wa-checkmark-circle">
              <svg className="wa-checkmark-svg" viewBox="0 0 52 52" aria-hidden="true">
                <circle className="wa-checkmark-ring" cx="26" cy="26" r="24" fill="none" />
                <path className="wa-checkmark-check" fill="none" d="M14 27l7.5 7.5L38 18" />
              </svg>
            </div>
            <span className="whatsapp-badge">Order Saved • {whatsappOrderStatus.orderRef}</span>
            <h2 id="wa-popup-title" className="wa-popup-title">Send a WhatsApp message to store</h2>
            <p className="wa-popup-desc">
              Your order is saved in our store system. Tap below to also send your order details directly on WhatsApp for faster confirmation.
            </p>
            <div className="wa-popup-actions">
              <button
                type="button"
                className="btn-whatsapp-order"
                onClick={() => {
                  window.open(whatsappOrderStatus.whatsappUrl, '_blank', 'noopener,noreferrer');
                  setWhatsappOrderStatus(prev => prev ? { ...prev, showPopup: false } : null);
                }}
              >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                  <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.031-1.313-5-4.375-5.156-4.578-.156-.203-1.234-1.641-1.234-3.125 0-1.484.781-2.219 1.063-2.516.281-.297.609-.375.813-.375.203 0 .406.016.578.016.188 0 .438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.281.5-.141.172-.297.375-.422.5-.141.141-.281.297-.125.578.156.281.703 1.156 1.516 1.875 1.047.938 1.922 1.234 2.203 1.375.281.141.438.125.609-.063.172-.188.703-.813.891-1.094.188-.281.375-.234.625-.141.25.094 1.609.766 1.891.906.281.141.469.203.531.328.063.125.063.703-.188 1.406z" />
                </svg>
                <span>Send on WhatsApp</span>
              </button>
              <button
                type="button"
                className="btn-wa-secondary"
                onClick={() => setWhatsappOrderStatus(prev => prev ? { ...prev, showPopup: false } : null)}
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Instagram Image Viewer / Lightbox Modal */}
      <InstagramLightboxModal
        posts={instagramFeedData.posts}
        activeFlyerIndex={activeFlyerIndex}
        setActiveFlyerIndex={setActiveFlyerIndex}
      />
    </div>
  );
}
