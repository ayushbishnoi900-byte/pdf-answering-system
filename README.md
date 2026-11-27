# SolveSphere - AI PDF Question Answering & Mathematical Problem-Solving Platform

An AI SaaS web application that enables users to upload PDF question papers, automatically extracts individual questions, and generates clear, accurate, and detailed answers powered by Google Gemini and symbolic computation with Math.js.

Designed with a modern AI SaaS interface featuring a white canvas, light-blue and purple accents, rounded cards, and smooth micro-interactions.

---

## 📌 Project Overview

**SolveSphere** solves the manual friction of copying and pasting questions from exam papers, assignments, and questionnaires. Using **PDF.js** for client-side and server-side text extraction paired with an **academic AI prompt engine** on **Google Gemini**, the application accurately parses question boundaries, offers customizable answer depths (Short, Medium, Detailed), and provides one-click export to clipboard and text files.

---

## ✨ Features

- **Large Drag-and-Drop PDF Upload**
  - Intuitive dropzone with hover animations and file validation.
  - Supports only `.pdf` documents with a 15MB file size boundary.
  - Displays uploaded filename, formatted file size, and page count.
  - One-click remove button to unstage or switch PDFs.
  - Built-in sample questions for 1-click testing (Computer Science, Physics, Economics).

- **High-Performance PDF Text Extraction**
  - **PDF.js** engine extracts text from multi-page documents.
  - Client-side first processing to preserve document privacy.
  - Automatic Next.js API route fallback for universal browser compatibility.
  - **Scanned PDF Detection**: Identifies image-only or scanned PDFs and alerts users that OCR is not supported in this version.

- **Intelligent Question Boundary Detection**
  - Recognizes numbered questions (`1.`, `2)`, `Q1:`, `Question 4.`, `Problem 5:`).
  - Handles multi-line context problems without premature splitting.
  - Filters out headers, page numbers, and copyright noise.
  - Interactive question review dashboard: edit, add, or delete questions before answering.

- **Google Gemini AI Answer Generation**
  - Integrates `@google/generative-ai` with structured JSON schema.
  - Automatic model fallback (`gemini-1.5-flash` ➔ `gemini-2.0-flash` ➔ `gemini-1.5-pro`).
  - **Answer Depth Modes**:
    - **Short**: 2–3 concise sentences highlighting core facts.
    - **Medium**: Exactly one balanced, explanatory paragraph.
    - **Detailed**: Comprehensive academic answer with headings, bullet points, real-world examples, and mathematical equations.
  - Built-in exponential backoff for rate limits and quota handling.

- **Results Dashboard & Export**
  - Separate question and answer cards with original question numbers preserved.
  - Markdown viewer supporting bold text, lists, and code blocks.
  - **Copy Answer**: 1-click clipboard copy on every individual card.
  - **Copy All Answers**: Formatted buffer of all questions and solutions.
  - **Download TXT**: Export structured study notes directly to `.txt`.

- **Security & Privacy**
  - API keys are never bundled into client-side code.
  - Optional browser-level API key tester for individual users with instant verification.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Framework** | [Next.js 14](https://nextjs.org/) (App Router) |
| **Language** | JavaScript (ES6+) |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/) (White & Purple/Light-Blue SaaS Theme) |
| **AI Model** | [Google Gemini API](https://ai.google.dev/) (`@google/generative-ai`) |
| **PDF Extraction** | [PDF.js](https://mozilla.github.io/pdf.js/) (`pdfjs-dist`) |
| **Icons** | [Lucide React](https://lucide.dev/) |
| **Deployment Target** | [Vercel](https://vercel.com/) |

---

## 🚀 Installation & Setup

### 1. Prerequisites
- [Node.js](https://nodejs.org/) v18.17.0 or higher
- npm (v9+ recommended)
- A Google Gemini API Key ([Get a free key from Google AI Studio](https://aistudio.google.com/app/apikey))

### 2. Clone the Repository
```bash
git clone <repository-url>
cd "pdf answer system"
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Configure Environment Variables
Copy the example environment template:
```bash
cp .env.example .env.local
```

Open `.env.local` and insert your Gemini API Key:
```env
GEMINI_API_KEY=your_gemini_api_key
```

*(Note: You can also configure the API key directly in the web UI using the "Connect API Key" button in the top navigation bar).*

---

## 💻 How to Run Locally

### Development Server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser to interact with the application.

### Production Build & Test
```bash
npm run build
npm run start
```

---

## 📸 Screenshots

### 1. Landing & Drag-and-Drop Upload
> Clean white dashboard with ambient purple and sky-blue accents, featuring a large dashed drag-and-drop zone and 1-click sample question sets.

```
+-------------------------------------------------------------------------+
|  [SolveSphere]  Home   How It Works   About         [Gemini Connected]  |
|                                                                         |
|                Your PDF Questions, Answered by AI.                      |
|      Upload your question paper and let AI generate detailed answers.   |
|                                                                         |
|      +-----------------------------------------------------------+      |
|      |                  [ Upload Cloud Icon ]                    |      |
|      |               Upload your Question PDF                    |      |
|      |                [ Browse PDF Files ]                       |      |
|      +-----------------------------------------------------------+      |
+-------------------------------------------------------------------------+
```

### 2. Question Review & Depth Selector
> Interactive list of detected questions allowing edits, deletions, and additions before AI generation.

```
+-------------------------------------------------------------------------+
| [List] Detected Questions (5 detected)    Depth: [Short] [Medium] [Detailed]
|                                                                         |
| [1] What is the difference between supervised and unsupervised learning? [Edit] [Del]
| [2] Explain how the Transformer architecture processes context.        [Edit] [Del]
|                                                                         |
|              [✨ Generate Answers with Google Gemini ]                   |
+-------------------------------------------------------------------------+
```

### 3. Verified Solutions & Export
> Structured cards displaying accurate answers with markdown, copy buttons, and TXT export.

```
+-------------------------------------------------------------------------+
| Results & Verified Solutions       [Copy All Answers] [Download as TXT]  |
|                                                                         |
| +---------------------------------------------------------------------+ |
| | Q1: What is supervised learning?                     [Copy Answer]  | |
| | ------------------------------------------------------------------- | |
| | Supervised learning algorithms learn from labeled data...           | |
| +---------------------------------------------------------------------+ |
+-------------------------------------------------------------------------+
```

---

## ☁️ Deployment Instructions (Vercel)

1. Push your repository to GitHub.
2. Sign in to [Vercel](https://vercel.com) and click **"Add New Project"**.
3. Import your `pdf-answer-system` GitHub repository.
4. In the **Environment Variables** section, add:
   - Key: `GEMINI_API_KEY`
   - Value: `your_gemini_api_key`
5. Click **Deploy**. Vercel will build and launch your application globally.

---

## 📄 License

This project is licensed under the MIT License.
