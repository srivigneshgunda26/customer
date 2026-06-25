"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "../../utils/api";
import { 
  Building2, Bot, Plus, CheckCircle, Clock, Users, 
  ArrowLeft, LogOut, BarChart3, TrendingUp, Sparkles, 
  Trash2, ShieldAlert, ArrowUpRight, HelpCircle, Eye, Search, HeartHandshake, Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";

export default function CompanyDashboard() {
  const router = useRouter();
  
  const [profile, setProfile] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  
  // Loading states
  const [loading, setLoading] = useState(true);
  const [addingProduct, setAddingProduct] = useState(false);
  const [generatingDetails, setGeneratingDetails] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Suggestions states
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  
  // New product form states
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Marketing Automation");
  const [price, setPrice] = useState("49");
  const [billingPeriod, setBillingPeriod] = useState("monthly");
  const [pricingModel, setPricingModel] = useState("subscription");

  useEffect(() => {
    fetchData();
    fetchSuggestions();
  }, []);

  const fetchSuggestions = async () => {
    setLoadingSuggestions(true);
    try {
      const data = await api.listProductSuggestions();
      setSuggestions(data || []);
    } catch (err) {
      console.error("Failed to load product suggestions", err);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Fetch profile
      const userProfile = await api.me();
      if (userProfile.role !== "company") {
        router.push(userProfile.role === "customer" ? "/customer/dashboard" : "/admin/dashboard");
        return;
      }
      setProfile(userProfile);

      // 2. Fetch products
      const companyProducts = await api.listCompanyProducts();
      setProducts(companyProducts);

      // 3. Fetch leads
      const companyLeads = await api.listCompanyLeads();
      setLeads(companyLeads);

      // 4. Fetch analytics
      const companyAnalytics = await api.getCompanyAnalytics();
      setAnalytics(companyAnalytics);

    } catch (err: any) {
      router.push("/auth");
    } finally {
      setLoading(false);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (addingProduct) return;
    setAddingProduct(true);

    try {
      const payload = {
        name,
        description,
        category,
        pricing: {
          model: pricingModel,
          price: parseFloat(price) || 0,
          billingPeriod: pricingModel === "one-time" ? "once" : billingPeriod
        }
      };

      await api.createProduct(payload);
      
      // Reset form & reload
      setName("");
      setDescription("");
      setPrice("49");
      setIsModalOpen(false);
      
      // Refresh analytics/products list
      await fetchData();
    } catch (err: any) {
      alert(err.message || "Failed to create product.");
    } finally {
      setAddingProduct(false);
    }
  };

  const handleAutoFill = async () => {
    if (!name.trim()) {
      alert("Please enter a Product Name first to use AI Auto-Fill.");
      return;
    }
    setGeneratingDetails(true);
    try {
      const details = await api.generateProductDetails(name, description);
      if (details) {
        setDescription(details.description || "");
        setCategory(details.category || "Marketing Automation");
        
        if (details.pricing) {
          setPrice(String(details.pricing.price) || "49");
          setPricingModel(details.pricing.model || "subscription");
          setBillingPeriod(details.pricing.billingPeriod || "monthly");
        }
      }
    } catch (err: any) {
      alert("Failed to auto-fill product details. Make sure the backend server is online.");
    } finally {
      setGeneratingDetails(false);
    }
  };

  const handleRegisterIdea = (idea: any) => {
    setName(idea.name || "");
    setCategory(idea.category || "Marketing Automation");
    setDescription(idea.description || "");
    
    // Parse suggested price
    const priceStr = (idea.suggestedPrice || "₹49").replace(/[₹$]/g, "").split("/")[0].trim();
    setPrice(priceStr);
    
    const isSub = (idea.suggestedPrice || "").includes("month") || (idea.suggestedPrice || "").includes("year");
    setPricingModel(isSub ? "subscription" : "one-time");
    setBillingPeriod("monthly");
    
    setIsModalOpen(true);
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!confirm("Are you sure you want to delete this product? All historical analytics will be deleted.")) return;
    try {
      await api.deleteProduct(productId);
      fetchData();
    } catch (err: any) {
      alert("Failed to delete product.");
    }
  };

  const handleStatusChange = async (leadId: string, newStatus: string) => {
    try {
      await api.updateLeadStatus(leadId, newStatus);
      // Reload leads
      const companyLeads = await api.listCompanyLeads();
      setLeads(companyLeads);
    } catch (err: any) {
      alert("Failed to update status.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("name");
    router.push("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 size={36} className="text-indigo-600 animate-spin" />
      </div>
    );
  }

  // Pre-calculate aggregate views and metrics from analytics
  const kpis = analytics?.summary || {
    totalViews: 0,
    totalSearches: 0,
    totalLeads: 0,
    conversionRate: 0
  };

  return (
    <div className="min-h-screen flex bg-slate-50 font-sans text-slate-800">
      {/* Sidebar navigation */}
      <aside className="hidden md:flex flex-col w-64 glass-panel border-r border-slate-100 p-6 shrink-0 h-screen sticky top-0">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center">
            <Bot size={18} className="text-white" />
          </div>
          <span className="font-extrabold text-sm text-slate-900">GrowthMatch AI</span>
        </div>

        <nav className="flex-1 space-y-2 text-xs font-semibold text-slate-500">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block mb-4">Vendor Workspace</span>
          <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-indigo-50 text-indigo-700">
            <Building2 size={16} /> Company Dashboard
          </button>
        </nav>

        <div className="pt-6 border-t border-slate-100 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center font-bold text-xs text-indigo-700">
              {profile?.company?.companyName?.charAt(0) || "C"}
            </div>
            <div className="overflow-hidden">
              <h4 className="text-xs font-bold text-slate-800 leading-none truncate">{profile?.company?.companyName || "Company"}</h4>
              <span className="text-[10px] text-slate-400 block mt-1 truncate">{profile?.company?.industry}</span>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full py-2.5 bg-slate-100 hover:bg-slate-200/80 rounded-xl text-slate-600 text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <LogOut size={13} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Panel */}
      <main className="flex-1 flex flex-col p-6 md:p-8 max-w-5xl mx-auto w-full gap-6">
        
        {/* Mobile Header */}
        <header className="flex md:hidden items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center">
              <Bot size={14} className="text-white" />
            </div>
            <span className="font-extrabold text-xs text-slate-900">GrowthMatch AI</span>
          </div>
          <button onClick={handleLogout} className="text-xs text-slate-400 font-bold hover:text-indigo-600">
            Sign Out
          </button>
        </header>

        {/* Dashboard Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-none">
              Company Analytics
            </h1>
            <p className="text-xs text-slate-400 mt-1.5">
              Review marketplace performance, approve leads, and index your services.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/" className="px-3.5 py-2 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 text-slate-500 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer">
              <ArrowLeft size={13} /> Home
            </Link>
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-sm shadow-indigo-100 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus size={14} /> Add Product
            </button>
          </div>
        </div>

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: <Eye size={16} className="text-indigo-600" />, title: "Total Views", value: kpis.totalViews, desc: "Product clicks" },
            { icon: <Search size={16} className="text-violet-600" />, title: "Market Searches", value: kpis.totalSearches, desc: "Matched queries" },
            { icon: <HeartHandshake size={16} className="text-emerald-600" />, title: "Leads Generated", value: kpis.totalLeads, desc: "Connections made" },
            { icon: <TrendingUp size={16} className="text-amber-600" />, title: "Conversion Rate", value: `${kpis.conversionRate}%`, desc: "Views to leads" }
          ].map((card, idx) => (
            <div key={idx} className="glass-panel p-4 border border-slate-200/50 rounded-2xl shadow-sm flex flex-col justify-between h-24">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[10px] font-bold uppercase tracking-wider">{card.title}</span>
                {card.icon}
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900 leading-none">{card.value}</h3>
                <span className="text-[9px] text-slate-400 font-semibold block mt-1">{card.desc}</span>
              </div>
            </div>
          ))}
        </div>



        {/* Leads Management Table */}
        <div className="glass-panel border border-slate-200/60 rounded-2xl overflow-hidden shadow-sm space-y-4 p-5">
          <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Inbound Leads</h3>
              <span className="text-[10px] text-slate-400">Connect and manage customer requests</span>
            </div>
            <span className="text-[10px] font-extrabold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-full">
              {leads.length} Leads Total
            </span>
          </div>

          {leads.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No inbound leads have been generated for your products yet. Optimize your products to rank better!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100/50 border-b border-slate-200/60 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="px-4 py-3">Customer Details</th>
                    <th className="px-4 py-3">Problem Described</th>
                    <th className="px-4 py-3">Recommended Product</th>
                    <th className="px-4 py-3 text-center">Score</th>
                    <th className="px-4 py-3 text-right">Actions / Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-semibold">
                  {leads.map((lead: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="px-4 py-4 max-w-[150px]">
                        <h4 className="font-bold text-slate-800">{lead.customerName}</h4>
                        <span className="text-[10px] text-slate-400 block mt-0.5">{lead.customerEmail}</span>
                      </td>
                      <td className="px-4 py-4 max-w-[200px] text-slate-600 text-[11px] leading-relaxed truncate" title={lead.customerProblem}>
                        "{lead.customerProblem}"
                      </td>
                      <td className="px-4 py-4 text-slate-700">{lead.productName}</td>
                      <td className="px-4 py-4 text-center font-extrabold text-indigo-600">{lead.aiMatchScore}%</td>
                      <td className="px-4 py-4 text-right">
                        <select
                          value={lead.status}
                          onChange={(e) => handleStatusChange(lead.id, e.target.value)}
                          className={`text-[10px] font-bold px-2 py-1.5 rounded-lg border outline-none cursor-pointer ${
                            lead.status === "closed"
                              ? "bg-slate-50 text-slate-400 border-slate-200"
                              : lead.status === "contacted"
                              ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                        >
                          <option value="pending">Pending Review</option>
                          <option value="contacted">Contacted</option>
                          <option value="closed">Closed Deal</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Product Registry Section */}
        <div className="glass-panel border border-slate-200/60 rounded-2xl overflow-hidden shadow-sm p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">My Registered Products</h3>
              <span className="text-[10px] text-slate-400">Index services on the GrowthMatch AI marketplace</span>
            </div>
            <span className="text-[10px] font-bold text-slate-400">{products.length} Products</span>
          </div>

          {products.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No products registered. Click "Add Product" to index your first product.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {products.map((prod: any, idx: number) => (
                <div key={idx} className="bg-white border border-slate-150 p-4 rounded-2xl flex flex-col justify-between hover:border-slate-300 transition-all gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-bold text-slate-800 text-sm truncate">{prod.name}</h4>
                      {prod.isApproved ? (
                        <span className="text-[9px] bg-emerald-50 text-emerald-700 font-extrabold px-2 py-0.5 rounded-full border border-emerald-100 flex items-center gap-0.5">
                          <CheckCircle size={8} /> Active
                        </span>
                      ) : (
                        <span className="text-[9px] bg-slate-50 text-slate-400 font-bold px-2 py-0.5 rounded-full border border-slate-200 flex items-center gap-0.5">
                          <Clock size={8} /> Pending Approval
                        </span>
                      )}
                    </div>
                    <p className="text-slate-400 text-xs leading-normal truncate">{prod.description}</p>
                    
                    {/* Tags */}
                    <div className="flex flex-wrap gap-1">
                      {prod.aiAnalysis?.keywords?.slice(0, 3).map((kw: string, kwIdx: number) => (
                        <span key={kwIdx} className="text-[9px] bg-slate-50 text-slate-500 border border-slate-100 px-1.5 py-0.5 rounded">
                          #{kw}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-50 pt-3">
                    <span className="text-xs font-bold text-slate-700">
                      ₹{prod.pricing?.price} <span className="text-[10px] text-slate-400 font-normal">/ {prod.pricing?.billingPeriod}</span>
                    </span>
                    <button
                      onClick={() => handleDeleteProduct(prod.id)}
                      className="p-2 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                      title="Delete Product"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AI Product Suggestions Section */}
        <div className="glass-panel border border-slate-200/60 rounded-2xl overflow-hidden shadow-sm p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-violet-600 animate-pulse" />
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">AI Product Suggestions for Your Business</h3>
                <span className="text-[10px] text-slate-400">High-demand opportunities aligned with your industry</span>
              </div>
            </div>
          </div>

          {loadingSuggestions ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 size={16} className="animate-spin text-indigo-600" /> Generating custom market suggestions...
            </div>
          ) : suggestions.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No suggestions available. Make sure your company profile is complete.
            </div>
          ) : (
            <div className="grid sm:grid-cols-3 gap-4">
              {suggestions.map((idea: any, idx: number) => (
                <div key={idx} className="bg-indigo-50/20 border border-indigo-100 p-4 rounded-2xl flex flex-col justify-between hover:border-indigo-300 transition-all gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-bold text-indigo-900 text-xs truncate" title={idea.name}>{idea.name}</h4>
                      <span className="text-[9px] bg-indigo-50 text-indigo-700 font-extrabold px-2 py-0.5 rounded-full border border-indigo-100 shrink-0">
                        {idea.category}
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11px] leading-relaxed">{idea.description}</p>
                    <div className="bg-white/80 p-2 rounded-xl border border-indigo-50/50 text-[10px] text-slate-500">
                      <strong className="text-indigo-800">Demand Reason:</strong> {idea.demandReason}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-indigo-50/50 pt-3">
                    <span className="text-xs font-bold text-slate-700">
                      Suggested: <strong className="text-indigo-900">{idea.suggestedPrice}</strong>
                    </span>
                    <button
                      onClick={() => handleRegisterIdea(idea)}
                      className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] rounded-lg shadow-sm flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      Register Idea <Plus size={10} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Add Product Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black"
            />

            {/* Modal Body */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-lg shadow-2xl relative z-10 flex flex-col overflow-hidden max-h-[90vh]"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-violet-600 to-indigo-600 p-5 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center">
                    <Bot size={16} />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm leading-none">Register New Product</h3>
                    <span className="text-[10px] text-indigo-100 block mt-1">AI will automatically analyze tags & embeddings</span>
                  </div>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-white/80 hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleAddProduct} className="flex-1 overflow-y-auto p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5 col-span-2">
                    <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Product Name</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        placeholder="PulseMail Express"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="flex-1 px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/50"
                      />
                      <button
                        type="button"
                        disabled={generatingDetails || !name.trim()}
                        onClick={handleAutoFill}
                        className="px-3.5 py-2.5 bg-violet-600 hover:bg-violet-750 text-white font-bold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                      >
                        {generatingDetails ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <>
                            Auto-Fill <Sparkles size={13} />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 col-span-2">
                    <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/50 cursor-pointer"
                    >
                      <option value="Marketing Automation">Marketing Automation</option>
                      <option value="CRM & Lead Scoring">CRM & Lead Scoring</option>
                      <option value="Customer Support Helpdesk">Customer Support Helpdesk</option>
                      <option value="Conversions Optimization">Conversions Optimization</option>
                      <option value="Analytics & Intelligence">Analytics & Intelligence</option>
                      <option value="Pest Control & Safety">Pest Control & Safety</option>
                      <option value="Home Cleaning & Hygiene">Home Cleaning & Hygiene</option>
                      <option value="Gardening & Outdoor">Gardening & Outdoor</option>
                      <option value="Household Tools & Utilities">Household Tools & Utilities</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Description</label>
                  <textarea
                    required
                    placeholder="Describe what your product does, problems it solves, etc..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    className="w-full p-3 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/50 resize-none"
                  />
                </div>

                {/* Pricing setup */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Pricing Model</label>
                    <select
                      value={pricingModel}
                      onChange={(e) => setPricingModel(e.target.value)}
                      className="w-full px-2 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none bg-slate-50/50 cursor-pointer"
                    >
                      <option value="subscription">Subscription</option>
                      <option value="one-time">One-Time Pay</option>
                      <option value="usage">Usage-Based</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Price (₹ INR)</label>
                    <input
                      type="number"
                      required
                      placeholder="49"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none bg-slate-50/50"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Billing Cycle</label>
                    <select
                      value={billingPeriod}
                      disabled={pricingModel === "one-time"}
                      onChange={(e) => setBillingPeriod(e.target.value)}
                      className="w-full px-2 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none bg-slate-50/50 cursor-pointer disabled:opacity-50"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={addingProduct}
                  className="w-full py-3 bg-indigo-600 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-100 flex items-center justify-center gap-2 cursor-pointer mt-4"
                >
                  {addingProduct ? (
                    <>
                      <Loader2 size={14} className="animate-spin" /> Analyzing Product Features...
                    </>
                  ) : (
                    <>
                      Create & Index Product <Sparkles size={14} />
                    </>
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
