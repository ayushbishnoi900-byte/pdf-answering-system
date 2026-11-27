'use client';

import React from 'react';
import { UploadCloud, CheckCircle2, ListOrdered, Sparkles, Check } from 'lucide-react';

const STEPS = [
  { id: 1, label: 'Upload PDF', icon: UploadCloud },
  { id: 2, label: 'Review Questions', icon: ListOrdered },
  { id: 3, label: 'AI Answers', icon: Sparkles },
];

export default function StepProgress({ currentStep, setStep, canGoToStep }) {
  return (
    <div className="w-full max-w-3xl mx-auto mb-10 px-4">
      <div className="relative flex items-center justify-between">
        {/* Background track line */}
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-slate-100 dark:bg-slate-800 -z-0 rounded-full" />
        {/* Progress fill with purple & light blue gradient */}
        <div
          className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-gradient-to-r from-sky-500 via-indigo-500 to-purpleBrand-600 -z-0 rounded-full transition-all duration-500 ease-in-out shadow-xs"
          style={{
            width: currentStep === 1 ? '0%' : currentStep === 2 ? '50%' : '100%',
          }}
        />

        {STEPS.map((step) => {
          const Icon = step.icon;
          const isCompleted = currentStep > step.id;
          const isCurrent = currentStep === step.id;
          const isClickable = canGoToStep ? canGoToStep(step.id) : false;

          return (
            <button
              key={step.id}
              onClick={() => isClickable && setStep && setStep(step.id)}
              disabled={!isClickable}
              className={`relative z-10 flex flex-col items-center group focus:outline-none transition-all duration-300 ${
                isClickable ? 'cursor-pointer' : 'cursor-default'
              }`}
            >
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-sm shadow-xs transition-all duration-300 border-2 ${
                  isCompleted
                    ? 'bg-gradient-to-tr from-indigo-600 to-purpleBrand-600 border-transparent text-white shadow-glow-sm'
                    : isCurrent
                    ? 'bg-white dark:bg-slate-900 border-purpleBrand-500 text-purpleBrand-600 dark:text-purpleBrand-400 shadow-md ring-4 ring-purpleBrand-100/70 dark:ring-purpleBrand-950/60 scale-105'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500'
                }`}
              >
                {isCompleted ? <Check className="w-5 h-5 stroke-[2.5]" /> : <Icon className="w-5 h-5" />}
              </div>
              <span
                className={`mt-2 text-xs font-bold tracking-tight transition-colors duration-200 ${
                  isCurrent
                    ? 'text-purpleBrand-700 dark:text-purpleBrand-300'
                    : isCompleted
                    ? 'text-slate-800 dark:text-slate-200'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {step.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
