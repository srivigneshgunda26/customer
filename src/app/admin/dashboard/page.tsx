"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "../../utils/api";
import { 
  ShieldCheck, Bot, CheckCircle, Clock, Users, 
  ArrowLeft, LogOut, ShieldAlert, Sparkles, Eye, Search, 
  HeartHandshake, ToggleLeft, ToggleRight, ListCollapse, Loader2, Compass
} from "lucide-react";
import Link from "next/link";

export default function AdminDashboard() {
  const router = useRouter();
  
  const [profile, setProfile] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  
  // Loading states
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Fetch profile
      const userProfile = await api.me();
      if (userProfile.role !== "admin") {
        router.push(userProfile.role === "customer" ? "/customer/dashboard" : "/company/dashboard");
        return;
      }
      setProfile(userProfile);

      // 2. Fetch all products (pending & approved)
      const allProducts = await api.listAdminProducts();
      setProducts(allProducts);

      // 3. Fetch admin system-wide analytics
      const systemAnalytics = await api.getAdminAnalytics();
      setAnalytics(systemAnalytics);

    } catch (err: any) {
      router.push("/auth");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleApproval = async (productId: string, currentStatus: boolean) => {
    setTogglingId(productId);
    try {
      await api.approveProduct(productId, !currentStatus);
      // Reload products
      const allProducts = await api.listAdminProducts();
      setProducts(allProducts);
      // Reload analytics
      const systemAnalytics = await api.getAdminAnalytics();
      setAnalytics(systemAnalytics);
    } catch (err: any) {
      alert("Failed to update approval status.");
    } finally {
      setTogglingId(null);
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

  const kpis = analytics?.summary || {
    totalUsers: 0,
    totalCompanies: 0,
    totalProducts: 0,
    totalLeads: 0,
    totalViews: 0,
    totalSearches: 0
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
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block mb-4">Admin Panel</span>
          <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-indigo-50 text-indigo-700">
            <ShieldCheck size={16} /> Platform Control
          </button>
        </nav>

        <div className="pt-6 border-t border-slate-100 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center font-bold text-xs text-indigo-700">
              A
            </div>
            <div className="overflow-hidden">
              <h4 className="text-xs font-bold text-slate-800 leading-none truncate">{profile?.name || "Administrator"}</h4>
              <span className="text-[10px] text-slate-400 block mt-1 truncate">Platform Admin</span>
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
              Platform Administration
            </h1>
            <p className="text-xs text-slate-400 mt-1.5">
              Monitor registered profiles, audit catalog submissions, and view search queries trends.
            </p>
          </div>
          <Link href="/" className="px-3.5 py-2 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 text-slate-500 text-xs font-bold flex items-center gap-1.5 transition-colors self-start">
            <ArrowLeft size={13} /> Home
          </Link>
        </div>

        {/* Platform KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: <Users size={16} className="text-indigo-600" />, title: "Platform Users", value: kpis.totalUsers, desc: "Customers & companies" },
            { icon: <Compass size={16} className="text-violet-600" />, title: "Registered Services", value: kpis.totalProducts, desc: "Catalog entries" },
            { icon: <Search size={16} className="text-emerald-600" />, title: "Matching Inquiries", value: kpis.totalSearches, desc: "Problem evaluations" },
            { icon: <HeartHandshake size={16} className="text-amber-600" />, title: "Leads Exchanged", value: kpis.totalLeads, desc: "Business connections" }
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

        <div className="grid md:grid-cols-3 gap-6">
          {/* Active Search Trends Keywords */}
          <div className="md:col-span-1 glass-panel p-5 border border-slate-200/60 rounded-2xl shadow-sm space-y-4">
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Search Trends</h3>
              <span className="text-[9px] text-slate-400">Top customer keywords queried</span>
            </div>
            <div className="space-y-2.5">
              {analytics?.trends?.map((trend: any, idx: number) => (
                <div key={idx} className="flex justify-between items-center bg-slate-50/50 p-2.5 rounded-xl border border-slate-100">
                  <span className="text-xs font-semibold text-slate-700">#{trend.keyword}</span>
                  <span className="text-[10px] font-extrabold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">
                    {trend.count} hits
                  </span>
                </div>
              ))}
              {(!analytics?.trends || analytics.trends.length === 0) && (
                <div className="text-center text-xs text-slate-400 py-4">No search trends available.</div>
              )}
            </div>
          </div>

          {/* Product Approval catalog */}
          <div className="md:col-span-2 glass-panel p-5 border border-slate-200/60 rounded-2xl shadow-sm space-y-4">
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Pending & Approved Services</h3>
              <span className="text-[9px] text-slate-400">Approve catalog listings to enable matchmaking searches</span>
            </div>

            {products.length === 0 ? (
              <div className="text-center text-xs text-slate-400 py-6">No products registered on platform yet.</div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[350px] overflow-y-auto pr-2 scrollbar-thin">
                {products.map((prod: any, idx: number) => (
                  <div key={idx} className="py-3 flex items-center justify-between gap-4 font-semibold text-xs text-slate-700">
                    <div className="overflow-hidden">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 truncate">{prod.name}</span>
                        <span className="text-[9px] text-slate-400 truncate">By {prod.companyName}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 block mt-0.5">{prod.category}</span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {prod.isApproved ? (
                        <span className="text-[9px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                          Approved
                        </span>
                      ) : (
                        <span className="text-[9px] font-extrabold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full border border-slate-200">
                          Pending
                        </span>
                      )}
                      
                      <button
                        onClick={() => handleToggleApproval(prod.id, prod.isApproved)}
                        disabled={togglingId === prod.id}
                        className="text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {prod.isApproved ? <ToggleRight size={28} className="text-indigo-600" /> : <ToggleLeft size={28} />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
