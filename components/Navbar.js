'use client';

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Key,
  FileText,
  CheckCircle2,
  AlertCircle,
  Menu,
  X,
  Sun,
  Moon,
  Bot,
} from 'lucide-react';

export default function Navbar({
  hasApiKey,
  activeTab = 'solver',
  onSelectTab,
  onOpenApiKeyModal,
  onOpenAbout,
  onNavigateHome,
  onNavigateHowItWorks,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsDark(document.documentElement.classList.contains('dark'));
    }
  }, []);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    if (nextDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/80 dark:bg-[#080D19]/80 backdrop-blur-md border-b border-slate-100 dark:border-[#293750] shadow-xs transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18 py-3.5">
          {/* Logo: SolveSphere */}
          <div
            onClick={onNavigateHome}
            className="flex items-center space-x-3 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-500 via-indigo-600 to-purple-600 flex items-center justify-center shadow-md shadow-indigo-500/20 text-white group-hover:scale-105 group-hover:shadow-indigo-500/30 transition-all duration-300">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-xl tracking-tight text-slate-900 dark:text-[#F8FAFC] group-hover:text-indigo-600 transition-colors">
                  Solve<span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-500 to-purple-600">Sphere</span>
                </span>
                <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-bold rounded-full bg-gradient-to-r from-sky-50 to-purple-50 dark:from-[#172338] dark:to-purpleBrand-950/60 text-purpleBrand-700 dark:text-[#C084FC] border border-purpleBrand-200/60 dark:border-purpleBrand-700/60 shadow-xs">
                  <Sparkles className="w-2.5 h-2.5 mr-1 text-purple-500" />
                  Pro v2.0
                </span>
              </div>
            </div>
          </div>

          {/* Desktop Navigation Links & Mode Switcher */}
          <div className="hidden md:flex items-center space-x-3">
            {/* Feature Tabs: Assignment Solver vs Chat with Notes */}
            <div className="flex items-center p-1 bg-slate-100 dark:bg-[#10192B] rounded-2xl border border-slate-200/80 dark:border-[#293750]">
              <button
                onClick={() => onSelectTab && onSelectTab('solver')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 ${
                  activeTab === 'solver'
                    ? 'bg-white dark:bg-[#172338] text-indigo-600 dark:text-[#F8FAFC] shadow-xs'
                    : 'text-slate-600 dark:text-[#CBD5E1] hover:text-slate-900 dark:hover:text-[#F8FAFC]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Assignment Solver</span>
              </button>
              <button
                onClick={() => onSelectTab && onSelectTab('notes-chat')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 ${
                  activeTab === 'notes-chat'
                    ? 'bg-white dark:bg-[#172338] text-purpleBrand-600 dark:text-[#C084FC] shadow-xs'
                    : 'text-slate-600 dark:text-[#CBD5E1] hover:text-slate-900 dark:hover:text-[#F8FAFC]'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Chat with Notes</span>
                <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-purpleBrand-100 dark:bg-purpleBrand-950 text-purpleBrand-700 dark:text-[#C084FC] font-extrabold">
                  New
                </span>
              </button>
            </div>

            <nav className="flex items-center space-x-1">
              <button
                onClick={onNavigateHome}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-[#CBD5E1] hover:text-slate-900 dark:hover:text-[#F8FAFC] hover:bg-slate-50 dark:hover:bg-[#172338] transition-colors"
              >
                Home
              </button>
              <button
                onClick={onNavigateHowItWorks}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-[#CBD5E1] hover:text-slate-900 dark:hover:text-[#F8FAFC] hover:bg-slate-50 dark:hover:bg-[#172338] transition-colors"
              >
                How It Works
              </button>
              <button
                onClick={onOpenAbout}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-[#CBD5E1] hover:text-slate-900 dark:hover:text-[#F8FAFC] hover:bg-slate-50 dark:hover:bg-[#172338] transition-colors"
              >
                About
              </button>
            </nav>
          </div>

          {/* Right Action: Theme Toggle & API Key & Mobile Toggle */}
          <div className="flex items-center space-x-2.5">
            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl text-slate-600 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-[#172338] border border-slate-200/70 dark:border-[#293750] transition"
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle theme"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-purpleBrand-600" />
              )}
            </button>

            {/* API Key Modal Button */}
            <button
              onClick={onOpenApiKeyModal}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-300 border ${
                hasApiKey
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-[#34D399] border-emerald-200/80 dark:border-emerald-800/80 hover:bg-emerald-100/70 shadow-xs'
                  : 'bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30 text-amber-800 dark:text-[#FBBF24] border-amber-200 dark:border-amber-800 hover:border-amber-300 animate-pulse-subtle shadow-xs'
              }`}
              title="Configure Google Gemini API Key"
            >
              <Key className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {hasApiKey ? 'Gemini Connected' : 'Connect API Key'}
              </span>
              <span className="sm:hidden">API</span>
              {hasApiKey ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-[#34D399]" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-[#FBBF24]" />
              )}
            </button>

            {/* Mobile hamburger menu */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-slate-600 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-[#172338] transition"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden py-3 px-2 border-t border-slate-100 dark:border-[#293750] bg-white/95 dark:bg-[#080D19]/95 backdrop-blur-md rounded-b-2xl shadow-lg space-y-2 animate-slide-up">
            {/* Mobile Feature Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-[#10192B] rounded-2xl">
              <button
                onClick={() => {
                  onSelectTab && onSelectTab('solver');
                  setMobileMenuOpen(false);
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 ${
                  activeTab === 'solver'
                    ? 'bg-white dark:bg-[#172338] text-indigo-600 dark:text-[#F8FAFC] shadow-xs'
                    : 'text-slate-600 dark:text-[#CBD5E1]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Solver</span>
              </button>
              <button
                onClick={() => {
                  onSelectTab && onSelectTab('notes-chat');
                  setMobileMenuOpen(false);
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 ${
                  activeTab === 'notes-chat'
                    ? 'bg-white dark:bg-[#172338] text-purpleBrand-600 dark:text-[#C084FC] shadow-xs'
                    : 'text-slate-600 dark:text-[#CBD5E1]'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Notes Chat</span>
              </button>
            </div>

            <button
              onClick={() => {
                onNavigateHome();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-[#F1F5F9] hover:bg-slate-50 dark:hover:bg-[#172338]"
            >
              Home
            </button>
            <button
              onClick={() => {
                onNavigateHowItWorks();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-[#F1F5F9] hover:bg-slate-50 dark:hover:bg-[#172338]"
            >
              How It Works
            </button>
            <button
              onClick={() => {
                onOpenAbout();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-[#F1F5F9] hover:bg-slate-50 dark:hover:bg-[#172338]"
            >
              About
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
