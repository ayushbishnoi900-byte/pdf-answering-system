'use client';

import React from 'react';
import { UploadCloud, CheckCircle2, Sparkles, FileText, Download, Sliders } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    title: 'Upload Question PDF',
    description: 'Drop your test paper, assignment, questionnaire, or study notes. PDF.js securely parses every page in milliseconds.',
    icon: UploadCloud,
    badgeColor: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-[#172338] dark:text-[#60A5FA] dark:border-[#293750]',
    iconColor: 'from-sky-500 to-brand-600',
  },
  {
    step: '02',
    title: 'Review & Customize',
    description: 'Preview all detected questions in individual cards. Edit, add, or prune questions and select your preferred answer depth.',
    icon: Sliders,
    badgeColor: 'bg-purpleBrand-50 text-purpleBrand-700 border-purpleBrand-200 dark:bg-[#172338] dark:text-[#C084FC] dark:border-[#293750]',
    iconColor: 'from-indigo-500 to-purple-600',
  },
  {
    step: '03',
    title: 'Instant AI Answers',
    description: 'Google Gemini generates structured solutions with markdown, code, and bullet points. Copy individually or export all as TXT.',
    icon: Sparkles,
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-[#172338] dark:text-[#34D399] dark:border-[#293750]',
    iconColor: 'from-purple-500 to-emerald-500',
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-purpleBrand-50 dark:bg-[#172338] text-purpleBrand-700 dark:text-[#C084FC] border border-purpleBrand-200/60 dark:border-[#293750] inline-block mb-3">
          Seamless Workflow
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-[#F8FAFC] tracking-tight">
          How SolveSphere Works
        </h2>
        <p className="text-sm text-slate-500 dark:text-[#CBD5E1] mt-2">
          Three simple steps from an uploaded PDF to thoroughly answered questions.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
        {STEPS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={idx}
              className="relative bg-white dark:bg-[#10192B] rounded-3xl p-7 border border-slate-100 dark:border-[#293750] shadow-sm hover:shadow-card-hover hover:border-purpleBrand-200 dark:hover:border-purpleBrand-500 transition-all duration-300 group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div
                    className={`w-12 h-12 rounded-2xl bg-gradient-to-tr ${item.iconColor} text-white flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className={`text-xs font-black px-2.5 py-1 rounded-full border ${item.badgeColor}`}>
                    STEP {item.step}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 dark:text-[#F8FAFC] mb-2 group-hover:text-purpleBrand-700 dark:group-hover:text-[#C084FC] transition-colors">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-[#CBD5E1] leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-50 dark:border-[#293750] flex items-center text-xs font-semibold text-purpleBrand-600 dark:text-[#C084FC] group-hover:translate-x-1 transition-transform">
                <span>Learn more →</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
