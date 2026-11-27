'use client';

import React from 'react';
import { FileText, Sparkles, Heart, Github, ExternalLink } from 'lucide-react';

export default function Footer({ onOpenAbout, onNavigateHowItWorks, onNavigateHome }) {
  return (
    <footer className="mt-20 border-t border-slate-100 bg-white/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Brand info */}
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-sky-500 via-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-xs">
                <FileText className="w-4 h-4" />
              </div>
              <span className="font-extrabold text-lg text-slate-900 tracking-tight">
                PDF <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-500 to-purple-600">AI</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
              AI-driven question extraction and structured answering system. Turn assignments, questionnaires, and exam papers into thorough, accurate answers in seconds.
            </p>
            <div className="flex items-center space-x-2 pt-1 text-[11px] text-slate-400">
              <span>Powered by Google Gemini 1.5 &amp; 2.0 Flash</span>
              <span>•</span>
              <span>PDF.js Engine</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">Navigation</h4>
            <ul className="space-y-2 text-xs text-slate-500">
              <li>
                <button onClick={onNavigateHome} className="hover:text-purpleBrand-600 transition">
                  Dashboard
                </button>
              </li>
              <li>
                <button onClick={onNavigateHowItWorks} className="hover:text-purpleBrand-600 transition">
                  How It Works
                </button>
              </li>
              <li>
                <button onClick={onOpenAbout} className="hover:text-purpleBrand-600 transition">
                  About Platform
                </button>
              </li>
            </ul>
          </div>

          {/* Tech Stack & Resources */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">Technology Stack</h4>
            <ul className="space-y-2 text-xs text-slate-500">
              <li>Next.js 14 (App Router)</li>
              <li>Google Generative AI SDK</li>
              <li>PDF.js Parser</li>
              <li>Tailwind CSS</li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright line */}
        <div className="pt-8 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} PDF AI System. All rights reserved.</p>
          <div className="flex items-center space-x-4">
            <span className="text-slate-400">Built with modern AI SaaS standards</span>
            <span>•</span>
            <span className="text-emerald-600 font-semibold flex items-center">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse"></span>
              All Systems Operational
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
