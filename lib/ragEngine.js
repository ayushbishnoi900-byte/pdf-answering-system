/**
 * SolveSphere Advanced RAG (Retrieval-Augmented Generation) Engine
 * Module 2 & 3: Layout-Aware Chunking, BM25 Lexical Index, Vector Cosine Search & Hybrid Retrieval
 */

/**
 * Common English stopwords to ignore during keyword indexing
 */
const STOPWORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'aren\'t',
  'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by',
  'can', 'can\'t', 'cannot', 'could', 'couldn\'t', 'did', 'didn\'t', 'do', 'does', 'doesn\'t', 'doing',
  'don\'t', 'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had', 'hadn\'t', 'has', 'hasn\'t',
  'have', 'haven\'t', 'having', 'he', 'he\'d', 'he\'ll', 'he\'s', 'her', 'here', 'here\'s', 'hers',
  'herself', 'him', 'himself', 'his', 'how', 'how\'s', 'i', 'i\'d', 'i\'ll', 'i\'m', 'i\'ve', 'if',
  'in', 'into', 'is', 'isn\'t', 'it', 'it\'s', 'its', 'itself', 'let\'s', 'me', 'more', 'most',
  'mustn\'t', 'my', 'myself', 'no', 'nor', 'not', 'of', 'off', 'on', 'once', 'only', 'or', 'other',
  'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same', 'shan\'t', 'she', 'she\'d',
  'she\'ll', 'she\'s', 'should', 'shouldn\'t', 'so', 'some', 'such', 'than', 'that', 'that\'s',
  'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', 'there\'s', 'these', 'they',
  'they\'d', 'they\'ll', 'they\'re', 'they\'ve', 'this', 'those', 'through', 'to', 'too', 'under',
  'until', 'up', 'very', 'was', 'wasn\'t', 'we', 'we\'d', 'we\'ll', 'we\'re', 'we\'ve', 'were',
  'weren\'t', 'what', 'what\'s', 'when', 'when\'s', 'where', 'where\'s', 'which', 'while', 'who',
  'who\'s', 'whom', 'why', 'why\'s', 'with', 'won\'t', 'would', 'wouldn\'t', 'you', 'you\'d',
  'you\'ll', 'you\'re', 'you\'ve', 'your', 'yours', 'yourself', 'yourselves'
]);

/**
 * Cleans extracted text while carefully preserving mathematical formulas, code, tables and headings
 * @param {string} text - Raw text from PDF/OCR
 * @returns {string} - Cleaned text
 */
