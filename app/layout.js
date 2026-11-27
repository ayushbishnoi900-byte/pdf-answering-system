import './globals.css';
import 'katex/dist/katex.min.css';

export const metadata = {
  title: 'AI PDF Question Answering System',
  description: 'Upload any PDF containing questions and generate accurate, structured AI answers automatically with Google Gemini.',
  keywords: ['PDF', 'Question Answering', 'AI', 'Google Gemini', 'Next.js', 'Study Tool', 'Exam Prep'],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const theme = localStorage.getItem('theme');
                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                if (theme === 'dark' || (!theme && prefersDark)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className="font-sans antialiased text-slate-800 dark:text-slate-100 bg-white dark:bg-[#090d16] selection:bg-brand-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
