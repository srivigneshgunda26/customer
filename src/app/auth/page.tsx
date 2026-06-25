"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "../utils/api";
import { Bot, User, Building2, Key, Mail, Lock, ArrowLeft, Loader2, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";

type Tab = "login" | "register";

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState<Tab>("login");
  const [role, setRole] = useState<"customer" | "company">("customer");
  
  // Form fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  
  // Loading & Error states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "register") {
      setActiveTab("register");
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (activeTab === "login") {
        const res = await api.login({ email, password });
        localStorage.setItem("token", res.access_token);
        localStorage.setItem("role", res.role);
        localStorage.setItem("name", res.name);
        
        // Redirect to dashboard
        if (res.role === "customer") router.push("/customer/dashboard");
        else if (res.role === "company") router.push("/company/dashboard");
        else if (res.role === "admin") router.push("/admin/dashboard");
      } else {
        const payload: any = { name, email, password, role };
        if (role === "company") {
          payload.companyName = companyName;
          payload.industry = industry;
          payload.description = description;
          payload.website = website;
        }
        const res = await api.register(payload);
        localStorage.setItem("token", res.access_token);
        localStorage.setItem("role", res.role);
        localStorage.setItem("name", res.name);
        
        // Redirect
        if (res.role === "customer") router.push("/customer/dashboard");
        else if (res.role === "company") router.push("/company/dashboard");
        else if (res.role === "admin") router.push("/admin/dashboard");
      }
    } catch (err: any) {
      setError(err.message || "An authentication error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 relative p-6 font-sans">
      {/* Decorative Blobs */}
      <div className="absolute top-[20%] left-[20%] w-[35%] h-[35%] bg-indigo-200/20 rounded-full blur-[80px] pointer-events-none" />
      <div className="absolute bottom-[20%] right-[20%] w-[35%] h-[35%] bg-violet-200/20 rounded-full blur-[80px] pointer-events-none" />

      {/* Main Container */}
      <div className="w-full max-w-md flex flex-col gap-6 relative z-10">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-indigo-600 transition-colors self-start">
          <ArrowLeft size={14} /> Back to landing page
        </Link>

        {/* Card */}
        <div className="glass-panel border border-slate-200/60 p-8 rounded-3xl shadow-xl flex flex-col gap-6">
          <div className="text-center flex flex-col items-center">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center shadow-md shadow-indigo-100 mb-3">
              <Bot size={22} className="text-white" />
            </div>
            <h2 className="font-extrabold text-xl text-slate-900 leading-none">Welcome to GrowthMatch</h2>
            <p className="text-xs text-slate-400 mt-1.5">Configure your profile to start matchmaking.</p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-600 text-center font-semibold">
              {error}
            </div>
          )}

          {/* Toggle Tab Buttons */}
          <div className="bg-slate-100/80 p-1.5 rounded-2xl flex gap-1 border border-slate-200/20">
            <button
              onClick={() => { setActiveTab("login"); setError(""); }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === "login" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setActiveTab("register"); setError(""); }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === "register" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {activeTab === "register" && (
              <>
                {/* Role Switcher */}
                <div className="flex gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => setRole("customer")}
                    className={`flex-1 py-3 px-3 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                      role === "customer"
                        ? "bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm"
                        : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    <User size={18} />
                    <span>Customer / Buyer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("company")}
                    className={`flex-1 py-3 px-3 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                      role === "company"
                        ? "bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm"
                        : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    <Building2 size={18} />
                    <span>Company / Seller</span>
                  </button>
                </div>

                {/* Name */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Full Name</label>
                  <div className="relative">
                    <User size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      placeholder="Jane Doe"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/50"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Email */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email Address</label>
              <div className="relative">
                <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/50"
                />
              </div>
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Password</label>
              <div className="relative">
                <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/50"
                />
              </div>
            </div>

            {/* Company Specific Fields */}
            {activeTab === "register" && role === "company" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="space-y-4 pt-2 border-t border-slate-100 mt-2"
              >
                <div className="inline-flex items-center gap-1.5 text-[10px] text-indigo-700 font-bold bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
                  <Sparkles size={10} /> Corporate Profile Setup
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Company Name</label>
                    <input
                      type="text"
                      required
                      placeholder="ChatFlow LLC"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/50"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Industry / Sector</label>
                    <input
                      type="text"
                      required
                      placeholder="SaaS / Tech"
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/50"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Website URL</label>
                  <input
                    type="url"
                    required
                    placeholder="https://chatflow.io"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/50"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Company Bio</label>
                  <textarea
                    placeholder="Briefly describe what your business does..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/50 resize-none"
                  />
                </div>
              </motion.div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-100 flex items-center justify-center gap-2 cursor-pointer mt-4"
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" /> Authenticating...
                </>
              ) : activeTab === "login" ? (
                <>Sign In</>
              ) : (
                <>Register Company & Admin Profiles</>
              )}
            </button>
          </form>

          {/* Quick Admin/Test Account Help */}
          <div className="text-[10px] text-slate-400 bg-slate-50 p-3 rounded-xl border border-slate-100 text-center leading-normal">
            <strong>Need testing credentials?</strong> 
            <br />
            Register a company to test products & leads, or use credentials of your choice.
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 size={36} className="text-indigo-600 animate-spin" />
      </div>
    }>
      <AuthForm />
    </Suspense>
  );
}