export function cleanDocumentText(text) {
  if (!text || typeof text !== 'string') return '';

  return text
    // Replace non-breaking spaces and exotic space chars
    .replace(/[\u00A0\u1680\u2000-\u200B\u202F\u205F\u3000]/g, ' ')
    // Normalize newlines
    .replace(/\r\n|\r/g, '\n')
    // Remove null and non-printable control characters (except tab & newline)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    // Collapse multiple consecutive spaces to a single space
    .replace(/[ \t]+/g, ' ')
    // Collapse 3+ consecutive newlines into 2
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Detects if a line looks like a chapter/section heading
 * @param {string} line - Single line of text
 * @returns {string|null} - Heading text if detected, or null
 */
export function detectHeading(line) {
  if (!line || typeof line !== 'string') return null;
  const trimmed = line.trim();
  if (trimmed.length < 3 || trimmed.length > 120) return null;

  // Markdown heading: # Heading
  const mdMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
  if (mdMatch) return mdMatch[1].trim();

  // Pattern: Chapter / Section / Unit / Part
  const sectionMatch = trimmed.match(/^(?:chapter|section|unit|part|module)\s+[0-9IVXLCDM]+[:.\s-]+(.+)?$/i);
  if (sectionMatch) return trimmed;

  // Pattern: Numbered heading like "1.2 Process Scheduling"
  const numHeadingMatch = trimmed.match(/^[0-9]+(?:\.[0-9]+){1,3}\s+[A-Z][a-zA-Z0-9\s-]{3,60}$/);
  if (numHeadingMatch) return trimmed;

  // Pattern: All caps short line
  if (/^[A-Z0-9\s:_-]{4,50}$/.test(trimmed) && trimmed.split(/\s+/).length <= 6) {
    return trimmed;
  }

  return null;
}

/**
 * Splits document pages into semantic chunks while strictly maintaining page numbers and document ID
 * Target chunk size: 300 - 500 words (~1200 - 2200 characters) with 60-80 words overlap
 *
 * @param {Object} document - Document object { id, name, pagesData: Array<{ pageNum: number, text: string }> }
 * @returns {Array<Object>} - Array of chunk objects
 */
export function chunkDocument(document) {
  if (!document) return [];

  const docId = document.id || `doc_${Date.now()}`;
  const docName = document.name || 'Document.pdf';
  const pagesData = Array.isArray(document.pagesData) && document.pagesData.length > 0
    ? document.pagesData
    : [{ pageNum: 1, text: document.text || '' }];

  const chunks = [];
  const TARGET_WORDS = 320;
  const OVERLAP_WORDS = 60;
  let chunkCounter = 1;

  for (const page of pagesData) {
    const pageNum = Number(page.pageNum) || 1;
    const rawText = cleanDocumentText(page.text || '');

    if (!rawText || rawText.trim().length === 0) continue;

    // Split page text into paragraphs or sentences
    const paragraphs = rawText.split(/\n{2,}/).map(p => p.trim()).filter(Boolean);

    let currentChunkWords = [];
    let currentHeading = null;

    for (const paragraph of paragraphs) {
      // Check if paragraph is or starts with a heading
      const firstLine = paragraph.split('\n')[0];
      const detected = detectHeading(firstLine);
      if (detected) {
        currentHeading = detected;
      }

      const pWords = paragraph.split(/\s+/).filter(Boolean);

      // If adding this paragraph exceeds target words, flush current chunk
      if (currentChunkWords.length > 0 && (currentChunkWords.length + pWords.length) > TARGET_WORDS) {
        const chunkText = currentChunkWords.join(' ').trim();
        if (chunkText.length > 20) {
          chunks.push({
            id: `${docId}_p${pageNum}_c${chunkCounter++}`,
            docId,
            docName,
            pageNum,
            heading: currentHeading || `Page ${pageNum}`,
            text: chunkText,
            wordCount: currentChunkWords.length,
          });
        }

        // Slide window with overlap
        const overlapCount = Math.min(OVERLAP_WORDS, currentChunkWords.length);
        currentChunkWords = currentChunkWords.slice(currentChunkWords.length - overlapCount);
      }

      // Add paragraph words
      currentChunkWords.push(...pWords);
    }

    // Flush any remaining words on this page
    if (currentChunkWords.length > 0) {
      const chunkText = currentChunkWords.join(' ').trim();
      if (chunkText.length > 20) {
        chunks.push({
          id: `${docId}_p${pageNum}_c${chunkCounter++}`,
          docId,
          docName,
          pageNum,
          heading: currentHeading || `Page ${pageNum}`,
          text: chunkText,
          wordCount: currentChunkWords.length,
        });
      }
    }
  }

  return chunks;
}

/**
 * Tokenizes text into lowercase terms, removing punctuation and stopwords
 * @param {string} text - Input text
 * @returns {Array<string>} - Array of normalized tokens
 */
export function tokenize(text) {
  if (!text || typeof text !== 'string') return [];

  // Match words, technical identifiers, and math symbols
  const matches = text.toLowerCase().match(/[a-z0-9_]+|[+\-*/^=]/g) || [];
  return matches.filter(tok => tok.length > 1 && !STOPWORDS.has(tok));
}

/**
 * BM25 Inverted Index Implementation
 * Highly effective for exact academic term, algorithm, definition and theorem matching
 */
export class BM25Index {
  constructor(k1 = 1.5, b = 0.75) {
    this.k1 = k1;
    this.b = b;
    this.documents = []; // Array of chunk objects
    this.docTokens = []; // Array of token arrays per chunk
    this.docLengths = [];
    this.avgDocLength = 0;
    this.invertedIndex = new Map(); // term -> Set(docIndex)
    this.termDocFrequencies = new Map(); // term -> docFrequency
  }

  /**
   * Builds the BM25 index over an array of document chunks
   * @param {Array<Object>} chunks - Array of chunk objects
   */
  index(chunks) {
    this.documents = chunks;
    this.docTokens = [];
    this.docLengths = [];
    this.invertedIndex.clear();
    this.termDocFrequencies.clear();

    if (!chunks || chunks.length === 0) {
      this.avgDocLength = 0;
      return;
    }

    let totalWords = 0;

    chunks.forEach((chunk, docIdx) => {
      const tokens = tokenize(chunk.text + ' ' + (chunk.heading || ''));
      this.docTokens.push(tokens);
      this.docLengths.push(tokens.length);
      totalWords += tokens.length;

      const uniqueTerms = new Set(tokens);
      uniqueTerms.forEach(term => {
        if (!this.invertedIndex.has(term)) {
          this.invertedIndex.set(term, new Set());
        }
        this.invertedIndex.get(term).add(docIdx);
      });
    });

    this.avgDocLength = totalWords / chunks.length;

    // Compute document frequency (DF) for each term
    this.invertedIndex.forEach((docSet, term) => {
      this.termDocFrequencies.set(term, docSet.size);
    });
  }

  /**
   * Scores all documents against a query using the BM25 formula
   * @param {string} query - User question or search query
   * @param {number} [topK=6] - Number of top documents to return
   * @returns {Array<{ chunk: Object, score: number }>}
   */
  search(query, topK = 6) {
    if (!query || this.documents.length === 0) return [];

    const queryTokens = tokenize(query);
    if (queryTokens.length === 0) return [];

    const N = this.documents.length;
    const scores = new Float32Array(N);

    // Calculate term frequencies in query
    const qTermCounts = new Map();
    queryTokens.forEach(t => qTermCounts.set(t, (qTermCounts.get(t) || 0) + 1));

    qTermCounts.forEach((_, term) => {
      const docIndices = this.invertedIndex.get(term);
      if (!docIndices || docIndices.size === 0) return;

      const df = this.termDocFrequencies.get(term) || 0;
      // Robertson-Spärck Jones IDF formula
      const idf = Math.max(0, Math.log((N - df + 0.5) / (df + 0.5) + 1));

      docIndices.forEach(docIdx => {
        const tokens = this.docTokens[docIdx];
        const docLen = this.docLengths[docIdx] || 1;

        // Count occurrences of term in document
        let tf = 0;
        for (let i = 0; i < tokens.length; i++) {
          if (tokens[i] === term) tf++;
        }

        // BM25 term weighting
        const numerator = tf * (this.k1 + 1);
        const denominator = tf + this.k1 * (1 - this.b + this.b * (docLen / (this.avgDocLength || 1)));
        scores[docIdx] += idf * (numerator / denominator);
      });
    });

    // Rank documents by score
    const results = [];
    for (let i = 0; i < N; i++) {
      if (scores[i] > 0) {
        results.push({
          chunk: this.documents[i],
          score: scores[i],
        });
      }
    }

    results.sort((a, b) => b.score - a.score);
    return results.slice(0, topK);
  }
}

/**
 * Computes vector representation using character n-grams and term-frequency hashing
 * Provides fast, zero-dependency semantic vector embeddings locally in Node / Vercel
 * @param {string} text - Input text
 * @param {number} [dimensions=256] - Embedding dimensions
 * @returns {Float32Array} - Normalized vector
 */
export function generateLocalEmbedding(text, dimensions = 256) {
  const vector = new Float32Array(dimensions);
  if (!text || typeof text !== 'string') return vector;

  const normalized = text.toLowerCase();
  const tokens = tokenize(normalized);

  // 1. Unigram feature hashing
  tokens.forEach(tok => {
    let hash = 0;
    for (let i = 0; i < tok.length; i++) {
      hash = (hash * 31 + tok.charCodeAt(i)) >>> 0;
    }
    const idx = hash % dimensions;
    vector[idx] += 1.0;
  });

  // 2. Character trigram feature hashing (captures morphological and subword similarity)
  const cleanStr = normalized.replace(/[^a-z0-9]/g, ' ');
  for (let i = 0; i < cleanStr.length - 2; i++) {
    const trigram = cleanStr.substring(i, i + 3);
    let hash = 0;
    for (let j = 0; j < 3; j++) {
      hash = (hash * 37 + trigram.charCodeAt(j)) >>> 0;
    }
    const idx = hash % dimensions;
    vector[idx] += 0.35;
  }

  // 3. L2 Normalize vector
  let norm = 0;
  for (let i = 0; i < dimensions; i++) {
    norm += vector[i] * vector[i];
  }
  norm = Math.sqrt(norm);
  if (norm > 0) {
    for (let i = 0; i < dimensions; i++) {
      vector[i] /= norm;
    }
  }

  return vector;
}

/**
 * Computes cosine similarity between two normalized vectors
 * @param {Float32Array} vecA - Vector A
 * @param {Float32Array} vecB - Vector B
 * @returns {number} - Similarity in range [-1, 1]
 */
export function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
  }
  return dotProduct;
}

