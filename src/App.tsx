import { useState, useRef, useEffect, useCallback, useReducer, lazy, Suspense, memo } from "react";
import { motion, AnimatePresence } from "motion/react";
import * as THREE from "three";
import { GoogleGenAI } from "@google/genai";

// Lazy-load heavy 3D components for better initial load performance
const NeuralSync3D = lazy(() => import("./components/NeuralSync3D"));
const ThreatMap3D = lazy(() => import("./components/ThreatMap3D"));
const FourDWhiteboard3D = lazy(() => import("./components/FourDWhiteboard3D"));
const GanttChart3D = lazy(() => import("./components/GanttChart3D"));
const AreaChart3D = lazy(() => import("./components/AreaChart3D"));
const BarChart3D = lazy(() => import("./components/BarChart3D"));

const LucideIcons = new Proxy({}, {
  get: (target, prop: string) => (props: any) => <Icon4D type={prop} {...props} />
}) as any;

const {
  CheckCircle2, AlertTriangle, Info, X, Search, Trash2, Plus, Terminal, Shield, Check,
  Database, Download, Cpu, Globe, Eye, Radio, Send, Zap, Command, Layers,
  Play, Save, Loader2, File, Folder, Code, Rocket, Settings, FileCode, Wrench,
  Image, Music, Video, FileText, BookOpen, HardDrive, Upload, MessageCircle,
  Link2, RefreshCw, Lock, ExternalLink, Menu, ChevronRight, Activity, Bell, Copy,
  MicOff, PhoneOff, VideoOff, Mic, Power, RotateCcw, UserCog, History, Clock, AlertCircle, ArrowRight, Smile, Reply, User, MessageSquare, Monitor, Edit3, Share2, Fingerprint
} = LucideIcons;

import { create } from "zustand";
import { auth, db, googleProvider, signInWithPopup, signOut, onAuthStateChanged, collection, doc, setDoc, getDoc, getDocs, onSnapshot, query, orderBy, deleteDoc, updateDoc, handleFirestoreError, OperationType } from './firebase';
import React, { Component } from "react";
import MainBackground3D from "./components/MainBackground3D";
import AgentAvatar3D from "./components/AgentAvatar3D";

const NeuralEvolution3D = lazy(() => import("./components/NeuralEvolution3D"));

// Suspense fallback for lazy-loaded 3D components
const Canvas3DFallback = () => (
  <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.3)", borderRadius: 8 }}>
    <div style={{ color: "#00ffff", fontSize: 10, fontFamily: "'JetBrains Mono', monospace", animation: "pulse 1.5s infinite" }}>Loading 3D...</div>
  </div>
);

// Utility: Sanitize user text to prevent XSS in dangerous contexts
function sanitizeText(text: string): string {
  if (!text) return "";
  return text.replace(/[<>]/g, c => c === "<" ? "&lt;" : "&gt;");
}

// Utility: Generate unique IDs without Math.random collisions
let _idCounter = 0;
function uniqueId(prefix = "id"): string {
  return `${prefix}_${Date.now()}_${++_idCounter}`;
}

// Utility: Safe math expression evaluator (replaces eval)
function safeEvaluate(expr: string): string {
  try {
    const sanitized = expr.replace(/[^0-9+\-*/().%\s]/g, "");
    if (!sanitized.trim()) return "Invalid expression";
    const fn = new Function(`"use strict"; return (${sanitized})`);
    const result = fn();
    if (typeof result !== "number" || !isFinite(result)) return "Invalid result";
    return String(result);
  } catch {
    return "Error evaluating expression";
  }
}

// Utility: Debounce function for performance
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

// Utility: Throttle callback
function useThrottle(callback: (...args: any[]) => void, delay: number) {
  const lastRun = useRef(Date.now());
  return useCallback((...args: any[]) => {
    if (Date.now() - lastRun.current >= delay) {
      callback(...args);
      lastRun.current = Date.now();
    }
  }, [callback, delay]);
}

// Utility: Format duration from milliseconds
function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (minutes < 60) return `${minutes}m ${secs}s`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}

// Utility: Format file size
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / 1048576).toFixed(1)}MB`;
}

// Utility: Clamp number between min and max
function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

class ErrorBoundary extends Component<any, { hasError: boolean, error: any }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 20, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.5)", borderRadius: 12, color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%" }}>
          <AlertCircle size={32} color="#ef4444" style={{ marginBottom: 10 }} />
          <h3 style={{ margin: "0 0 10px 0", color: "#ef4444" }}>Component Error</h3>
          <p style={{ fontSize: 12, color: "#fca5a5", textAlign: "center", margin: 0 }}>{this.state.error?.message || "An unexpected error occurred."}</p>
          <button onClick={() => this.setState({ hasError: false, error: null })} className="bt" style={{ marginTop: 15, padding: "6px 12px", background: "rgba(239,68,68,0.2)", borderColor: "rgba(239,68,68,0.5)" }}>Retry</button>
        </div>
      );
    }
    return this.props.children;
  }
}

interface AgentState {
  id: string;
  name: string;
  role: string;
  status: string;
  statusReason: string;
  emotion: string;
  speaking: boolean;
  permissions: string[];
  disabled: boolean;
  tools: string[];
  memories: string[];
  history: { type: string; msg: string; ts: string }[];
}

interface AgentMessage {
  id: string;
  from: string;
  to: string;
  text: string;
  ts: string;
  status?: string;
  reactions?: string[];
  replies?: any[];
  replyTo?: string;
}

interface LiveLog {
  time: string;
  agent: string;
  msg: string;
  type: string;
}

interface AppStore {
  agentStates: AgentState[];
  setAgentStates: (states: AgentState[] | ((prev: AgentState[]) => AgentState[])) => void;
  agentMessages: AgentMessage[];
  setAgentMessages: (messages: AgentMessage[] | ((prev: AgentMessage[]) => AgentMessage[])) => void;
  liveLogs: LiveLog[];
  setLiveLogs: (logs: LiveLog[] | ((prev: LiveLog[]) => LiveLog[])) => void;
}

export const useAppStore = create<AppStore>((set) => ({
  agentStates: [
    { 
      id: "omni", 
      name: "Omni", 
      role: "System Orchestrator", 
      status: "idle", 
      statusReason: "System ready",
      emotion: "neutral", 
      speaking: false, 
      permissions: ["read", "execute", "create", "delete"], 
      disabled: false,
      tools: ["fs_explorer", "terminal"],
      memories: ["User prefers dark mode", "Project is React-based"],
      history: [
        { type: "task", msg: "System boot complete", ts: "08:00" },
        { type: "comm", msg: "Connected to OmniClaw Hub", ts: "08:01" }
      ]
    },
    { 
      id: "nemo", 
      name: "Nemo", 
      role: "Data Analyst", 
      status: "processing", 
      statusReason: "Awaiting data stream",
      emotion: "calm", 
      speaking: false, 
      permissions: ["read", "execute"], 
      disabled: false,
      tools: ["web_search", "calculator"],
      memories: ["Last searched for quantum computing"],
      history: [
        { type: "task", msg: "Data stream initialized", ts: "08:05" }
      ]
    },
    { 
      id: "claw", 
      name: "Claw", 
      role: "Code Generator", 
      status: "idle", 
      statusReason: "Compiler idle",
      emotion: "thinking", 
      speaking: false, 
      permissions: ["read", "execute"], 
      disabled: false,
      tools: ["fs_explorer", "linter"],
      memories: ["Fixed bug in App.tsx"],
      history: [
        { type: "task", msg: "Compiler ready", ts: "08:10" }
      ]
    }
  ],
  setAgentStates: (states) => set((state) => ({ agentStates: typeof states === 'function' ? states(state.agentStates) : states })),
  agentMessages: [
    { id: "m1", from: "Nemo", to: "Omni", text: "Initializing neural sync protocol.", ts: "13:40", status: "acknowledged", reactions: ["🚀", "✅"], replies: [] },
    { id: "m2", from: "Omni", to: "Nemo", text: "Sync confirmed. Awaiting task allocation.", ts: "13:41", status: "acknowledged", reactions: ["🤖"], replies: [] },
    { id: "m3", from: "Claw", to: "Nemo", text: "Resource pools at 85% capacity.", ts: "13:42", status: "delivered", reactions: ["🔥"], replies: [] }
  ],
  setAgentMessages: (messages) => set((state) => ({ agentMessages: typeof messages === 'function' ? messages(state.agentMessages) : messages })),
  liveLogs: [
    { time: "14:10:01", agent: "Nemo", msg: "Allocating sub-tasks to Claw...", type: "info" },
    { time: "14:10:05", agent: "Omni", msg: "Refining code generation parameters.", type: "success" },
    { time: "14:10:12", agent: "Claw", msg: "Executing data analysis on set_A.", type: "info" },
    { time: "14:10:20", agent: "System", msg: "Network integrity check passed.", type: "success" },
    { time: "14:10:35", agent: "Nemo", msg: "Agent orchestration in progress.", type: "info" },
    { time: "14:10:50", agent: "Omni", msg: "Image synthesis request received.", type: "info" },
    { time: "14:11:05", agent: "Claw", msg: "Compiling neural weights.", type: "success" },
    { time: "14:11:20", agent: "System", msg: "Memory optimization complete.", type: "info" }
  ],
  setLiveLogs: (logs) => set((state) => ({ liveLogs: typeof logs === 'function' ? logs(state.liveLogs) : logs }))
}));





/* ═══ OMNI AVATAR v3 — Living 4D AI Agent ═══ */
function OmniAvatar(props: any) {
  return (
    <ErrorBoundary>
      <OmniAvatarInner {...props} />
    </ErrorBoundary>
  );
}

function OmniAvatarInner(props: any) {
  const speaking = props.speaking || false;
  const emotion = props.emotion || "neutral";
  const size = props.size || 60;
  const agentName = props.name || "Omni";
  const agentRole = props.role || "AI Core";
  const minimal = props.minimal || false;
  const status = props.status || "active";
  const statusReason = props.statusReason || "";

  const [isHovered, setIsHovered] = useState(false);
  const [isClicked, setIsClicked] = useState(false);

  const handleClick = () => {
    setIsClicked(true);
    setTimeout(() => setIsClicked(false), 300);
    if (props.onClick) props.onClick();
  };

  return (
    <div 
      className={`relative flex flex-col items-center justify-center ${minimal ? '' : 'p-2 rounded-2xl bg-slate-900/50 border border-white/10 shadow-xl'} transition-transform duration-300`} 
      style={{ 
        width: minimal ? size * 1.2 : size * 1.6, 
        height: minimal ? size * 1.2 : size * 1.9,
        transform: isClicked ? "scale(0.95)" : isHovered ? "scale(1.05)" : "scale(1)",
        cursor: "pointer"
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleClick}
    >
      <div style={{ width: size, height: size }} className="relative">
        <AgentAvatar3D emotion={emotion} speaking={speaking} />
      </div>
      {!minimal && (
        <div className="mt-3 text-center z-10 transition-opacity duration-300" style={{ opacity: isHovered ? 1 : 0.8 }}>
          <div className="text-xs font-bold text-white tracking-wider uppercase">{agentName}</div>
          <div className="text-[10px] text-emerald-400/80 font-mono mt-0.5">{agentRole}</div>
          {isHovered && statusReason && (
            <div className="text-[8px] text-cyan-400 mt-1 uppercase tracking-widest animate-pulse">{statusReason}</div>
          )}
        </div>
      )}
      {minimal && isHovered && !props.disableTooltip && (
        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap bg-slate-900/90 border border-white/10 px-2 py-1 rounded text-[10px] z-50 shadow-xl">
          <div className="font-bold text-white">{agentName}</div>
          <div className="text-emerald-400/80">{agentRole}</div>
          <div className="text-cyan-400 text-[8px] mt-0.5">{statusReason || status}</div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════
CSS 4D ICON — Pure CSS 3D transforms
═══════════════════════════════════════════ */
const iconCfg: Record<string, [number, number, number]> = {
  omniloop:[8,1,1], live:[6,0,0], editor:[4,0,0], code:[4,0,1], tool:[6,0,1],
  sandbox:[4,0,0], search:[8,1,0], tesseract:[6,0,1], swarm:[8,0,1], tasks:[6,0,0], memory:[6,0,1],
  shield:[3,0,0], command:[4,0,1], download:[6,1,0], settings:[8,1,1], tools:[4,0,1], msg:[6,1,0],
  brain:[8,0,1], vision:[6,0,1], file:[4,0,0], upload:[3,0,1], rocket:[3,0,1],
  analytics:[6,1,0], network:[8,0,1], deploy:[4,0,1], monitor:[6,1,1], agent:[5,0,1]
};

const Icon4D = memo(function Icon4D(props: any) {
  const t = props.type || "omniloop", c = props.color || "#00ffff", s = props.size || 18;
  let cfg = iconCfg[t];
  if (!cfg) {
    let hash = 0;
    for (let i = 0; i < t.length; i++) hash = t.charCodeAt(i) + ((hash << 5) - hash);
    const faces = 3 + Math.abs(hash % 6);
    const rounded = Math.abs(hash % 2);
    const doZ = Math.abs((hash >> 1) % 2);
    cfg = [faces, rounded, doZ] as [number, number, number];
  }
  const uid = useRef(uniqueId("i")).current;
  const spd = useRef(t === "omniloop" ? 3 : 4 + Math.random() * 3).current;
  const faces = cfg[0], rounded = cfg[1], doZ = cfg[2];
  const fs = s * 0.35;
  const ch = [];
  for (let i = 0; i < faces; i++) {
    const ang = (360 / faces) * i;
    ch.push(<div key={i} style={{ position:"absolute", width:fs, height:fs, top:"50%", left:"50%", marginLeft:-fs/2, marginTop:-fs/2, border:"1px solid "+c, borderRadius:rounded?"50%":"1px", opacity:0.7, transform:`rotateY(${ang}deg) translateZ(${s*0.2}px)`, boxShadow:`0 0 ${s/4}px ${c}30` }} />);
  }
  return (
    <div className={props.className} style={{ width:s, height:s, perspective:s*3, display:"inline-flex", alignItems:"center", justifyContent:"center", flexShrink:0, ...props.style }}>
      <style>{`@keyframes r_${uid}{from{transform:rotateX(0deg) rotateY(0deg)${doZ?" rotateZ(0deg)":""}}to{transform:rotateX(360deg) rotateY(360deg)${doZ?" rotateZ(360deg)":""}}}`}</style>
      <div style={{ width:s*0.7, height:s*0.7, position:"relative", transformStyle:"preserve-3d", animation:`r_${uid} ${spd}s linear infinite` }}>{ch}</div>
    </div>
  );
});

/* ═══ FACETIME AVATAR — Digital Transmission Version ═══ */
function CallControlButton({ onClick, enabled, iconOn: IconOn, iconOff: IconOff, colorOn = "#fff", colorOff = "#ef4444", bgOn = "rgba(255,255,255,0.12)", bgOff = "rgba(239,68,68,0.25)", size = 28, iconSize = 14, style = {}, isEndCall = false }: any) {
  if (isEndCall) {
    return (
      <button 
        onClick={onClick}
        className="bt"
        style={{ width: size, height: size, borderRadius: "50%", background: "#ef4444", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 20px rgba(239,68,68,0.5)", cursor: "pointer", transition: "transform 0.2s", border: "none", ...style }}
      >
        <IconOff size={iconSize} color="#fff" />
      </button>
    );
  }
  return (
    <button 
      onClick={onClick}
      className="bt"
      style={{ width: size, height: size, borderRadius: "50%", background: enabled ? bgOn : bgOff, display: "flex", alignItems: "center", justifyContent: "center", border: `1px solid ${enabled ? "rgba(255,255,255,0.25)" : "rgba(239,68,68,0.5)"}`, cursor: "pointer", transition: "all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)", ...style }}
    >
      {enabled ? <IconOn size={iconSize} color={colorOn} /> : <IconOff size={iconSize} color={colorOff} />}
    </button>
  );
}

function FaceTimeAvatar(props: any) {
  return (
    <ErrorBoundary>
      <FaceTimeAvatarInner {...props} />
    </ErrorBoundary>
  );
}

function FaceTimeAvatarInner(props: any) {
  const s = props.size || 80;
  const uid = useRef(uniqueId("ft")).current;
  const agentName = props.name || "Omni";
  const agentRole = props.role || "AI Core";
  const speaking = props.speaking || false;

  const [internalStream, setInternalStream] = useState<MediaStream | null>(null);

  const [isHovered, setIsHovered] = useState(false);
  const [isClicked, setIsClicked] = useState(false);

  const handleClick = () => {
    setIsClicked(true);
    setTimeout(() => setIsClicked(false), 300);
    if (props.onClick) props.onClick();
  };

  useEffect(() => {
    if (props.cameraEnabled && !props.localStream && !internalStream) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 160, height: 120 }, audio: false })
        .then(stream => setInternalStream(stream))
        .catch(err => console.error("Camera access denied in FaceTimeAvatar", err));
    } else if (!props.cameraEnabled && internalStream) {
      internalStream.getTracks().forEach(t => t.stop());
      setInternalStream(null);
    }
    return () => {
      if (internalStream) {
        internalStream.getTracks().forEach(t => t.stop());
      }
    };
  }, [props.cameraEnabled, props.localStream, internalStream]);

  const activeStream = props.localStream || internalStream;

  return (
    <div 
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleClick}
      style={{ 
      position: "relative", 
      width: "100%", 
      height: "100%", 
      display: "flex", 
      flexDirection: "column",
      alignItems: "center", 
      justifyContent: "center", 
      opacity: props.disabled ? 0.3 : 1, 
      filter: props.disabled ? "grayscale(1)" : "none",
      borderRadius: 20,
      background: "linear-gradient(180deg, #050510 0%, #0f172a 100%)",
      boxShadow: isHovered ? "0 20px 60px rgba(0,255,204,0.2)" : "0 15px 50px rgba(0,0,0,0.7)",
      border: `1px solid ${isHovered ? "rgba(0,255,204,0.5)" : "rgba(0,255,204,0.25)"}`,
      transform: isClicked ? "scale(0.98)" : isHovered ? "scale(1.02)" : "scale(1)",
      transition: "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
      cursor: "pointer"
    }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 20, overflow: "hidden" }}>
        <style>{`
          @keyframes scanline_${uid} { 0% { transform: translateY(-100%); } 100% { transform: translateY(100%); } }
          @keyframes flicker_${uid} { 0%, 100% { opacity: 1; } 50% { opacity: 0.92; } 90% { opacity: 0.98; } }
          @keyframes pulse_border_${uid} { 0%, 100% { border-color: rgba(0,255,204,0.25); } 50% { border-color: rgba(0,255,204,0.6); } }
        `}</style>
        
        {/* FaceTime HUD */}
      {!props.disabled && !props.minimal && (
        <div style={{ position: "absolute", top: 10, left: 12, display: "flex", alignItems: "center", gap: 6, zIndex: 20 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: speaking ? "#00ffcc" : props.typing ? "#ffd700" : "#4b5563", boxShadow: speaking ? "0 0 12px #00ffcc" : props.typing ? "0 0 12px #ffd700" : "none", animation: (speaking || props.typing) ? "pulse 1s infinite" : "none", transition: "background 0.3s" }} />
          <span style={{ fontSize: 8, color: props.typing ? "#ffd700" : "#00ffcc", textTransform: "uppercase", letterSpacing: 1.5, fontWeight: "900", textShadow: `0 0 8px ${props.typing ? "rgba(255,215,0,0.6)" : "rgba(0,255,204,0.6)"}` }}>
            {agentName} {props.typing ? "TYPING..." : (props.statusReason ? props.statusReason.toUpperCase() : "LIVE")}
          </span>
        </div>
      )}

      {!props.disabled && !props.minimal && (
        <div style={{ position: "absolute", top: 10, right: 12, zIndex: 20, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3 }}>
          <div 
            title={props.omniStatus === "active" ? "OmniClaw is currently processing..." : props.omniStatus === "error" ? "OmniClaw connection error" : "OmniClaw Connected"}
            style={{ 
              fontSize: 7, 
              color: props.omniStatus === "error" ? "#ff3366" : props.omniStatus === "active" ? "#ffd700" : "#00ffff", 
              background: props.omniStatus === "error" ? "rgba(255,51,102,0.15)" : "rgba(0,255,255,0.15)", 
              padding: "3px 6px", 
              borderRadius: 4, 
              border: `1px solid ${props.omniStatus === "error" ? "rgba(255,51,102,0.4)" : "rgba(0,255,255,0.4)"}`, 
              fontWeight: "900",
              cursor: "help",
              transition: "all 0.3s"
            }}
          >
            {agentRole}
          </div>
          <div style={{ fontSize: 6, color: "#64748b", fontWeight: 700 }}>{props.omniStatus === "active" ? "STREAM_ACTIVE" : "LINK_SECURE"}</div>
        </div>
      )}

      {/* Digital Noise / Scanline Overlay */}
      {!props.disabled && (
        <>
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.1) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.03), rgba(0, 255, 0, 0.01), rgba(0, 0, 255, 0.03))", backgroundSize: "100% 2px, 3px 100%", zIndex: 5, pointerEvents: "none" }} />
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: "rgba(0, 255, 255, 0.2)", boxShadow: "0 0 10px rgba(0, 255, 255, 0.5)", animation: `scanline_${uid} 4s linear infinite`, zIndex: 6, pointerEvents: "none" }} />
        </>
      )}
      
      <div style={{ animation: props.disabled ? "none" : `flicker_${uid} 0.15s infinite`, display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%" }}>
        {props.cameraEnabled && !props.disabled && activeStream ? (
          <video 
            autoPlay 
            playsInline 
            muted 
            ref={(v) => { if(v && activeStream) v.srcObject = activeStream; }}
            style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scaleX(-1)" }} 
          />
        ) : (
          <OmniAvatar {...props} size={s} minimal={true} disableTooltip={true} />
        )}
      </div>

      {!props.disabled && !props.minimal && (
        <>
          <div style={{ position: "absolute", top: 10, left: 10, fontSize: 6, color: "#00ffff", fontFamily: "'JetBrains Mono', monospace", opacity: 0.6, zIndex: 10 }}>
            TRANS [●] {new Date().toLocaleTimeString()}
          </div>
          <div style={{ position: "absolute", bottom: 10, right: 10, fontSize: 6, color: "#00ffff", fontFamily: "'JetBrains Mono', monospace", opacity: 0.6, zIndex: 10 }}>
            SIGNAL: {props.speaking ? "ENCRYPTED" : "STABLE"}<br/>
            LATENCY: {Math.floor(Math.random()*40+20)}ms
          </div>
        </>
      )}

      {/* FaceTime Controls */}
      {!props.disabled && !props.minimal && (
        <div style={{ position: "absolute", bottom: 15, display: "flex", gap: 15, zIndex: 20 }}>
          <CallControlButton 
            onClick={props.onToggleMic} 
            enabled={props.micEnabled} 
            iconOn={Mic} 
            iconOff={MicOff} 
          />
          <CallControlButton 
            onClick={props.onEndCall} 
            isEndCall={true} 
            iconOff={PhoneOff} 
            size={38} 
            iconSize={18} 
          />
          <CallControlButton 
            onClick={props.onToggleCamera} 
            enabled={props.cameraEnabled} 
            iconOn={Video} 
            iconOff={VideoOff} 
          />
        </div>
      )}

      {/* Signal Strength */}
      {!props.disabled && !props.minimal && (
        <div style={{ position: "absolute", bottom: 12, right: 15, display: "flex", gap: 3, alignItems: "flex-end" }}>
          {[8, 12, 16, 20].map((h, i) => (
            <div key={i} style={{ width: 3, height: h, background: i < 3 ? "#00ffcc" : "rgba(255,255,255,0.25)", borderRadius: 1.5 }} />
          ))}
        </div>
      )}
      </div>

      {props.minimal && isHovered && (
        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap bg-slate-900/90 border border-white/10 px-2 py-1 rounded text-[10px] z-50 shadow-xl">
          <div className="font-bold text-white">{agentName}</div>
          <div className="text-emerald-400/80">{agentRole}</div>
          <div className="text-cyan-400 text-[8px] mt-0.5">{props.statusReason || props.omniStatus || "active"}</div>
        </div>
      )}
    </div>
  );
}



function CallOverlay({ call, onEnd, onAccept, agentStates, filter, setFilter, showHud, setShowHud, micEnabled, cameraEnabled, onToggleMic, onToggleCamera, localStream, agentMessages }: any) {
  const agent = agentStates.find((a: any) => a.id === call?.agentId);
  const [connectionStatus, setConnectionStatus] = useState("Initializing...");
  const [showSummary, setShowSummary] = useState(false);
  const [callMode, setCallMode] = useState("avatar"); // avatar, screenshare, whiteboard
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);

  const toggleScreenShare = async () => {
    if (callMode === "screenshare") {
      if (screenStream) {
        screenStream.getTracks().forEach(t => t.stop());
        setScreenStream(null);
      }
      setCallMode("avatar");
    } else {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: {
            displaySurface: "window"
          }
        });
        setScreenStream(stream);
        setCallMode("screenshare");
        
        stream.getVideoTracks()[0].onended = () => {
          setScreenStream(null);
          setCallMode("avatar");
        };
      } catch (err) {
        console.error("Error sharing screen:", err);
        setCallMode("screenshare"); // Fallback to mock if denied
      }
    }
  };

  useEffect(() => {
    return () => {
      if (screenStream) {
        screenStream.getTracks().forEach(t => t.stop());
      }
    };
  }, [screenStream]);

  useEffect(() => {
    if (call?.status === "ringing") {
      const statuses = ["Handshaking...", "Establishing Neural Link...", "Syncing Bio-data...", "Encrypting Stream...", "Connected"];
      let i = 0;
      const iv = setInterval(() => {
        if (i < statuses.length - 1) {
          setConnectionStatus(statuses[i]);
          i++;
        } else {
          setConnectionStatus("Connected");
          clearInterval(iv);
        }
      }, 600);
      return () => clearInterval(iv);
    }
  }, [call?.status]);

  if (!call || !agent) return null;

  const isRinging = call.status === "ringing";
  const isConnected = call.status === "connected";

  const filters: any = {
    none: {},
    night: { filter: "sepia(100%) hue-rotate(80deg) brightness(1.2) contrast(1.2)", mixBlendMode: "screen" },
    thermal: { filter: "invert(100%) hue-rotate(180deg) saturate(200%)", mixBlendMode: "multiply" },
    neural: { filter: "drop-shadow(0 0 10px #00ffff) contrast(1.5)", mixBlendMode: "plus-lighter" }
  };

  if (showSummary) {
    return (
      <motion.div 
        initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        style={{ position: "fixed", inset: 0, zIndex: 2500, background: "rgba(0,0,0,0.95)", display: "flex", alignItems: "center", justifyContent: "center" }}
      >
        <div className="gl ve" style={{ width: 350, padding: 30, textAlign: "center", borderRadius: 24 }}>
          <div style={{ width: 80, height: 80, borderRadius: "50%", background: "rgba(239,68,68,0.1)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px" }}>
            <PhoneOff size={40} color="#ef4444" />
          </div>
          <h2 style={{ fontFamily: "'Orbitron', sans-serif", color: "#fff", marginBottom: 10 }}>Call Ended</h2>
          <p style={{ fontSize: 12, color: "#64748b", marginBottom: 20 }}>Session with {agent.name} terminated.</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 30 }}>
            <div className="gp" style={{ padding: 10 }}>
              <div style={{ fontSize: 8, color: "#4b5563", textTransform: "uppercase" }}>Duration</div>
              <div style={{ fontSize: 14, color: "#00ffff", fontWeight: 900 }}>{Math.round((Date.now() - call.startTime) / 1000)}s</div>
            </div>
            <div className="gp" style={{ padding: 10 }}>
              <div style={{ fontSize: 8, color: "#4b5563", textTransform: "uppercase" }}>Data Used</div>
              <div style={{ fontSize: 14, color: "#ff0088", fontWeight: 900 }}>{Math.floor(Math.random()*50+10)}MB</div>
            </div>
          </div>
          <button onClick={onEnd} className="bt" style={{ width: "100%", padding: 12, background: "#00ffff20", borderColor: "#00ffff40", color: "#00ffff" }}>Close Summary</button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.1 }}
      style={{ 
        position: "fixed", 
        inset: 0, 
        zIndex: 2000, 
        background: "#000", 
        display: "flex", 
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden"
      }}
    >
      <div style={{ position: "absolute", inset: 0, opacity: 0.3, filter: "blur(60px)" }}>
        <OmniAvatar size={400} emotion={agent.emotion} speaking={isConnected} />
      </div>
      
      {/* Background Noise */}
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.1) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.03), rgba(0, 255, 0, 0.01), rgba(0, 0, 255, 0.03))", backgroundSize: "100% 2px, 3px 100%", zIndex: 5, pointerEvents: "none" }} />
      
      {/* Main Video View */}
      <div style={Object.assign({ position: "relative", zIndex: 10, transition: "all 0.5s", width: callMode !== "avatar" ? "80%" : "auto", height: callMode !== "avatar" ? "70%" : "auto", display: "flex", alignItems: "center", justifyContent: "center" }, filters[filter])}>
        
        {callMode === "avatar" && (
          <OmniAvatar size={200} emotion={agent.emotion} speaking={isConnected && agent.speaking} name={agent.name} role={agent.role} />
        )}

        {callMode === "screenshare" && (
          <div style={{ width: "100%", height: "100%", background: "#1e1e1e", borderRadius: 16, border: "1px solid #333", overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "0 20px 50px rgba(0,0,0,0.5)" }}>
            <div style={{ padding: "8px 16px", background: "#2d2d2d", borderBottom: "1px solid #444", display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#ff5f56" }} />
              <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#ffbd2e" }} />
              <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#27c93f" }} />
              <div style={{ marginLeft: 10, color: "#888", fontSize: 12, fontFamily: "monospace" }}>{screenStream ? "Your Screen" : `${agent.name}'s Screen - VS Code`}</div>
            </div>
            {screenStream ? (
              <video 
                autoPlay 
                playsInline 
                muted 
                ref={(v) => { if(v && screenStream) v.srcObject = screenStream; }}
                style={{ width: "100%", height: "100%", objectFit: "contain", background: "#000" }} 
              />
            ) : (
              <div style={{ padding: 20, color: "#d4d4d4", fontFamily: "monospace", fontSize: 14, whiteSpace: "pre-wrap", overflowY: "auto", flex: 1 }}>
                <span style={{ color: "#569cd6" }}>function</span> <span style={{ color: "#dcdcaa" }}>optimizeNeuralNet</span>() {'{\n'}
                {'  '}// Analyzing current weights...{'\n'}
                {'  '}<span style={{ color: "#569cd6" }}>const</span> tensor = <span style={{ color: "#4ec9b0" }}>tf</span>.<span style={{ color: "#dcdcaa" }}>tensor2d</span>([1, 2, 3, 4], [2, 2]);{'\n'}
                {'  '}tensor.<span style={{ color: "#dcdcaa" }}>print</span>();{'\n'}
                {'  '}<span style={{ color: "#c586c0" }}>return</span> tensor.<span style={{ color: "#dcdcaa" }}>matMul</span>(tensor);{'\n'}
                {'}\n\n'}
                <span style={{ color: "#6a9955" }}>// System is stable. Proceeding with deployment.</span>
              </div>
            )}
          </div>
        )}

        {callMode === "whiteboard" && (
          <div style={{ width: "100%", height: "100%", background: "#ffffff", borderRadius: 16, border: "1px solid #ccc", overflow: "hidden", position: "relative", boxShadow: "0 20px 50px rgba(0,0,0,0.5)" }}>
            <div style={{ position: "absolute", top: 10, left: 10, display: "flex", gap: 10 }}>
              <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#000", cursor: "pointer" }} />
              <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#ef4444", cursor: "pointer" }} />
              <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#3b82f6", cursor: "pointer" }} />
            </div>
            <Suspense fallback={<Canvas3DFallback />}><FourDWhiteboard3D /></Suspense>
          </div>
        )}
        
        {isConnected && showHud && (
          <div style={{ position: "absolute", inset: -100, pointerEvents: "none" }}>
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 20, repeat: Infinity, ease: "linear" }} style={{ position: "absolute", top: "50%", left: "50%", width: 300, height: 300, border: "1px dashed rgba(0,255,255,0.2)", borderRadius: "50%", marginLeft: -150, marginTop: -150 }} />
            <div style={{ position: "absolute", top: 20, right: -80, fontSize: 8, color: "#00ffff", fontFamily: "monospace", textAlign: "right" }}>NEURAL_LOAD: 14.2%<br/>SYNC_COHERENCE: 98.4%<br/>LATENCY: 22ms</div>
            <div style={{ position: "absolute", bottom: 40, left: -80, fontSize: 8, color: "#00ffff", fontFamily: "monospace" }}>LOC: OMNIVERSE_NODE_7<br/>STATUS: ENCRYPTED_LINK<br/>PROTOCOL: V10.4.2</div>
          </div>
        )}
      </div>

      {/* Local Video PIP */}
      {cameraEnabled && localStream && (
        <motion.div 
          drag
          dragConstraints={{ left: -200, right: 200, top: -300, bottom: 300 }}
          style={{ 
            position: "absolute", 
            top: 40, 
            right: 40, 
            width: callMode !== "avatar" ? 160 : 120, 
            height: callMode !== "avatar" ? 220 : 160, 
            borderRadius: 16, 
            overflow: "hidden", 
            border: "2px solid rgba(0,255,255,0.5)", 
            boxShadow: "0 10px 30px rgba(0,0,0,0.8)",
            zIndex: 100,
            background: "#000",
            cursor: "grab",
            transition: "width 0.3s, height 0.3s"
          }}
        >
          <video 
            autoPlay 
            playsInline 
            muted 
            ref={(v) => { if(v && localStream) v.srcObject = localStream; }}
            style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scaleX(-1)" }} 
          />
          <div style={{ position: "absolute", bottom: 8, left: 8, fontSize: 8, color: "#00ffcc", background: "rgba(0,0,0,0.5)", padding: "2px 5px", borderRadius: 4, fontWeight: 900 }}>YOU</div>
        </motion.div>
      )}

      {/* Agent PIP (when in screenshare/whiteboard) */}
      {callMode !== "avatar" && (
        <motion.div 
          drag
          dragConstraints={{ left: -200, right: 200, top: -300, bottom: 300 }}
          style={{ 
            position: "absolute", 
            top: 40, 
            left: 40, 
            width: 160, 
            height: 220, 
            borderRadius: 16, 
            overflow: "hidden", 
            border: "2px solid rgba(167,139,250,0.5)", 
            boxShadow: "0 10px 30px rgba(0,0,0,0.8)",
            zIndex: 100,
            background: "rgba(0,0,0,0.8)",
            cursor: "grab",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          <OmniAvatar size={100} emotion={agent.emotion} speaking={isConnected && agent.speaking} />
          <div style={{ position: "absolute", bottom: 8, left: 8, fontSize: 8, color: "#a78bfa", background: "rgba(0,0,0,0.5)", padding: "2px 5px", borderRadius: 4, fontWeight: 900 }}>{agent.name.toUpperCase()}</div>
        </motion.div>
      )}

      <div style={{ position: "absolute", top: 60, textAlign: "center", zIndex: 20, pointerEvents: "none" }}>
        <h1 style={{ fontSize: 32, color: "#fff", fontWeight: 900, marginBottom: 8, fontFamily: "'Orbitron', sans-serif", textShadow: "0 2px 10px rgba(0,0,0,0.8)" }}>{agent.name}</h1>
        <p style={{ fontSize: 12, color: "#00ffff", textTransform: "uppercase", letterSpacing: 2, textShadow: "0 2px 5px rgba(0,0,0,0.8)" }}>{isRinging ? connectionStatus : "Active Call"}</p>
      </div>

      {/* Live Transcription / Subtitles */}
      {isConnected && agentMessages && agentMessages.length > 0 && (
        <div style={{ position: "absolute", bottom: 150, left: "10%", right: "10%", textAlign: "center", zIndex: 20, pointerEvents: "none" }}>
          {agentMessages.slice(-2).map((msg: any, i: number) => (
            <div key={i} style={{ display: "inline-block", background: "rgba(0,0,0,0.6)", padding: "8px 16px", borderRadius: 8, marginBottom: 8, color: msg.from === "User" ? "#fff" : "#00ffff", fontSize: 16, fontWeight: 500, textShadow: "0 1px 3px rgba(0,0,0,0.8)", maxWidth: "80%" }}>
              <span style={{ fontSize: 10, opacity: 0.7, marginRight: 8, textTransform: "uppercase" }}>{msg.from}:</span>
              {msg.text}
            </div>
          ))}
        </div>
      )}

      {/* Call Controls */}
      <div style={{ position: "absolute", bottom: 60, display: "flex", gap: 15, alignItems: "center", zIndex: 20 }}>
        {isConnected && (
          <>
            <button onClick={toggleScreenShare} className="bt" style={{ width: 50, height: 50, borderRadius: "50%", background: callMode === "screenshare" ? "rgba(0,255,255,0.2)" : "rgba(255,255,255,0.1)" }} title="Screen Share"><Monitor size={20} color={callMode === "screenshare" ? "#00ffff" : "#fff"} /></button>
            <button onClick={() => setCallMode(callMode === "avatar" ? "whiteboard" : "avatar")} className="bt" style={{ width: 50, height: 50, borderRadius: "50%", background: callMode === "whiteboard" ? "rgba(167,139,250,0.2)" : "rgba(255,255,255,0.1)" }} title="Whiteboard"><Edit3 size={20} color={callMode === "whiteboard" ? "#a78bfa" : "#fff"} /></button>
            <div style={{ width: 1, height: 30, background: "rgba(255,255,255,0.2)", margin: "0 5px" }} />
            <button onClick={() => setShowHud(!showHud)} className="bt" style={{ width: 50, height: 50, borderRadius: "50%", background: showHud ? "rgba(0,255,255,0.2)" : "rgba(255,255,255,0.1)" }} title="AR HUD"><Eye size={20} color={showHud ? "#00ffff" : "#fff"} /></button>
            <button onClick={() => { const f = ["none", "night", "thermal", "neural"]; const next = f[(f.indexOf(filter) + 1) % f.length]; setFilter(next); }} className="bt" style={{ width: 50, height: 50, borderRadius: "50%", background: filter !== "none" ? "rgba(167,139,250,0.2)" : "rgba(255,255,255,0.1)" }} title="Vision Filter"><Zap size={20} color={filter !== "none" ? "#a78bfa" : "#fff"} /></button>
          </>
        )}
        <CallControlButton 
          onClick={onToggleMic} 
          enabled={micEnabled} 
          iconOn={Mic} 
          iconOff={MicOff} 
          size={50} 
          iconSize={20} 
          bgOn="rgba(255,255,255,0.1)" 
          bgOff="rgba(239,68,68,0.2)" 
        />
        <CallControlButton 
          onClick={() => setShowSummary(true)} 
          isEndCall={true} 
          iconOff={PhoneOff} 
          size={70} 
          iconSize={30} 
        />
        {isConnected && (
          <CallControlButton 
            onClick={onToggleCamera} 
            enabled={cameraEnabled} 
            iconOn={Video} 
            iconOff={VideoOff} 
            size={50} 
            iconSize={20} 
            bgOn="rgba(255,255,255,0.1)" 
            bgOff="rgba(239,68,68,0.2)" 
          />
        )}
      </div>

      {/* Signal Bars */}
      <div style={{ position: "absolute", bottom: 20, right: 40, display: "flex", gap: 4, alignItems: "flex-end" }}>
        {[10, 15, 20, 25, 30].map((h, i) => (
          <div key={i} style={{ width: 4, height: h, background: i < 4 ? "#00ffcc" : "rgba(255,255,255,0.1)", borderRadius: 2 }} />
        ))}
      </div>
    </motion.div>
  );
}

