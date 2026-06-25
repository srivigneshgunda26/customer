"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { api } from "../../utils/api";
import { 
  Bot, Sparkles, Send, CheckCircle, HelpCircle, 
  TrendingUp, Award, DollarSign, Layers, Link as LinkIcon, 
  ArrowLeft, ListCollapse, BarChart3, Compass, LayoutDashboard, LogOut, Loader2
} from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";

function CustomerDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [problemText, setProblemText] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"products" | "strategy" | "competitors">("products");
  
  // Dashboard states
  const [userProfile, setUserProfile] = useState<any>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [connectedLeads, setConnectedLeads] = useState<string[]>([]);
  const [leadConnecting, setLeadConnecting] = useState<string | null>(null);
  const [leadSuccessMsg, setLeadSuccessMsg] = useState("");

  useEffect(() => {
    // Authenticate user
    api.me()
      .then((profile) => {
        if (profile.role !== "customer") {
          // If not customer, redirect appropriately
          router.push(profile.role === "company" ? "/company/dashboard" : "/admin/dashboard");
        } else {
          setUserProfile(profile);
        }
      })
      .catch(() => {
        router.push("/auth");
      });

    // Check if query param exists
    const queryProblem = searchParams.get("problem");
    if (queryProblem) {
      setProblemText(queryProblem);
      triggerAnalysis(queryProblem);
    }
  }, [searchParams]);

  const triggerAnalysis = async (text: string) => {
    if (!text.trim()) return;
    setLoading(true);
    setHasSearched(true);
    setLeadSuccessMsg("");
    
    try {
      const data = await api.analyzeProblem(text);
      setResults(data);
    } catch (err: any) {
      alert("Error parsing business problem. Make sure the API server is online.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    triggerAnalysis(problemText);
  };

  const handleConnectLead = async (productId: string, productName: string, matchScore: number) => {
    setLeadConnecting(productId);
    setLeadSuccessMsg("");
    try {
      await api.createLead({
        productId,
        customerProblem: problemText,
        aiMatchScore: matchScore
      });
      setConnectedLeads((prev) => [...prev, productId]);
      setLeadSuccessMsg(`Successfully connected with ${productName}! The vendor has been notified.`);
    } catch (err: any) {
      alert(err.message || "Failed to create lead.");
    } finally {
      setLeadConnecting(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("name");
    router.push("/");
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
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block mb-4">Customer Portal</span>
          <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-indigo-50 text-indigo-700">
            <Compass size={16} /> AI Growth Consultant
          </button>
        </nav>

        <div className="pt-6 border-t border-slate-100 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center font-bold text-xs text-indigo-700">
              {userProfile?.name?.charAt(0) || "C"}
            </div>
            <div className="overflow-hidden">
              <h4 className="text-xs font-bold text-slate-800 leading-none truncate">{userProfile?.name || "Customer"}</h4>
              <span className="text-[10px] text-slate-400 block mt-1 truncate">{userProfile?.email}</span>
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

        {/* Introduction */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-none flex items-center gap-2">
              Growth Consultant Dashboard
            </h1>
            <p className="text-xs text-slate-400 mt-1.5">
              Input your current business bottlenecks. AI will find matches, rank them, and consult you.
            </p>
          </div>
          <Link href="/" className="px-3.5 py-2 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 text-slate-500 text-xs font-bold flex items-center gap-1.5 transition-colors self-start">
            <ArrowLeft size={13} /> Home
          </Link>
        </div>

        {/* Problem Description Box */}
        <div className="glass-panel p-5 border border-slate-200/60 rounded-2xl shadow-sm">
          <form onSubmit={handleSearchSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                Describe Your Business Pain Points
              </label>
              <textarea
                value={problemText}
                onChange={(e) => setProblemText(e.target.value)}
                placeholder="Example: I own an ecommerce store. Customers leave without purchasing. How can I improve sales?"
                rows={4}
                required
                className="w-full p-4 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/50 resize-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !problemText.trim()}
              className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-sm shadow-indigo-100 flex items-center justify-center gap-1.5 self-end transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" /> Processing Matchmaking...
                </>
              ) : (
                <>
                  Analyze & Recommend <Sparkles size={14} />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Success Lead Notification */}
        {leadSuccessMsg && (
          <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-xs text-emerald-800 font-semibold flex items-center gap-2">
            <CheckCircle size={16} className="text-emerald-500 shrink-0" />
            {leadSuccessMsg}
          </div>
        )}

        {/* Loading State Animation */}
        {loading && (
          <div className="glass-panel p-10 border border-slate-200/40 rounded-2xl flex flex-col items-center justify-center text-center gap-4">
            <Loader2 size={36} className="text-indigo-600 animate-spin" />
            <h3 className="font-extrabold text-sm text-slate-900 mt-2">Triggering Gemini Matchmaking</h3>
            <div className="max-w-xs space-y-2 text-[10px] text-slate-400 font-semibold">
              <div className="flex items-center gap-2 justify-center">
                <CheckCircle size={10} className="text-indigo-500" /> Analyzing natural language intent
              </div>
              <div className="flex items-center gap-2 justify-center">
                <CheckCircle size={10} className="text-indigo-500" /> Fetching product vectors from DB
              </div>
              <div className="flex items-center gap-2 justify-center animate-pulse">
                <Sparkles size={10} className="text-indigo-500" /> Computing compatibility score matrix
              </div>
            </div>
          </div>
        )}

        {/* Search Results Dashboard */}
        {!loading && hasSearched && results && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col gap-6"
          >
            {/* AI Problem Analyzer (NLU Output) */}
            <div className="grid sm:grid-cols-5 gap-3">
              <div className="sm:col-span-2 glass-panel p-4 border-l-4 border-l-indigo-600 rounded-2xl">
                <span className="text-[9px] font-extrabold text-indigo-600 uppercase block mb-1">Problem Detected</span>
                <h4 className="text-sm font-extrabold text-slate-800 leading-snug">{results.problemAnalysis?.problem}</h4>
              </div>
              <div className="glass-panel p-4 rounded-2xl">
                <span className="text-[9px] font-extrabold text-slate-400 uppercase block mb-1">Industry</span>
                <span className="text-xs font-bold text-slate-800">{results.problemAnalysis?.industry}</span>
              </div>
              <div className="glass-panel p-4 rounded-2xl">
                <span className="text-[9px] font-extrabold text-slate-400 uppercase block mb-1">Business Goal</span>
                <span className="text-xs font-bold text-slate-800 block truncate">{results.problemAnalysis?.business_goal}</span>
              </div>
              <div className="glass-panel p-4 rounded-2xl">
                <span className="text-[9px] font-extrabold text-slate-400 uppercase block mb-1">Priority</span>
                <span className={`text-xs font-black inline-block px-2 py-0.5 rounded-full ${
                  results.problemAnalysis?.priority === "High" ? "bg-rose-50 text-rose-600 border border-rose-100" : "bg-amber-50 text-amber-600 border border-amber-100"
                }`}>
                  {results.problemAnalysis?.priority}
                </span>
              </div>
            </div>

            {/* Dashboard Tabs bar */}
            <div className="border-b border-slate-200 flex gap-6 text-xs font-bold">
              <button
                onClick={() => setActiveTab("products")}
                className={`pb-3 border-b-2 transition-all cursor-pointer ${
                  activeTab === "products" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-400 hover:text-slate-600"
                }`}
              >
                Recommended Solutions ({results.recommendations?.length || 0})
              </button>
              <button
                onClick={() => setActiveTab("strategy")}
                className={`pb-3 border-b-2 transition-all cursor-pointer ${
                  activeTab === "strategy" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-400 hover:text-slate-600"
                }`}
              >
                AI Growth Strategy
              </button>
              <button
                onClick={() => setActiveTab("competitors")}
                className={`pb-3 border-b-2 transition-all cursor-pointer ${
                  activeTab === "competitors" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-400 hover:text-slate-600"
                }`}
              >
                AI Competitor Matrix
              </button>
            </div>

            {/* Tab 1: Recommended Products */}
            {activeTab === "products" && (
              <div className="flex flex-col gap-4">
                {results.recommendations?.length === 0 ? (
                  <div className="glass-panel p-10 text-center text-xs text-slate-400 rounded-2xl">
                    No approved products match your problem at this time.
                  </div>
                ) : (
                  results.recommendations?.map((prod: any, idx: number) => {
                    const matchScore = prod.matchAnalysis?.aiFitScore || prod.baseMatchScore || 85;
                    const isConnected = connectedLeads.includes(prod.id);
                    
                    return (
                      <div key={idx} className="glass-card p-6 border border-slate-200/50 rounded-3xl shadow-sm flex flex-col sm:flex-row justify-between gap-6 hover:border-indigo-200/80">
                        <div className="flex-1 space-y-4">
                          {/* Title & Badge */}
                          <div className="flex flex-wrap items-center gap-3">
                            <h3 className="text-md font-bold text-slate-900 leading-none">{prod.name}</h3>
                            <span className="text-[10px] text-slate-400 font-bold bg-slate-100 px-2 py-0.5 rounded-full">
                              By {prod.companyName}
                            </span>
                            <span className="text-[10px] text-indigo-700 font-bold bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-full">
                              {prod.category}
                            </span>
                          </div>

                          {/* Description */}
                          <p className="text-xs text-slate-500 leading-relaxed">{prod.description}</p>

                          {/* Why this product solves the problem (advantages from Gemini) */}
                          <div className="space-y-1.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block mb-1">
                              Why this product fits:
                            </span>
                            {prod.matchAnalysis?.whyThisProduct?.map((why: string, wIdx: number) => (
                              <div key={wIdx} className="flex gap-2 text-xs text-slate-700 font-semibold">
                                <CheckCircle size={13} className="text-indigo-500 shrink-0 mt-0.5" />
                                <span>{why}</span>
                              </div>
                            ))}
                          </div>

                          {/* Tags */}
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {prod.aiAnalysis?.keywords?.slice(0, 4).map((kw: string, fIdx: number) => (
                              <span key={fIdx} className="text-[10px] bg-slate-100/80 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200/40 font-semibold">
                                #{kw}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Right Panel: Scores & Connections */}
                        <div className="sm:w-52 flex flex-col justify-between items-start sm:items-end border-t sm:border-t-0 sm:border-l border-slate-100 pt-4 sm:pt-0 sm:pl-6 gap-4">
                          <div className="text-left sm:text-right">
                            <div className="text-2xl font-black text-indigo-600 leading-none">
                              {matchScore}%
                            </div>
                            <span className="text-[9px] text-slate-400 uppercase font-black tracking-wider mt-1 block">
                              AI Fit Match Score
                            </span>
                            
                            {/* Score Breakdown (Small view) */}
                            <div className="mt-3 space-y-1 text-[10px] text-slate-500">
                              <div className="flex justify-between sm:justify-end gap-2">
                                <span className="font-extrabold">{prod.matchAnalysis?.problemMatchScore || 80}%</span>
                              </div>
                              <div className="flex justify-between sm:justify-end gap-2">
                                <span>Feature Match:</span> 
                                <span className="font-extrabold">{prod.matchAnalysis?.featureMatchScore || 75}%</span>
                              </div>
                              <div className="flex justify-between sm:justify-end gap-2">
                                <span>Budget Match:</span> 
                                <span className="font-extrabold">{prod.matchAnalysis?.budgetMatchScore || 80}%</span>
                              </div>
                            </div>
                          </div>

                          <div className="w-full space-y-2">
                            {/* Price banner */}
                            <div className="text-left sm:text-right text-xs text-slate-500">
                              Pricing: <strong className="text-slate-800">₹{prod.pricing?.price}</strong> / {prod.pricing?.billingPeriod}
                            </div>
                            
                            {/* Connect Button */}
                            <button
                              disabled={isConnected || leadConnecting === prod.id}
                              onClick={() => {
                                // Track detail view clicks in analytics
                                api.trackView(prod.id);
                                handleConnectLead(prod.id, prod.name, matchScore);
                              }}
                              className={`w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm ${
                                isConnected
                                  ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                                  : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-100"
                              }`}
                            >
                              {leadConnecting === prod.id ? (
                                <>
                                  <Loader2 size={12} className="animate-spin" /> Connecting...
                                </>
                              ) : isConnected ? (
                                <>Connected</>
                              ) : (
                                <>Connect with Business</>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Tab 2: AI Growth Strategy */}
            {activeTab === "strategy" && results.growthAdvice && (
              <div className="grid sm:grid-cols-2 gap-4">
                {[
                  { title: "Marketing Suggestions", list: results.growthAdvice.marketingSuggestions },
                  { title: "Workflow Automation Ideas", list: results.growthAdvice.automationIdeas },
                  { title: "Revenue Improvement Ideas", list: results.growthAdvice.revenueImprovement },
                  { title: "Customer Growth Strategies", list: results.growthAdvice.customerGrowthStrategies }
                ].map((sec, idx) => (
                  <div key={idx} className="glass-panel p-5 border border-slate-200/50 rounded-2xl shadow-sm space-y-3">
                    <h4 className="text-xs font-black text-indigo-700 uppercase tracking-wider flex items-center gap-2">
                      <TrendingUp size={14} /> {sec.title}
                    </h4>
                    <ul className="space-y-2">
                      {sec.list?.map((item: string, iIdx: number) => (
                        <li key={iIdx} className="flex gap-2 text-xs text-slate-600 leading-relaxed font-semibold">
                          <CheckCircle size={14} className="text-indigo-500 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {/* Tab 3: AI Competitor Matrix */}
            {activeTab === "competitors" && results.competitorComparison && (
              <div className="flex flex-col gap-6">
                {/* Winner recommendation banner */}
                <div className="glass-panel p-5 border-l-4 border-l-indigo-600 rounded-2xl bg-indigo-50/30 flex flex-col gap-1.5">
                  <span className="text-[9px] font-black text-indigo-600 uppercase tracking-wider">AI Best Choice recommendation</span>
                  <h4 className="text-sm font-extrabold text-slate-800">
                    Winner: {results.competitorComparison.bestChoice}
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed mt-1">
                    {results.competitorComparison.recommendationReason}
                  </p>
                </div>

                {/* Matrix Comparison Table */}
                <div className="glass-panel border border-slate-200/60 rounded-2xl overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-100/50 border-b border-slate-200/60 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          <th className="px-4 py-3.5">Product Name</th>
                          <th className="px-4 py-3.5">Key Strengths</th>
                          <th className="px-4 py-3.5">Key Weaknesses</th>
                          <th className="px-4 py-3.5">Pricing Difference</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {results.competitorComparison.comparison?.map((comp: any, cIdx: number) => (
                          <tr key={cIdx} className="hover:bg-slate-50/50 font-semibold">
                            <td className="px-4 py-4 font-bold text-slate-900">{comp.name}</td>
                            <td className="px-4 py-4 text-slate-600 space-y-1 max-w-[200px]">
                              {comp.strengths?.map((str: string, sIdx: number) => (
                                <div key={sIdx} className="flex gap-1.5 items-center">
                                  <span className="w-1 h-1 rounded-full bg-indigo-500 shrink-0" />
                                  <span>{str}</span>
                                </div>
                              ))}
                            </td>
                            <td className="px-4 py-4 text-slate-600 space-y-1 max-w-[200px]">
                              {comp.weaknesses?.map((weak: string, wIdx: number) => (
                                <div key={wIdx} className="flex gap-1.5 items-center">
                                  <span className="w-1 h-1 rounded-full bg-slate-300 shrink-0" />
                                  <span>{weak}</span>
                                </div>
                              ))}
                            </td>
                            <td className="px-4 py-4 text-slate-700 font-bold">{comp.pricingDifference}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </main>
    </div>
  );
}

export default function CustomerDashboard() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 size={36} className="text-indigo-600 animate-spin" />
      </div>
    }>
      <CustomerDashboardContent />
    </Suspense>
  );
}