/**
 * Vector Search Index Implementation
 */
export class VectorIndex {
  constructor(dimensions = 256) {
    this.dimensions = dimensions;
    this.documents = [];
    this.embeddings = [];
  }

  /**
   * Generates embeddings and builds the vector index
   * @param {Array<Object>} chunks - Array of chunk objects
   */
  index(chunks) {
    this.documents = chunks || [];
    this.embeddings = [];

    this.documents.forEach(chunk => {
      const textToEmbed = `${chunk.heading || ''}\n${chunk.text}`;
      const emb = generateLocalEmbedding(textToEmbed, this.dimensions);
      this.embeddings.push(emb);
    });
  }

  /**
   * Searches for top-k most semantically similar chunks
   * @param {string} query - User question
   * @param {number} [topK=6] - Number of top results
   * @returns {Array<{ chunk: Object, score: number }>}
   */
  search(query, topK = 6) {
    if (!query || this.documents.length === 0) return [];

    const queryEmb = generateLocalEmbedding(query, this.dimensions);
    const results = [];

    for (let i = 0; i < this.documents.length; i++) {
      const score = cosineSimilarity(queryEmb, this.embeddings[i]);
      if (score > 0.05) {
        results.push({
          chunk: this.documents[i],
          score,
        });
      }
    }

    results.sort((a, b) => b.score - a.score);
    return results.slice(0, topK);
  }
}

