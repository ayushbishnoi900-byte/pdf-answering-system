'use client';

import React, { useState } from 'react';
import { Sparkles, Key, FileText, CheckCircle2, AlertCircle, Menu, X, HelpCircle, Info } from 'lucide-react';

export default function Navbar({
  hasApiKey,
  onOpenApiKeyModal,
  onOpenAbout,
  onNavigateHome,
  onNavigateHowItWorks,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-sm transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18 py-3.5">
          {/* Logo: PDF AI */}
          <div
            onClick={onNavigateHome}
            className="flex items-center space-x-3 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-500 via-indigo-600 to-purple-600 flex items-center justify-center shadow-md shadow-indigo-500/20 text-white group-hover:scale-105 group-hover:shadow-indigo-500/30 transition-all duration-300">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-xl tracking-tight text-slate-900 group-hover:text-indigo-600 transition-colors">
                  PDF <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-500 to-purple-600">AI</span>
                </span>
                <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-bold rounded-full bg-gradient-to-r from-sky-50 to-purple-50 text-purple-700 border border-purple-200/60 shadow-xs">
                  <Sparkles className="w-2.5 h-2.5 mr-1 text-purple-500" />
                  SaaS v1.0
                </span>
              </div>
            </div>
          </div>

          {/* Desktop Navigation Links: Home, How It Works, About */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-2">
            <button
              onClick={onNavigateHome}
              className="px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
            >
              Home
            </button>
            <button
              onClick={onNavigateHowItWorks}
              className="px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
            >
              How It Works
            </button>
            <button
              onClick={onOpenAbout}
              className="px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
            >
              About
            </button>
          </nav>

          {/* Right Action: Gemini API Key & Mobile Toggle */}
          <div className="flex items-center space-x-3">
            <button
              onClick={onOpenApiKeyModal}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-300 border ${
                hasApiKey
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100/70 shadow-xs'
                  : 'bg-gradient-to-r from-amber-50 to-orange-50 text-amber-800 border-amber-200 hover:border-amber-300 animate-pulse-subtle shadow-xs'
              }`}
              title="Configure Google Gemini API Key"
            >
              <Key className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {hasApiKey ? 'Gemini Connected' : 'Connect API Key'}
              </span>
              <span className="sm:hidden">API</span>
              {hasApiKey ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
              )}
            </button>

            {/* Mobile hamburger menu */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden py-3 px-2 border-t border-slate-100 bg-white/95 backdrop-blur-md rounded-b-2xl shadow-lg space-y-1 animate-slide-up">
            <button
              onClick={() => {
                onNavigateHome();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Home
            </button>
            <button
              onClick={() => {
                onNavigateHowItWorks();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              How It Works
            </button>
            <button
              onClick={() => {
                onOpenAbout();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              About
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
