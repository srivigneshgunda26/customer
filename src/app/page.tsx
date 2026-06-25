"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Bot, Search, Sparkles, Shield, TrendingUp, CheckCircle, Quote, Users, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";

export default function LandingPage() {
  const router = useRouter();
  const [problemInput, setProblemInput] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const sampleProblems = [
    "I own an ecommerce store. Customers leave without purchasing. How can I improve sales?",
    "We are a B2B SaaS startup struggling to generate high quality inbound leads.",
    "Our customer support team is overwhelmed by repetitive tickets, causing long response times."
  ];

  const handleAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    if (!problemInput.trim()) return;
    
    setIsAnalyzing(true);
    // Simulate thinking for a second, then redirect to the customer dashboard with the query
    setTimeout(() => {
      router.push(`/customer/dashboard?problem=${encodeURIComponent(problemInput)}`);
    }, 1200);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 relative overflow-hidden font-sans">
      {/* Background Decorative Blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-200/30 rounded-full blur-[120px] animate-pulse-slow pointer-events-none" />
      <div className="absolute bottom-[20%] right-[-10%] w-[40%] h-[40%] bg-violet-200/30 rounded-full blur-[100px] animate-pulse-slow pointer-events-none" />

      {/* Navigation Header */}
      <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center shadow-md shadow-indigo-200">
              <Bot size={20} className="text-white" />
            </div>
            <span className="font-bold text-lg bg-gradient-to-r from-slate-900 to-indigo-900 bg-clip-text text-transparent">
              GrowthMatch AI
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#how-it-works" className="hover:text-indigo-600 transition-colors">How It Works</a>
          </nav>

          <div className="flex items-center gap-4">
            <Link 
              href="/auth" 
              className="text-sm font-semibold text-slate-700 hover:text-indigo-600 transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/auth?tab=register"
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-100 flex items-center gap-1.5"
            >
              Get Started <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 px-6 max-w-7xl mx-auto w-full text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col items-center"
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-[11px] font-semibold mb-6">
            <Sparkles size={12} /> Next-Gen AI Marketplace & Growth Consultant
          </div>

          {/* Title */}
          <h1 className="text-4xl sm:text-6xl font-black text-slate-900 leading-[1.1] tracking-tight max-w-3xl mb-6">
            Find the Perfect Business Solution Using{" "}
            <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 bg-clip-text text-transparent">
              AI
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-slate-500 text-base sm:text-lg max-w-2xl mb-10 leading-relaxed">
            Describe your customer acquisition, operational, or sales problems in natural language. 
            Our AI analyzes intent, recommends best-fit tools, and builds growth marketing strategies.
          </p>

          {/* Animated Search Container */}
          <div className="w-full max-w-2xl bg-white border border-slate-200/80 p-3 rounded-2xl shadow-xl shadow-slate-100/50 mb-6">
            <form onSubmit={handleAnalyze} className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 flex items-center gap-3 px-3">
                <Search size={18} className="text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={problemInput}
                  onChange={(e) => setProblemInput(e.target.value)}
                  placeholder="Describe your business problem..."
                  className="w-full py-2 bg-transparent text-sm focus:outline-none text-slate-800"
                />
              </div>
              <button
                type="submit"
                disabled={isAnalyzing || !problemInput.trim()}
                className="px-6 py-3 bg-indigo-600 text-white font-semibold text-xs rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-70 cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-indigo-100"
              >
                {isAnalyzing ? (
                  <>Analyzing Intent...</>
                ) : (
                  <>
                    Analyze Problem <ArrowRight size={14} />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Sample Prompts */}
          <div className="flex flex-col items-center max-w-3xl">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3">
              Or click a sample challenge below to test:
            </span>
            <div className="flex flex-wrap justify-center gap-2">
              {sampleProblems.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => setProblemInput(p)}
                  className="px-3.5 py-2 text-left sm:text-center text-xs text-slate-600 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-all cursor-pointer shadow-sm max-w-[280px] sm:max-w-none truncate"
                >
                  "{p.slice(0, 50)}..."
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </section>



      {/* How it Works Section */}
      <section id="how-it-works" className="py-20 bg-white border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-extrabold text-slate-900 mb-12">How GrowthMatch Works</h2>
          <div className="grid sm:grid-cols-3 gap-8">
            {[
              { icon: <Search size={22} />, title: "1. Describe the blocker", desc: "Write what holds your growth back in plain paragraphs." },
              { icon: <Bot size={22} />, title: "2. AI Matchmaking", desc: "Our engine maps vectors and triggers Gemini to score matches." },
              { icon: <Users size={22} />, title: "3. Connect & Scale", desc: "Interact with recommendations and directly connect with service providers." }
            ].map((step, idx) => (
              <div key={idx} className="flex flex-col items-center p-6 bg-slate-50 border border-slate-100 rounded-2xl relative">
                <div className="absolute top-4 left-4 text-xs font-black text-slate-200">0{idx + 1}</div>
                <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                  {step.icon}
                </div>
                <h3 className="font-bold text-slate-800 text-sm mb-2">{step.title}</h3>
                <p className="text-slate-500 text-xs leading-relaxed max-w-xs">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>



      {/* Footer */}
      <footer className="mt-auto bg-white border-t border-slate-100 py-10 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center">
              <Bot size={14} className="text-white" />
            </div>
            <span className="font-extrabold text-slate-800">GrowthMatch AI</span>
          </div>
          <span>&copy; {new Date().getFullYear()} GrowthMatch AI Inc. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