/**
 * Hybrid Retriever combining BM25 Lexical Matching + Vector Semantic Search
 * Provides optimal academic retrieval across definitions, theorems, formulas, and general questions
 */
export class HybridRetriever {
  constructor(bm25Weight = 0.5, vectorWeight = 0.5) {
    this.bm25Weight = bm25Weight;
    this.vectorWeight = vectorWeight;
    this.bm25Index = new BM25Index();
    this.vectorIndex = new VectorIndex(256);
    this.allChunks = [];
  }

  /**
   * Indexes an array of document chunks across one or multiple documents
   * @param {Array<Object>} chunks - Array of chunk objects
   */
  indexChunks(chunks) {
    this.allChunks = chunks || [];
    this.bm25Index.index(this.allChunks);
    this.vectorIndex.index(this.allChunks);
  }

  /**
   * Retrieves top relevant chunks for a question with normalized reciprocal rank fusion (RRF) / score fusion
   * @param {string} query - User query
   * @param {number} [topK=5] - Number of top chunks to return
   * @returns {Array<{
   *   chunkId: string,
   *   docId: string,
   *   docName: string,
   *   pageNum: number,
   *   heading: string,
   *   text: string,
   *   score: number,
   *   excerpt: string
   * }>}
   */
  retrieve(query, topK = 5) {
    if (!query || this.allChunks.length === 0) return [];

    const bm25Results = this.bm25Index.search(query, topK * 2);
    const vectorResults = this.vectorIndex.search(query, topK * 2);

    // Normalize BM25 scores to [0, 1]
    const maxBm25 = bm25Results.length > 0 ? bm25Results[0].score : 1;
    const bm25Map = new Map();
    bm25Results.forEach(r => {
      bm25Map.set(r.chunk.id, maxBm25 > 0 ? r.score / maxBm25 : 0);
    });

    // Normalize Vector scores to [0, 1]
    const maxVector = vectorResults.length > 0 ? vectorResults[0].score : 1;
    const vectorMap = new Map();
    vectorResults.forEach(r => {
      vectorMap.set(r.chunk.id, maxVector > 0 ? r.score / maxVector : 0);
    });

    // Collect all candidate chunk IDs
    const candidateIds = new Set([...bm25Map.keys(), ...vectorMap.keys()]);
    const scoredChunks = [];

    candidateIds.forEach(id => {
      const chunk = this.allChunks.find(c => c.id === id);
      if (!chunk) return;

      const normBm25 = bm25Map.get(id) || 0;
      const normVector = vectorMap.get(id) || 0;

      // Combined hybrid score
      const hybridScore = (this.bm25Weight * normBm25) + (this.vectorWeight * normVector);

      scoredChunks.push({
        chunkId: chunk.id,
        docId: chunk.docId,
        docName: chunk.docName,
        pageNum: chunk.pageNum,
        heading: chunk.heading,
        text: chunk.text,
        score: hybridScore,
        excerpt: createExcerpt(chunk.text, query),
      });
    });

    // Sort by hybrid score descending
    scoredChunks.sort((a, b) => b.score - a.score);

    // If query has exact match or strong candidates, return topK
    if (scoredChunks.length > 0) {
      return scoredChunks.slice(0, topK);
    }

    // Fallback: If no strong keyword or vector matches, return top chunks of first document
    return this.allChunks.slice(0, Math.min(topK, this.allChunks.length)).map(chunk => ({
      chunkId: chunk.id,
      docId: chunk.docId,
      docName: chunk.docName,
      pageNum: chunk.pageNum,
      heading: chunk.heading,
      text: chunk.text,
      score: 0.1,
      excerpt: chunk.text.slice(0, 160) + '...',
    }));
  }
}