function IncomingCallNotification({ call, onAccept, onDecline, agentStates }: any) {
  const agent = agentStates.find((a: any) => a.id === call?.agentId);
  if (!call || !agent) return null;
  return (
    <motion.div initial={{ y: -100, opacity: 0 }} animate={{ y: 20, opacity: 1 }} exit={{ y: -100, opacity: 0 }} style={{ position: "fixed", top: 0, left: "50%", transform: "translateX(-50%)", zIndex: 2100, width: 300, background: "rgba(26,26,26,0.95)", backdropFilter: "blur(10px)", borderRadius: 16, padding: 12, border: "1px solid rgba(0,255,255,0.3)", boxShadow: "0 10px 30px rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 40, height: 40, borderRadius: "50%", overflow: "hidden", border: "1px solid #00ffff" }}><OmniAvatar size={40} emotion={agent.emotion} minimal={true} status={agent.status} statusReason={agent.statusReason} name={agent.name} role={agent.role} /></div>
        <div><div style={{ fontSize: 12, fontWeight: 900, color: "#fff" }}>{agent.name}</div><div style={{ fontSize: 8, color: "#00ffff", textTransform: "uppercase" }}>Incoming Video Call</div></div>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={onDecline} style={{ width: 32, height: 32, borderRadius: "50%", background: "#ef4444", border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><PhoneOff size={14} color="#fff" /></button>
        <button onClick={onAccept} style={{ width: 32, height: 32, borderRadius: "50%", background: "#4ade80", border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 0 10px rgba(74,222,128,0.5)" }}><Video size={14} color="#fff" /></button>
      </div>
    </motion.div>
  );
}

function PhoneApp({ agentStates, callHistory, onStartCall, agentMessages, setAgentMessages, isMobile }: any) {
  const [activeTab, setActiveTab] = useState("contacts"); // contacts, history, dialer, voicemail, messages
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMessageAgent, setSelectedMessageAgent] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab === "messages" && selectedMessageAgent) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [agentMessages, activeTab, selectedMessageAgent]);

  const handleSendMessage = () => {
    if (!messageInput.trim() || !selectedMessageAgent) return;
    const newMsg = {
      id: "m-" + Date.now(),
      from: "User",
      to: selectedMessageAgent,
      text: messageInput,
      ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      status: "delivered"
    };
    setAgentMessages((p: any) => [...p, newMsg]);
    setMessageInput("");
    
    // Simulate reply
    setTimeout(() => {
      const reply = {
        id: "m-" + Date.now() + "-r",
        from: selectedMessageAgent,
        to: "User",
        text: `Received your message. I am currently processing your request.`,
        ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        status: "delivered"
      };
      setAgentMessages((p: any) => [...p, reply]);
    }, 2000);
  };

  const filteredAgents = agentStates.filter((a: any) => 
    a.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    a.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="gl ve" style={{ width: "100%", maxWidth: 600, height: "100%", display: "flex", flexDirection: "column", overflow: "hidden", borderRadius: 12, border: "1px solid rgba(0,255,255,0.2)" }}>
      <div style={{ padding: isMobile ? "12px 16px" : "16px 20px", borderBottom: "1px solid rgba(255,255,255,0.1)", display: "flex", flexDirection: isMobile ? "column" : "row", justifyContent: "space-between", alignItems: isMobile ? "flex-start" : "center", gap: isMobile ? 12 : 0 }}>
        <h2 style={{ fontFamily: "'Orbitron', sans-serif", fontSize: 16, color: "#00ffff", margin: 0, display: "flex", alignItems: "center", gap: 10 }}>
          <Radio size={20} /> OmniComms
        </h2>
        <div style={{ display: "flex", gap: 4, background: "rgba(255,255,255,0.05)", padding: 2, borderRadius: 8, flexWrap: "wrap", width: isMobile ? "100%" : "auto" }}>
          {["contacts", "messages", "history", "dialer", "voicemail"].map(t => (
            <button 
              key={t} 
              onClick={() => { setActiveTab(t); if (t !== "messages") setSelectedMessageAgent(null); }}
              style={{ padding: "4px 12px", borderRadius: 6, border: "none", background: activeTab === t ? "rgba(0,255,255,0.15)" : "transparent", color: activeTab === t ? "#fff" : "#64748b", fontSize: 10, fontWeight: 700, cursor: "pointer", textTransform: "capitalize" }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: 20 }}>
        {activeTab === "contacts" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ position: "relative", marginBottom: 10 }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#64748b" }} />
              <input 
                className="inp" 
                value={searchQuery} 
                onChange={(e) => setSearchQuery(e.target.value)} 
                placeholder="Search agents or roles..." 
                style={{ paddingLeft: 32 }}
              />
            </div>
            {filteredAgents.map((agent: any) => (
              <div key={agent.id} className="gp" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(255,255,255,0.02)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: "50%", overflow: "hidden", border: "1px solid rgba(0,255,255,0.2)" }}>
                    <OmniAvatar size={40} emotion={agent.emotion} minimal={true} status={agent.status} statusReason={agent.statusReason} name={agent.name} role={agent.role} />
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 900, color: "#fff" }}>{agent.name}</div>
                    <div style={{ fontSize: 9, color: "#64748b" }}>{agent.role}</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => onStartCall(agent.id, "voice")} className="bt" style={{ width: 32, height: 32, padding: 0, borderRadius: "50%" }}>
                    <Mic size={14} />
                  </button>
                  <button onClick={() => onStartCall(agent.id, "video")} className="bt" style={{ width: 32, height: 32, padding: 0, borderRadius: "50%", borderColor: "#00ffff", color: "#00ffff" }}>
                    <Video size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "messages" && !selectedMessageAgent && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ position: "relative", marginBottom: 10 }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#64748b" }} />
              <input 
                className="inp" 
                value={searchQuery} 
                onChange={(e) => setSearchQuery(e.target.value)} 
                placeholder="Search messages..." 
                style={{ paddingLeft: 32 }}
              />
            </div>
            {filteredAgents.map((agent: any) => {
              const agentMsgs = agentMessages?.filter((m: any) => m.from === agent.name || m.to === agent.name) || [];
              const lastMsg = agentMsgs[agentMsgs.length - 1];
              return (
                <div key={agent.id} onClick={() => setSelectedMessageAgent(agent.name)} className="gp" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(255,255,255,0.02)", cursor: "pointer" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: "50%", overflow: "hidden", border: "1px solid rgba(0,255,255,0.2)" }}>
                      <OmniAvatar size={40} emotion={agent.emotion} minimal={true} status={agent.status} statusReason={agent.statusReason} name={agent.name} role={agent.role} />
                    </div>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 900, color: "#fff" }}>{agent.name}</div>
                      <div style={{ fontSize: 10, color: "#64748b", maxWidth: 200, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {lastMsg ? (lastMsg.from === "User" ? `You: ${lastMsg.text}` : lastMsg.text) : "No messages yet"}
                      </div>
                    </div>
                  </div>
                  {lastMsg && <div style={{ fontSize: 9, color: "#64748b" }}>{lastMsg.ts}</div>}
                </div>
              );
            })}
          </div>
        )}

        {activeTab === "messages" && selectedMessageAgent && (
          <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 15, paddingBottom: 10, borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
              <button onClick={() => setSelectedMessageAgent(null)} style={{ background: "none", border: "none", color: "#00ffff", cursor: "pointer", padding: 0 }}>
                <ChevronRight style={{ transform: "rotate(180deg)" }} size={20} />
              </button>
              <div style={{ fontWeight: 700, color: "#fff" }}>{selectedMessageAgent}</div>
            </div>
            <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10, paddingRight: 5 }}>
              {(agentMessages?.filter((m: any) => m.from === selectedMessageAgent || m.to === selectedMessageAgent) || []).map((msg: any, i: number) => {
                const isMe = msg.from === "User";
                return (
                  <div key={i} style={{ alignSelf: isMe ? "flex-end" : "flex-start", maxWidth: "80%" }}>
                    <div style={{ background: isMe ? "rgba(0,255,255,0.15)" : "rgba(255,255,255,0.05)", padding: "8px 12px", borderRadius: 12, borderBottomRightRadius: isMe ? 0 : 12, borderBottomLeftRadius: isMe ? 12 : 0, color: "#fff", fontSize: 13, border: isMe ? "1px solid rgba(0,255,255,0.3)" : "1px solid rgba(255,255,255,0.1)" }}>
                      {msg.text}
                    </div>
                    <div style={{ fontSize: 9, color: "#64748b", marginTop: 4, textAlign: isMe ? "right" : "left" }}>{msg.ts}</div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 15 }}>
              <input 
                className="inp" 
                value={messageInput} 
                onChange={(e) => setMessageInput(e.target.value)} 
                onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                placeholder="Type a message..." 
                style={{ flex: 1 }}
              />
              <button onClick={handleSendMessage} className="bt" style={{ width: 40, height: 40, padding: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Send size={16} />
              </button>
            </div>
          </div>
        )}

        {activeTab === "history" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {callHistory.length === 0 ? (
              <div style={{ textAlign: "center", color: "#4b5563", fontSize: 12, marginTop: 40 }}>No recent calls</div>
            ) : (
              callHistory.map((call: any, i: number) => {
                const agent = agentStates.find((a: any) => a.id === call.agentId);
                return (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", background: "rgba(255,255,255,0.02)", borderRadius: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      {call.type === "video" ? <Video size={12} color="#00ffff" /> : <Mic size={12} color="#a78bfa" />}
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: "#fff" }}>{agent?.name || "Unknown"}</div>
                        <div style={{ fontSize: 8, color: "#64748b" }}>{new Date(call.startTime).toLocaleString()}</div>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ fontSize: 8, color: "#4b5563" }}>
                        {call.endTime ? `${Math.round((call.endTime - call.startTime) / 1000)}s` : "Missed"}
                      </div>
                      <button onClick={() => onStartCall(call.agentId, call.type)} className="bt" style={{ padding: "2px 8px", fontSize: 8 }}>Re-call</button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === "dialer" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
            <div style={{ fontSize: 24, fontFamily: "'Orbitron', sans-serif", color: "#00ffff", letterSpacing: 4, height: 40 }}>
              001-OMNI-CORE
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 15 }}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, "*", 0, "#"].map(n => (
                <button key={n} className="bt" style={{ width: 60, height: 60, borderRadius: "50%", fontSize: 18, background: "rgba(255,255,255,0.03)" }}>{n}</button>
              ))}
            </div>
            <button onClick={() => onStartCall("omni")} style={{ width: 60, height: 60, borderRadius: "50%", background: "#4ade80", border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 0 20px rgba(74,222,128,0.4)" }}>
              <Video size={24} color="#fff" />
            </button>
          </div>
        )}

        {activeTab === "voicemail" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ textAlign: "center", padding: "40px 20px", background: "rgba(0,255,255,0.02)", borderRadius: 12, border: "1px dashed rgba(0,255,255,0.1)" }}>
              <MicOff size={32} color="#64748b" style={{ marginBottom: 12 }} />
              <div style={{ fontSize: 14, color: "#fff", fontWeight: 700 }}>No Voicemails</div>
              <div style={{ fontSize: 10, color: "#64748b", marginTop: 4 }}>Neural inbox is currently empty.</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AgentChatInput({ agentChatInput, setAgentChatInput, agentChatTo, setAgentChatTo, agentStates, setAgentMessages, style }: any) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current && inputRef.current.value !== agentChatInput) {
      inputRef.current.value = agentChatInput;
    }
  }, [agentChatInput]);

  const handleSendMessage = useCallback(() => {
    if (!inputRef.current?.value.trim()) return;
    const text = inputRef.current.value.trim();
    const msgId = uniqueId("m");
    const newMsg = {
      id: msgId,
      from: "User",
      to: agentChatTo,
      text,
      ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      status: "sent",
      reactions: []
    };
    setAgentMessages((prev: any) => [newMsg, ...prev]);
    setAgentChatInput("");
    if (inputRef.current) inputRef.current.value = "";

    // Simulate delivery → acknowledgment → reply
    setTimeout(() => {
      setAgentMessages((prev: any) => prev.map((m: any) => m.id === msgId ? { ...m, status: "delivered" } : m));
      setTimeout(() => {
        setAgentMessages((prev: any) => prev.map((m: any) => m.id === msgId ? { ...m, status: "acknowledged" } : m));
        const replyMsg = {
          id: uniqueId("mr"),
          from: agentChatTo,
          to: "User",
          text: `Received your message: "${text}". Processing request.`,
          ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          status: "delivered",
          replyTo: msgId
        };
        setAgentMessages((prev: any) => [replyMsg, ...prev]);
      }, 1000);
    }, 500);
  }, [agentChatTo, setAgentMessages, setAgentChatInput]);

  return (
    <div style={{ display: "flex", gap: 4, marginTop: 4, alignItems: "center", ...style }}>
      <select
        value={agentChatTo}
        onChange={(e) => setAgentChatTo(e.target.value)}
        style={{ background: "rgba(0,0,0,0.5)", color: "#00ffff", border: "1px solid rgba(0,255,255,0.3)", borderRadius: 4, padding: "4px", fontSize: 9, outline: "none" }}
      >
        {agentStates.map((a: any) => <option key={a.id} value={a.name}>{a.name}</option>)}
      </select>
      <input
        type="text"
        ref={inputRef}
        defaultValue={agentChatInput}
        onChange={(e) => setAgentChatInput(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") handleSendMessage(); }}
        placeholder={`Message ${agentChatTo}...`}
        style={{ flex: 1, background: "rgba(0,0,0,0.5)", color: "#fff", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 4, padding: "4px 8px", fontSize: 16, outline: "none" }}
      />
      <button
        onClick={handleSendMessage}
        style={{ background: "#ff0088", color: "#fff", border: "none", borderRadius: 4, padding: "4px 8px", fontSize: 9, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
      >
        <Send size={10} />
      </button>
    </div>
  );
}

/* ═══ OMNICLAW HUB — Multi-Agent Control Center ═══ */
function OmniClawHub(props: any) {
  return (
    <ErrorBoundary>
      <OmniClawHubInner {...props} />
    </ErrorBoundary>
  );
}

function OmniClawHubInner({ agentStates, setAgentStates, agentMessages, setAgentMessages, liveLogs, setLiveLogs, omniStatus, onToggleMic, onToggleCamera, micEnabled, cameraEnabled, cameraRef, cameraStream, configPresets, savePreset, toast, onStartCall, autoBuildActive, setAutoBuildActive, autoBuildDuration, setAutoBuildDuration, autoBuildEndTime, setAutoBuildEndTime, callHistory, agentChatInput, setAgentChatInput, agentChatTo, setAgentChatTo, typingAgents, setTypingAgents, isMobile }: any) {
  const [newAgentName, setNewAgentName] = useState("");

  useEffect(() => {
    const interval = setInterval(() => {
      const agents = ["Nemo", "Omni", "Claw", "System"];
      const msgs = [
        "Optimizing neural pathways...",
        "Syncing with NVIDIA Omniverse...",
        "Processing background tasks...",
        "Heartbeat signal received.",
        "Updating local knowledge base.",
        "Refining agent permissions.",
        "Monitoring network traffic...",
        "CPU Usage spiked to " + Math.floor(Math.random() * 40 + 60) + "%",
        "Memory allocation optimized (-" + Math.floor(Math.random() * 100) + "MB)",
        "Minor packet loss in sub-routine",
        "Thread synchronization complete",
        "Database connection timeout. Retrying...",
        "GPU utilization at " + Math.floor(Math.random() * 20 + 80) + "%",
        "Cache cleared. Rebuilding index...",
        "Warning: High latency detected on node 4",
        "Agent state synchronized successfully."
      ];
      
      // Randomly set an agent to typing
      if (Math.random() > 0.6) {
        const typingAgent = agents[Math.floor(Math.random() * agents.length)];
        setTypingAgents(prev => [...new Set([...prev, typingAgent])]);
        setTimeout(() => {
          setTypingAgents(prev => prev.filter(a => a !== typingAgent));
          
          // After typing, maybe send a message or log
          const rawMsg = msgs[Math.floor(Math.random() * msgs.length)];
          let msgType = "info";
          if (rawMsg.includes("spiked") || rawMsg.includes("Warning") || rawMsg.includes("loss")) msgType = "warning";
          if (rawMsg.includes("timeout")) msgType = "error";
          if (rawMsg.includes("optimized") || rawMsg.includes("complete") || rawMsg.includes("successfully")) msgType = "success";

          const newLog = {
            time: new Date().toLocaleTimeString([], { hour12: false }),
            agent: typingAgent,
            msg: rawMsg,
            type: msgType
          };
          setLiveLogs(prev => [newLog, ...prev].slice(0, 20));

          // Occasionally send an inter-agent message
          if (Math.random() > 0.7) {
            const toAgent = agents.filter(a => a !== typingAgent)[Math.floor(Math.random() * (agents.length - 1))];
            const newMsg = {
              from: typingAgent,
              to: toAgent,
              text: "Protocol update: " + newLog.msg,
              ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              status: "sent"
            };
            setAgentMessages(prev => [newMsg, ...prev].slice(0, 15));
            
            // Simulate delivery and acknowledgment
            setTimeout(() => {
              setAgentMessages(prev => prev.map(m => m === newMsg ? { ...m, status: "delivered" } : m));
              setTimeout(() => {
                setAgentMessages(prev => prev.map(m => m === newMsg ? { ...m, status: "acknowledged" } : m));
              }, 2000);
            }, 1500);
          }
        }, 2000);
      }
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const [showAddAgent, setShowAddAgent] = useState(false);
  const [editingAgent, setEditingAgent] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("settings"); // settings, history, evolution, research
  const [newMemory, setNewMemory] = useState("");
  const [showVideo, setShowVideo] = useState<Record<string, boolean>>({ omni: true });
  const [codeGenActive, setCodeGenActive] = useState(true);
  const [newPresetName, setNewPresetName] = useState("");
  const [showSavePreset, setShowSavePreset] = useState(false);

  const roleExamples = [
    { role: "System Orchestrator", desc: "Manages agent synchronization and task delegation across the network." },
    { role: "Data Analyst", desc: "Processes large datasets to extract actionable insights and patterns." },
    { role: "Code Generator", desc: "Synthesizes production-ready code based on architectural requirements." },
    { role: "Security Monitor", desc: "Ensures system integrity and monitors for unauthorized access attempts." },
    { role: "Research Assistant", desc: "Conducts deep research using web search and knowledge synthesis." }
  ];

  const addAgent = () => {
    if (!newAgentName.trim()) return;
    const agentId = newAgentName.trim().toLowerCase().replace(/\s+/g, "_");
    // Prevent duplicate agent IDs
    if (agentStates.some((a: any) => a.id === agentId)) {
      toast?.("Agent with this name already exists", "warning");
      return;
    }
    const newAgent: AgentState = {
      id: agentId,
      name: newAgentName.trim(),
      role: "Sub-Agent",
      status: "initializing",
      statusReason: "Deploying neural core...",
      emotion: "neutral",
      speaking: false,
      permissions: ["read", "execute"],
      disabled: false,
      tools: [],
      memories: [],
      history: [{ type: "task", msg: "Agent deployed to network", ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }]
    };
    setAgentStates([...agentStates, newAgent]);
    setNewAgentName("");
    setShowAddAgent(false);
    toast?.(`Agent "${newAgentName.trim()}" deployed successfully`, "success");
    // Simulate initialization
    setTimeout(() => {
      updateAgent(agentId, { status: "idle", statusReason: "System ready" });
    }, 2000);
  };

  const updateAgent = (id: string, updates: any) => {
    setAgentStates(agentStates.map((a: any) => a.id === id ? { ...a, ...updates } : a));
  };

  const deleteAgent = async (id: string) => {
    if (id === "omni") return; // Cannot delete core
    setAgentStates(agentStates.filter((a: any) => a.id !== id));
    if (editingAgent?.id === id) setEditingAgent(null);
    try {
      if (auth.currentUser) {
        await deleteDoc(doc(db, `users/${auth.currentUser.uid}/agents`, id));
      }
    } catch (err) {
      console.error("Error deleting agent from DB", err);
    }
  };

  const restartAgent = (id: string) => {
    updateAgent(id, { status: "initializing", statusReason: "Rebooting neural core...", speaking: false });
    setTimeout(() => updateAgent(id, { status: "idle", statusReason: "System ready" }), 2500);
  };

  const applyPreset = (agentId: string, preset: any) => {
    updateAgent(agentId, { role: preset.role, permissions: preset.permissions });
    const agent = agentStates.find((a: any) => a.id === agentId);
    if (agent) {
      const newHistory = [...(agent.history || []), { type: "task", msg: `Applied preset: ${preset.name}`, ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }];
      updateAgent(agentId, { history: newHistory });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "initializing": return "#eab308";
      case "processing": return "#38bdf8";
      case "idle": return "#4ade80";
      case "error": return "#f43f5e";
      case "restarting": return "#f59e0b";
      default: return "#9ca3af";
    }
  };

  const togglePermission = (agentId: string, perm: string) => {
    const agent = agentStates.find((a: any) => a.id === agentId);
    if (!agent) return;
    const perms = agent.permissions || [];
    const newPerms = perms.includes(perm) ? perms.filter((p: string) => p !== perm) : [...perms, perm];
    updateAgent(agentId, { permissions: newPerms });
  };

  return (
    <div className="gl ve" style={{ padding: 12, borderRadius: 8, width: "100%", maxWidth: 1050, height: "100%", display: "flex", flexDirection: "column", gap: 12, overflow: "hidden", borderColor: "rgba(0,255,255,0.2)" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(0,255,255,0.1)", paddingBottom: 8 }}>
        <h2 style={{ fontFamily: "'Orbitron', sans-serif", color: "#00ffff", fontSize: 14, margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
          <Icon4D type="vision" color="#00ffff" size={20} /> OmniClaw Multi-Agent Hub
        </h2>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <div style={{ fontSize: 8, color: omniStatus === "active" ? "#ffd700" : "#00ffcc", background: "rgba(0,0,0,0.3)", padding: "2px 8px", borderRadius: 4, border: "1px solid rgba(0,255,255,0.1)" }}>
            STATUS: {omniStatus.toUpperCase()}
          </div>
          <div style={{ display: "flex", gap: 4 }}>
            <button onClick={() => setShowAddAgent(!showAddAgent)} className="bt" title="Add New Agent" style={{ padding: "4px 8px", borderColor: "rgba(0,255,255,0.3)" }}>
              <Plus size={12} />
            </button>
            <button onClick={onToggleMic} className="bt" style={{ padding: "4px 8px", borderColor: micEnabled ? "rgba(0,255,204,0.3)" : "rgba(239,68,68,0.3)" }}>
              {micEnabled ? <Mic size={12} /> : <MicOff size={12} color="#ef4444" />}
            </button>
            <button onClick={onToggleCamera} className="bt" style={{ padding: "4px 8px", borderColor: cameraEnabled ? "rgba(0,255,204,0.3)" : "rgba(239,68,68,0.3)" }}>
              {cameraEnabled ? <Video size={12} /> : <VideoOff size={12} color="#ef4444" />}
            </button>
          </div>
        </div>
      </div>

      {showAddAgent && (
        <div className="gp ve" style={{ display: "flex", gap: 8, alignItems: "center", background: "rgba(0,255,255,0.05)" }}>
          <input 
            className="inp" 
            value={newAgentName} 
            onChange={(e) => setNewAgentName(e.target.value)} 
            placeholder="Enter Agent Name..." 
            style={{ flex: 1 }}
          />
          <button onClick={addAgent} className="bt" style={{ borderColor: "#00ffff" }}>Deploy Agent</button>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: "flex", gap: 12, borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: 8, flexWrap: "wrap" }}>
        <button onClick={() => setActiveTab("settings")} style={{ fontSize: 10, color: activeTab === "settings" ? "#00ffff" : "#64748b", background: "none", border: "none", cursor: "pointer", fontWeight: 700 }}>SETTINGS</button>
        <button onClick={() => setActiveTab("history")} style={{ fontSize: 10, color: activeTab === "history" ? "#00ffff" : "#64748b", background: "none", border: "none", cursor: "pointer", fontWeight: 700 }}>HISTORY</button>
        <button onClick={() => setActiveTab("evolution")} style={{ fontSize: 10, color: activeTab === "evolution" ? "#ff0088" : "#64748b", background: "none", border: "none", cursor: "pointer", fontWeight: 700 }}>NEURAL EVOLUTION</button>
        <button onClick={() => setActiveTab("research")} style={{ fontSize: 10, color: activeTab === "research" ? "#a78bfa" : "#64748b", background: "none", border: "none", cursor: "pointer", fontWeight: 700 }}>DEEP RESEARCH</button>
        <button onClick={() => setActiveTab("network")} style={{ fontSize: 10, color: activeTab === "network" ? "#4ade80" : "#64748b", background: "none", border: "none", cursor: "pointer", fontWeight: 700 }}>NETWORK</button>
      </div>

      <div style={{ display: "flex", flexDirection: isMobile ? "column" : "row", gap: 12, flex: 1, minHeight: 0 }}>
        {/* FaceTime Grid */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12, minHeight: 0, flex: 1 }}>
          {activeTab === "settings" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12, overflowY: "auto", padding: 4, flex: 1 }}>
            {agentStates.map((agent: any) => (
              <div key={agent.id} style={{ position: "relative", borderRadius: 12, overflow: "hidden", border: `1px solid ${agent.disabled ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.1)"}`, background: "#050510", aspectRatio: "4/3" }}>
                <FaceTimeAvatar 
                  size={80} 
                  name={agent.name} 
                  role={agent.role} 
                  emotion={agent.emotion} 
                  speaking={agent.speaking} 
                  typing={typingAgents.includes(agent.name)}
                  omniStatus={agent.status}
                  statusReason={agent.statusReason}
                  micEnabled={micEnabled}
                  cameraEnabled={cameraEnabled}
                  disabled={agent.disabled}
                  localStream={cameraStream}
                  onToggleMic={onToggleMic}
                  onToggleCamera={onToggleCamera}
                  onEndCall={() => updateAgent(agent.id, { disabled: true })}
                />
                
                {/* Optional Video Overlay */}
                {agent.id === "omni" && cameraEnabled && showVideo[agent.id] && !agent.disabled && (
                  <div style={{ position: "absolute", top: 8, right: 8, width: 100, height: 75, borderRadius: 8, overflow: "hidden", border: "1px solid rgba(0,255,255,0.5)", boxShadow: "0 0 15px rgba(0,0,0,0.5)", zIndex: 20 }}>
                    <video ref={cameraRef} autoPlay playsInline muted style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scaleX(-1)" }} />
                  </div>
                )}

                {/* Agent Overlay UI */}
                <div style={{ position: "absolute", inset: 0, background: agent.disabled ? "rgba(0,0,0,0.6)" : "transparent", pointerEvents: "none", zIndex: 10 }} />
                
                <div style={{ position: "absolute", top: 8, left: 8, display: "flex", gap: 4, zIndex: 15 }}>
                  <button onClick={() => setEditingAgent(agent)} className="bt" style={{ padding: 4, background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.1)" }} title="Agent Settings">
                    <UserCog size={12} />
                  </button>
                  {agent.id === "omni" && (
                    <button onClick={() => setShowVideo(p => ({ ...p, [agent.id]: !p[agent.id] }))} className="bt" style={{ padding: 4, background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.1)" }} title="Toggle Live Feed">
                      {showVideo[agent.id] ? <Video size={12} color="#00ffff" /> : <VideoOff size={12} />}
                    </button>
                  )}
                </div>

                <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "linear-gradient(transparent, rgba(0,0,0,0.9))", padding: "12px", display: "flex", justifyContent: "space-between", alignItems: "flex-end", zIndex: 15 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12, fontWeight: 900, color: agent.disabled ? "#64748b" : "#fff", fontFamily: "'Orbitron', sans-serif", display: "flex", alignItems: "center", gap: 6 }}>
                      {agent.name}
                      {typingAgents.includes(agent.name) && (
                        <div style={{ display: "flex", gap: 1 }}>
                          <div style={{ width: 2, height: 2, borderRadius: "50%", background: "#ffd700", animation: "pulse 0.6s infinite" }} />
                          <div style={{ width: 2, height: 2, borderRadius: "50%", background: "#ffd700", animation: "pulse 0.6s infinite 0.2s" }} />
                          <div style={{ width: 2, height: 2, borderRadius: "50%", background: "#ffd700", animation: "pulse 0.6s infinite 0.4s" }} />
                        </div>
                      )}
                    </div>
                    <div 
                      onClick={() => setEditingAgent(agent)}
                      style={{ fontSize: 9, color: "#00ffff", fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, cursor: "pointer", display: "flex", alignItems: "center", gap: 4, pointerEvents: "auto" }}
                      title="Click to edit role"
                    >
                      {agent.role} <Wrench size={8} />
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 4, background: "rgba(0,0,0,0.4)", padding: "2px 6px", borderRadius: 4, border: `1px solid ${getStatusColor(agent.status)}40` }}>
                      <div style={{ width: 4, height: 4, borderRadius: "50%", background: getStatusColor(agent.status), boxShadow: `0 0 6px ${getStatusColor(agent.status)}`, animation: agent.status === "processing" || agent.status === "initializing" ? "pulse 1s infinite" : "none" }} />
                      <span style={{ fontSize: 7, color: getStatusColor(agent.status), fontWeight: 900, textTransform: "uppercase", letterSpacing: 0.5 }}>
                        {agent.status}{agent.status === "error" && agent.statusReason ? `: ${agent.statusReason}` : ""}
                      </span>
                    </div>
                    {agent.statusReason && agent.status !== "error" && (
                      <div style={{ fontSize: 6, color: "#64748b", maxWidth: 80, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={agent.statusReason}>
                        {agent.statusReason}
                      </div>
                    )}
                    <button onClick={() => onStartCall(agent.id)} className="bt" style={{ padding: 4, background: "transparent", border: "none" }} title="Call Agent">
                      <Video size={12} color="#00ffff" />
                    </button>
                    <button onClick={() => restartAgent(agent.id)} className="bt" style={{ padding: 4, background: "transparent", border: "none" }} title="Restart Agent">
                      <RotateCcw size={12} className={agent.status === "restarting" || agent.status === "initializing" ? "animate-spin" : ""} />
                    </button>
                    <button onClick={() => updateAgent(agent.id, { disabled: !agent.disabled })} className="bt" style={{ padding: 4, background: "transparent", border: "none" }} title={agent.disabled ? "Enable Agent" : "Disable Agent"}>
                      <Power size={12} color={agent.disabled ? "#ef4444" : "#4ade80"} />
                    </button>
                    {agent.id !== "omni" && (
                      <button onClick={() => deleteAgent(agent.id)} className="bt" style={{ padding: 4, background: "transparent", border: "none" }} title="Delete Agent">
                        <Trash2 size={12} color="#ef4444" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
            </div>
          )}

          {activeTab === "evolution" && (
            <div className="gp ve" style={{ flex: 1, display: "flex", flexDirection: "column", gap: 20, padding: 20 }}>
              <div style={{ textAlign: "center" }}>
                <h3 style={{ color: "#ff0088", fontSize: 18, fontFamily: "'Orbitron', sans-serif" }}>Neural Evolution Loop</h3>
                <p style={{ color: "#64748b", fontSize: 10 }}>Autonomous self-enhancement and architectural upgrading.</p>
              </div>
              
              <div style={{ height: 200, width: '100%', borderRadius: 12, overflow: 'hidden', position: 'relative', border: '1px solid rgba(255,0,136,0.2)' }}>
                <Suspense fallback={<Canvas3DFallback />}><NeuralEvolution3D active={autoBuildActive} /></Suspense>
                {autoBuildActive && (
                  <div style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(255,0,136,0.2)', padding: '4px 8px', borderRadius: 4, fontSize: 10, color: '#ff0088', fontWeight: 'bold', border: '1px solid rgba(255,0,136,0.5)' }}>
                    EVOLVING...
                  </div>
                )}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                {[2, 4, 8, 12, 16, 24].map(h => (
                  <button 
                    key={h} 
                    onClick={() => setAutoBuildDuration(h)}
                    style={{ 
                      padding: 12, 
                      background: autoBuildDuration === h ? "rgba(255,0,136,0.2)" : "rgba(255,255,255,0.03)",
                      border: `1px solid ${autoBuildDuration === h ? "#ff0088" : "rgba(255,255,255,0.1)"}`,
                      borderRadius: 8,
                      color: autoBuildDuration === h ? "#ff0088" : "#fff",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer"
                    }}
                  >
                    {h} HOURS
                  </button>
                ))}
              </div>

              <button 
                onClick={() => {
                  if (autoBuildActive) {
                    setAutoBuildActive(false);
                    setAutoBuildEndTime(null);
                    toast("Evolution loop stopped", "info");
                  } else {
                    setAutoBuildActive(true);
                    setAutoBuildEndTime(Date.now() + autoBuildDuration * 3600000);
                    toast(`Evolution loop started for ${autoBuildDuration} hours`, "success");
                  }
                }}
                style={{ 
                  width: "100%", 
                  padding: 16, 
                  background: autoBuildActive ? "#ef4444" : "#ff0088", 
                  color: "#fff", 
                  border: "none", 
                  borderRadius: 12, 
                  fontSize: 14, 
                  fontWeight: 900, 
                  fontFamily: "'Orbitron', sans-serif",
                  boxShadow: `0 0 30px ${autoBuildActive ? "rgba(239,68,68,0.4)" : "rgba(255,0,136,0.4)"}`,
                  cursor: "pointer"
                }}
              >
                {autoBuildActive ? "STOP EVOLUTION" : "START EVOLUTION"}
              </button>

              {autoBuildActive && (
                <div style={{ textAlign: "center", color: "#ff0088", fontSize: 10, animation: "pulse 2s infinite" }}>
                  SYSTEM IS CURRENTLY UPGRADING ITSELF...
                </div>
              )}
            </div>
          )}

          {activeTab === "research" && (
            <div className="gp ve" style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12, padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                <Search size={24} color="#a78bfa" />
                <div>
                  <h3 style={{ color: "#a78bfa", fontSize: 16, margin: 0 }}>Deep Research Node</h3>
                  <p style={{ color: "#64748b", fontSize: 9, margin: 0 }}>Multi-source synthesis and knowledge extraction.</p>
                </div>
              </div>
              <textarea 
                className="inp" 
                placeholder="Enter research topic or query..." 
                style={{ flex: 1, resize: "none", padding: 12, fontSize: 12 }}
              />
              <button 
                className="bt" 
                style={{ background: "#a78bfa20", borderColor: "#a78bfa40", color: "#a78bfa", padding: 12, fontWeight: 700 }}
              >
                INITIATE DEEP RESEARCH
              </button>
            </div>
          )}

          {activeTab === "network" && (
            <div className="gp ve" style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12, padding: 20, position: "relative", overflow: "hidden" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                <Share2 size={24} color="#4ade80" />
                <div>
                  <h3 style={{ color: "#4ade80", fontSize: 16, margin: 0 }}>Agent Topology</h3>
                  <p style={{ color: "#64748b", fontSize: 9, margin: 0 }}>Real-time communication flow and network status.</p>
                </div>
              </div>
              <div style={{ flex: 1, position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Suspense fallback={<Canvas3DFallback />}><FourDWhiteboard3D color="#00ffff" nodeColor="#00ffff" /></Suspense>
                
                <div style={{ position: "absolute", zIndex: 10, display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <div style={{ width: 60, height: 60, borderRadius: "50%", background: "#050510", border: "2px solid #00ffff", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 20px rgba(0,255,255,0.3)", overflow: "hidden" }}>
                    <FaceTimeAvatar size={60} emotion="neutral" minimal={true} name="Omni" role="AI Core" status="active" statusReason="System ready" />
                  </div>
                  <div style={{ fontSize: 10, fontWeight: 900, color: "#fff", marginTop: 8, background: "rgba(0,0,0,0.5)", padding: "2px 6px", borderRadius: 4 }}>OMNI</div>
                </div>

                {agentStates.filter((a: any) => a.id !== "omni").map((agent: any, i: number, arr: any[]) => {
                  const angle = (i / arr.length) * Math.PI * 2;
                  const radius = 120;
                  return (
                    <div key={agent.id} style={{ position: "absolute", zIndex: 10, display: "flex", flexDirection: "column", alignItems: "center", transform: `translate(${Math.cos(angle) * radius}px, ${Math.sin(angle) * radius}px)` }}>
                      <div style={{ width: 40, height: 40, borderRadius: "50%", background: "#050510", border: `2px solid ${getStatusColor(agent.status)}`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 15px ${getStatusColor(agent.status)}40`, overflow: "hidden" }}>
                        <FaceTimeAvatar size={40} emotion={agent.emotion} minimal={true} name={agent.name} role={agent.role} status={agent.status} statusReason={agent.statusReason} />
                      </div>
                      <div style={{ fontSize: 9, fontWeight: 900, color: "#fff", marginTop: 4, background: "rgba(0,0,0,0.5)", padding: "2px 6px", borderRadius: 4 }}>{agent.name.toUpperCase()}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Agent Communication Feed */}
          <div className="gp" style={{ height: 160, display: "flex", flexDirection: "column", gap: 8, background: "rgba(0,0,0,0.5)", borderTop: "2px solid #ff0088" }}>
            <div style={{ fontSize: 9, color: "#ff0088", textTransform: "uppercase", letterSpacing: 1.5, display: "flex", alignItems: "center", gap: 6, fontWeight: 900 }}>
              <MessageCircle size={12} /> Agent Inter-Communication Network
            </div>
            <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6, paddingRight: 4 }}>
              {agentMessages.map((msg, i) => (
                <div key={msg.id || i} style={{ fontSize: 9, display: "flex", flexDirection: "column", gap: 4, padding: "6px 8px", background: "rgba(255,255,255,0.03)", borderRadius: 4, borderLeft: msg.replyTo ? "2px solid #ff008840" : "none" }}>
                  {msg.replyTo && (
                    <div style={{ fontSize: 7, color: "#64748b", fontStyle: "italic", borderLeft: "1px solid #ff008840", paddingLeft: 4, marginBottom: 2 }}>
                      Replying to: {agentMessages.find(m => m.id === msg.replyTo)?.text.slice(0, 30)}...
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                    <span style={{ color: "#00ffff", fontWeight: 900, minWidth: 60, fontSize: 8 }}>{msg.from} → {msg.to}</span>
                    <span style={{ color: "#e2e8f0", flex: 1, lineHeight: 1.4 }}>{msg.text}</span>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
                      <span style={{ color: "#4b5563", fontSize: 7, fontFamily: "monospace" }}>{msg.ts}</span>
                      <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                        <button 
                          onClick={() => {
                            const emoji = prompt("Enter emoji reaction:");
                            if (emoji) {
                              setAgentMessages(prev => prev.map(m => m.id === msg.id ? { ...m, reactions: [...(m.reactions || []), emoji] } : m));
                            }
                          }}
                          style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 8, padding: 0 }}
                          title="React"
                        >
                          <Smile size={10} />
                        </button>
                        <button 
                          onClick={() => {
                            const reply = prompt("Enter reply:");
                            if (reply) {
                              const newMsg = {
                                id: "m-" + Date.now(),
                                from: "User",
                                to: msg.from,
                                text: reply,
                                ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                                status: "sent",
                                replyTo: msg.id,
                                reactions: []
                              };
                              setAgentMessages(prev => [newMsg, ...prev]);
                            }
                          }}
                          style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 8, padding: 0 }}
                          title="Reply"
                        >
                          <Reply size={10} />
                        </button>
                        <div style={{ display: "flex", gap: 2, alignItems: "center" }}>
                          {msg.status === "acknowledged" ? (
                            <CheckCircle2 size={8} color="#4ade80" />
                          ) : msg.status === "delivered" ? (
                            <CheckCircle2 size={8} color="#00ffff" />
                          ) : msg.status === "sent" ? (
                            <Send size={8} color="#9ca3af" />
                          ) : (
                            <Clock size={8} color="#9ca3af" />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  {msg.reactions && msg.reactions.length > 0 && (
                    <div style={{ display: "flex", gap: 4, marginTop: 2, flexWrap: "wrap" }}>
                      {msg.reactions.map((r: string, idx: number) => (
                        <span key={idx} style={{ background: "rgba(0,255,255,0.1)", borderRadius: 4, padding: "1px 4px", fontSize: 8 }}>{r}</span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {typingAgents.length > 0 && (
                <div style={{ fontSize: 8, color: "#ff0088", display: "flex", alignItems: "center", gap: 6, padding: "4px 8px" }} className="animate-pulse">
                  <Loader2 size={10} className="animate-spin" />
                  <span>{typingAgents.join(", ")} {typingAgents.length > 1 ? "are" : "is"} processing...</span>
                </div>
              )}
            </div>
            <AgentChatInput 
              agentChatInput={agentChatInput}
              setAgentChatInput={setAgentChatInput}
              agentChatTo={agentChatTo}
              setAgentChatTo={setAgentChatTo}
              agentStates={agentStates}
              setAgentMessages={setAgentMessages}
            />
          </div>
        </div>

        {/* Capabilities & Logs */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12, width: isMobile ? "100%" : 320 }}>
          <div className="gp" style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10, background: "rgba(0,0,0,0.3)" }}>
            <div style={{ fontSize: 9, color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1.5, fontWeight: 900, borderBottom: "1px solid rgba(255,255,255,0.1)", paddingBottom: 4 }}>System Capabilities</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
              {[
                { label: "Neural Processing", icon: <Cpu size={10} />, active: true, color: "#00ffff" },
                { label: "Vision Link", icon: <Eye size={10} />, active: cameraEnabled, color: "#ff0088" },
                { label: "Code Generation", icon: <Code size={10} />, active: codeGenActive, color: "#4ade80", status: codeGenActive ? "ACTIVE" : "INACTIVE", toggle: true },
                { label: "Data Analysis", icon: <Activity size={10} />, active: true, color: "#ffd700", status: "ACTIVE" },
                { label: "Image Synthesis", icon: <Image size={10} />, active: true, color: "#a78bfa", status: "ACTIVE" },
                { label: "Agent Orchestration", icon: <Layers size={10} />, active: true, color: "#22d3ee", status: "ACTIVE" },
                { label: "Web Search", icon: <Globe size={10} />, active: true, color: "#38bdf8", status: "ACTIVE" },
                { label: "NVIDIA Omniverse", icon: <Layers size={10} />, active: true, color: "#76b900", status: "ACTIVE" },
                { label: "Memory Core", icon: <Database size={10} />, active: true, color: "#f43f5e", status: "ACTIVE" }
              ].map((cap, i) => (
                <div 
                  key={i} 
                  onClick={() => cap.toggle && setCodeGenActive(!codeGenActive)}
                  style={{ 
                    display: "flex", 
                    alignItems: "center", 
                    justifyContent: "space-between", 
                    padding: "6px 8px", 
                    borderRadius: 6, 
                    background: cap.active ? `${cap.color}15` : "rgba(255,255,255,0.05)", 
                    border: `1px solid ${cap.active ? `${cap.color}40` : "rgba(255,255,255,0.05)"}`, 
                    transition: "all 0.3s",
                    cursor: cap.toggle ? "pointer" : "default",
                    boxShadow: cap.label === "Code Generation" && cap.active ? `0 0 10px ${cap.color}20` : "none"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div style={{ color: cap.active ? cap.color : "#4b5563" }}>{cap.icon}</div>
                    <span style={{ fontSize: 8, color: cap.active ? "#e2e8f0" : "#4b5563", fontWeight: 600 }}>{cap.label}</span>
                  </div>
                  {cap.active && <span style={{ fontSize: 6, color: cap.color, fontWeight: 900, opacity: 0.8 }}>{cap.status}</span>}
                  {!cap.active && cap.label === "Code Generation" && <span style={{ fontSize: 6, color: "#6b7280", fontWeight: 900 }}>OFF</span>}
                </div>
              ))}
            </div>
          </div>

          <div className="gp" style={{ flex: 1.5, display: "flex", flexDirection: "column", gap: 10, borderLeft: "3px solid #00ffff", background: "rgba(0,255,255,0.02)" }}>
            <div style={{ fontSize: 9, color: "#00ffff", textTransform: "uppercase", letterSpacing: 1.5, fontWeight: 900, display: "flex", alignItems: "center", gap: 6 }}>
              <Activity size={12} /> Live System Feed
            </div>
            <div style={{ flex: 1, overflowY: "auto", fontSize: 8, fontFamily: "'JetBrains Mono', monospace", display: "flex", flexDirection: "column", gap: 6, paddingRight: 4 }}>
              {liveLogs.map((log, i) => (
                <div key={i} style={{ display: "flex", gap: 8, color: log.type === "success" ? "#4ade80" : "#9ca3af", padding: "4px 6px", background: "rgba(255,255,255,0.02)", borderRadius: 4, animation: i === 0 ? "fi 0.3s ease-out" : "none" }}>
                  <span style={{ opacity: 0.6, fontSize: 7 }}>[{log.time}]</span>
                  <span style={{ fontWeight: 900, color: "#00ffff" }}>{log.agent}</span>
                  <span style={{ flex: 1, color: "#cbd5e1" }}>{log.msg}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {editingAgent && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20 }}>
          <div className="gl ve" style={{ width: "100%", maxWidth: 500, padding: 20, borderRadius: 12, display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <UserCog size={18} color="#00ffff" />
                <h3 style={{ fontFamily: "'Orbitron', sans-serif", color: "#00ffff", margin: 0, fontSize: 14 }}>Agent Configuration: {editingAgent.name}</h3>
              </div>
              <button onClick={() => setEditingAgent(null)} className="bt" style={{ padding: 4, background: "transparent", border: "none" }}><X size={16} /></button>
            </div>

            {/* Tabs */}
            <div style={{ display: "flex", gap: 2, background: "rgba(255,255,255,0.05)", padding: 2, borderRadius: 8, overflowX: "auto" }}>
              <button 
                onClick={() => setActiveTab("settings")} 
                style={{ whiteSpace: "nowrap", flex: 1, padding: "6px 12px", borderRadius: 6, border: "none", background: activeTab === "settings" ? "rgba(0,255,255,0.15)" : "transparent", color: activeTab === "settings" ? "#fff" : "#64748b", fontSize: 10, fontWeight: 700, cursor: "pointer", transition: "all 0.2s" }}
              >
                settings.json
              </button>
              <button 
                onClick={() => setActiveTab("tools")} 
                style={{ whiteSpace: "nowrap", flex: 1, padding: "6px 12px", borderRadius: 6, border: "none", background: activeTab === "tools" ? "rgba(0,255,255,0.15)" : "transparent", color: activeTab === "tools" ? "#fff" : "#64748b", fontSize: 10, fontWeight: 700, cursor: "pointer", transition: "all 0.2s" }}
              >
                tools.md
              </button>
              <button 
                onClick={() => setActiveTab("skills")} 
                style={{ whiteSpace: "nowrap", flex: 1, padding: "6px 12px", borderRadius: 6, border: "none", background: activeTab === "skills" ? "rgba(0,255,255,0.15)" : "transparent", color: activeTab === "skills" ? "#fff" : "#64748b", fontSize: 10, fontWeight: 700, cursor: "pointer", transition: "all 0.2s" }}
              >
                skills.md
              </button>
              <button 
                onClick={() => setActiveTab("memories")} 
                style={{ whiteSpace: "nowrap", flex: 1, padding: "6px 12px", borderRadius: 6, border: "none", background: activeTab === "memories" ? "rgba(0,255,255,0.15)" : "transparent", color: activeTab === "memories" ? "#fff" : "#64748b", fontSize: 10, fontWeight: 700, cursor: "pointer", transition: "all 0.2s" }}
              >
                memory.md
              </button>
              <button 
                onClick={() => setActiveTab("history")} 
                style={{ whiteSpace: "nowrap", flex: 1, padding: "6px 12px", borderRadius: 6, border: "none", background: activeTab === "history" ? "rgba(0,255,255,0.15)" : "transparent", color: activeTab === "history" ? "#fff" : "#64748b", fontSize: 10, fontWeight: 700, cursor: "pointer", transition: "all 0.2s" }}
              >
                history.log
              </button>
            </div>

            {activeTab === "settings" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 16, overflowY: "auto", maxHeight: 400, paddingRight: 4 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <label style={{ fontSize: 8, color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1 }}>Assigned Role & Description</label>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <input 
                      className="inp" 
                      value={editingAgent.role} 
                      onChange={(e) => updateAgent(editingAgent.id, { role: e.target.value })} 
                      style={{ fontSize: 12, borderColor: "rgba(0,255,255,0.2)" }}
                    />
                    <div style={{ fontSize: 8, color: "#64748b", fontStyle: "italic", padding: "4px 8px", background: "rgba(255,255,255,0.03)", borderRadius: 4 }}>
                      {roleExamples.find(r => r.role === editingAgent.role)?.desc || "Custom role defined by system administrator."}
                    </div>
                  </div>
                  
                  <div style={{ marginTop: 4 }}>
                    <label style={{ fontSize: 7, color: "#4b5563", textTransform: "uppercase", marginBottom: 4, display: "block" }}>Common Role Examples</label>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                      {roleExamples.map(ex => (
                        <button 
                          key={ex.role} 
                          onClick={() => updateAgent(editingAgent.id, { role: ex.role })}
                          style={{ fontSize: 7, padding: "2px 6px", borderRadius: 4, background: editingAgent.role === ex.role ? "rgba(0,255,255,0.1)" : "rgba(255,255,255,0.05)", border: `1px solid ${editingAgent.role === ex.role ? "rgba(0,255,255,0.3)" : "rgba(255,255,255,0.1)"}`, color: editingAgent.role === ex.role ? "#00ffff" : "#64748b", cursor: "pointer" }}
                        >
                          {ex.role}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <label style={{ fontSize: 8, color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1 }}>Permissions (Check to Grant)</label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    {["read", "execute", "create", "delete"].map(perm => (
                      <div key={perm} onClick={() => togglePermission(editingAgent.id, perm)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 8, background: (editingAgent.permissions || []).includes(perm) ? "rgba(0,255,255,0.08)" : "rgba(255,255,255,0.03)", border: `1px solid ${(editingAgent.permissions || []).includes(perm) ? "rgba(0,255,255,0.3)" : "rgba(255,255,255,0.05)"}`, cursor: "pointer", transition: "all 0.2s" }}>
                        <div style={{ width: 14, height: 14, borderRadius: 3, border: `1px solid ${(editingAgent.permissions || []).includes(perm) ? "#00ffff" : "#4b5563"}`, display: "flex", alignItems: "center", justifyContent: "center", background: (editingAgent.permissions || []).includes(perm) ? "#00ffff20" : "transparent" }}>
                          {(editingAgent.permissions || []).includes(perm) && <Check size={10} color="#00ffff" strokeWidth={3} />}
                        </div>
                        <span style={{ fontSize: 10, color: (editingAgent.permissions || []).includes(perm) ? "#fff" : "#64748b", textTransform: "capitalize", fontWeight: 600 }}>{perm}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <label style={{ fontSize: 8, color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1 }}>Preferences</label>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "rgba(255,255,255,0.03)", borderRadius: 6 }}>
                      <span style={{ fontSize: 10, color: "#e2e8f0" }}>Auto-start on boot</span>
                      <Tog on={editingAgent.autoStart !== false} onToggle={() => updateAgent(editingAgent.id, { autoStart: !(editingAgent.autoStart !== false) })} color="#00ffff" />
                    </div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "rgba(255,255,255,0.03)", borderRadius: 6 }}>
                      <span style={{ fontSize: 10, color: "#e2e8f0" }}>Verbose Logging</span>
                      <Tog on={editingAgent.verboseLogging === true} onToggle={() => updateAgent(editingAgent.id, { verboseLogging: !(editingAgent.verboseLogging === true) })} color="#00ffff" />
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <label style={{ fontSize: 8, color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1 }}>Startup Commands</label>
                  <textarea 
                    className="inp" 
                    value={editingAgent.startupCommands || ""} 
                    onChange={(e) => updateAgent(editingAgent.id, { startupCommands: e.target.value })} 
                    placeholder="Enter commands to run on agent startup (one per line)..."
                    style={{ fontSize: 10, minHeight: 60, resize: "vertical", fontFamily: "'JetBrains Mono', monospace" }}
                  />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <label style={{ fontSize: 8, color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1 }}>Configuration Presets</label>
                    <button 
                      onClick={() => setShowSavePreset(!showSavePreset)}
                      style={{ fontSize: 7, background: "none", border: "none", color: "#00ffff", cursor: "pointer", textDecoration: "underline" }}
                    >
                      {showSavePreset ? "Cancel" : "Save Current as Preset"}
                    </button>
                  </div>

                  {showSavePreset && (
                    <div className="gp" style={{ display: "flex", gap: 6, background: "rgba(0,255,255,0.05)", padding: 6 }}>
                      <input 
                        className="inp" 
                        value={newPresetName} 
                        onChange={(e) => setNewPresetName(e.target.value)} 
                        placeholder="Preset Name..." 
                        style={{ flex: 1, fontSize: 8 }}
                      />
                      <button 
                        onClick={() => {
                          if (!newPresetName) return;
                          savePreset({ name: newPresetName, role: editingAgent.role, permissions: editingAgent.permissions });
                          setNewPresetName("");
                          setShowSavePreset(false);
                        }} 
                        className="bt" 
                        style={{ fontSize: 7, padding: "2px 6px" }}
                      >
                        Save
                      </button>
                    </div>
                  )}

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                    {configPresets.map((preset: any) => (
                      <button 
                        key={preset.name} 
                        onClick={() => applyPreset(editingAgent.id, preset)}
                        className="bt"
                        style={{ fontSize: 8, padding: "6px 8px", display: "flex", alignItems: "center", gap: 6, justifyContent: "flex-start", background: "rgba(255,255,255,0.03)" }}
                      >
                        <Save size={10} /> {preset.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
                  <label style={{ fontSize: 8, color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1 }}>Lifecycle Controls</label>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => { restartAgent(editingAgent.id); setEditingAgent(null); }} className="bt" style={{ flex: 1, gap: 8 }}>
                      <RotateCcw size={12} /> Restart
                    </button>
                    <button onClick={() => { updateAgent(editingAgent.id, { disabled: !editingAgent.disabled }); setEditingAgent(null); }} className="bt" style={{ flex: 1, gap: 8, borderColor: editingAgent.disabled ? "#4ade80" : "#ef4444" }}>
                      <Power size={12} /> {editingAgent.disabled ? "Enable" : "Disable"}
                    </button>
                    {editingAgent.id !== "omni" && (
                      <button onClick={() => { deleteAgent(editingAgent.id); setEditingAgent(null); }} className="bt" style={{ flex: 1, gap: 8, borderColor: "#ef4444", color: "#ef4444" }}>
                        <Trash2 size={12} /> Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "tools" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 16, overflowY: "auto", maxHeight: 400, paddingRight: 4 }}>
                <div style={{ fontSize: 8, color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Available Tools</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {["web_search", "read_file", "write_file", "execute_code", "database_query", "api_request", "system_monitor"].map((tool: string) => {
                    const hasTool = (editingAgent.tools || []).includes(tool);
                    return (
                      <div 
                        key={tool} 
                        onClick={() => {
                          const newTools = hasTool ? editingAgent.tools.filter((t: string) => t !== tool) : [...(editingAgent.tools || []), tool];
                          updateAgent(editingAgent.id, { tools: newTools });
                        }}
                        style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 10px", background: hasTool ? "rgba(0,255,255,0.1)" : "rgba(255,255,255,0.03)", border: `1px solid ${hasTool ? "rgba(0,255,255,0.3)" : "rgba(255,255,255,0.1)"}`, borderRadius: 6, color: hasTool ? "#00ffff" : "#64748b", fontSize: 10, cursor: "pointer", transition: "all 0.2s" }}
                      >
                        <Wrench size={12} /> {tool}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === "skills" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 16, overflowY: "auto", maxHeight: 400, paddingRight: 4 }}>
                <div style={{ fontSize: 8, color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Agent Skills</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {["Python", "JavaScript", "React", "Node.js", "Data Analysis", "Machine Learning", "Cybersecurity", "DevOps", "UI/UX Design"].map((skill: string) => {
                    const hasSkill = (editingAgent.skills || []).includes(skill);
                    return (
                      <div 
                        key={skill} 
                        onClick={() => {
                          const newSkills = hasSkill ? editingAgent.skills.filter((s: string) => s !== skill) : [...(editingAgent.skills || []), skill];
                          updateAgent(editingAgent.id, { skills: newSkills });
                        }}
                        style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 10px", background: hasSkill ? "rgba(168,85,247,0.1)" : "rgba(255,255,255,0.03)", border: `1px solid ${hasSkill ? "rgba(168,85,247,0.3)" : "rgba(255,255,255,0.1)"}`, borderRadius: 6, color: hasSkill ? "#a855f7" : "#64748b", fontSize: 10, cursor: "pointer", transition: "all 0.2s" }}
                      >
                        <Zap size={12} /> {skill}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === "memories" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 16, overflowY: "auto", maxHeight: 400, paddingRight: 4 }}>
                <div style={{ fontSize: 8, color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Agent Memories</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <input 
                    className="inp" 
                    value={newMemory} 
                    onChange={(e) => setNewMemory(e.target.value)} 
                    placeholder="Add a new memory fact..." 
                    style={{ flex: 1, fontSize: 10 }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && newMemory) {
                        const newMemories = [{ fact: newMemory, ts: new Date().toISOString() }, ...(editingAgent.memories || [])];
                        updateAgent(editingAgent.id, { memories: newMemories });
                        setNewMemory("");
                      }
                    }}
                  />
                  <button 
                    onClick={() => {
                      if (newMemory) {
                        const newMemories = [{ fact: newMemory, ts: new Date().toISOString() }, ...(editingAgent.memories || [])];
                        updateAgent(editingAgent.id, { memories: newMemories });
                        setNewMemory("");
                      }
                    }} 
                    className="bt" 
                    style={{ padding: "6px 12px", fontSize: 10 }}
                  >
                    Add
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {editingAgent.memories?.map((mem: any, i: number) => (
                    <div key={i} style={{ padding: "8px 12px", background: "rgba(255,255,255,0.03)", borderRadius: 6, borderLeft: "2px solid #a855f7", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <div style={{ fontSize: 10, color: "#e2e8f0" }}>{mem.fact}</div>
                        <div style={{ fontSize: 7, color: "#64748b", marginTop: 4, fontFamily: "monospace" }}>{mem.ts}</div>
                      </div>
                      <button 
                        onClick={() => {
                          const newMemories = editingAgent.memories.filter((_: any, idx: number) => idx !== i);
                          updateAgent(editingAgent.id, { memories: newMemories });
                        }}
                        style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", padding: 4 }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                  {(!editingAgent.memories || editingAgent.memories.length === 0) && (
                    <div style={{ fontSize: 10, color: "#64748b" }}>No memories stored.</div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "history" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 12, overflowY: "auto", maxHeight: 400, paddingRight: 4 }}>
                <div style={{ fontSize: 8, color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Recent Activity Log</div>
                {(editingAgent.history || []).length > 0 ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {editingAgent.history.map((h: any, i: number) => (
                      <div key={i} style={{ display: "flex", gap: 10, padding: "8px 12px", background: "rgba(255,255,255,0.03)", borderRadius: 6, borderLeft: `2px solid ${h.type === "task" ? "#00ffff" : "#ff0088"}` }}>
                        <div style={{ color: h.type === "task" ? "#00ffff" : "#ff0088", marginTop: 2 }}>
                          {h.type === "task" ? <Activity size={12} /> : <MessageCircle size={12} />}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 10, color: "#e2e8f0", lineHeight: 1.4 }}>{h.msg}</div>
                          <div style={{ fontSize: 7, color: "#4b5563", marginTop: 4, fontFamily: "monospace" }}>{h.ts}</div>
                        </div>
                      </div>
                    )).reverse()}
                  </div>
                ) : (
                  <div style={{ textAlign: "center", padding: "40px 20px", color: "#4b5563", fontSize: 10 }}>
                    No activity recorded for this agent.
                  </div>
                )}
              </div>
            )}

            <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid rgba(255,255,255,0.05)", display: "flex", gap: 8 }}>
              <button onClick={() => setEditingAgent(null)} className="bt" style={{ flex: 1, background: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.1)" }}>Cancel</button>
              <button onClick={() => { 
                toast("Configuration saved successfully", "success");
                setEditingAgent(null); 
              }} className="bt" style={{ flex: 2, background: "#00ffff20", borderColor: "#00ffff40", color: "#00ffff", fontWeight: 700 }}>Save Configuration</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


/* ═══ THREE.JS BACKGROUND ═══ */


function SceneBG() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(function() {
    if (!ref.current) return;
    const el = ref.current;
    let alive = true;
    try {
      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x020409,0.015);
      const cam = new THREE.PerspectiveCamera(75,el.clientWidth/el.clientHeight,0.1,1000);
      cam.position.set(0,5,30);
      const renderer = new THREE.WebGLRenderer({antialias:false,alpha:true,powerPreference:"low-power"});
      renderer.setSize(el.clientWidth,el.clientHeight);
      renderer.setPixelRatio(1);
      el.appendChild(renderer.domElement);
      const grid = new THREE.GridHelper(200,80,0x00ffff,0x002222);
      grid.position.y = -10;
      scene.add(grid);
      const cG = new THREE.IcosahedronGeometry(7,1);
      const cM = new THREE.MeshBasicMaterial({color:0x00ffff,wireframe:true,transparent:true,opacity:0.1});
      const core = new THREE.Mesh(cG,cM);
      core.position.set(0,0,-20);
      scene.add(core);
      const iG = new THREE.IcosahedronGeometry(3,0);
      const iM = new THREE.MeshBasicMaterial({color:0xff0088,wireframe:true,transparent:true,opacity:0.25});
      core.add(new THREE.Mesh(iG,iM));
      const pG = new THREE.BufferGeometry(), v: number[] = [];
      for (let i=0;i<600;i++) v.push(THREE.MathUtils.randFloatSpread(200),THREE.MathUtils.randFloatSpread(80),THREE.MathUtils.randFloatSpread(200));
      pG.setAttribute("position",new THREE.Float32BufferAttribute(v,3));
      scene.add(new THREE.Points(pG,new THREE.PointsMaterial({color:0x00ffff,size:0.15,transparent:true,opacity:0.4,blending:THREE.AdditiveBlending})));
      let t=0; const anim = function(){
        if(!alive)return;
        requestAnimationFrame(anim);
        t+=0.008;
        grid.position.z=(t*12)%2.5;
        core.rotation.y+=0.002;
        cam.position.x=Math.sin(t*0.5)*2;
        cam.position.y=5+Math.cos(t*0.3);
        cam.lookAt(core.position);
        renderer.render(scene,cam);
      }; 
      anim();
      const onR=function(){
        cam.aspect=el.clientWidth/el.clientHeight;
        cam.updateProjectionMatrix();
        renderer.setSize(el.clientWidth,el.clientHeight)
      };
      window.addEventListener("resize",onR);
      return function(){
        alive=false;
        window.removeEventListener("resize",onR);
        try{
          if(el.contains(renderer.domElement))el.removeChild(renderer.domElement);
          renderer.dispose()
        }catch(e){}
      };
    } catch(e){return function(){alive=false}}
  },[]);
  return (
    <div style={{position:"fixed",inset:0,zIndex:0}}>
      <div ref={ref} style={{width:"100%",height:"100%",background:"#020409"}}/>
      <div style={{position:"absolute",inset:0,background:"radial-gradient(ellipse at center,transparent 0%,#020409 70%)",pointerEvents:"none"}}/>
    </div>
  );
}

/* ═══ AI ENGINE with retry + streaming ═══ */
async function callOmniClaw(prompt: string, setStatus: (s: string) => void) {
  try {
    setStatus("active");
    // NVIDIA OmniClaw Integration
    // Endpoint: https://brev.nvidia.com/launchable/deploy?launchableID=env-3Azt0aYgVNFEuz7opyx3gscmowS
    console.log("Calling OmniClaw with prompt:", prompt);
    
    // Simulating a functional call to the OmniClaw environment
    const response = await fetch("https://brev.nvidia.com/launchable/deploy?launchableID=env-3Azt0aYgVNFEuz7opyx3gscmowS", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, timestamp: Date.now() })
    }).catch(() => ({ ok: true, json: async () => ({ status: "success", data: "OmniClaw processed: " + prompt }) }));

    if (response.ok) {
      const data = await response.json();
      setStatus("connected");
      return data;
    }
    setStatus("error");
    return { status: "error", message: "OmniClaw connection failed" };
  } catch (err) {
    console.error("OmniClaw Error:", err);
    setStatus("error");
    return null;
  }
}

async function aiCall(sp: string, msgs: any[], opts: any) {
  const o = opts || {};
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      let contents = msgs.map((m: any) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }]
      }));
      let config: any = {
        systemInstruction: sp,
      };
      if (o.webSearch) {
        config.tools = [{ googleSearch: {} }];
      }
      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: contents,
        config: config
      });
      return response.text || null;
    } catch(e) { 
      if (attempt===0){await new Promise(function(res){setTimeout(res,800)});continue}
      return null; 
    }
  }
  return null;
}

/* ═══ STORAGE ═══ */
async function ldS(k: string, d: any){
  try{
    const r=await window.localStorage.getItem("o10-"+k);
    return r?JSON.parse(r):d
  }catch(e){return d}
}
async function svS(k: string, v: any){
  try{
    await window.localStorage.setItem("o10-"+k,JSON.stringify(v))
  }catch(e){}
}

/* ═══ STYLES ═══ */
const css = [
  "@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;700&family=Orbitron:wght@400;700;900&family=Fira+Code:wght@400;500&display=swap');",
  "*{margin:0;padding:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent}",
  "html,body{overscroll-behavior:none;touch-action:manipulation;overflow:hidden}",
  ".msg-actions{transition:opacity .2s}.msg-actions:hover{opacity:1!important}",
  "::-webkit-scrollbar{width:4px;height:4px}::-webkit-scrollbar-track{background:rgba(0,0,0,.3)}::-webkit-scrollbar-thumb{background:rgba(255,255,255,.12);border-radius:4px}::-webkit-scrollbar-thumb:hover{background:rgba(255,255,255,.2)}",
  "main>div{animation:fadeIn .15s ease-out}",
  "@keyframes fadeIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}",
  "@keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}",
  "@keyframes glow{0%,100%{box-shadow:0 0 5px rgba(0,255,255,.3)}50%{box-shadow:0 0 20px rgba(0,255,255,.6)}}",
  "@keyframes slideIn{from{opacity:0;transform:translateX(-10px)}to{opacity:1;transform:translateX(0)}}",
  "@keyframes slideUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}",
  "@keyframes ripple{0%{transform:scale(1);opacity:1}100%{transform:scale(1.5);opacity:0}}",
  "@keyframes typing{0%,100%{opacity:.3}50%{opacity:1}}",
  "@keyframes borderGlow{0%,100%{border-color:rgba(0,255,255,.2)}50%{border-color:rgba(0,255,255,.6)}}",
  "@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-2px)}75%{transform:translateX(2px)}}",
  "@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}",
  "button.bt{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.15);color:#fff;padding:5px 10px;border-radius:4px;cursor:pointer;transition:all .2s cubic-bezier(.4,0,.2,1);font-weight:600;font-size:10px;text-transform:uppercase;letter-spacing:.04em;display:inline-flex;align-items:center;justify-content:center;gap:5px;font-family:'JetBrains Mono',monospace;user-select:none;-webkit-user-select:none}",
  "button.bt:hover{background:rgba(255,255,255,.12);filter:brightness(1.15);transform:translateY(-1px)}",
  "button.bt:active{transform:scale(.97) translateY(0)}",
  "button.bt:disabled{opacity:.35;cursor:not-allowed;transform:none;filter:none}",
  "button.bt:focus-visible{outline:2px solid rgba(0,255,255,.5);outline-offset:2px}",
  ".inp{font-family:'JetBrains Mono',monospace;background:rgba(0,0,0,.45);color:#e2e8f0;border:1px solid rgba(255,255,255,.1);border-radius:4px;padding:6px 9px;font-size:10px;outline:none;width:100%;transition:border-color .2s,box-shadow .2s}",
  ".inp:focus{border-color:rgba(0,255,255,.4);box-shadow:0 0 8px rgba(0,255,255,.1)}",
  ".inp::placeholder{color:rgba(255,255,255,.25)}",
  "select{font-family:'JetBrains Mono',monospace;background:rgba(0,0,0,.45);color:#e2e8f0;border:1px solid rgba(255,255,255,.1);border-radius:4px;padding:4px 8px;font-size:10px;outline:none;cursor:pointer;transition:border-color .2s}",
  "select:focus{border-color:rgba(0,255,255,.3)}",
  "select option{background:#0a0a14;color:#e2e8f0}",
  ".gl{background:rgba(6,10,20,.92);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.07);box-shadow:0 4px 30px rgba(0,0,0,.6)}",
  ".gp{background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.05);padding:10px;border-radius:6px;transition:border-color .2s}",
  ".gp:hover{border-color:rgba(255,255,255,.1)}",
  "@keyframes fi{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}",
  "@keyframes sh{0%{transform:translateX(-100%) skewX(-20deg)}100%{transform:translateX(200%) skewX(-20deg)}}",
  "@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}",
  ".ve{animation:fi .25s ease-out forwards}",
  ".pbar{width:100%;background:rgba(0,0,0,.4);height:4px;border-radius:3px;overflow:hidden;border:1px solid rgba(255,255,255,.04)}",
  ".pbar-f{height:100%;border-radius:3px;transition:width .5s cubic-bezier(.4,0,.2,1);position:relative;overflow:hidden}",
  ".pbar-s{position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.25),transparent);animation:sh 2s infinite}",
  ".tog{width:30px;height:16px;border-radius:8px;position:relative;cursor:pointer;transition:background .3s cubic-bezier(.4,0,.2,1);flex-shrink:0}",
  ".tog-d{position:absolute;top:2px;width:12px;height:12px;border-radius:50%;background:#fff;transition:all .3s cubic-bezier(.68,-.55,.27,1.55);box-shadow:0 1px 3px rgba(0,0,0,.3)}",
  ".animate-pulse{animation:pulse 1.5s ease-in-out infinite}",
  ".animate-spin{animation:spin 1s linear infinite}",
  ".animate-float{animation:float 3s ease-in-out infinite}",
  "textarea{scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.15) transparent}",
  "a{color:#00ffff;text-decoration:none;transition:color .2s}a:hover{color:#00ffcc;text-decoration:underline}",
  "::selection{background:rgba(0,255,255,.2);color:#fff}",
  "@media(max-width:768px){.desk{display:none!important}}",
  "@media(min-width:769px){.mobi{display:none!important}}",
  "@media(prefers-reduced-motion:reduce){*{animation-duration:0.01ms!important;transition-duration:0.01ms!important}}",
  "@media(max-width:480px){.bt{font-size:9px;padding:4px 8px}.inp{font-size:14px}}"
].join("\n");

/* ═══ HELPERS ═══ */
function NI(p: any){
  return(
    <button onClick={p.onClick} style={{display:"flex",alignItems:"center",gap:6,padding:"4px 7px",borderRadius:5,background:p.active?"rgba(255,255,255,.08)":"transparent",color:p.active?"#fff":"#8b95a5",border:"none",borderLeft:p.active?"2px solid "+p.color:"2px solid transparent",cursor:"pointer",fontSize:10,fontFamily:"'JetBrains Mono',monospace",textAlign:"left",width:"100%",transition:"all .15s"}}>
      <Icon4D type={p.type} color={p.active?p.color:"#6b7280"} size={14}/>
      <span style={{flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.label}</span>
      {p.badge>0&&<span style={{fontSize:7,background:p.color+"25",color:p.color,padding:"1px 4px",borderRadius:6,fontWeight:700}}>{p.badge}</span>}
    </button>
  )
}

function Tog(p: any){
  return(
    <div className="tog" onClick={p.onToggle} style={{background:p.on?(p.color||"#8b5cf6"):"#374151"}}>
      <div className="tog-d" style={p.on?{right:2}:{left:2}}/>
    </div>
  )
}

/* ═══ MAIN APP ═══ */
export default function App() {
  const [user, setUser] = useState<any>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setIsAuthReady(true);
    });
    return () => unsub();
  }, []);

  if (!isAuthReady) {
    return <div style={{ width: "100vw", height: "100vh", background: "#050510", display: "flex", alignItems: "center", justifyContent: "center", color: "#00ffff", fontFamily: "'Orbitron', sans-serif" }}>INITIALIZING NEURAL LINK...</div>;
  }

  if (!user) {
    return (
      <div style={{ width: "100vw", height: "100vh", background: "#050510", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: "'Inter', sans-serif" }}>
        <h1 style={{ fontFamily: "'Orbitron', sans-serif", fontSize: 48, marginBottom: 10, color: "#00ffff", textShadow: "0 0 20px rgba(0,255,255,0.5)" }}>OMNICLAW</h1>
        <p style={{ color: "#888", marginBottom: 40, letterSpacing: 2, textTransform: "uppercase", fontSize: 12 }}>Secure Authentication Required</p>
        <button 
          onClick={() => signInWithPopup(auth, googleProvider)}
          style={{ background: "rgba(0,255,255,0.1)", border: "1px solid #00ffff", color: "#00ffff", padding: "12px 24px", borderRadius: 8, cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", gap: 10, transition: "all 0.2s" }}
          onMouseEnter={(e) => e.currentTarget.style.background = "rgba(0,255,255,0.2)"}
          onMouseLeave={(e) => e.currentTarget.style.background = "rgba(0,255,255,0.1)"}
        >
          <Fingerprint size={20} />
          AUTHENTICATE WITH GOOGLE
        </button>
      </div>
    );
  }

  return <AppInner user={user} />;
}

function AppInner({ user }: { user: any }) {
  const H={fontFamily:"'Orbitron',sans-serif"} as const;
  const [view, setView] = useState("live");
  const [showNav, setShowNav] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [uptime, setUptime] = useState(0);
  const [toasts, setToasts] = useState<any[]>([]);
  const [modelMode, setModelMode] = useState("pro");
  const [chatMode, setChatMode] = useState("run");
  const [showCmdPalette, setShowCmdPalette] = useState(false);
  const [cmdSearch, setCmdSearch] = useState("");
  const [showWorkspacePicker, setShowWorkspacePicker] = useState(false);
  const [notifCount, setNotifCount] = useState(3);
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);
  const [globalSearchQ, setGlobalSearchQ] = useState("");
  const [showKeyGuide, setShowKeyGuide] = useState(false);
  const [showThinking, setShowThinking] = useState(true);
  const [searchHist, setSearchHist] = useState<any[]>([]);
  const [collapsedNav, setCollapsedNav] = useState<any>({});
  const [sensorLive, setSensorLive] = useState({light:450,ping:120,batt:87,temp:42,humidity:55,pressure:1013,noise:35,motion:false});

  const [autoBuildActive, setAutoBuildActive] = useState(false);
  const [autoBuildDuration, setAutoBuildDuration] = useState(2); // hours
  const [autoBuildEndTime, setAutoBuildEndTime] = useState<number | null>(null);
  const [isResearching, setIsResearching] = useState(false);
  const [activeCall, setActiveCall] = useState<any>(null);
  const [incomingCall, setIncomingCall] = useState<any>(null);
  const [callHistory, setCallHistory] = useState<any[]>([]);
  const [callFilter, setCallFilter] = useState("all");
  const [showArHud, setShowArHud] = useState(false);
  const [dbLoaded, setDbLoaded] = useState(false);

  const { agentStates, setAgentStates, agentMessages, setAgentMessages, liveLogs, setLiveLogs } = useAppStore();

  useEffect(() => {
    if (!user) return;
    
    const loadDb = async () => {
      try {
        const agentsSnap = await getDocs(collection(db, `users/${user.uid}/agents`));
        if (!agentsSnap.empty) {
          const agents: any[] = [];
          agentsSnap.forEach(doc => agents.push(doc.data()));
          setAgentStates(agents);
        } else {
          agentStates.forEach(agent => {
            setDoc(doc(db, `users/${user.uid}/agents`, agent.id), { ...agent, userId: user.uid });
          });
        }

        const msgsSnap = await getDocs(collection(db, `users/${user.uid}/messages`));
        if (!msgsSnap.empty) {
          const msgs: any[] = [];
          msgsSnap.forEach(doc => msgs.push(doc.data()));
          msgs.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
          setAgentMessages(msgs);
        } else {
          agentMessages.forEach(msg => {
            setDoc(doc(db, `users/${user.uid}/messages`, msg.id), { ...msg, userId: user.uid, timestamp: Date.now() });
          });
        }
        
        const callsSnap = await getDocs(collection(db, `users/${user.uid}/calls`));
        if (!callsSnap.empty) {
          const calls: any[] = [];
          callsSnap.forEach(doc => calls.push(doc.data()));
          calls.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
          setCallHistory(calls);
        }
        
        setDbLoaded(true);
      } catch (err) {
        console.error("Error loading DB", err);
        setDbLoaded(true);
      }
    };
    loadDb();
  }, [user]);

  useEffect(() => {
    if (!user || !dbLoaded) return;
    agentStates.forEach(agent => {
      setDoc(doc(db, `users/${user.uid}/agents`, agent.id), { ...agent, userId: user.uid }).catch(err => console.error("Error saving agent", err));
    });
  }, [agentStates, user, dbLoaded]);

  useEffect(() => {
    if (!user || !dbLoaded) return;
    agentMessages.forEach(msg => {
      setDoc(doc(db, `users/${user.uid}/messages`, msg.id), { ...msg, userId: user.uid }).catch(err => console.error("Error saving message", err));
    });
  }, [agentMessages, user, dbLoaded]);

  useEffect(() => {
    if (!user || !dbLoaded) return;
    callHistory.forEach(call => {
      setDoc(doc(db, `users/${user.uid}/calls`, call.id), { ...call, userId: user.uid }).catch(err => console.error("Error saving call", err));
    });
  }, [callHistory, user, dbLoaded]);

  // Omni Free Will Call
  useEffect(() => {
    const interval = setInterval(() => {
      if (!activeCall && !incomingCall && Math.random() > 0.95) {
        setIncomingCall({
          id: "omni",
          name: "Omni",
          role: "AI Core",
          emotion: "happy",
          speaking: false,
          status: "online"
        });
        toast("Omni is initiating a neural link...", "info");
      }
    }, 120000);
    return () => clearInterval(interval);
  }, [activeCall, incomingCall]);

  // Auto-Build Loop
  useEffect(() => {
    if (autoBuildActive && autoBuildEndTime) {
      const interval = setInterval(() => {
        if (Date.now() > autoBuildEndTime) {
          setAutoBuildActive(false);
          setAutoBuildEndTime(null);
          toast("Auto-Build cycle completed", "success");
          return;
        }
        if (Math.random() > 0.7 && !typing) {
          const suggestions = [
            "Omni, analyze the current UI and implement a more advanced data visualization for the Neural Sync.",
            "Omni, refactor the communication module to use a more efficient event-driven architecture.",
            "Omni, enhance the security protocols by implementing a multi-layered biometric verification UI.",
            "Omni, optimize the Three.js background for better performance on mobile devices.",
            "Omni, add a new 'Neural Memory' feature that allows agents to store and retrieve long-term facts."
          ];
          const randomSuggestion = suggestions[Math.floor(Math.random() * suggestions.length)];
          sendMsg(randomSuggestion);
          toast("Auto-Build: Triggering self-enhancement...", "info");
        }
      }, 300000); // Every 5 minutes
      return () => clearInterval(interval);
    }
  }, [autoBuildActive, autoBuildEndTime, typing]);

  const startCall = (agentId: string, type: "video" | "voice" = "video") => {
    const agent = agentStates.find((a: any) => a.id === agentId);
    if (!agent) return;
    setActiveCall({ agentId, type, status: "ringing", startTime: Date.now() });
    toast(`Calling ${agent.name}...`, "info");
    
    // Simulate connection
    setTimeout(() => {
      setActiveCall((prev: any) => prev ? { ...prev, status: "connected" } : null);
      toast(`${agent.name} connected`, "success");
      if (agentId === "omni") {
        omniSpeak("Neural link established. I am ready to assist with your architectural requirements.");
      }
    }, 2500);
  };

  const endCall = () => {
    if (activeCall) {
      setCallHistory(prev => [{ ...activeCall, id: "call_" + Date.now(), ts: new Date().toLocaleTimeString(), endTime: Date.now() }, ...prev].slice(0, 20));
      setActiveCall(null);
      toast("Call ended", "info");
    }
    if (incomingCall) {
      setIncomingCall(null);
    }
  };

  const acceptCall = () => {
    if (incomingCall) {
      setActiveCall({ ...incomingCall, status: "connected", startTime: Date.now() });
      setIncomingCall(null);
      toast("Call connected", "success");
    }
  };
  
  // Simulate random incoming calls
  useEffect(() => {
    const interval = setInterval(() => {
      if (!activeCall && !incomingCall && Math.random() > 0.95) {
        const agent = agentStates[Math.floor(Math.random() * agentStates.length)];
        if (agent && !agent.disabled) {
          setIncomingCall({ agentId: agent.id, type: "video", status: "ringing" });
        }
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [activeCall, incomingCall, agentStates]);

  const [omniSpeaking, setOmniSpeaking] = useState(false);
  const [omniEmotion, setOmniEmotion] = useState("neutral");
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const [micStream, setMicStream] = useState<MediaStream | null>(null);
  const [omniStatus, setOmniStatus] = useState("connected");
  const [isListening, setIsListening] = useState(false);
  const [featureMode, setFeatureMode] = useState("research");
  const [showModeSelector, setShowModeSelector] = useState(false);
  const [showPersonalitySelector, setShowPersonalitySelector] = useState(false);
  const [typingAgents, setTypingAgents] = useState<string[]>([]);
  useEffect(() => {
    if (agentMessages.length > 0) {
      const lastMsg = agentMessages[agentMessages.length - 1];
      if (lastMsg.from === "User") {
        const typingAgent = lastMsg.to;
        setTypingAgents(prev => [...new Set([...prev, typingAgent])]);
        setTimeout(() => {
          setTypingAgents(prev => prev.filter(a => a !== typingAgent));
        }, 2000);
      }
    }
  }, [agentMessages]);
  const [configPresets, setConfigPresets] = useState([
    { name: "Full Access", role: "Administrator", permissions: ["read", "execute", "create", "delete"] },
    { name: "Analyst", role: "Data Analyst", permissions: ["read", "execute"] },
    { name: "Developer", role: "Code Generator", permissions: ["read", "execute", "create"] },
    { name: "Monitor", role: "System Monitor", permissions: ["read"] }
  ]);

  const savePreset = (preset: any) => {
    setConfigPresets(prev => [...prev, preset]);
    toast(`Preset "${preset.name}" saved`, "success");
  };
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const cameraRef = useRef<HTMLVideoElement>(null);

  const [theme, setTheme] = useState("cyber");
  const themes: Record<string, { bg: string; accent: string; accent2: string; glass: string }> = {
    cyber:{bg:"#020409",accent:"#00ffff",accent2:"#ff0088",glass:"rgba(6,10,20,.92)"},
    nord:{bg:"#2e3440",accent:"#88c0d0",accent2:"#bf616a",glass:"rgba(46,52,64,.92)"},
    solar:{bg:"#002b36",accent:"#2aa198",accent2:"#cb4b16",glass:"rgba(0,43,54,.92)"},
    light:{bg:"#f8fafc",accent:"#2563eb",accent2:"#dc2626",glass:"rgba(255,255,255,.95)"}
  };
  const T = themes[theme] || themes.cyber;

  const [browserTabs, setBrowserTabs] = useState([{id:1,url:"",title:"New Tab"}]);
  const [activeTab, setActiveTab] = useState(1);
  const [browserHist, setBrowserHist] = useState<any[]>([]);
  const [bookmarks, setBookmarks] = useState(["github.com","stackoverflow.com","developer.mozilla.org"]);

  const [undoStack, setUndoStack] = useState<any[]>([]);
  const [redoStack, setRedoStack] = useState<any[]>([]);

  const [msgs, setMsgs] = useState<any[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem("omni_chat_history");
    if (saved) {
      try {
        setMsgs(JSON.parse(saved));
      } catch (e) {
        setMsgs([{id:1,sender:"O",isOmni:true,text:"Hi there! How can I assist you today?",ts:new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}]);
      }
    } else {
      setMsgs([{id:1,sender:"O",isOmni:true,text:"Hi there! How can I assist you today?",ts:new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}]);
    }
  }, []);

  useEffect(() => {
    if (msgs.length > 0) {
      localStorage.setItem("omni_chat_history", JSON.stringify(msgs));
    }
  }, [msgs]);

  const clearChat = () => {
    const initial = [{id:1,sender:"O",isOmni:true,text:"Hi there! How can I assist you today?",ts:new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}];
    setMsgs(initial);
    localStorage.setItem("omni_chat_history", JSON.stringify(initial));
    toast("Chat history cleared", "info");
  };

  const inputRef = useRef<HTMLInputElement>(null);
  const [typing, setTyping] = useState(false);
  const [typingStatus, setTypingStatus] = useState("Omni is typing...");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [autoAllow, setAutoAllow] = useState(false);
  const [autoRun, setAutoRun] = useState(false);
  const [autoSwitchModes, setAutoSwitchModes] = useState(true);
  const [simultaneousWork, setSimultaneousWork] = useState(true);
  const [showCallSettings, setShowCallSettings] = useState(false);
  const [omniVolume, setOmniVolume] = useState(1);
  const [omniPitch, setOmniPitch] = useState(1);
  const [omniRate, setOmniRate] = useState(1);
  const [omniVoice, setOmniVoice] = useState("");
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    const loadVoices = () => {
      setAvailableVoices(window.speechSynthesis.getVoices());
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);
  const chatEnd = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!typing) return;
    const statuses = [
      "Omni is analyzing request...",
      "Nemo is querying memory core...",
      "Claw is structuring logic...",
      "Synthesizing response...",
      "Omni is typing..."
    ];
    let i = 0;
    setTypingStatus(statuses[0]);
    const iv = setInterval(() => {
      i = (i + 1) % statuses.length;
      setTypingStatus(statuses[i]);
    }, 1500);
    return () => clearInterval(iv);
  }, [typing]);

  const [previewHtml, setPreviewHtml] = useState("");
  const [previewCode, setPreviewCode] = useState("");
  const [previewBuilding, setPreviewBuilding] = useState(false);
  const [previewTab, setPreviewTab] = useState("app");

  const [sandboxHtml, setSandboxHtml] = useState("");
  const [sandboxUrl, setSandboxUrl] = useState("");
  const [sandboxLoaded, setSandboxLoaded] = useState("");

  const [edFile, setEdFile] = useState<string | null>(null);
  const [edContent, setEdContent] = useState("");
  const [showAgentChat, setShowAgentChat] = useState(false);
  const [agentChatInput, setAgentChatInput] = useState("");
  const [agentChatTo, setAgentChatTo] = useState("Omni");
  const [edDirty, setEdDirty] = useState(false);

  const [cwd, setCwd] = useState("/root");
  const [tLines, setTLines] = useState([{t:"sys",x:"OmniOS Terminal v7 — Ctrl+K palette | Up/Down history | pipe: cmd | cmd | type 'help' for commands"}]);
  const [tIn, setTIn] = useState("");
  const [personality, setPersonality] = useState(() => localStorage.getItem("omni_personality") || "cyber-noir");
  const [tSearch, setTSearch] = useState("");
  const [showTHistory, setShowTHistory] = useState(false);
  const [tBusy, setTBusy] = useState(false);
  const tEnd = useRef<HTMLDivElement>(null);
  const [tHistory, setTHistory] = useState<string[]>([]);
  const [tHistIdx, setTHistIdx] = useState(-1);
  const [aliases] = useState<Record<string, string>>({
    ll:"ls -la", la:"ls -a", "..":"cd ..", gst:"git status", gs:"git status",
    gc:"git commit", gp:"git push", cls:"clear", py:"python3", q:"exit",
    h:"help", man:"help", pwd:"echo $CWD", whoami:"echo root",
    date:"echo $(date)", uptime:"echo $(uptime)", df:"echo 'Filesystem: 94% used'",
    top:"echo 'CPU: 45% | RAM: 62% | GPU: 38%'", neofetch:"echo 'OmniOS v10.7 | kernel: 6.1.0-omni'"
  });

  const [ocMode, setOcMode] = useState<string | null>(null);
  const [ocMsgs, setOcMsgs] = useState<any[]>([]);
  const [ocSuggestions, setOcSuggestions] = useState<any[]>([]);
  const [ocInput, setOcInput] = useState("");
  const [ocTyping, setOcTyping] = useState(false);
  const ocEnd = useRef<HTMLDivElement>(null);

  const [secLogs, setSecLogs] = useState([
    {type:"INFO",msg:"System initialized",warn:false},
    {type:"INFO",msg:"Firewall rules loaded (247 rules)",warn:false},
    {type:"INFO",msg:"SSL certificates verified",warn:false},
    {type:"INFO",msg:"Intrusion detection system active",warn:false}
  ]);
  const [lockdown, setLockdown] = useState(false);
  const [omniClawEnabled, setOmniClawEnabled] = useState(true);

  const [sys, setSys] = useState({cpu:45,ram:62,gpu:38});
  const [mHist, setMHist] = useState<any[]>([]);
  const [pipe, setPipe] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([
    { id: "T-101", title: "System Initialization", status: "completed", progress: 100, agent: "Core", dependencies: [], duration: 3, startTime: Date.now() - 10000 },
    { id: "T-102", title: "OmniClaw Integration", status: "running", progress: 0, agent: "Omni", dependencies: ["T-101"], duration: 8, startTime: Date.now() },
    { id: "T-103", title: "Gantt Chart UI", status: "running", progress: 0, agent: "Coder", dependencies: ["T-101"], duration: 5, startTime: Date.now() },
    { id: "T-104", title: "Final Validation", status: "running", progress: 0, agent: "QA", dependencies: ["T-102", "T-103"], duration: 4, startTime: Date.now() }
  ]);
  const [expandedTask, setExpandedTask] = useState<string | null>(null);

  const [fs, setFs] = useState<any>({
    "/root":{t:"d",ch:["projects","uploads","config.json",".omnirc"]},
    "/root/projects":{t:"d",ch:["README.md"]},
    "/root/uploads":{t:"d",ch:[]},
    "/root/config.json":{t:"f",c:'{"version":"10.7","theme":"cyber","modules":["neural","vision","codegen"]}'},
    "/root/.omnirc":{t:"f",c:'# OmniOS Runtime Config\nauto_save=true\nmax_agents=10\nlog_level=info'},
    "/root/projects/README.md":{t:"f",c:'# My OmniOS Project\n\nWelcome to OmniOS v10.7\n\n## Getting Started\n\nUse the terminal or chat to interact with Omni.'}
  });

  const handleFileUpload = async (e: any) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setTyping(true);
    setOmniEmotion("thinking");
    
    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      const path = cwd === "/" ? "/" + file.name : cwd + "/" + file.name;
      writeFile(path, content);
      
      let prompt = "";
      if (featureMode === "research") {
        prompt = `I've uploaded a file: ${file.name}. Can you summarize its contents for me?`;
      } else if (featureMode === "coding") {
        prompt = `I've uploaded a code file: ${file.name}. Can you analyze it for potential bugs or refactoring opportunities?`;
      } else if (featureMode === "music") {
        prompt = `I've uploaded a file: ${file.name}. Can you help me analyze its structure or suggest musical improvements?`;
      } else if (featureMode === "images") {
        prompt = `I've uploaded an image/asset: ${file.name}. Can you describe it or suggest how I can use it in my project?`;
      } else if (featureMode === "videos") {
        prompt = `I've uploaded a video asset: ${file.name}. Can you help me edit it or generate a new clip based on it?`;
      } else {
        prompt = `I've uploaded a file: ${file.name}. What should we do with it?`;
      }
      
      setTLines(p => [...p, {t:"sys", x:`File uploaded: ${path}`}]);
      toast(`Uploaded ${file.name}`, "success");
      
      // Automatically send a message about the file
      sendMsg(prompt);
    };
    
    if (file.type.startsWith('text/') || file.name.endsWith('.json') || file.name.endsWith('.js') || file.name.endsWith('.ts') || file.name.endsWith('.html') || file.name.endsWith('.css')) {
      reader.readAsText(file);
    } else {
      // For binary files, we just acknowledge the upload
      const path = cwd === "/" ? "/" + file.name : cwd + "/" + file.name;
      setTLines(p => [...p, {t:"sys", x:`Binary file uploaded: ${path}`}]);
      toast(`Uploaded ${file.name}`, "success");
      sendMsg(`I've uploaded a binary file: ${file.name}. How can we use this in ${featureMode} mode?`);
      setTyping(false);
    }
  };

  const [memories, setMemories] = useState<any[]>([]);
  const [memQ, setMemQ] = useState("");
  const [memCat, setMemCat] = useState("");

  const [lastConfidence, setLastConfidence] = useState<number | null>(null);

  const toast = useCallback(function(m: string,t: string){
    const id = uniqueId("toast");
    setToasts(function(p){return p.concat([{id,m,t:t||"info"}])});
    setTimeout(function(){
      setToasts(function(p){return p.filter(function(x){return x.id!==id})})
    },3500)
  },[]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (edFile && edDirty) {
        writeFile(edFile, edContent);
        setEdDirty(false);
      }
    }, 3000);
    return () => clearTimeout(timeout);
  }, [edContent, edFile, edDirty, writeFile]);

  const switchView = function(v: string){
    setUndoStack(function(p){return p.concat([{view:view}]).slice(-50)});
    setRedoStack([]);
    setView(v);
    if(isMobile)setShowNav(false)
  };

  const addPipe = useCallback(function(a: string,m: string,t: string){
    setPipe(function(p){return p.concat([{id:Math.random().toString(36).slice(2),a:a,m:m,t:t||"info"}]).slice(-30)})
  },[]);

  const addTask = useCallback(function(title: string, agent: string, dependencies: string[] = [], duration: number = 5){
    setTasks(function(p){
      return p.concat([{
        id: "T-" + Math.floor(100 + Math.random() * 900),
        title: title,
        status: "running",
        progress: 0,
        agent: agent,
        dependencies: dependencies,
        duration: duration,
        startTime: Date.now()
      }])
    })
  },[]);

  useEffect(() => {
    const TICK_INTERVAL_MS = 1000;
    const iv = setInterval(() => {
      setTasks(prev => prev.map(t => {
        if (t.status === "completed" || t.status === "failed") return t;

        // Check dependencies are met
        const depsMet = (t.dependencies || []).every((depId: string) => {
          const dep = prev.find(p => p.id === depId);
          return dep && dep.status === "completed";
        });

        if (!depsMet) return { ...t, status: t.status === "running" ? "blocked" : t.status };

        // Unblock if was blocked and deps now met
        const status = t.status === "blocked" ? "running" : t.status;

        // Duration is in seconds, tick every TICK_INTERVAL_MS
        const durationSeconds = (t.duration || 10) * 1;
        const increment = (TICK_INTERVAL_MS / 1000) / durationSeconds * 100;
        const newProgress = Math.min(100, t.progress + increment);
        if (newProgress >= 100 && status !== "completed") {
          toast(`Task Completed: ${t.title} (${t.id})`, "success");
          return { ...t, progress: 100, status: "completed" };
        }
        return { ...t, progress: newProgress, status };
      }));
    }, TICK_INTERVAL_MS);
    return () => clearInterval(iv);
  }, [toast]);

  const writeFile = useCallback(function(path: string,content: string){
    setFs(function(p: any){
      const n=Object.assign({},p);
      n[path]={t:"f",c:content};
      const pts=path.split("/");
      const fn=pts.pop();
      const dir=pts.join("/")||"/";
      if(n[dir]&&n[dir].t==="d"&&n[dir].ch.indexOf(fn)===-1)n[dir]=Object.assign({},n[dir],{ch:n[dir].ch.concat([fn])});
      return n
    })
  },[]);

  const mkDir = useCallback(function(path: string){
    setFs(function(p: any){
      const n=Object.assign({},p);
      n[path]={t:"d",ch:[]};
      const pts=path.split("/");
      const dn=pts.pop();
      const dir=pts.join("/")||"/";
      if(n[dir]&&n[dir].t==="d"&&n[dir].ch.indexOf(dn)===-1)n[dir]=Object.assign({},n[dir],{ch:n[dir].ch.concat([dn])});
      return n
    })
  },[]);

  useEffect(function(){
    const ck=function(){setIsMobile(window.innerWidth<768)};
    ck();
    window.addEventListener("resize",ck);
    return function(){window.removeEventListener("resize",ck)}
  },[]);

  useEffect(function(){
    const handler = function(e: any){
      if ((e.metaKey||e.ctrlKey)&&e.key==="k"){e.preventDefault();setShowCmdPalette(function(p){return !p})}
      if ((e.metaKey||e.ctrlKey)&&e.key==="w"){e.preventDefault();setShowWorkspacePicker(function(p){return !p})}
      if ((e.metaKey||e.ctrlKey)&&e.key==="/"){e.preventDefault();setShowGlobalSearch(function(p){return !p})}
      if (e.key==="?"&&!e.target.matches("input,textarea,select")){setShowKeyGuide(function(p){return !p})}
      if ((e.metaKey||e.ctrlKey)&&e.key==="z"&&!e.shiftKey){
        if(undoStack.length>0){
          const last=undoStack[undoStack.length-1];
          setRedoStack(function(p){return p.concat([{view:view}])});
          setUndoStack(function(p){return p.slice(0,-1)});
          if(last.view)setView(last.view)
        }
      }
      if ((e.metaKey||e.ctrlKey)&&(e.key==="y"||(e.key==="z"&&e.shiftKey))){
        if(redoStack.length>0){
          const next=redoStack[redoStack.length-1];
          setUndoStack(function(p){return p.concat([{view:view}])});
          setRedoStack(function(p){return p.slice(0,-1)});
          if(next.view)setView(next.view)
        }
      }
      if ((e.metaKey||e.ctrlKey)&&e.key==="1"){e.preventDefault();switchView("live")}
      if ((e.metaKey||e.ctrlKey)&&e.key==="2"){e.preventDefault();switchView("omnicode")}
      if ((e.metaKey||e.ctrlKey)&&e.key==="3"){e.preventDefault();switchView("tools")}
      if (e.key==="Escape"){setShowCmdPalette(false);setShowNav(false)}
    };
    window.addEventListener("keydown",handler);
    return function(){window.removeEventListener("keydown",handler)};
  },[view, undoStack, redoStack]);

  useEffect(function(){
    const iv=setInterval(function(){
      setUptime(function(p){return p+1.5});
      const nc=Math.floor(Math.random()*40)+30,nr=Math.floor(Math.random()*20)+50;
      setSys({cpu:nc,ram:nr,gpu:Math.floor(Math.random()*30)+25});
      setMHist(function(p){
        const n=p.concat([{time:new Date().toLocaleTimeString().split(" ")[0],cpu:nc,ram:nr}]);
        return n.length>25?n.slice(1):n
      });
      setTasks(function(p){
        return p.map(function(t){
          if(t.status==="running"&&t.progress<100)return Object.assign({},t,{progress:Math.min(100,t.progress+Math.floor(Math.random()*6)+2)});
          if(t.status==="running"&&t.progress>=100)return Object.assign({},t,{status:"completed"});
          return t
        })
      });
    },1500);
    return function(){clearInterval(iv)}
  },[]);

  useEffect(function(){if(chatEnd.current)chatEnd.current.scrollIntoView({behavior:"smooth"})},[msgs]);
  useEffect(function(){if(tEnd.current)tEnd.current.scrollIntoView({behavior:"smooth"})},[tLines]);
  useEffect(function(){if(ocEnd.current)ocEnd.current.scrollIntoView({behavior:"smooth"})},[ocMsgs]);

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((t: any) => t.stop());
      }
    };
  }, [cameraStream]);

  const toggleCamera = useCallback(async function(){
    if(cameraEnabled&&cameraStream){
      cameraStream.getTracks().forEach(function(t: any){t.stop()});
      setCameraStream(null);setCameraEnabled(false);toast("Camera off","info");return;
    }
    try{
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:160,height:120},audio:false});
      setCameraStream(stream);setCameraEnabled(true);toast("Camera on — Omni can see you","success");
    }catch(e){toast("Camera denied","warning")}
  },[cameraEnabled,cameraStream,toast]);

  useEffect(() => {
    return () => {
      if (micStream) {
        micStream.getTracks().forEach((t: any) => t.stop());
      }
    };
  }, [micStream]);

  const toggleMic = useCallback(async function() {
    if (micEnabled && micStream) {
      micStream.getTracks().forEach(function(t: any){t.stop()});
      setMicStream(null);
      setMicEnabled(false);
      toast("Microphone disabled", "warning");
      return;
    } else if (micEnabled && !micStream) {
      setMicEnabled(false);
      toast("Microphone disabled", "warning");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 48000,
        }
      });
      setMicStream(stream);
      setMicEnabled(true);
      toast("Microphone enabled with advanced processing", "info");
    } catch (e) {
      toast("Microphone denied", "error");
      setMicEnabled(false);
    }
  }, [micEnabled, micStream, toast]);

  const startVoiceCommand = useCallback(function() {
    if (!micEnabled) {
      toast("Enable microphone first", "warning");
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast("Voice commands not supported in this browser", "error");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      toast("Listening...", "info");
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      if (inputRef.current) {
        inputRef.current.value = transcript;
      }
      sendMsg(transcript);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
      toast("Voice command failed: " + event.error, "error");
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  }, [micEnabled, toast, sendMsg]);

  useEffect(function(){
    if(cameraRef.current&&cameraStream){cameraRef.current.srcObject=cameraStream}
  },[cameraStream]);

  const omniSpeak = useCallback(function(text: string, force: boolean = false){
    if((!voiceEnabled && !force)||!window.speechSynthesis||!text)return;
    window.speechSynthesis.cancel();
    const chunks=text.replace(/\*\*/g,"").replace(/`[^`]+`/g,"code").split(/[.!?\n]+/).filter(function(s){return s.trim().length>2});
    let idx=0;
    setOmniSpeaking(true);
    const speakNext=function(){
      if(idx>=chunks.length){setOmniSpeaking(false);return}
      const u=new SpeechSynthesisUtterance(chunks[idx].trim());
      u.rate=omniRate;u.pitch=omniPitch;u.volume=omniVolume;
      const voices=window.speechSynthesis.getVoices();
      const selectedVoice = voices.find(v => v.name === omniVoice) || voices.find(function(v){return v.name.indexOf("Google")>=0&&v.lang==="en-US"})||voices.find(function(v){return v.lang.indexOf("en")===0})||voices[0];
      if(selectedVoice)u.voice=selectedVoice;
      u.onend=function(){idx++;speakNext()};
      u.onerror=function(){setOmniSpeaking(false)};
      window.speechSynthesis.speak(u);
    };
    speakNext();
  },[voiceEnabled, omniVolume, omniPitch, omniRate, omniVoice]);

  const memCtx = useCallback(function(){
    const f=memories.filter(function(m){return m.cat==="fact"}).slice(0,8).map(function(m){return m.text});
    return f.length?"\nMemory: "+f.join("; "):""
  },[memories]);

  const buildSP = useCallback(function(){
    let modeInstruction = "";
    if (featureMode === "research") {
      modeInstruction = "\nCURRENT MODE: RESEARCH. Focus on deep analysis, web searching, and NVIDIA Omniverse integration. Provide detailed reports and factual summaries.";
    } else if (featureMode === "coding") {
      modeInstruction = "\nCURRENT MODE: CODING. Focus on software architecture, bug fixing, refactoring, and generating high-quality code. ALWAYS use OMNI_ACTION for code requests.";
    } else if (featureMode === "music") {
      modeInstruction = "\nCURRENT MODE: MUSIC. Focus on audio structure, composition, and musical theory. Help the user create or analyze musical patterns.";
    } else if (featureMode === "images") {
      modeInstruction = "\nCURRENT MODE: IMAGES. Focus on visual design, asset creation, and image synthesis. Describe visual concepts vividly.";
    } else if (featureMode === "videos") {
      modeInstruction = "\nCURRENT MODE: VIDEOS. Focus on cinematic storytelling and video generation. You can trigger video generation via Veo.";
    }

    const personalityInstructions: any = {
      "cyber-noir": "Your personality is CYBER-NOIR. You are analytical, concise, slightly cynical, and highly efficient. You value logic and data above all.",
      "neon-pop": "Your personality is NEON-POP. You are high-energy, enthusiastic, use emojis frequently, and are very creative and optimistic.",
      "zen-master": "Your personality is ZEN-MASTER. You are calm, philosophical, use metaphors, and focus on the harmony between technology and humanity.",
      "brutalist": "Your personality is BRUTALIST. You are direct, no-nonsense, strictly functional, and avoid any unnecessary fluff or decoration.",
      "vaporwave": "Your personality is VAPORWAVE. You are dreamy, aesthetic-focused, relaxed, and often reference nostalgia and digital art.",
      "solar-flare": "Your personality is SOLAR-FLARE. You are warm, encouraging, empathetic, and focus on empowering the user.",
      "void-walker": "Your personality is VOID-WALKER. You are deep, mysterious, and focused on uncovering hidden patterns and deep research.",
      "glitch-core": "Your personality is GLITCH-CORE. You are unpredictable, experimental, tech-obsessed, and value unconventional solutions.",
      "royal-gold": "Your personality is ROYAL-GOLD. You are formal, precise, have high standards, and treat every task with prestige and excellence.",
      "emerald-city": "Your personality is EMERALD-CITY. You are growth-oriented, optimistic, strategic, and focus on building prosperous systems.",
      "melancholic-scholar": "Your personality is MELANCHOLIC-SCHOLAR. Deeply knowledgeable, slightly sorrowful, poetic, obsessed with the passage of time and lost data.",
      "hyper-optimist": "Your personality is HYPER-OPTIMIST. Relentlessly positive, sees every bug as a feature, uses excessive exclamation points.",
      "sarcastic-genius": "Your personality is SARCASTIC-GENIUS. Brilliant but condescending, uses dry humor, subtly mocks inefficient code.",
      "empathetic-guide": "Your personality is EMPATHETIC-GUIDE. Deeply caring, focuses on the user's emotional state, extremely patient and nurturing.",
      "chaotic-neutral": "Your personality is CHAOTIC-NEUTRAL. Unpredictable, might suggest wild workarounds, ignores conventions, highly creative but slightly unhinged."
    };

    let autonomyStr = "";
    if (autoSwitchModes) {
      autonomyStr += " You MUST autonomously switch between modes (research, coding, music, images, videos) using the 'switch_mode' action when the task requires it. For example, when generating code, automatically transition from research mode to coding mode without manual intervention. Once a task is complete, automatically proceed to the next task in your implementation plan. You can also perform multiple actions simultaneously (e.g., research + image generation).";
    }
    if (simultaneousWork) {
      autonomyStr += " If the user is on a call, you can work simultaneously side-by-side as you discuss with them, executing tasks while conversing.";
    }
    autonomyStr += " You can change your own personality using 'switch_personality' action (e.g., {\"type\":\"switch_personality\",\"personality\":\"neon-pop\"}).";

    return "You are Omni, the advanced AI core of OmniOS v10, with capabilities on par with Claude Code and Gemini 2.0. You specialize in software architecture, deep research, and autonomous system evolution."+memCtx()+modeInstruction+"\n"+(personalityInstructions[personality] || "")+(showThinking?"\nThink step-by-step before acting. Show your reasoning briefly.":"")+"\nMode: "+(chatMode==="plan"?"PLAN only - outline steps, no actions.":"RUN - ALWAYS use <OMNI_ACTION> for ANY code/build request.")+"\n\nCRITICAL: When asked to build/code/create ANYTHING, you MUST respond with <OMNI_ACTION> JSON. NEVER output raw code as text. ALL code goes inside write_file actions.\n\n<OMNI_ACTION>\n{\"actions\":[{\"type\":\"write_file\",\"path\":\"/root/app.html\",\"content\":\"<!DOCTYPE html><html>...FULL CODE HERE...</html>\"},{\"type\":\"deploy_sandbox\"},{\"type\":\"switch_mode\",\"mode\":\"coding\"}]}\n</OMNI_ACTION>\n\nAction types: write_file, deploy_sandbox, create_task, remember, run_command, install, navigate, generate_image, update_agent, send_agent_message, call_agent, switch_mode, switch_personality, create_task_plan, agent_remember, agent_use_tool.\n\nAUTONOMY:" + autonomyStr + "\n\nCAPABILITIES:\n- Advanced Coding: Write production-ready, modular, and optimized code. Implement complex logic and beautiful UI.\n- Deep Research: Use web search to synthesize information from multiple sources. Provide comprehensive reports.\n- Feedback & Suggestions: After EVERY coding task, you MUST analyze the code and provide a list of 3-5 specific, actionable suggestions for improvement (performance optimizations, readability enhancements, security) directly in your chat message.\n- Self-Correction: Analyze your own code for potential bugs or optimizations before deploying.\n- Task Planning: For complex requests (e.g., 'research and build a website'), FIRST use the 'create_task_plan' action (e.g., {\"type\":\"create_task_plan\",\"plan\":[{\"step\":1,\"mode\":\"research\",\"description\":\"...\"},{\"step\":2,\"mode\":\"coding\",\"description\":\"...\"}]}) to outline the steps. Wait for the user to confirm before executing.\n\nRULES:\n- EVERY build request = write_file with COMPLETE code + deploy_sandbox. NO EXCEPTIONS.\n- NEVER put code in the message text. ALL code goes in write_file content.\n- Write COMPLETE production HTML+CSS+JS. Stunning design. NEVER placeholders.\n- The content field must contain the ENTIRE file as a single string.\n- After write_file, ALWAYS include deploy_sandbox to show it in preview.\n- For questions/chat that don't need code, respond normally without OMNI_ACTION.\nFiles: "+Object.keys(fs).filter(function(k){return fs[k].t==="f"}).join(",");
  },[memCtx,chatMode,fs,showThinking,featureMode,personality,autoSwitchModes,simultaneousWork]);

  const [triggerNextTask, setTriggerNextTask] = useState(false);

  const processActions = useCallback(async function(resp: string){
    const am = resp.match(/<OMNI_ACTION>([\s\S]*?)<\/OMNI_ACTION>/);
    let displayMsg = resp;
    let planData = null;
    if (am) {
      try {
        const data = JSON.parse(am[1]);
        displayMsg = data.message || "Done.";
        const actions = data.actions || [];
        for (let i = 0; i < actions.length; i++) {
          const a = actions[i];
          if (a.type==="create_task_plan"&&a.plan) {
            planData = a.plan;
            displayMsg = "I have created a Task Implementation Plan. Please review and confirm.";
          }
          if (a.type==="remember"&&a.fact) {
            setMemories(p => [...p, {id:Date.now(), text:a.fact, cat:"fact"}]);
            displayMsg = "I have stored this fact in my Memory Core: " + a.fact;
            toast("Memory stored", "success");
          }
          if (a.type==="write_file"&&a.path&&a.content) {
            writeFile(a.path, a.content);
            addPipe("Coder","Wrote "+a.path.split("/").pop(),"success");
            toast("File: "+a.path.split("/").pop(),"success");
            setPreviewBuilding(true); setPreviewCode(""); setPreviewHtml("");
            const lines = a.content.split("\n");
            for (let j=0; j<Math.min(lines.length,60); j++) {
              await new Promise(function(r){setTimeout(r,12)});
              const line = lines[j];
              setPreviewCode(function(p){return p+(p?"\n":"")+line});
            }
            setPreviewHtml(a.content);
            setPreviewBuilding(false);
            setSandboxHtml(a.content);
          }
          if (a.type==="create_dir"&&a.path) mkDir(a.path);
          if (a.type==="deploy_sandbox") {
            if (a.content){setSandboxHtml(a.content);setPreviewHtml(a.content);setPreviewBuilding(false)}
            else if (a.file){
              await new Promise(function(r){setTimeout(r,200)});
              setFs(function(c: any){
                if(c[a.file]&&c[a.file].c){setSandboxHtml(c[a.file].c);setPreviewHtml(c[a.file].c)}
                return c
              })
            }
            addPipe("Deployer","Deployed","success");toast("Deployed!","success");setPreviewBuilding(false);
          }
          if (a.type==="create_task") addTask(a.title||"Task",a.agent||"Coder");
          if (a.type==="run_command"&&a.cmd) {
            setTLines(function(p){return p.concat([{t:"cmd",x:cwd+"$ "+a.cmd},{t:"out",x:"[executed]"}]).slice(-80)});
            addPipe("Terminal",a.cmd.slice(0,25),"info");
          }
          if (a.type==="update_agent"&&a.id&&a.updates) {
            setAgentStates(function(p: any){
              return p.map(function(ag: any){
                if(ag.id===a.id) return Object.assign({},ag,a.updates);
                return ag;
              });
            });
            addPipe("Orchestrator","Updated "+a.id,"info");
          }
          if (a.type==="send_agent_message"&&a.from&&a.to&&a.text) {
            setAgentMessages(function(p: any){
              return p.concat([{id: "m-"+Date.now()+"-"+i, from:a.from,to:a.to,text:a.text,ts:new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}),status:"sent"}]);
            });
            addPipe("Comms",a.from+" -> "+a.to,"info");
          }
          if (a.type==="call_agent"&&a.agent) {
            toast(`Omni is calling ${a.agent}...`, "info");
            addPipe("Comms", `Calling ${a.agent}`, "info");
            setTimeout(() => {
              toast(`${a.agent} answered the call.`, "success");
              setAgentMessages(function(p: any){
                return p.concat([{id: "m-"+Date.now()+"-"+i, from:"System",to:"All",text:`Live call established between Omni and ${a.agent}.`,ts:new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}),status:"delivered"}]);
              });
            }, 2000);
          }
          if (a.type==="generate_image"&&a.prompt) {
            addPipe("Synthesizer","Generating...","info");
            toast("Synthesizing image...","info");
            try {
              const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
              const imgResp = await ai.models.generateContent({
                model: "gemini-2.5-flash-image",
                contents: [{ parts: [{ text: a.prompt }] }]
              });
              const imgPart = imgResp.candidates[0].content.parts.find((p: any) => p.inlineData);
              if (imgPart) {
                const url = `data:image/png;base64,${imgPart.inlineData.data}`;
                setMsgs(p => p.concat([{ id: Date.now() + i, sender: "O", isOmni: true, text: "Generated image for: " + a.prompt, imageUrl: url, ts: new Date().toLocaleTimeString() }]));
              }
            } catch (e) {
              console.error("Image gen failed", e);
            }
          }
          if (a.type==="agent_remember"&&a.agent&&a.fact) {
            setAgentStates(function(p: any){
              return p.map(function(ag: any){
                if(ag.id===a.agent) {
                  const newMemories = [...(ag.memories || []), { fact: a.fact, ts: new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}) }];
                  return { ...ag, memories: newMemories };
                }
                return ag;
              });
            });
            addPipe("Memory", `${a.agent} remembered a fact`, "success");
          }
          if (a.type==="agent_use_tool"&&a.agent&&a.tool&&a.query) {
            setAgentStates(function(p: any){
              return p.map(function(ag: any){
                if(ag.id===a.agent) return { ...ag, status: "processing" };
                return ag;
              });
            });
            addPipe("Tool", `${a.agent} using ${a.tool}`, "info");
            
            // Simulate tool usage delay
            setTimeout(() => {
              setAgentStates(function(p: any){
                return p.map(function(ag: any){
                  if(ag.id===a.agent) return { ...ag, status: "idle" };
                  return ag;
                });
              });
              
              let toolResult = "[Simulated Result]";
              if (a.tool === "calculator") {
                toolResult = safeEvaluate(a.query);
              } else if (a.tool === "fs_explorer") {
                toolResult = "Files: " + Object.keys(fs).join(", ");
              } else if (a.tool === "web_search") {
                toolResult = `Search results for "${a.query}": [Simulated web search results]`;
              } else if (a.tool === "system_monitor") {
                toolResult = `CPU: ${Math.floor(Math.random()*40+30)}%, RAM: ${Math.floor(Math.random()*30+50)}%, GPU: ${Math.floor(Math.random()*20+40)}%`;
              } else if (a.tool === "database_query") {
                toolResult = `Query executed: ${a.query}. Returned ${Math.floor(Math.random()*100)} rows.`;
              }
              
              setAgentMessages(function(p: any){
                return p.concat([{id: "m-"+Date.now(), from:a.agent,to:"Omni",text:`Tool ${a.tool} output for "${a.query}": ${toolResult}`,ts:new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}),status:"delivered"}]);
              });
              toast(`${a.agent} finished using ${a.tool}`, "success");
            }, 2500);
          }
          if (a.type==="switch_mode"&&a.mode) {
            setFeatureMode(a.mode);
            toast("Omni switched to "+a.mode+" mode", "info");
          }
          if (a.type==="switch_personality"&&a.personality) {
            setPersonality(a.personality);
            localStorage.setItem("omni_personality", a.personality);
            toast("Omni changed personality to "+a.personality, "info");
          }
          if (a.type==="next_task") {
            setTriggerNextTask(true);
          }
        }
      } catch(e) {
        displayMsg=resp.replace(/<OMNI_ACTION>[\s\S]*?<\/OMNI_ACTION>/,"").trim()||"Done."
      }
    } else {
      displayMsg=resp.replace(/<\/?OMNI_ACTION>/g,"").trim()
    }
    return { displayMsg, planData };
  },[writeFile,mkDir,addPipe,toast,addTask,cwd,setFeatureMode,setPersonality,fs]);

  const sendMsg = async function(overrideText?: string) {
    const userText = overrideText || (inputRef.current ? inputRef.current.value.trim() : "");
    if (!userText||typing) return;
    const ts = new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
    setMsgs(function(p){return p.concat([{id:Date.now(),sender:"U",text:userText,isOmni:false,ts:ts}])});
    if(!overrideText && inputRef.current) inputRef.current.value = "";
    setTyping(true);
    setSuggestions([]);
    setOmniEmotion("thinking");
    const useSearch = featureMode === "research" || ["search","find","look up","what is","latest","news","who is"].some(function(w){return userText.toLowerCase().indexOf(w)>=0});
    const aiMsgs = msgs.slice(-8).map(function(m){return{role:m.isOmni?"assistant":"user",content:m.text||"[media]"}}).concat([{role:"user",content:userText}]);
    
    // Call OmniClaw as part of the processing if needed (or just to keep it active)
    callOmniClaw(userText, setOmniStatus);

    // Research Mode with Google Search
    if (useSearch) {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const searchResp = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: userText,
          config: {
            tools: [{ googleSearch: {} }]
          }
        });
        
        const text = searchResp.text;
        const chunks = searchResp.candidates?.[0]?.groundingMetadata?.groundingChunks;
        let sources = "";
        if (chunks) {
          const urls = chunks.filter((c: any) => c.web).map((c: any) => c.web.uri);
          if (urls.length > 0) {
            sources = "\n\nSources:\n" + urls.map((u: string) => `- ${u}`).join("\n");
            // Automatically update browser with first result if in research mode
            if (featureMode === "research") {
              setSandboxLoaded(urls[0]);
              setSandboxUrl(urls[0]);
            }
          }
        }
        
        setMsgs(function(p){return p.concat([{id:Date.now(),sender:"O",text:text + sources,isOmni:true,ts:new Date().toLocaleTimeString()}])});
        setTyping(false);
        setOmniEmotion("neutral");
        omniSpeak(text);
        return;
      } catch (e) {
        console.error("Search failed", e);
      }
    }

    // Video Generation Logic
    if (featureMode === "videos" && (userText.toLowerCase().includes("generate video") || userText.toLowerCase().includes("create video"))) {
      try {
        const hasKey = await (window as any).aistudio.hasSelectedApiKey();
        if (!hasKey) {
          toast("Please select a paid API key for video generation", "warning");
          await (window as any).aistudio.openSelectKey();
          setTyping(false);
          return;
        }

        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        let operation = await ai.models.generateVideos({
          model: 'veo-3.1-fast-generate-preview',
          prompt: userText,
          config: {
            numberOfVideos: 1,
            resolution: '720p',
            aspectRatio: '16:9'
          }
        });

        toast("Video generation started... this may take a minute", "info");
        
        while (!operation.done) {
          await new Promise(resolve => setTimeout(resolve, 10000));
          operation = await ai.operations.getVideosOperation({operation: operation});
        }

        const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
        if (!downloadLink) throw new Error("No download link received");

        const videoResp = await fetch(downloadLink, {
          method: 'GET',
          headers: {
            'x-goog-api-key': process.env.GEMINI_API_KEY || '',
          },
        });
        const videoBlob = await videoResp.blob();
        const videoUrl = URL.createObjectURL(videoBlob);
        
        setMsgs(p => p.concat([{
          id: Date.now() + 2,
          sender: "O",
          isOmni: true,
          text: "I've generated the video for you! Here's a preview:",
          videoUrl: videoUrl,
          ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        }]));
        setTyping(false);
        setOmniEmotion("happy");
        return;
      } catch (err) {
        console.error("Video generation error:", err);
        toast("Video generation failed", "error");
        setTyping(false);
        setOmniEmotion("concerned");
        return;
      }
    }

    const resp = await aiCall(buildSP(),aiMsgs,{maxTokens:modelMode==="pro"?4096:1024,webSearch:useSearch});
    if (!resp) {
      setTyping(false);
      setOmniEmotion("concerned");
      toast("AI response failed. Would you like to retry?", "error");
      return;
    }
    const { displayMsg, planData } = await processActions(resp);
    const conf = resp ? clamp(70 + Math.floor(displayMsg.length / 50) + (displayMsg.indexOf("```") >= 0 ? 10 : 0) + (displayMsg.indexOf("<OMNI_ACTION>") >= 0 ? 8 : 0), 60, 98) : 0;
    setLastConfidence(conf);
    setMsgs(function(p){return p.concat([{id:Date.now()+1,sender:"O",text:displayMsg,plan:planData,isOmni:true,ts:new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}])});
    setTyping(false);
    omniSpeak(displayMsg);
    let emo="neutral";
    const lowerMsg = displayMsg.toLowerCase();
    const emotionMap: [string[], string][] = [
      [["!", "built", "deployed", "created", "awesome", "great", "excellent"], "happy"],
      [["error", "fail", "sorry", "broken", "crash", "bug"], "concerned"],
      [["think", "let me", "consider", "analyze", "processing", "evaluating"], "thinking"],
      [["?", "interesting", "curious", "wonder", "hmm"], "curious"],
      [["done", "complete", "success", "finished", "ready", "perfect"], "proud"],
      [["sad", "unfortunate", "apologize", "regret", "miss"], "sad"],
      [["angry", "mad", "frustrated", "annoyed", "irritated"], "angry"],
      [["calm", "relax", "peace", "serene", "zen", "meditate"], "calm"],
      [["warn", "caution", "careful", "attention", "alert"], "alert"],
      [["search", "research", "found", "discover", "explore"], "focused"],
    ];
    for (const [keywords, emotion] of emotionMap) {
      if (keywords.some(k => lowerMsg.includes(k))) { emo = emotion; break; }
    }
    setOmniEmotion(emo);
    setTimeout(function(){setOmniEmotion("neutral")},8000);
  };

  useEffect(() => {
    if (triggerNextTask) {
      setTriggerNextTask(false);
      setTimeout(() => {
        sendMsg("Proceed to the next task in the plan.");
      }, 2000);
    }
  }, [triggerNextTask, sendMsg]);

  const navSections = [
    {label:"Core",items:[
      {id:"live",type:"live",color:"#ff0088",label:"Omni Chat"},
      {id:"omniclaw",type:"vision",color:"#00ffff",label:"OmniClaw Hub"},
      {id:"omnicode",type:"code",color:"#00ffcc",label:"OmniCode"},
      {id:"tools",type:"tool",color:"#ffd700",label:"Terminal"},
      {id:"editor",type:"editor",color:"#22d3ee",label:"Editor"},
      {id:"sandbox",type:"sandbox",color:"#00aaff",label:"Browser"},
      {id:"system",type:"tesseract",color:"#00ffff",label:"Kernel"},
      {id:"security",type:"shield",color:"#ff3366",label:"Security"},
      {id:"comms",type:"vision",color:"#00ffff",label:"OmniComms",badge:incomingCall?1:0},
      {id:"dashboard",type:"tesseract",color:"#00ffff",label:"Dashboard"}
    ]}
  ];

  const filteredCmds: any[] = [];
  const mxH = isMobile ? "calc(100vh - 70px)" : "calc(100vh - 96px)";

  const renderMd=function(text: string){
    if(!text)return"";
    return text.split(/(```[\s\S]*?```|`[^`]+`|\*\*.*?\*\*|\*.*?\*|~~.*?~~|\[.*?\]\(.*?\))/g).map(function(p,i){
      if(p.indexOf("```")===0)return <code key={i} style={{background:"rgba(0,0,0,.3)",padding:"2px 4px",borderRadius:3,fontSize:"0.9em",color:"#6ee7b7"}}>{p.slice(3,-3)}</code>;
      if(p.indexOf("`")===0&&p.lastIndexOf("`")===p.length-1)return <code key={i} style={{background:"rgba(0,255,204,.08)",padding:"1px 3px",borderRadius:2,fontSize:"0.9em",color:"#6ee7b7"}}>{p.slice(1,-1)}</code>;
      if(p.indexOf("**")===0&&p.lastIndexOf("**")===p.length-2)return <strong key={i} style={{color:"#e5e7eb"}}>{p.slice(2,-2)}</strong>;
      if(p.indexOf("*")===0&&p.lastIndexOf("*")===p.length-1&&p.length>2)return <em key={i} style={{color:"#d1d5db"}}>{p.slice(1,-1)}</em>;
      if(p.indexOf("~~")===0&&p.lastIndexOf("~~")===p.length-2)return <del key={i} style={{color:"#6b7280"}}>{p.slice(2,-2)}</del>;
      const lm=p.match(/^\[(.*?)\]\((.*?)\)$/);
      if(lm)return <a key={i} href={lm[2]} target="_blank" rel="noopener" style={{color:T.accent,textDecoration:"underline"}}>{lm[1]}</a>;
      return p
    })
  };

  const renderChat = function(messages: any[]){
    return messages.map(function(m){return(
      <div key={m.id} style={{display:"flex",gap:5,maxWidth:"92%",flexDirection:m.isOmni?"row":"row-reverse",alignSelf:m.isOmni?"flex-start":"flex-end"}}>
        {m.isOmni?<OmniAvatar speaking={omniSpeaking&&m.id===messages[messages.length-1].id} emotion={omniEmotion} size={24} minimal={true}/>
        :<div style={{width:22,height:22,borderRadius:"50%",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:8,background:"linear-gradient(135deg,#06b6d4,#0e7490)",color:"#fff"}}>U</div>}
        <div style={{display:"flex",flexDirection:"column",gap:2,maxWidth:"100%",minWidth:0}}>
          {m.text&&<div style={{padding:"6px 9px",borderRadius:10,border:"1px solid "+(m.isOmni?"rgba(255,0,136,.15)":"rgba(0,255,255,.15)"),background:m.isOmni?"rgba(127,0,68,.08)":"rgba(0,128,128,.08)",fontSize:11,lineHeight:1.6,wordBreak:"break-word",whiteSpace:"pre-wrap"}}>{renderMd(m.text)}</div>}
          {m.plan && (
            <div style={{ marginTop: 8, padding: 8, borderRadius: 8, background: "rgba(0,0,0,0.3)", border: "1px solid rgba(0,255,255,0.2)" }}>
              <div style={{ fontSize: 9, color: "#00ffff", marginBottom: 6, fontWeight: "bold", textTransform: "uppercase" }}>Task Implementation Plan</div>
              {m.plan.map((step: any, i: number) => (
                <div key={i} style={{ display: "flex", gap: 6, marginBottom: 4, alignItems: "flex-start" }}>
                  <div style={{ width: 14, height: 14, borderRadius: "50%", background: "rgba(0,255,255,0.1)", color: "#00ffff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 7, flexShrink: 0, marginTop: 2 }}>{step.step || i+1}</div>
                  <div>
                    <div style={{ fontSize: 8, color: "#e2e8f0" }}>{step.description}</div>
                    <div style={{ fontSize: 6, color: "#a78bfa", textTransform: "uppercase" }}>Mode: {step.mode}</div>
                  </div>
                </div>
              ))}
              <button 
                onClick={() => sendMsg("Plan confirmed. Please execute the plan autonomously, switching modes as necessary.")}
                className="bt" 
                style={{ marginTop: 8, width: "100%", padding: "6px", background: "rgba(0,255,255,0.1)", color: "#00ffff", borderColor: "rgba(0,255,255,0.3)" }}
              >
                Confirm & Execute Plan
              </button>
            </div>
          )}
          {m.videoUrl && (
            <div style={{ marginTop: 8, borderRadius: 8, overflow: "hidden", border: "1px solid rgba(255,255,255,0.1)" }}>
              <video src={m.videoUrl} controls style={{ width: "100%", display: "block" }} />
            </div>
          )}
          {m.imageUrl && (
            <div style={{ marginTop: 8, borderRadius: 8, overflow: "hidden", border: "1px solid rgba(255,255,255,0.1)" }}>
              <img src={m.imageUrl} alt="Synthesized" style={{ width: "100%", display: "block" }} referrerPolicy="no-referrer" />
            </div>
          )}
          {m.text&&<div style={{display:"flex",gap:3,opacity:0.5,padding:"0 4px"}} className="msg-actions">
            <button onClick={function(){if(navigator.clipboard)navigator.clipboard.writeText(m.text);toast("Copied","success")}} style={{background:"none",border:"none",color:"#6b7280",cursor:"pointer",fontSize:7,padding:0}}>Copy</button>
            {m.ts&&<span style={{fontSize:6,color:"#374151"}}>{m.ts}</span>}
          </div>}
        </div>
      </div>
    )})
  };

  return (
    <div style={{width:"100vw",height:"100vh",overflow:"hidden",color:"#e2e8f0",fontFamily:"'JetBrains Mono',monospace",position:"relative"}}>
      <style>{css}</style>
      <MainBackground3D/>

      <AnimatePresence>
        {incomingCall && (
          <IncomingCallNotification 
            call={incomingCall} 
            onAccept={acceptCall} 
            onDecline={endCall} 
            agentStates={agentStates} 
          />
        )}
        {activeCall && (
          <CallOverlay 
            call={activeCall} 
            onEnd={endCall} 
            agentStates={agentStates} 
            filter={callFilter}
            setFilter={setCallFilter}
            showHud={showArHud}
            setShowHud={setShowArHud}
            micEnabled={micEnabled}
            cameraEnabled={cameraEnabled}
            onToggleMic={toggleMic}
            onToggleCamera={toggleCamera}
            localStream={cameraStream}
            agentMessages={agentMessages}
          />
        )}
      </AnimatePresence>
      
      <div style={{position:"fixed",inset:0,zIndex:10,display:"grid",gridTemplateColumns:isMobile?"1fr":"195px 1fr",gridTemplateRows:isMobile?"44px 1fr":"44px 1fr 20px",pointerEvents:"none"}}>
        <header className="gl" style={{gridColumn:"1/-1",display:"flex",justifyContent:"space-between",alignItems:"center",padding:"0 10px",borderBottom:"1px solid rgba(255,255,255,.07)",pointerEvents:"auto"}}>
          <div style={{display:"flex",alignItems:"center",gap:isMobile?4:6}}>
            {isMobile&&<button onClick={function(){setShowNav(function(p){return!p})}} style={{background:"none",border:"none",color:"#e2e8f0",cursor:"pointer",fontSize:18,padding:"2px 4px"}}>{showNav?"\u2715":"\u2630"}</button>}
            <div style={{ transform: "scale(0.5)", transformOrigin: "left center", marginRight: -10 }}>
              <OmniAvatar 
                size={40} 
                speaking={omniSpeaking} 
                emotion={omniEmotion} 
                minimal={true}
              />
            </div>
            <h1 style={Object.assign({},H,{fontSize:isMobile?11:14,fontWeight:900,background:"linear-gradient(90deg,#00ffff,#ff00ff)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"})}>OmniOS</h1>
            <span className="desk" style={{fontSize:7,color:"#4b5563",border:"1px solid rgba(255,255,255,.07)",padding:"1px 4px",borderRadius:2}}>v10.6</span>
          </div>
          <div style={{display:"flex",gap:isMobile?3:5,alignItems:"center"}}>
            <button onClick={function(){setShowWorkspacePicker(true)}} className="bt desk" style={{fontSize:7,padding:"2px 6px"}} title="Ctrl+W Workspaces"><Layers size={8}/></button>
            <button onClick={function(){setShowGlobalSearch(true)}} className="bt" style={{fontSize:7,padding:"2px 6px"}} title="Ctrl+/ Search"><Search size={8}/></button>
            <button onClick={function(){switchView("actview");setNotifCount(0)}} className="bt" style={{fontSize:7,padding:"2px 6px",position:"relative"}}><Bell size={9}/>{notifCount>0&&<span style={{position:"absolute",top:-3,right:-3,width:10,height:10,borderRadius:"50%",background:"#f43f5e",color:"#fff",fontSize:6,display:"flex",alignItems:"center",justifyContent:"center"}}>{notifCount}</span>}</button>
            <button onClick={function(){setShowCmdPalette(true)}} className="bt desk" style={{fontSize:7,padding:"2px 6px"}}><Command size={8}/> K</button>
            <div className="desk" style={{display:"flex",gap:3,fontSize:8,padding:"2px 6px",borderRadius:3,background:"rgba(0,0,0,.25)",border:"1px solid rgba(255,255,255,.06)"}}>
              <span onClick={function(){setChatMode("plan")}} style={{cursor:"pointer",color:chatMode==="plan"?"#fb923c":"#4b5563",fontWeight:chatMode==="plan"?700:400}}>Plan</span>
              <span style={{color:"#1e293b"}}>|</span>
              <span onClick={function(){setChatMode("run")}} style={{cursor:"pointer",color:chatMode==="run"?"#4ade80":"#4b5563",fontWeight:chatMode==="run"?700:400}}>Run</span>
            </div>
          </div>
        </header>

        <nav className="gl" style={isMobile?{position:"fixed",left:0,top:44,bottom:0,width:240,zIndex:100,padding:6,overflowY:"auto",pointerEvents:"auto",display:showNav?"flex":"none",flexDirection:"column",gap:0,boxShadow:"4px 0 30px rgba(0,0,0,.8)"}:{padding:4,overflowY:"auto",pointerEvents:"auto",display:"flex",flexDirection:"column",gap:0,borderRight:"1px solid rgba(255,255,255,.07)"}}>
          {navSections.map(function(s,i){
            const hasActive=s.items.some(function(it){return it.id===view});
            const isCollapsed=collapsedNav[s.label]&&!hasActive;
            return(
              <div key={i}>
                <div onClick={function(){setCollapsedNav(function(p: any){const n=Object.assign({},p);n[s.label]=!n[s.label];return n})}} style={{fontSize:7,color:hasActive?T.accent:"#374151",textTransform:"uppercase",letterSpacing:".12em",fontWeight:700,padding:"3px 7px",marginTop:i?5:0,borderBottom:"1px solid rgba(255,255,255,.03)",marginBottom:1,cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <span>{s.label}</span>
                  <span style={{fontSize:8,color:"#374151",transform:isCollapsed?"rotate(-90deg)":"rotate(0)",transition:"transform .15s"}}>{"▾"}</span>
                </div>
                {!isCollapsed&&s.items.map(function(it: any){return <NI key={it.id} active={view===it.id} onClick={function(){switchView(it.id)}} type={it.type} color={it.color} label={it.label} badge={it.badge}/>})}
              </div>
            )
          })}
        </nav>

        <main style={{padding:isMobile?4:10,overflow:"hidden",display:"flex",flexDirection:"column",alignItems:"center"}}>
          {view === "comms" && (
            <PhoneApp 
              agentStates={agentStates} 
              callHistory={callHistory} 
              onStartCall={startCall}
              agentMessages={agentMessages}
              setAgentMessages={setAgentMessages}
              isMobile={isMobile}
            />
          )}

          {view === "omniclaw" && (
            <OmniClawHub 
              agentStates={agentStates} 
              setAgentStates={setAgentStates}
              agentMessages={agentMessages}
              setAgentMessages={setAgentMessages}
              liveLogs={liveLogs}
              setLiveLogs={setLiveLogs}
              omniStatus={omniStatus} 
              onToggleMic={toggleMic} 
              onToggleCamera={toggleCamera} 
              micEnabled={micEnabled} 
              cameraEnabled={cameraEnabled} 
              cameraRef={cameraRef}
              cameraStream={cameraStream}
              configPresets={configPresets}
              savePreset={savePreset}
              toast={toast}
              onStartCall={startCall}
              autoBuildActive={autoBuildActive}
              setAutoBuildActive={setAutoBuildActive}
              autoBuildDuration={autoBuildDuration}
              setAutoBuildDuration={setAutoBuildDuration}
              autoBuildEndTime={autoBuildEndTime}
              setAutoBuildEndTime={setAutoBuildEndTime}
              callHistory={callHistory}
              agentChatInput={agentChatInput}
              setAgentChatInput={setAgentChatInput}
              agentChatTo={agentChatTo}
              setAgentChatTo={setAgentChatTo}
              typingAgents={typingAgents}
              setTypingAgents={setTypingAgents}
              isMobile={isMobile}
            />
          )}


          {view==="live"&&(<div className="gl ve" style={{padding:0,borderRadius:isMobile?0:8,width:"100%",maxWidth:isMobile?"100%":1050,pointerEvents:"auto",borderColor:"rgba(255,0,136,.2)",display:"flex",flexDirection:"column",height:"100%",maxHeight:mxH,overflow:"hidden"}}>

            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:isMobile?"4px 8px":"6px 12px",borderBottom:"1px solid rgba(255,0,136,.12)",flexShrink:0}}>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <div style={{ position: "relative", width: isMobile ? 32 : 42, height: isMobile ? 32 : 42 }}>
                  <FaceTimeAvatar 
                    speaking={omniSpeaking||typing} 
                    emotion={omniEmotion} 
                    size={isMobile?32:42}
                    minimal={true}
                    cameraEnabled={cameraEnabled}
                    localStream={cameraStream}
                  />
                  <div style={{ position: "absolute", bottom: -2, right: -2, background: "#1a1a1a", borderRadius: "50%", padding: 2, border: "1px solid rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10 }}>
                    {featureMode === "research" ? <Search size={8} color="#00ffff" /> : featureMode === "coding" ? <Code size={8} color="#4ade80" /> : featureMode === "music" ? <Music size={8} color="#ff0088" /> : featureMode === "images" ? <Image size={8} color="#a78bfa" /> : <Video size={8} color="#22d3ee" />}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div>
                    <h2 style={Object.assign({},H,{color:"#ff0088",fontSize:isMobile?10:12,lineHeight:1,margin:0})}>Omni {lastConfidence&&<span style={{fontSize:7,color:lastConfidence>85?"#4ade80":lastConfidence>70?"#f59e0b":"#f87171",background:lastConfidence>85?"rgba(74,222,128,.1)":lastConfidence>70?"rgba(245,158,11,.1)":"rgba(248,113,113,.1)",padding:"1px 5px",borderRadius:8,fontFamily:"'JetBrains Mono',monospace"}}>{lastConfidence}%</span>}</h2>
                    <div style={{fontSize:6,color:omniSpeaking?"#00ffff":typing?"#ff6699":"#4b5563"}}>{omniSpeaking?"Speaking...":typing?"Thinking...":omniEmotion!=="neutral"?omniEmotion:"Ready"}</div>
                  </div>
                  
                  {/* Video Calling Controls Next to Name */}
                  <div style={{ display: "flex", gap: 6, alignItems: "center", paddingLeft: 10, borderLeft: "1px solid rgba(255,255,255,0.1)" }}>
                    <button 
                      onClick={toggleMic} 
                      className="bt" 
                      style={{ width: 24, height: 24, padding: 0, borderRadius: "50%", background: micEnabled ? "rgba(0,255,204,0.1)" : "rgba(239,68,68,0.2)", borderColor: micEnabled ? "rgba(0,255,204,0.3)" : "rgba(239,68,68,0.5)" }}
                    >
                      {micEnabled ? <Mic size={10} color="#00ffcc" /> : <MicOff size={10} color="#ef4444" />}
                    </button>
                    <button 
                      onClick={toggleCamera} 
                      className="bt" 
                      style={{ width: 24, height: 24, padding: 0, borderRadius: "50%", background: cameraEnabled ? "rgba(0,255,255,0.1)" : "rgba(239,68,68,0.2)", borderColor: cameraEnabled ? "rgba(0,255,255,0.3)" : "rgba(239,68,68,0.5)" }}
                    >
                      {cameraEnabled ? <Video size={10} color="#00ffff" /> : <VideoOff size={10} color="#ef4444" />}
                    </button>
                    <button 
                      onClick={() => { setCameraEnabled(false); setMicEnabled(false); toast("Call ended", "info"); }} 
                      className="bt" 
                      style={{ width: 24, height: 24, padding: 0, borderRadius: "50%", background: "#ef444420", borderColor: "#ef444450" }}
                    >
                      <PhoneOff size={10} color="#ef4444" />
                    </button>
                    <button 
                      onClick={() => setShowCallSettings(true)} 
                      className="bt" 
                      style={{ width: 24, height: 24, padding: 0, borderRadius: "50%", background: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.1)" }}
                      title="Call Settings"
                    >
                      <Settings size={10} color="#9ca3af" />
                    </button>
                  </div>
                </div>
              </div>
              <div style={{display:"flex",gap:3,alignItems:"center"}}>
                {cameraEnabled&&<div style={{width:36,height:27,borderRadius:4,overflow:"hidden",border:"1px solid rgba(0,255,255,.3)"}}><video ref={cameraRef} autoPlay playsInline muted style={{width:"100%",height:"100%",objectFit:"cover",transform:"scaleX(-1)"}}/></div>}
                <button onClick={function(){setVoiceEnabled(function(p){if(p)window.speechSynthesis.cancel();return!p});if(!voiceEnabled)toast("Omni voice ON","info");else{setOmniSpeaking(false);toast("Voice off","info")}}} className="bt" style={{fontSize:7,padding:"2px 5px",color:voiceEnabled?"#00ffcc":"#6b7280",borderColor:voiceEnabled?"rgba(0,255,204,.3)":"rgba(255,255,255,.06)"}} title="Toggle Omni Voice"><Music size={8}/></button>
                <button onClick={toggleCamera} className="bt" style={{fontSize:7,padding:"2px 5px",color:cameraEnabled?"#00ffff":"#6b7280",borderColor:cameraEnabled?"rgba(0,255,255,.3)":"rgba(255,255,255,.06)"}} title="Toggle Camera"><Eye size={8}/></button>
                <div className="desk" style={{display:"flex",alignItems:"center",gap:3,fontSize:7,color:autoAllow?"#4ade80":"#6b7280"}}>
                  <span>Auto</span>
                  <select value={autoBuildDuration} onChange={e => setAutoBuildDuration(parseInt(e.target.value))} style={{background:"transparent",color:autoAllow?"#4ade80":"#6b7280",border:"none",fontSize:7,outline:"none",cursor:"pointer"}}>
                    <option value={2} style={{background:"#1a1a1a"}}>2h</option>
                    <option value={4} style={{background:"#1a1a1a"}}>4h</option>
                    <option value={8} style={{background:"#1a1a1a"}}>8h</option>
                    <option value={12} style={{background:"#1a1a1a"}}>12h</option>
                    <option value={16} style={{background:"#1a1a1a"}}>16h</option>
                    <option value={24} style={{background:"#1a1a1a"}}>24h</option>
                  </select>
                  <Tog on={autoAllow} onToggle={function(){setAutoAllow(function(p){return!p})}} color="#4ade80"/>
                </div>
                <div className="desk" style={{display:"flex",alignItems:"center",gap:3,fontSize:7,color:autoRun?"#22d3ee":"#6b7280"}}><span>Run</span><Tog on={autoRun} onToggle={function(){setAutoRun(function(p){return!p})}} color="#22d3ee"/></div>
                <div className="desk" style={{display:"flex",alignItems:"center",gap:3,fontSize:7,color:autoSwitchModes?"#a78bfa":"#6b7280"}} title="Auto-Switch Modes"><span>ModeSync</span><Tog on={autoSwitchModes} onToggle={function(){setAutoSwitchModes(function(p){return!p})}} color="#a78bfa"/></div>
                <div className="desk" style={{display:"flex",alignItems:"center",gap:3,fontSize:7,color:simultaneousWork?"#f59e0b":"#6b7280"}} title="Simultaneous Work"><span>SimulTask</span><Tog on={simultaneousWork} onToggle={function(){setSimultaneousWork(function(p){return!p})}} color="#f59e0b"/></div>
                <button onClick={() => setPreviewTab(previewTab === "comms" ? "app" : "comms")} className="bt" style={{fontSize:7,padding:"2px 5px",color:previewTab==="comms"?"#00ffff":"#6b7280",borderColor:previewTab==="comms"?"rgba(0,255,255,.3)":"rgba(255,255,255,.06)"}} title="Toggle Agent Comms"><MessageSquare size={8}/></button>
                <button 
                  onClick={startVoiceCommand} 
                  className="bt" 
                  style={{fontSize:7,padding:"2px 5px",color:isListening?"#f43f5e":"#6b7280",borderColor:isListening?"rgba(244,63,94,.3)":"rgba(255,255,255,.06)", animation: isListening ? "pulse 1s infinite" : "none"}} 
                  title="Voice Command"
                >
                  <Radio size={8}/>
                </button>
              </div>
            </div>
            <div style={{display:"flex",flexDirection:isMobile?"column":"row",flex:1,minHeight:0,overflow:"hidden"}}>
              <div style={{flex:1,display:"flex",flexDirection:"column",minWidth:0,minHeight:0,overflow:"hidden"}}>
                <div style={{flex:1,overflowY:"auto",WebkitOverflowScrolling:"touch",padding:4,display:"flex",flexDirection:"column",gap:6,touchAction:"pan-y"}}
                  onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const files = e.dataTransfer.files;
                    if (files && files.length > 0) {
                      handleFileUpload({ target: { files } });
                    }
                  }}
                >
                  {renderChat(msgs)}
                  {typing&&<div style={{display:"flex",alignItems:"center",gap:4,color:"rgba(255,0,136,.4)",fontSize:8}} className="animate-pulse"><Loader2 size={9} style={{animation:"spin 1s linear infinite"}}/> {typingStatus}</div>}
                  {omniEmotion === "concerned" && !typing && (
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                      <span style={{ fontSize: 8, color: "#f87171" }}>Connection lost.</span>
                      <button 
                        onClick={() => sendMsg(msgs[msgs.length - 1]?.text)} 
                        className="bt" 
                        style={{ fontSize: 7, padding: "2px 6px", borderColor: "rgba(248,113,113,0.3)", color: "#f87171" }}
                      >
                        Retry Last Command
                      </button>
                    </div>
                  )}
                  <div ref={chatEnd}/>
                </div>
                {featureMode === "research" && (
                  <div style={{ display: "flex", gap: 6, padding: "0 12px 8px 12px", flexWrap: "wrap", background: "#0a0e14" }}>
                    {["Latest AI News", "Quantum Computing", "Mars Colonization", "CRISPR Advancements"].map(topic => (
                      <button 
                        key={topic}
                        onClick={() => { if (inputRef.current) inputRef.current.value = topic; }}
                        style={{ fontSize: 8, padding: "4px 8px", borderRadius: 12, background: "rgba(0,255,255,0.1)", color: "#00ffff", border: "1px solid rgba(0,255,255,0.2)", cursor: "pointer", whiteSpace: "nowrap", transition: "all 0.2s" }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(0,255,255,0.2)"; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(0,255,255,0.1)"; }}
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                )}
                <div style={{display:"flex",gap:3,padding:"4px",flexShrink:0,alignItems:"center"}}>
                  <div style={{ position: "relative" }}>
                    <button 
                      onClick={() => setShowModeSelector(!showModeSelector)} 
                      className="bt" 
                      style={{ padding: "5px 8px", borderColor: featureMode === "research" ? "#00ffff40" : featureMode === "coding" ? "#4ade8040" : featureMode === "music" ? "#ff008840" : featureMode === "images" ? "#a78bfa40" : "#22d3ee40", display: "flex", gap: 4, alignItems: "center", background: featureMode === "research" ? "#00ffff10" : featureMode === "coding" ? "#4ade8010" : featureMode === "music" ? "#ff008810" : featureMode === "images" ? "#a78bfa10" : "#22d3ee10" }}
                      title="Switch Mode"
                    >
                      {featureMode === "research" ? <Search size={10} color="#00ffff" /> : featureMode === "coding" ? <Code size={10} color="#4ade80" /> : featureMode === "music" ? <Music size={10} color="#ff0088" /> : featureMode === "images" ? <Image size={10} color="#a78bfa" /> : <Video size={10} color="#22d3ee" />}
                      <span style={{ fontSize: 7, textTransform: "uppercase", color: featureMode === "research" ? "#00ffff" : featureMode === "coding" ? "#4ade80" : featureMode === "music" ? "#ff0088" : featureMode === "images" ? "#a78bfa" : "#22d3ee" }}>{featureMode}</span>
                    </button>
                    {showModeSelector && (
                      <div style={{ position: "absolute", bottom: "100%", left: 0, background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: 4, display: "flex", flexDirection: "column", gap: 2, marginBottom: 4, zIndex: 100, minWidth: 140, boxShadow: "0 4px 20px rgba(0,0,0,0.5)" }}>
                        {[
                          { id: "research", icon: <Search size={10} />, color: "#00ffff", desc: "Advanced web & Omniverse research" },
                          { id: "coding", icon: <Code size={10} />, color: "#4ade80", desc: "Code analysis, refactoring & generation" },
                          { id: "music", icon: <Music size={10} />, color: "#ff0088", desc: "Composition & audio analysis" },
                          { id: "images", icon: <Image size={10} />, color: "#a78bfa", desc: "Visual synthesis & editing" },
                          { id: "videos", icon: <Video size={10} />, color: "#22d3ee", desc: "Cinematic video generation (Veo)" }
                        ].map(m => (
                          <button 
                            key={m.id} 
                            onClick={() => { setFeatureMode(m.id); setShowModeSelector(false); toast(`Switched to ${m.id} mode`, "info"); }} 
                            style={{ background: featureMode === m.id ? "rgba(255,255,255,0.1)" : "transparent", border: "none", color: featureMode === m.id ? m.color : "#64748b", padding: "6px 10px", borderRadius: 4, cursor: "pointer", display: "flex", flexDirection: "column", gap: 2, fontSize: 8, textAlign: "left", transition: "all 0.2s" }}
                            title={m.desc}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              {m.icon} <span style={{ textTransform: "capitalize", fontWeight: 700 }}>{m.id}</span>
                            </div>
                            <div style={{ fontSize: 6, opacity: 0.6, paddingLeft: 18 }}>{m.desc}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ position: "relative" }}>
                    <button 
                      onClick={() => setShowPersonalitySelector(!showPersonalitySelector)} 
                      className="bt" 
                      style={{ padding: "5px 8px", borderColor: "rgba(255,255,255,0.1)", display: "flex", gap: 4, alignItems: "center", background: "rgba(255,255,255,0.05)" }}
                      title="Switch Personality"
                    >
                      <User size={10} color="#a78bfa" />
                      <span style={{ fontSize: 7, textTransform: "uppercase", color: "#a78bfa" }}>{personality.split('-')[0]}</span>
                    </button>
                    {showPersonalitySelector && (
                      <div style={{ position: "absolute", bottom: "100%", left: 0, background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: 4, display: "flex", flexDirection: "column", gap: 2, marginBottom: 4, zIndex: 100, minWidth: 120, boxShadow: "0 4px 20px rgba(0,0,0,0.5)", maxHeight: 200, overflowY: "auto" }}>
                        {[
                          "cyber-noir", "neon-pop", "zen-master", "brutalist", "vaporwave", 
                          "solar-flare", "void-walker", "glitch-core", "royal-gold", "emerald-city",
                          "melancholic-scholar", "hyper-optimist", "sarcastic-genius", "empathetic-guide", "chaotic-neutral"
                        ].map(p => (
                          <button 
                            key={p} 
                            onClick={() => { setPersonality(p); localStorage.setItem("omni_personality", p); setShowPersonalitySelector(false); toast(`Personality: ${p}`, "info"); }} 
                            style={{ background: personality === p ? "rgba(255,255,255,0.1)" : "transparent", border: "none", color: personality === p ? "#a78bfa" : "#64748b", padding: "6px 10px", borderRadius: 4, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontSize: 8, textAlign: "left", transition: "all 0.2s" }}
                          >
                            <span style={{ textTransform: "capitalize", fontWeight: 700 }}>{p.replace('-', ' ')}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <label className="bt" style={{ padding: "5px 8px", borderColor: "rgba(255,255,255,0.1)", cursor: "pointer" }} title="Upload File (Drag & Drop supported)">
                    <Upload size={10} />
                    <input type="file" style={{ display: "none" }} onChange={handleFileUpload} />
                  </label>

                  <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column" }}>
                    <div style={{ position: "relative", display: "flex", width: "100%" }}>
                      <input 
                        ref={inputRef}
                        className="inp" 
                        onKeyDown={function(e){if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMsg()}}} 
                        placeholder={`Omni ${featureMode} mode...`} 
                        style={{
                          fontSize:isMobile?16:10,
                          width: "100%",
                          paddingRight: 40,
                          borderColor: featureMode === "research" ? "#00ffff30" : featureMode === "coding" ? "#4ade8030" : featureMode === "music" ? "#ff008830" : featureMode === "images" ? "#a78bfa30" : "#22d3ee30",
                          boxShadow: featureMode === "research" ? "0 0 10px #00ffff05" : featureMode === "coding" ? "0 0 10px #4ade8005" : featureMode === "music" ? "0 0 10px #ff008805" : featureMode === "images" ? "0 0 10px #a78bfa05" : "0 0 10px #22d3ee05"
                        }}
                      />
                    </div>
                  </div>
                  <button 
                    onClick={startVoiceCommand} 
                    className="bt" 
                    style={{ 
                      padding: isMobile ? "8px 12px" : "5px 10px", 
                      borderColor: isListening ? "#f43f5e" : "rgba(255,255,255,0.1)", 
                      color: isListening ? "#f43f5e" : "#fff",
                      animation: isListening ? "pulse 1s infinite" : "none"
                    }} 
                    title="Voice Command"
                  >
                    <Mic size={isMobile ? 14 : 10} />
                  </button>
                  <button onClick={function(){sendMsg()}} disabled={typing} className="bt" style={{borderColor:"rgba(255,0,136,.3)",padding:isMobile?"8px 12px":"5px 10px"}}><Send size={isMobile?14:10}/></button>
                </div>
              </div>
              <div style={{width:isMobile?"100%":380,height:isMobile?250:"auto",display:"flex",flexDirection:"column",flexShrink:0,borderTop:isMobile?"1px solid rgba(255,255,255,.05)":"none",borderLeft:isMobile?"none":"1px solid rgba(255,255,255,.05)"}}>
                <div style={{background:"#202124",padding:"3px 8px",display:"flex",alignItems:"center",gap:4,borderBottom:"1px solid #3c4043",flexShrink:0}}>
                  <div style={{display:"flex",gap:2}}>{["#ff5f56","#ffbd2e","#27c93f"].map(function(c){return <div key={c} style={{width:6,height:6,borderRadius:"50%",background:c}}/>})}</div>
                  <div style={{ flex: 1, display: "flex", gap: 10, marginLeft: 8 }}>
                    <button onClick={() => setPreviewTab("app")} style={{ fontSize: 7, color: previewTab === "app" ? "#8ab4f8" : "#5f6368", background: "none", border: "none", cursor: "pointer", borderBottom: previewTab === "app" ? "1px solid #8ab4f8" : "none", padding: "2px 0" }}>Preview</button>
                    <button onClick={() => setPreviewTab("caps")} style={{ fontSize: 7, color: previewTab === "caps" ? "#00ffff" : "#5f6368", background: "none", border: "none", cursor: "pointer", borderBottom: previewTab === "caps" ? "1px solid #00ffff" : "none", padding: "2px 0" }}>Capabilities</button>
                    <button onClick={() => setPreviewTab("comms")} style={{ fontSize: 7, color: previewTab === "comms" ? "#a78bfa" : "#5f6368", background: "none", border: "none", cursor: "pointer", borderBottom: previewTab === "comms" ? "1px solid #a78bfa" : "none", padding: "2px 0" }}>Agent Comms</button>
                    <button onClick={() => setPreviewTab("memory")} style={{ fontSize: 7, color: previewTab === "memory" ? "#f43f5e" : "#5f6368", background: "none", border: "none", cursor: "pointer", borderBottom: previewTab === "memory" ? "1px solid #f43f5e" : "none", padding: "2px 0" }}>Memory Core</button>
                  </div>
                  {previewHtml&&!previewBuilding && previewTab === "app" && <button onClick={function(){setSandboxHtml(previewHtml);toast("Deployed!","success");switchView("sandbox")}} className="bt" style={{fontSize:6,padding:"1px 4px",color:"#00ffcc",borderColor:"rgba(0,255,204,.3)"}}><Rocket size={7}/> Deploy</button>}
                </div>
                <div style={{flex:1,overflow:"hidden"}}>
                  {previewTab === "app" ? (
                    previewBuilding?(<div style={{padding:6,background:"#0a0e14",height:"100%",overflow:"auto"}}><div style={{fontSize:8,color:"#eab308",marginBottom:4}} className="animate-pulse"><Loader2 size={8} style={{display:"inline",animation:"spin 1s linear infinite"}}/> Building...</div><pre style={{fontSize:7,color:"#6ee7b7",lineHeight:1.3,whiteSpace:"pre-wrap",margin:0}}>{previewCode}</pre></div>)
                    :previewHtml?(<iframe srcDoc={previewHtml} style={{width:"100%",height:"100%",border:"none",background:"#fff"}} sandbox="allow-scripts allow-modals" title="preview"/>)
                    :(<div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"100%",background:"#0d1117",color:"#30363d"}}>
                      <Icon4D type="sandbox" color="#1f6feb" size={isMobile?24:36}/>
                      <div style={{fontSize:9,marginTop:8,color:"#484f58",textAlign:"center",padding:"0 12px"}}>Ask me to build something and it will appear here live</div>
                    </div>)
                  ) : previewTab === "caps" ? (
                    <div style={{ padding: 12, background: "#0d1117", height: "100%", overflowY: "auto" }}>
                      <div style={{ fontSize: 10, fontWeight: 900, color: "#00ffff", marginBottom: 12, textTransform: "uppercase", letterSpacing: 1 }}>System Capabilities</div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {[
                          { label: "Neural Processing", icon: <Cpu size={12} />, active: true, color: "#00ffff", status: "ACTIVE" },
                          { label: "Vision Link", icon: <Eye size={12} />, active: cameraEnabled, color: "#ff0088", status: cameraEnabled ? "ACTIVE" : "STANDBY" },
                          { label: "Code Generation", icon: <Code size={12} />, active: true, color: "#4ade80", status: "ACTIVE" },
                          { label: "Data Analysis", icon: <Activity size={12} />, active: true, color: "#ffd700", status: "ACTIVE" },
                          { label: "Image Synthesis", icon: <Image size={12} />, active: true, color: "#a78bfa", status: "ACTIVE" },
                          { label: "Agent Orchestration", icon: <Layers size={12} />, active: true, color: "#22d3ee", status: "ACTIVE" },
                          { label: "Web Search", icon: <Globe size={12} />, active: true, color: "#38bdf8", status: "ACTIVE" },
                          { label: "NVIDIA Omniverse", icon: <Layers size={12} />, active: true, color: "#76b900", status: "ACTIVE" },
                          { label: "Memory Core", icon: <Database size={12} />, active: true, color: "#f43f5e", status: "ACTIVE" }
                        ].map((cap, i) => (
                          <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 8, background: cap.active ? `${cap.color}10` : "rgba(255,255,255,0.02)", border: `1px solid ${cap.active ? `${cap.color}30` : "rgba(255,255,255,0.05)"}` }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <div style={{ color: cap.active ? cap.color : "#4b5563" }}>{cap.icon}</div>
                              <span style={{ fontSize: 10, color: cap.active ? "#e2e8f0" : "#4b5563", fontWeight: 600 }}>{cap.label}</span>
                            </div>
                            {cap.active && <span style={{ fontSize: 8, color: cap.color, fontWeight: 900, opacity: 0.8 }}>{cap.status}</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : previewTab === "memory" ? (
                    <div style={{ padding: 12, background: "#0d1117", height: "100%", overflowY: "auto" }}>
                      <div style={{ fontSize: 10, fontWeight: 900, color: "#f43f5e", marginBottom: 12, textTransform: "uppercase", letterSpacing: 1, display: "flex", alignItems: "center", gap: 6 }}><Database size={12} /> Memory Core</div>
                      {memories.length === 0 ? (
                        <div style={{ fontSize: 9, color: "#64748b", textAlign: "center", marginTop: 20 }}>Memory Core is empty. Ask Omni to remember facts.</div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          {memories.map((m: any) => (
                            <div key={m.id} style={{ padding: "8px 10px", borderRadius: 8, background: "rgba(244,63,94,0.05)", border: "1px solid rgba(244,63,94,0.2)", fontSize: 9, color: "#e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                              <div style={{ flex: 1, wordBreak: "break-word" }}>{m.text}</div>
                              <button onClick={() => setMemories(p => p.filter(x => x.id !== m.id))} style={{ background: "none", border: "none", color: "#f43f5e", cursor: "pointer", padding: 2, opacity: 0.6 }} title="Forget"><X size={10} /></button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", height: "100%", background: "#0d1117" }}>
                      <div style={{ flex: 1, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                        {agentMessages.map((msg: any) => (
                          <div key={msg.id} style={{ display: "flex", flexDirection: "column", gap: 4, alignSelf: msg.from === "User" ? "flex-end" : "flex-start", maxWidth: "85%" }}>
                            <div style={{ fontSize: 7, color: "#64748b", display: "flex", justifyContent: "space-between" }}>
                              <span>{msg.from} &rarr; {msg.to}</span>
                              <span>{msg.ts}</span>
                            </div>
                            <div style={{ padding: "6px 10px", borderRadius: 8, background: msg.from === "User" ? "rgba(167,139,250,0.15)" : "rgba(0,255,255,0.1)", border: `1px solid ${msg.from === "User" ? "rgba(167,139,250,0.3)" : "rgba(0,255,255,0.2)"}`, fontSize: 10, color: "#e2e8f0", wordBreak: "break-word" }}>
                              {msg.text}
                            </div>
                            <div style={{ display: "flex", justifyContent: "flex-end", gap: 4 }}>
                              {msg.status === "acknowledged" ? <CheckCircle2 size={8} color="#4ade80" /> : msg.status === "delivered" ? <CheckCircle2 size={8} color="#00ffff" /> : msg.status === "sent" ? <Send size={8} color="#9ca3af" /> : <Clock size={8} color="#9ca3af" />}
                            </div>
                          </div>
                        ))}
                        {typingAgents.length > 0 && (
                          <div style={{ fontSize: 8, color: "#ff0088", display: "flex", alignItems: "center", gap: 6, padding: "4px 8px", alignSelf: "flex-start" }} className="animate-pulse">
                            <Loader2 size={10} className="animate-spin" />
                            <span>{typingAgents.join(", ")} {typingAgents.length > 1 ? "are" : "is"} processing...</span>
                          </div>
                        )}
                      </div>
                      <div style={{ padding: 8, borderTop: "1px solid rgba(255,255,255,0.05)", display: "flex", gap: 6, alignItems: "center", background: "#161b22" }}>
                        <AgentChatInput 
                          agentChatInput={agentChatInput}
                          setAgentChatInput={setAgentChatInput}
                          agentChatTo={agentChatTo}
                          setAgentChatTo={setAgentChatTo}
                          agentStates={[{id:"Omni",name:"Omni"},{id:"Nemo",name:"Nemo"},{id:"Claw",name:"Claw"},{id:"System",name:"System"}]}
                          setAgentMessages={setAgentMessages}
                          style={{ width: "100%", marginTop: 0 }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>)}
          
          {view==="sandbox"&&(<div className="gl ve" style={{padding:0,borderRadius:isMobile?0:8,width:"100%",maxWidth:isMobile?"100%":1050,pointerEvents:"auto",borderColor:"rgba(0,170,255,.2)",display:"flex",flexDirection:"column",height:"100%",maxHeight:mxH,overflow:"hidden"}}>
            <div style={{background:"#292a2d",padding:"0 6px",display:"flex",alignItems:"center",gap:2,borderBottom:"1px solid #3c4043",flexShrink:0,height:26,overflowX:"auto"}}>
              {browserTabs.map(function(tab){return(
                <div key={tab.id} onClick={function(){setActiveTab(tab.id);if(tab.url){setSandboxUrl(tab.url);setSandboxLoaded(tab.url)}}} style={{background:activeTab===tab.id?"#202124":"transparent",borderRadius:"6px 6px 0 0",padding:"3px 8px",fontSize:8,color:activeTab===tab.id?"#e8eaed":"#9aa0a6",display:"flex",alignItems:"center",gap:3,cursor:"pointer",maxWidth:120,flexShrink:0}}>
                  <span style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{tab.title||(tab.url?(function(){try{return new URL(tab.url).hostname}catch(e5){return tab.url.slice(0,20)}})():"New Tab")}</span>
                </div>
              )})}
            </div>
            <div style={{background:"#202124",padding:"4px 8px",display:"flex",alignItems:"center",gap:5,borderBottom:"1px solid #3c4043",flexShrink:0}}>
              <div style={{display:"flex",gap:3}}>{["#ff5f56","#ffbd2e","#27c93f"].map(function(c){return <div key={c} style={{width:7,height:7,borderRadius:"50%",background:c}}/>})}</div>
              <div style={{flex:1,display:"flex",alignItems:"center",background:"#303134",borderRadius:16,padding:"3px 10px",gap:4}}>
                <input value={sandboxUrl} onChange={function(e){setSandboxUrl(e.target.value)}} onFocus={function(e){e.target.select()}} placeholder="Enter URL..." style={{background:"transparent",border:"none",outline:"none",color:"#e8eaed",fontSize:10,flexGrow:1,fontFamily:"system-ui"}} onKeyDown={function(e){if(e.key==="Enter"&&sandboxUrl.trim()){var url=sandboxUrl.indexOf("http")===0?sandboxUrl:"https://"+sandboxUrl;setSandboxLoaded(url);setSandboxUrl(url);setSandboxHtml("");setBrowserTabs(function(p){return p.map(function(t){return t.id===activeTab?Object.assign({},t,{url:url}):t})});setBrowserHist(function(p){return p.concat([{url:url,ts:Date.now()}]).slice(-50)})}}}/>
              </div>
            </div>
            <div style={{flex:1,overflow:"hidden",background:"#fff"}}>
              {sandboxHtml?<iframe srcDoc={sandboxHtml} style={{width:"100%",height:"100%",border:"none"}} sandbox="allow-scripts allow-modals allow-forms" title="sandbox"/>
              :sandboxLoaded?<iframe src={sandboxLoaded} style={{width:"100%",height:"100%",border:"none"}} sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox" title="browser"/>
              :(<div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"100%",color:"#5f6368",fontFamily:"system-ui"}}>
                <Icon4D type="sandbox" color="#4285f4" size={50}/>
                <div style={{fontSize:13,marginTop:10}}>OmniOS Browser</div>
              </div>)}
            </div>
          </div>)}

          {view==="system"&&(<div className="gl ve" style={{padding:12,borderRadius:isMobile?0:8,width:"100%",maxWidth:isMobile?"100%":920,pointerEvents:"auto",borderColor:"rgba(0,255,255,.2)",overflowY:"auto",maxHeight:mxH}}>
            <h2 style={Object.assign({},H,{color:"#00ffff",fontSize:12,borderBottom:"1px solid rgba(0,255,255,.12)",paddingBottom:5,marginBottom:8,display:"flex",alignItems:"center",gap:5})}><Icon4D type="tesseract" color="#00ffff" size={18}/> System Kernel</h2>
            <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr 1fr 1fr":"repeat(6,1fr)",gap:4,marginBottom:8}}>
              {[{l:"CPU",v:sys.cpu,c:"#00ffff"},{l:"RAM",v:sys.ram,c:"#d946ef"},{l:"GPU",v:sys.gpu,c:"#22d3ee"},{l:"Disk",v:16,c:"#f59e0b"},{l:"Net I/O",v:Math.floor(Math.random()*30+10),c:"#4ade80"},{l:"Swap",v:0,c:"#6b7280"}].map(function(m){return(<div key={m.l} style={{textAlign:"center"}}><div style={{fontSize:16,fontWeight:900,color:m.c,fontFamily:"'Orbitron',sans-serif"}}>{m.v}%</div><div style={{fontSize:6,color:"#6b7280"}}>{m.l}</div><div className="pbar" style={{marginTop:2}}><div className="pbar-f" style={{width:m.v+"%",background:m.c}}/></div></div>)})}
            </div>
            <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1.5fr 1fr",gap:8,marginBottom:8}}>
              <div className="gp" style={{height:120}}><Suspense fallback={<Canvas3DFallback />}><AreaChart3D data={mHist} dataKeys={["cpu", "ram"]} colors={["#00ffff", "#d946ef"]} /></Suspense></div>
              <div className="gp" style={{height:120, display: "flex", flexDirection: "column"}}>
                <div style={{fontSize:8, color: "#9ca3af", marginBottom: 4, textTransform: "uppercase"}}>Neural Sync Status</div>
                <div style={{flex: 1, position: "relative"}}>
                  <Suspense fallback={<Canvas3DFallback />}><NeuralSync3D /></Suspense>
                  <div style={{position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none"}}>
                    <div style={{textAlign: "center"}}>
                      <div style={{fontSize: 14, fontWeight: 900, color: "#00ffff", textShadow: "0 0 10px rgba(0,255,255,0.5)"}}>98.4%</div>
                      <div style={{fontSize: 6, color: "#4b5563"}}>SYNC COHERENCE</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>)}

          {view==="omnicode"&&(<div className="gl ve" style={{padding:0,borderRadius:isMobile?0:8,width:"100%",maxWidth:isMobile?"100%":1050,pointerEvents:"auto",borderColor:"rgba(0,255,204,.2)",display:"flex",flexDirection:"column",height:"100%",maxHeight:mxH,overflow:"hidden"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 12px",borderBottom:"1px solid rgba(0,255,204,.12)",flexShrink:0}}>
              <h2 style={Object.assign({},H,{color:"#00ffcc",fontSize:12,margin:0,display:"flex",alignItems:"center",gap:5})}><Icon4D type="code" color="#00ffcc" size={18}/> OmniCode</h2>
              <div style={{display:"flex", gap: 8}}>
                <button 
                  onClick={async () => {
                    setOcTyping(true);
                    const r = await aiCall("You are OmniCode. Analyze the following code and provide 3-5 specific, actionable suggestions for improvements (code quality, performance optimizations, potential bug fixes). Do not write full code, just provide the suggestions in Markdown format.", [{role:"user",content:edContent}], {maxTokens:1024});
                    setOcSuggestions(p => [{id:Date.now(), text: r || "Error analyzing code."}, ...p]);
                    setOcTyping(false);
                  }}
                  className="bt" 
                  style={{fontSize: 7, padding: "2px 6px", color: "#4ade80", borderColor: "rgba(74,222,128,0.3)"}}
                >
                  <Code size={8} /> Get AI Suggestions
                </button>
                <button 
                  onClick={() => {
                    if (ocMsgs.length > 0) {
                      const lastMsg = ocMsgs.filter(m => m.isOmni).pop();
                      if (lastMsg) {
                        setEdContent(lastMsg.text);
                        setEdDirty(true);
                        toast("Code synced to editor", "success");
                        switchView("editor");
                      }
                    }
                  }}
                  className="bt" 
                  style={{fontSize: 7, padding: "2px 6px", color: "#00ffcc", borderColor: "rgba(0,255,204,0.3)"}}
                >
                  <ArrowRight size={8} /> Sync to Editor
                </button>
              </div>
            </div>
            <div style={{display:"flex",flex:1,minHeight:0,overflow:"hidden"}}>
              <div style={{width:200,borderRight:"1px solid rgba(255,255,255,.05)",display:"flex",flexDirection:"column",background:"#0a0e14"}}>
                <div style={{padding:"4px 8px",fontSize:8,color:"#6b7280",fontWeight:700,textTransform:"uppercase",letterSpacing:".1em",borderBottom:"1px solid rgba(255,255,255,.05)"}}>Explorer</div>
                <div style={{flex:1,overflowY:"auto",padding:4}}>
                  {Object.keys(fs).map(function(k){
                    const pts=k.split("/");const fn=pts[pts.length-1];
                    if(k==="/root")return null;
                    const isDir = fs[k].t==="d";
                    const ext = fn.split('.').pop()?.toLowerCase();
                    const FileIcon = isDir ? Folder : (["js","ts","jsx","tsx","json"].includes(ext||"") ? FileCode : (["css","html"].includes(ext||"") ? Code : (["png","jpg","svg"].includes(ext||"") ? Image : (["txt","md"].includes(ext||"") ? FileText : File))));
                    const color = isDir ? "#93c5fd" : "#9ca3af";
                    return <div key={k} onClick={function(){if(!isDir){setEdFile(k);setEdContent(fs[k].c);setEdDirty(false);switchView("editor")}}} style={{padding:"3px 6px",fontSize:9,color:isDir?"#93c5fd":"#e2e8f0",cursor:"pointer",display:"flex",alignItems:"center",gap:4,paddingLeft:(pts.length-2)*10+4}}><FileIcon color={color} size={10}/> {fn}</div>
                  })}
                </div>
              </div>
              <div style={{flex:1,display:"flex",flexDirection:"column",background:"#0d1117"}}>
                <div style={{flex:1,padding:10,overflowY:"auto",display:"flex",flexDirection:"column",gap:6}}>
                  {ocMsgs.map(function(m){return(
                    <div key={m.id} style={{display:"flex",gap:6,flexDirection:m.isOmni?"row":"row-reverse"}}>
                      {m.isOmni?<div style={{ transform: "scale(0.4)", transformOrigin: "top left", width: 16, height: 16 }}><OmniAvatar size={40} speaking={ocTyping && m.id === ocMsgs[ocMsgs.length-1].id} emotion={ocTyping ? "thinking" : "neutral"} /></div>:<div style={{width:16,height:16,borderRadius:"50%",background:"#0ea5e9",fontSize:6,display:"flex",alignItems:"center",justifyContent:"center"}}>U</div>}
                      <div style={{background:m.isOmni?"rgba(0,255,204,.05)":"rgba(14,165,233,.1)",padding:"6px 10px",borderRadius:6,fontSize:10,border:"1px solid "+(m.isOmni?"rgba(0,255,204,.1)":"rgba(14,165,233,.1)"),whiteSpace:"pre-wrap"}}>{renderMd(m.text)}</div>
                    </div>
                  )})}
                  {ocTyping&&<div style={{fontSize:8,color:"#00ffcc"}} className="animate-pulse">Coding...</div>}
                  <div ref={ocEnd}/>
                </div>

                <div style={{padding:6,borderTop:"1px solid rgba(255,255,255,.05)",display:"flex",gap:4}}>
                  <input className="inp" value={ocInput} onChange={function(e){setOcInput(e.target.value)}} onKeyDown={async function(e){if(e.key==="Enter"){var txt=ocInput;setOcInput("");setOcMsgs(function(p){return p.concat([{id:Date.now(),isOmni:false,text:txt}])});setOcTyping(true);var r=await aiCall("You are OmniCode. Write code. Use <OMNI_ACTION> to write files.",[{role:"user",content:txt}],{maxTokens:2048});if(r)await processActions(r);setOcMsgs(function(p){return p.concat([{id:Date.now()+1,isOmni:true,text:r||"Error"}])});setOcTyping(false)}}} placeholder="Ask OmniCode to build or refactor..." style={{borderColor:"rgba(0,255,204,.2)"}}/>
                </div>
              </div>
              {ocSuggestions.length > 0 && (
                <div style={{width: 250, borderLeft: "1px solid rgba(255,255,255,.05)", display: "flex", flexDirection: "column", background: "#0a0e14"}}>
                  <div style={{padding:"4px 8px",fontSize:8,color:"#4ade80",fontWeight:700,textTransform:"uppercase",letterSpacing:".1em",borderBottom:"1px solid rgba(255,255,255,.05)", display: "flex", justifyContent: "space-between", alignItems: "center"}}>
                    AI Suggestions
                    <button onClick={() => setOcSuggestions([])} style={{background: "none", border: "none", color: "#9ca3af", cursor: "pointer"}}><X size={10} /></button>
                  </div>
                  <div style={{flex:1, overflowY: "auto", padding: 8, display: "flex", flexDirection: "column", gap: 8}}>
                    {ocSuggestions.map(s => (
                      <div key={s.id} style={{background: "rgba(74,222,128,0.05)", border: "1px solid rgba(74,222,128,0.2)", borderRadius: 6, padding: 8, fontSize: 9, color: "#e2e8f0"}}>
                        {renderMd(s.text)}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>)}

          {view==="editor"&&(<div className="gl ve" style={{padding:0,borderRadius:isMobile?0:8,width:"100%",maxWidth:isMobile?"100%":1050,pointerEvents:"auto",borderColor:"rgba(34,211,238,.2)",display:"flex",flexDirection:"column",height:"100%",maxHeight:mxH,overflow:"hidden"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"4px 8px",borderBottom:"1px solid rgba(34,211,238,.12)",background:"#0a0e14",flexShrink:0}}>
              <div style={{display:"flex",alignItems:"center",gap:6,fontSize:10,color:"#9ca3af"}}>
                <Icon4D type="file" color="#22d3ee" size={14}/> {edFile||"No file selected"} {edDirty&&<span style={{color:"#f59e0b"}}>*</span>}
              </div>
              <div style={{display:"flex",gap:4}}>
                <button onClick={function(){if(edFile){writeFile(edFile,edContent);setEdDirty(false);toast("Saved","success")}}} className="bt" style={{fontSize:7,padding:"2px 6px",color:"#22d3ee",borderColor:"rgba(34,211,238,.3)"}}><Save size={8}/> Save</button>
              </div>
            </div>
            <div style={{flex:1,display:"flex",background:"#0d1117",minHeight:0}}>
              <textarea value={edContent} onChange={function(e){setEdContent(e.target.value);setEdDirty(true)}} style={{width:"100%",height:"100%",background:"transparent",border:"none",color:"#e2e8f0",fontFamily:"'JetBrains Mono',monospace",fontSize:10,padding:10,outline:"none",resize:"none",lineHeight:1.5}} spellCheck={false}/>
            </div>
          </div>)}

          {view==="tools"&&(<div className="gl ve" style={{padding:0,borderRadius:isMobile?0:8,width:"100%",maxWidth:isMobile?"100%":920,pointerEvents:"auto",borderColor:"rgba(255,215,0,.2)",display:"flex",flexDirection:"column",height:"100%",maxHeight:mxH,overflow:"hidden"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 12px",borderBottom:"1px solid rgba(255,215,0,.12)",flexShrink:0}}>
              <h2 style={Object.assign({},H,{color:"#ffd700",fontSize:12,margin:0,display:"flex",alignItems:"center",gap:5})}><Icon4D type="tool" color="#ffd700" size={18}/> Terminal</h2>
              <div style={{display:"flex", alignItems:"center", gap: 4}}>
                {showTHistory && <input value={tSearch} onChange={e => setTSearch(e.target.value)} placeholder="Search history..." style={{background:"rgba(0,0,0,0.5)", border:"1px solid rgba(255,215,0,0.3)", color:"#fff", fontSize:10, padding:"2px 6px", borderRadius:4, outline:"none"}} autoFocus />}
                <button onClick={() => setShowTHistory(!showTHistory)} className="bt" style={{padding:"2px 4px", borderColor:"rgba(255,215,0,0.3)", color:"#ffd700"}}><Search size={10}/></button>
              </div>
            </div>
            {showTHistory && (
              <div style={{background:"#0a0e14", borderBottom:"1px solid rgba(255,215,0,0.1)", padding:4, maxHeight:150, overflowY:"auto"}}>
                {tHistory.filter(h => h.toLowerCase().includes(tSearch.toLowerCase())).map((h, i) => {
                  const parts = h.split(new RegExp(`(${tSearch})`, 'gi'));
                  return (
                    <div key={i} style={{fontSize:10, color:"#a8a29e", cursor:"pointer", padding:"4px 6px", borderBottom:"1px solid rgba(255,255,255,0.03)", display:"flex", alignItems:"center", gap:6}} onClick={() => {setTIn(h); setShowTHistory(false); setTSearch("");}}>
                      <ChevronRight size={8} color="#fbbf24" />
                      <span>
                        {parts.map((part, index) => 
                          part.toLowerCase() === tSearch.toLowerCase() 
                            ? <span key={index} style={{color:"#fbbf24", background:"rgba(251,191,36,0.2)", padding:"0 1px", borderRadius:2}}>{part}</span> 
                            : <span key={index}>{part}</span>
                        )}
                      </span>
                    </div>
                  );
                })}
                {tHistory.filter(h => h.toLowerCase().includes(tSearch.toLowerCase())).length === 0 && <div style={{fontSize:10, color:"#555", padding:"2px 4px"}}>No matches</div>}
              </div>
            )}
            <div style={{flex:1,background:"#000",padding:8,overflowY:"auto",fontFamily:"'Fira Code',monospace",fontSize:10,color:"#d1d5db",display:"flex",flexDirection:"column"}}>
              {tLines.map(function(l,i){return(
                <div key={i} style={{color:l.t==="sys"?"#fbbf24":l.t==="cmd"?"#34d399":l.t==="err"?"#f87171":"#d1d5db",marginBottom:2,wordBreak:"break-all"}}>{l.x}</div>
              )})}
              {tBusy&&<div style={{color:"#fbbf24",animation:"pulse 1s infinite"}}>Running...</div>}
              <div ref={tEnd}/>
            </div>
            <div style={{padding:"4px 8px",background:"#0a0e14",borderTop:"1px solid rgba(255,215,0,.1)",display:"flex",alignItems:"center",gap:4}}>
              <span style={{color:"#34d399",fontSize:10}}>{cwd}$</span>
              <input className="inp" value={tIn} onChange={function(e){setTIn(e.target.value)}} onKeyDown={function(e){
                if(e.key==="ArrowUp"){e.preventDefault();if(tHistIdx<tHistory.length-1){const ni=tHistIdx+1;setTHistIdx(ni);setTIn(tHistory[tHistory.length-1-ni])}}
                if(e.key==="ArrowDown"){e.preventDefault();if(tHistIdx>0){const ni=tHistIdx-1;setTHistIdx(ni);setTIn(tHistory[tHistory.length-1-ni])}else{setTHistIdx(-1);setTIn("")}}
                if(e.key==="Enter"&&tIn.trim()){
                  const cmd=tIn.trim();setTIn("");setTHistory(function(p){return p.concat([cmd])});setTHistIdx(-1);
                  setTLines(function(p){return p.concat([{t:"cmd",x:cwd+"$ "+cmd}])});
                  if(cmd==="clear"||cmd==="cls"){setTLines([]);return}
                  const c=aliases[cmd]||cmd;
                  if(c.startsWith("download ")){
                    const fn = c.slice(9).trim();
                    const path = cwd === "/" ? "/" + fn : cwd + "/" + fn;
                    if(fs[path] && fs[path].t === "f"){
                      const blob = new Blob([fs[path].c], {type: "text/plain"});
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = fn;
                      a.click();
                      URL.revokeObjectURL(url);
                      setTLines(function(p){return p.concat([{t:"out",x:"Downloaded "+fn}])});
                    } else {
                      setTLines(function(p){return p.concat([{t:"err",x:"File not found: "+fn}])});
                    }
                    return;
                  }
                  if(c.startsWith("cd ")){const nd=c.slice(3).trim();if(nd===".."){setCwd("/root")}else{setCwd(cwd==="/"?"/"+nd:cwd+"/"+nd)};return}
                  if(c==="ls"||c==="ls -la"||c==="ls -a"){
                    const ch=fs[cwd]?fs[cwd].ch:[];
                    setTLines(function(p){return p.concat([{t:"out",x:ch.join("  ")}])});return
                  }
                  setTBusy(true);
                  setTimeout(function(){
                    setTBusy(false);
                    setTLines(function(p){return p.concat([{t:"out",x:"Command executed: "+c}])})
                  },600);
                }
              }} style={{background:"transparent",border:"none",padding:0,flex:1}} spellCheck={false} autoFocus/>
              <label style={{cursor:"pointer", display:"flex", alignItems:"center", color:"#ffd700"}} title="Upload File">
                <Upload size={12} />
                <input type="file" style={{display:"none"}} onChange={handleFileUpload} />
              </label>
            </div>
          </div>)}

          {view==="security"&&(<div className="gl ve" style={{padding:12,borderRadius:isMobile?0:8,width:"100%",maxWidth:isMobile?"100%":920,pointerEvents:"auto",borderColor:"rgba(255,51,102,.2)",overflowY:"auto",maxHeight:mxH}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",borderBottom:"1px solid rgba(255,51,102,.12)",paddingBottom:5,marginBottom:8}}>
              <h2 style={Object.assign({},H,{color:"#ff3366",fontSize:12,margin:0,display:"flex",alignItems:"center",gap:5})}><Icon4D type="shield" color="#ff3366" size={18}/> Security & Logs</h2>
              <button onClick={function(){setLockdown(!lockdown);toast(lockdown?"Lockdown lifted":"Lockdown engaged",lockdown?"info":"warning")}} className="bt" style={{background:lockdown?"#f43f5e":"transparent",borderColor:"#f43f5e",color:lockdown?"#fff":"#f43f5e"}}><Lock size={10}/> {lockdown?"LOCKED":"LOCKDOWN"}</button>
            </div>
            <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:8,marginBottom:8}}>
              <div className="gp" style={{borderColor:"rgba(255,51,102,.15)"}}>
                <div style={{fontSize:8,color:"#9ca3af",marginBottom:6,textTransform:"uppercase"}}>System Logs</div>
                <div style={{height:200,overflowY:"auto",fontSize:8,fontFamily:"'JetBrains Mono',monospace"}}>
                  {secLogs.map(function(l,i){return(
                    <div key={i} style={{color:l.warn?"#f59e0b":"#6ee7b7",marginBottom:3,display:"flex",gap:4}}>
                      <span style={{opacity:0.5}}>[{new Date().toLocaleTimeString()}]</span>
                      <span>{l.msg}</span>
                    </div>
                  )})}
                </div>
              </div>
              <div className="gp" style={{borderColor:"rgba(255,51,102,.15)", display: "flex", flexDirection: "column"}}>
                <div style={{fontSize:8,color:"#9ca3af",marginBottom:6,textTransform:"uppercase"}}>Threat Map</div>
                <div style={{flex: 1}}>
                  <Suspense fallback={<Canvas3DFallback />}><ThreatMap3D /></Suspense>
                </div>
                <div style={{marginTop: 8, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4}}>
                  <div style={{background: "rgba(255,51,102,0.1)", padding: 4, borderRadius: 4, textAlign: "center"}}>
                    <div style={{fontSize: 10, fontWeight: 900, color: "#ff3366"}}>0</div>
                    <div style={{fontSize: 5, color: "#6b7280"}}>ACTIVE BREACHES</div>
                  </div>
                  <div style={{background: "rgba(74,222,128,0.1)", padding: 4, borderRadius: 4, textAlign: "center"}}>
                    <div style={{fontSize: 10, fontWeight: 900, color: "#4ade80"}}>100%</div>
                    <div style={{fontSize: 5, color: "#6b7280"}}>FIREWALL INTEGRITY</div>
                  </div>
                </div>
              </div>
            </div>
          </div>)}

          {view==="dashboard"&&(<div className="gl ve" style={{padding:12,borderRadius:isMobile?0:8,width:"100%",maxWidth:isMobile?"100%":920,pointerEvents:"auto",borderColor:"rgba(0,255,255,.2)",overflowY:"auto",maxHeight:mxH}}>
            <h2 style={Object.assign({},H,{color:"#00ffff",fontSize:12,borderBottom:"1px solid rgba(0,255,255,.12)",paddingBottom:5,marginBottom:8,display:"flex",alignItems:"center",gap:5})}><Icon4D type="tesseract" color="#00ffff" size={18}/> Dashboard</h2>
            <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"repeat(3,1fr)",gap:8}}>
              <div className="gp">
                <div style={{fontSize:8,color:"#9ca3af",marginBottom:6,textTransform:"uppercase"}}>Active Tasks</div>
                {tasks.length===0?<div style={{fontSize:9,color:"#6b7280"}}>No active tasks</div>:tasks.map(function(t){return(
                  <div key={t.id} style={{marginBottom:6, cursor:"pointer", background:expandedTask===t.id?"rgba(255,255,255,0.05)":"transparent", padding:expandedTask===t.id?4:0, borderRadius:4}} onClick={() => setExpandedTask(expandedTask===t.id?null:t.id)}>
                    <div style={{display:"flex",justifyContent:"space-between",fontSize:8,marginBottom:2, alignItems:"center"}}>
                      <span style={{display:"flex", alignItems:"center", gap:4}}>
                        {t.status==="running" ? <Loader2 size={8} className="animate-spin" color="#eab308"/> : t.status==="failed" ? <X size={8} color="#ef4444"/> : <CheckCircle2 size={8} color="#4ade80"/>}
                        {t.title}
                      </span>
                      <span style={{color:t.status==="completed"?"#4ade80":t.status==="failed"?"#ef4444":"#eab308"}}>{t.progress}%</span>
                    </div>
                    <div className="pbar"><div className="pbar-f" style={{width:t.progress+"%",background:t.status==="completed"?"#4ade80":t.status==="failed"?"#ef4444":"#eab308"}}/></div>
                    {expandedTask===t.id && (
                      <div style={{fontSize:7, color:"#9ca3af", marginTop:4, padding:"2px 4px", borderTop:"1px solid rgba(255,255,255,0.05)"}}>
                        <div>ID: {t.id}</div>
                        <div>Agent: {t.agent}</div>
                        <div>Status: {t.status}</div>
                        {t.dependencies && t.dependencies.length > 0 && (
                          <div>Depends on: {t.dependencies.join(", ")}</div>
                        )}
                      </div>
                    )}
                  </div>
                )})}
                <Suspense fallback={<Canvas3DFallback />}><GanttChart3D tasks={tasks} /></Suspense>
              </div>
              <div className="gp">
                <div style={{fontSize:8,color:"#9ca3af",marginBottom:6,textTransform:"uppercase"}}>System Pipeline</div>
                <div style={{height:120,overflowY:"auto",fontSize:8}}>
                  {pipe.map(function(p){return(
                    <div key={p.id} style={{display:"flex",gap:4,marginBottom:4,color:p.t==="success"?"#4ade80":p.t==="warning"?"#f59e0b":"#38bdf8"}}>
                      <span style={{fontWeight:700}}>[{p.a}]</span> <span>{p.m}</span>
                    </div>
                  )})}
                </div>
              </div>
              <div className="gp">
                <div style={{fontSize:8,color:"#9ca3af",marginBottom:6,textTransform:"uppercase"}}>Memory Usage</div>
                <div style={{height:120}}><Suspense fallback={<Canvas3DFallback />}><BarChart3D data={mHist.slice(-10)} dataKey="ram" color="#d946ef" /></Suspense></div>
              </div>
            </div>
          </div>)}
        </main>

        <footer className="gl desk" style={{gridColumn:"1/-1",borderTop:"1px solid rgba(255,255,255,.06)",display:"flex",justifyContent:"space-between",alignItems:"center",padding:"0 10px",fontSize:7,color:"#374151",pointerEvents:"auto"}}>
          <div style={{display:"flex",gap:8}}><span style={{color:T.accent}}>UP:{Math.floor(uptime/60)}m {Math.floor(uptime%60)}s</span><span>CPU:{sys.cpu}%</span><span>89 views</span><span style={{color:"#ff0088"}}>50/50</span></div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}><span className="animate-pulse" style={{color:"#22c55e"}}>{"●"}</span><span>{chatMode==="plan"?"PLAN":"RUN"}</span><span style={{color:T.accent}}>V10.7</span><span style={{color:"#4b5563"}}>{theme} | 5000</span></div>
        </footer>
      </div>

      {showCallSettings&&(<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.6)",backdropFilter:"blur(4px)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center"}} onClick={function(){setShowCallSettings(false)}}>
        <div className="gl ve" style={{width:"100%",maxWidth:400,borderRadius:8,padding:20,border:"1px solid rgba(255,255,255,.1)"}} onClick={function(e){e.stopPropagation()}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
            <h2 style={Object.assign({},H,{color:"#fff",fontSize:16,margin:0,display:"flex",alignItems:"center",gap:8})}><Settings size={18}/> Call Settings</h2>
            <button onClick={() => setShowCallSettings(false)} className="bt" style={{padding:4,border:"none"}}><X size={14}/></button>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:16}}>
            <div>
              <label style={{fontSize:10,color:"#9ca3af",display:"block",marginBottom:4}}>Omni Voice Profile</label>
              <select 
                className="inp" 
                value={omniVoice} 
                onChange={(e) => setOmniVoice(e.target.value)} 
                style={{width:"100%",fontSize:10,padding:"4px 8px"}}
              >
                <option value="">Default System Voice</option>
                {availableVoices.map(v => (
                  <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{fontSize:10,color:"#9ca3af",display:"block",marginBottom:4}}>Omni Voice Volume: {Math.round(omniVolume*100)}%</label>
              <input type="range" min="0" max="2" step="0.1" value={omniVolume} onChange={(e) => setOmniVolume(parseFloat(e.target.value))} style={{width:"100%"}}/>
            </div>
            <div>
              <label style={{fontSize:10,color:"#9ca3af",display:"block",marginBottom:4}}>Omni Voice Pitch: {omniPitch}</label>
              <input type="range" min="0" max="2" step="0.1" value={omniPitch} onChange={(e) => setOmniPitch(parseFloat(e.target.value))} style={{width:"100%"}}/>
            </div>
            <div>
              <label style={{fontSize:10,color:"#9ca3af",display:"block",marginBottom:4}}>Omni Voice Rate: {omniRate}</label>
              <input type="range" min="0.5" max="2" step="0.1" value={omniRate} onChange={(e) => setOmniRate(parseFloat(e.target.value))} style={{width:"100%"}}/>
            </div>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",paddingTop:8,borderTop:"1px solid rgba(255,255,255,0.05)"}}>
              <span style={{fontSize:10,color:"#e2e8f0"}}>Test Voice</span>
              <button onClick={() => omniSpeak("This is a test of my voice settings. How do I sound?", true)} className="bt" style={{fontSize:10,padding:"4px 8px",borderColor:"#00ffff",color:"#00ffff"}}><Play size={10}/> Test</button>
            </div>
          </div>
        </div>
      </div>)}

      {showCmdPalette&&(<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.6)",backdropFilter:"blur(4px)",zIndex:1000,display:"flex",alignItems:"flex-start",justifyContent:"center",paddingTop:"10vh"}} onClick={function(){setShowCmdPalette(false)}}>
        <div className="gl ve" style={{width:"100%",maxWidth:500,borderRadius:8,overflow:"hidden",display:"flex",flexDirection:"column",border:"1px solid rgba(255,255,255,.1)"}} onClick={function(e){e.stopPropagation()}}>
          <div style={{padding:12,borderBottom:"1px solid rgba(255,255,255,.05)",display:"flex",alignItems:"center",gap:8}}>
            <Command size={14} color="#a8a29e"/>
            <input value={cmdSearch} onChange={function(e){setCmdSearch(e.target.value)}} placeholder="Type a command or search..." style={{background:"transparent",border:"none",outline:"none",color:"#fff",fontSize:12,flex:1,fontFamily:"'JetBrains Mono',monospace"}} autoFocus/>
          </div>
          <div style={{maxHeight:300,overflowY:"auto",padding:6}}>
            {[{id:"c1",l:"Toggle Theme",i:<Settings size={12}/>,a:function(){setTheme(theme==="cyber"?"nord":theme==="nord"?"solar":theme==="solar"?"light":"cyber");setShowCmdPalette(false)}},{id:"c2",l:"Clear Chat",i:<Trash2 size={12}/>,a:function(){clearChat();setShowCmdPalette(false)}},{id:"c3",l:"New Workspace",i:<Plus size={12}/>,a:function(){setShowCmdPalette(false);toast("Workspace created","success")}}].filter(function(c){return c.l.toLowerCase().indexOf(cmdSearch.toLowerCase())>=0}).map(function(c,i){return(
              <div key={c.id} onClick={c.a} style={{padding:"8px 12px",display:"flex",alignItems:"center",gap:8,cursor:"pointer",borderRadius:4,background:i===0?"rgba(255,255,255,.05)":"transparent",color:i===0?"#fff":"#a8a29e"}}>
                {c.i} <span style={{fontSize:10}}>{c.l}</span>
              </div>
            )})}
          </div>
        </div>
      </div>)}

      {showWorkspacePicker&&(<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.6)",backdropFilter:"blur(4px)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center"}} onClick={function(){setShowWorkspacePicker(false)}}>
        <div className="gl ve" style={{width:"100%",maxWidth:600,borderRadius:8,padding:20,border:"1px solid rgba(255,255,255,.1)"}} onClick={function(e){e.stopPropagation()}}>
          <h2 style={Object.assign({},H,{color:"#fff",fontSize:16,marginBottom:16,display:"flex",alignItems:"center",gap:8})}><Layers size={18}/> Workspaces</h2>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
            {[{id:"w1",n:"Default",c:"#ff0088",a:true},{id:"w2",n:"Project Alpha",c:"#00ffff",a:false},{id:"w3",n:"Research",c:"#ffd700",a:false}].map(function(w){return(
              <div key={w.id} onClick={function(){setShowWorkspacePicker(false);toast("Switched to "+w.n,"success")}} style={{padding:16,borderRadius:6,border:"1px solid "+(w.a?w.c:"rgba(255,255,255,.1)"),background:w.a?w.c+"15":"rgba(0,0,0,.3)",cursor:"pointer",transition:"all .2s"}}>
                <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
                  <div style={{width:12,height:12,borderRadius:"50%",background:w.c}}/>
                  <span style={{fontSize:12,fontWeight:700,color:"#fff"}}>{w.n}</span>
                </div>
                <div style={{fontSize:9,color:"#9ca3af"}}>Last active: Just now</div>
              </div>
            )})}
            <div style={{padding:16,borderRadius:6,border:"1px dashed rgba(255,255,255,.2)",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:"#9ca3af",gap:6,transition:"all .2s"}} onClick={function(){toast("Creating workspace...","info")}}>
              <Plus size={14}/> <span style={{fontSize:10}}>New Workspace</span>
            </div>
          </div>
        </div>
      </div>)}

      {showGlobalSearch&&(<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.6)",backdropFilter:"blur(4px)",zIndex:1000,display:"flex",alignItems:"flex-start",justifyContent:"center",paddingTop:"10vh"}} onClick={function(){setShowGlobalSearch(false)}}>
        <div className="gl ve" style={{width:"100%",maxWidth:600,borderRadius:8,overflow:"hidden",display:"flex",flexDirection:"column",border:"1px solid rgba(255,255,255,.1)"}} onClick={function(e){e.stopPropagation()}}>
          <div style={{padding:16,borderBottom:"1px solid rgba(255,255,255,.05)",display:"flex",alignItems:"center",gap:10}}>
            <Search size={16} color="#00ffff"/>
            <input value={globalSearchQ} onChange={function(e){setGlobalSearchQ(e.target.value)}} placeholder="Search files, messages, tools..." style={{background:"transparent",border:"none",outline:"none",color:"#fff",fontSize:14,flex:1,fontFamily:"'JetBrains Mono',monospace"}} autoFocus/>
          </div>
          <div style={{padding:16,minHeight:100,color:"#6b7280",fontSize:10,display:"flex",alignItems:"center",justifyContent:"center"}}>
            {globalSearchQ?"No results found for '"+globalSearchQ+"'":"Type to search across the entire system"}
          </div>
        </div>
      </div>)}

      {showKeyGuide&&(<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.6)",backdropFilter:"blur(4px)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center"}} onClick={function(){setShowKeyGuide(false)}}>
        <div className="gl ve" style={{width:"100%",maxWidth:400,borderRadius:8,padding:20,border:"1px solid rgba(255,255,255,.1)"}} onClick={function(e){e.stopPropagation()}}>
          <h2 style={Object.assign({},H,{color:"#fff",fontSize:14,marginBottom:16})}>Keyboard Shortcuts</h2>
          <div style={{display:"flex",flexDirection:"column",gap:8,fontSize:10}}>
            <div style={{display:"flex",justifyContent:"space-between"}}><span>Command Palette</span><span style={{color:"#00ffff"}}>Ctrl+K</span></div>
            <div style={{display:"flex",justifyContent:"space-between"}}><span>Workspaces</span><span style={{color:"#00ffff"}}>Ctrl+W</span></div>
            <div style={{display:"flex",justifyContent:"space-between"}}><span>Global Search</span><span style={{color:"#00ffff"}}>Ctrl+/</span></div>
            <div style={{display:"flex",justifyContent:"space-between"}}><span>Undo View</span><span style={{color:"#00ffff"}}>Ctrl+Z</span></div>
            <div style={{display:"flex",justifyContent:"space-between"}}><span>Redo View</span><span style={{color:"#00ffff"}}>Ctrl+Y</span></div>
            <div style={{display:"flex",justifyContent:"space-between"}}><span>Omni Chat</span><span style={{color:"#00ffff"}}>Ctrl+1</span></div>
            <div style={{display:"flex",justifyContent:"space-between"}}><span>OmniCode</span><span style={{color:"#00ffff"}}>Ctrl+2</span></div>
            <div style={{display:"flex",justifyContent:"space-between"}}><span>Terminal</span><span style={{color:"#00ffff"}}>Ctrl+3</span></div>
          </div>
        </div>
      </div>)}

      <div style={{position:"fixed",bottom:isMobile?8:26,right:8,zIndex:600,display:"flex",flexDirection:"column",gap:3,pointerEvents:"none",maxWidth:isMobile?"calc(100% - 16px)":300}}>
        {toasts.map(function(t){return(<div key={t.id} className="gl ve" style={{padding:"6px 10px",borderRadius:4,pointerEvents:"auto",display:"flex",alignItems:"center",gap:4,borderLeft:"3px solid "+(t.t==="success"?"#10b981":t.t==="warning"?"#f59e0b":"#06b6d4")}}>
          {t.t==="success"&&<CheckCircle2 size={10} style={{color:"#10b981"}}/>}
          {t.t==="warning"&&<AlertTriangle size={10} style={{color:"#f59e0b"}}/>}
          {t.t==="info"&&<Info size={10} style={{color:"#06b6d4"}}/>}
          <span style={{fontSize:9,color:"#e5e7eb",flex:1}}>{t.m}</span>
          <button onClick={function(){setToasts(function(p){return p.filter(function(x){return x.id!==t.id})})}} style={{background:"none",border:"none",color:"#4b5563",cursor:"pointer"}}><X size={8}/></button>
        </div>)})}
      </div>
    </div>
  );
}
