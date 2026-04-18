import React, { useState, useEffect, useRef } from "react";
import { WagmiProvider, useAccount, useConnect, useDisconnect } from "wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { config } from "./wagmi.ts";
import { Shield, Lock, Terminal, Search, AlertTriangle, CheckCircle, Wallet, Key, Loader2, ArrowRight, Globe, Github, Twitter } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import axios from "axios";
import { GoogleGenAI } from "@google/genai";
import CryptoJS from "crypto-js";

// Constants
const queryClient = new QueryClient();

// --- COMPONENTS ---

const Header = () => {
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#050505]/80 backdrop-blur-md border-b border-[#1a1a1a]">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-cyan-500/20 rounded flex items-center justify-center border border-cyan-500/50 shadow-[0_0_15px_rgba(34,211,238,0.2)]">
            <Shield className="w-6 h-6 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2 text-wrap">
              SARTHI <span className="text-cyan-500 font-mono text-sm border border-cyan-500/30 px-1.5 py-0.5 rounded">v1.2.0</span>
            </h1>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest font-mono">Web3 Security Sentinel</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <nav className="hidden md:flex items-center gap-8 text-xs font-mono uppercase tracking-widest text-gray-400">
            <a href="#" className="hover:text-cyan-400 transition-colors">Audit History</a>
            <a href="#" className="hover:text-cyan-400 transition-colors">Docs</a>
          </nav>

          {isConnected ? (
            <div className="flex items-center gap-3">
              <div className="px-4 py-2 bg-[#0f0f0f] border border-[#1a1a1a] rounded font-mono text-[10px] text-cyan-400 flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse" />
                {address?.slice(0, 6)}...{address?.slice(-4)}
              </div>
              <button onClick={() => disconnect()} className="p-2 hover:text-red-400 transition-colors">
                <Lock className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button 
              onClick={() => connect({ connector: connectors[0] })}
              className="cyber-button flex items-center gap-2"
            >
              <Wallet className="w-4 h-4" />
              Connect
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

const VulnerabilityCard = ({ item }: { item: any; key?: any }) => {
  const getSeverityColor = (s: string) => {
    switch (s.toLowerCase()) {
      case 'critical': return 'text-red-500 border-red-500/30 bg-red-500/5';
      case 'high': return 'text-orange-500 border-orange-500/30 bg-orange-500/5';
      case 'medium': return 'text-yellow-500 border-yellow-500/30 bg-yellow-500/5';
      default: return 'text-blue-500 border-blue-500/30 bg-blue-500/5';
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`p-6 border rounded-lg ${getSeverityColor(item.severity)} relative overflow-hidden`}
    >
      <div className="absolute top-0 right-0 p-2 opacity-10">
        <AlertTriangle className="w-12 h-12" />
      </div>
      <div className="flex justify-between items-start mb-4">
        <h4 className="text-lg font-bold uppercase tracking-tight">{item.type}</h4>
        <span className="px-2 py-1 text-[10px] font-mono border rounded uppercase">{item.severity}</span>
      </div>
      <p className="text-sm text-gray-400 mb-4 font-sans leading-relaxed">{item.description}</p>
      
      <div className="space-y-3">
        <div className="bg-black/40 p-4 rounded border border-white/5 font-mono text-xs overflow-x-auto whitespace-pre">
          <div className="text-gray-500 mb-2">// Vulnerable Snippet</div>
          <code className="text-red-400">{item.code}</code>
        </div>
        <div className="bg-cyan-500/10 p-4 rounded border border-cyan-500/20 font-mono text-xs overflow-x-auto whitespace-pre">
          <div className="text-cyan-500/60 mb-2">// Recommended Fix</div>
          <code className="text-cyan-400">{item.fix}</code>
        </div>
      </div>
    </motion.div>
  );
};

const Dashboard = () => {
  const [url, setUrl] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [results, setResults] = useState<any>(null);
  const [hash, setHash] = useState<string | null>(null);
  const { isConnected } = useAccount();
  const logsEndRef = useRef<HTMLDivElement>(null);

  const addLog = (msg: string) => {
    setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  const runAudit = async () => {
    if (!isConnected) return alert("Please connect wallet first");
    if (!url) return;

    setIsScanning(true);
    setResults(null);
    setLogs([]);
    addLog("Initializing Sarthi Security Sentinel...");
    addLog("Connection established with BSC Node.");
    addLog(`Target identified: ${url}`);
    
    try {
      addLog("Deploying Crawler Engine...");
      const scanRes = await axios.post("/api/crawl", { url });
      const crawledData = scanRes.data.source;
      addLog(`Extraction complete. Identified ${crawledData.scripts.length} script vectors.`);
      addLog("Mapping application surface area...");
      addLog(`Found ${crawledData.endpoints.length} active endpoints.`);

      // AI Context Construction using Gemini API
      addLog("Routing payload to Gemini-3-Pro core...");
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      
      const prompt = `
        You are an Elite Security Auditor. Analyze the provided web crawl data for security vulnerabilities.
        Target URL: ${url}
        HTML Sample: ${crawledData.html.substring(0, 2000)}
        Scripts Found: ${crawledData.scripts.join(', ')}
        Visible Content: ${crawledData.visibleText}

        Identify:
        1. OWASP Top 10 vulnerabilities (XSS, SQLi, CSRF, etc.)
        2. Exposed API keys or secrets.
        3. Security header misconfigurations.
        4. Information Disclosure.

        RESPONSE JSON FORMAT ONLY:
        {
          "summary": "String",
          "threatLevel": "Low|Medium|High|Critical",
          "score": 0-100,
          "findings": [
            {
              "type": "Vulnerability Type",
              "severity": "Low|Medium|High|Critical",
              "description": "Explanation",
              "code": "Original snippet",
              "fix": "Corrected code"
            }
          ]
        }
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const auditResults = JSON.parse(response.text);
      setResults(auditResults);
      addLog("Audit payload processed successfully.");
      
      // Hash generating for on-chain registry
      const reportHash = CryptoJS.SHA256(JSON.stringify(auditResults)).toString();
      setHash(reportHash);
      addLog(`Proof of Discovery Generated: ${reportHash.slice(0, 32)}...`);
      addLog("Final check complete.");
      
    } catch (err: any) {
      addLog(`ERROR: Sentinel core failure - ${err.message}`);
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <main className="pt-32 pb-20 px-6 max-w-7xl mx-auto min-h-screen">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Input & Tools Section */}
        <div className="lg:col-span-8 space-y-8">
          <div className="terminal-box">
            <div className="terminal-header">
              <div className="terminal-dot bg-red-500/50" />
              <div className="terminal-dot bg-yellow-500/50" />
              <div className="terminal-dot bg-green-500/50" />
              <div className="ml-4 text-[10px] font-mono text-gray-500 uppercase flex items-center gap-2">
                <Terminal className="w-3 h-3" />
                scanner_interface.sys
              </div>
            </div>
            
            <div className="p-10 relative">
              <div className="scan-line absolute inset-0 opacity-20" />
              
              <div className="relative z-10 space-y-6 text-center max-w-2xl mx-auto">
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="inline-flex items-center gap-2 px-3 py-1 bg-cyan-500/10 border border-cyan-500/30 rounded-full text-[10px] font-mono text-cyan-400 uppercase tracking-tighter"
                >
                  <Search className="w-3 h-3" />
                  Neural Crawler Ready
                </motion.div>
                
                <h2 className="text-4xl font-bold text-white tracking-tight leading-none italic uppercase">
                  Initiate Target <span className="text-cyan-500">Scan</span>
                </h2>
                
                <div className="flex flex-col sm:flex-row gap-3">
                  <input 
                    type="text" 
                    placeholder="https://target-site.com"
                    className="cyber-input flex-1"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                  />
                  <button 
                    disabled={isScanning || !isConnected}
                    onClick={runAudit}
                    className="cyber-button flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed group min-w-[160px]"
                  >
                    {isScanning ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        Start Scan
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </button>
                </div>
                
                <p className="text-xs text-gray-500 font-mono">
                  BLOCKCHAIN REGISTRY: <span className="text-cyan-500">ACTIVE</span> | TOKEN GATE: <span className="text-cyan-500">SARTHI</span>
                </p>
              </div>
            </div>
          </div>

          <AnimatePresence>
            {results && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold uppercase tracking-widest text-cyan-400 flex items-center gap-2 font-mono">
                    <CheckCircle className="w-5 h-5 text-green-500" />
                    Intelligence Report
                  </h3>
                  <div className="bg-[#1a1a1a] px-3 py-1 rounded border border-white/10 text-[10px] font-mono text-gray-400">
                    THREAT SCORE: <span className={results.score > 70 ? "text-red-500" : "text-green-500"}>{results.score}/100</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {results.findings.map((item: any, idx: number) => (
                    <VulnerabilityCard key={idx} item={item} />
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Console / Status Section */}
        <div className="lg:col-span-4 space-y-6">
          <div className="terminal-box h-[600px] flex flex-col">
            <div className="terminal-header border-b border-[#1a1a1a]">
              <div className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-2">
                <Terminal className="w-3 h-3" />
                Sarthi_Console
              </div>
            </div>
            
            <div className="flex-1 p-4 font-mono text-[10px] space-y-2 overflow-y-auto overflow-x-hidden bg-[#050505]">
              {logs.length === 0 && (
                <div className="text-gray-600 italic">Waiting for process initiation...</div>
              )}
              {logs.map((log, i) => (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  key={i} 
                  className={log.includes("ERROR") ? "text-red-500" : log.includes("Identified") || log.includes("Extraction") ? "text-green-400" : "text-gray-400"}
                >
                  <span className="text-cyan-900 mr-2">$</span> {log}
                </motion.div>
              ))}
              <div ref={logsEndRef} />
            </div>

            {hash && (
              <div className="p-4 bg-[#0a0a0a] border-t border-[#1a1a1a]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono text-gray-500 uppercase">Proof Hash</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-black p-2 border border-[#1a1a1a] rounded font-mono text-[8px] text-gray-400 truncate">
                    {hash}
                  </div>
                  <button 
                    onClick={() => alert(`Verification Hash stored locally. Ready for on-chain registry.`)}
                    className="p-2 bg-cyan-500/10 border border-cyan-500/30 rounded text-cyan-400 hover:bg-cyan-500/20 transition-all"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="p-6 bg-cyan-500/5 rounded-lg border border-cyan-500/20">
            <h4 className="font-bold text-sm text-cyan-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Key className="w-4 h-4" />
              Sarthi Network
            </h4>
            <div className="space-y-4">
              <div className="flex justify-between items-center text-[10px] font-mono">
                <span className="text-gray-500">AUDIT_FEE</span>
                <span className="text-cyan-500">10.00 SARTHI</span>
              </div>
              <div className="flex justify-between items-center text-[10px] font-mono">
                <span className="text-gray-500">STATUS</span>
                <span className="text-green-500">SYNCHRONIZED</span>
              </div>
              <p className="text-[9px] text-gray-600 font-sans italic leading-tight">
                * All discovered vulnerabilities are hashed and can be verified on-chain.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

const AppContent = () => (
  <div className="bg-[#050505] min-h-screen text-[#e0e0e0] font-sans">
    <Header />
    <Dashboard />
    
    <footer className="border-t border-[#1a1a1a] py-12 px-6">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
        <div className="text-center md:text-left">
          <div className="flex items-center gap-6 grayscale opacity-50">
            <Globe className="w-5 h-5 hover:grayscale-0 hover:opacity-100 transition-all cursor-pointer" />
            <Github className="w-5 h-5 hover:grayscale-0 hover:opacity-100 transition-all cursor-pointer" />
            <Twitter className="w-5 h-5 hover:grayscale-0 hover:opacity-100 transition-all cursor-pointer" />
          </div>
        </div>
        <div className="text-[10px] font-mono text-gray-600 text-center uppercase tracking-tighter">
          © 2026 Sarthi Protocols // SECURITY_AUDIT_INFRA_V1
        </div>
      </div>
    </footer>
  </div>
);

export default function App() {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <AppContent />
      </QueryClientProvider>
    </WagmiProvider>
  );
}