/**
 * Creates a relevant short snippet/excerpt highlighting the matched query terms
 * @param {string} text - Chunk text
 * @param {string} query - Query string
 * @param {number} [maxLength=180] - Maximum excerpt length
 * @returns {string} - Highlight excerpt
 */
export function createExcerpt(text, query, maxLength = 180) {
  if (!text) return '';
  const tokens = tokenize(query);

  let bestPos = 0;
  let bestScore = 0;

  // Find position with highest concentration of query tokens
  const lower = text.toLowerCase();
  tokens.forEach(tok => {
    const pos = lower.indexOf(tok);
    if (pos !== -1) {
      bestPos = pos;
      bestScore++;
    }
  });

  const start = Math.max(0, bestPos - 40);
  const end = Math.min(text.length, start + maxLength);
  let snippet = text.substring(start, end).trim();

  if (start > 0) snippet = '...' + snippet;
  if (end < text.length) snippet = snippet + '...';

  return snippet;
}

/**
 * Contextualizes user query when conversation history contains pronouns or follow-up questions
 * E.g., User: "Explain process scheduling", Next User: "What are its types?"
 * -> Contextualized: "process scheduling types"
 *
 * @param {string} currentQuery - Current user question
 * @param {Array<{ role: string, content: string }>} conversationHistory - Prior messages
 * @returns {string} - Augmented search query
 */
export function contextualizeQuery(currentQuery, conversationHistory = []) {
  if (!currentQuery || typeof currentQuery !== 'string') return '';
  const trimmed = currentQuery.trim();

  if (!conversationHistory || conversationHistory.length === 0) {
    return trimmed;
  }

  // Check if query contains coreference words
  const coreferencePattern = /\b(it|its|they|their|them|this|these|that|those|the former|the latter|second one|third one|first one|above|previous|same)\b/i;
  const isFollowUp = coreferencePattern.test(trimmed) || trimmed.length < 30 || /^(what about|how about|explain more|give an example|tell me more)/i.test(trimmed);

  if (!isFollowUp) {
    return trimmed;
  }

  // Find last user and assistant messages
  let lastUserMsg = '';
  let lastAssistantMsg = '';

  for (let i = conversationHistory.length - 1; i >= 0; i--) {
    const msg = conversationHistory[i];
    if (!lastUserMsg && msg.role === 'user') {
      lastUserMsg = msg.content;
    }
    if (!lastAssistantMsg && msg.role === 'assistant') {
      lastAssistantMsg = msg.content;
    }
    if (lastUserMsg && lastAssistantMsg) break;
  }

  // Extract key topic nouns from previous turn
  const prevTokens = tokenize(lastUserMsg);
  const importantPrevTerms = prevTokens.slice(0, 4).join(' ');

  if (importantPrevTerms) {
    return `${trimmed} ${importantPrevTerms}`;
  }

  return trimmed;
}
