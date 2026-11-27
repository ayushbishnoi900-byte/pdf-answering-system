/**
 * Comprehensive Test Suite for "Chat with Your Notes" RAG System
 * Tests Modules 1 to 13: Chunking, BM25 Index, Vector Search, Hybrid Retrieval,
 * Multi-Document Support, Page Attribution, Math Preservation & PDF Export.
 */

import {
  cleanDocumentText,
  chunkDocument,
  BM25Index,
  VectorIndex,
  HybridRetriever,
  contextualizeQuery,
} from '../lib/ragEngine.js';

import {
  exportConversationAsTxt,
  exportConversationAsPdf,
} from '../lib/chatPdfExporter.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${message}`);
    failed++;
  }
}

async function runRagTests() {
  console.log('\n====================================================');
  console.log('📚 RUNNING "CHAT WITH YOUR NOTES" RAG TEST SUITE');
  console.log('====================================================\n');

  // ----------------------------------------------------
  // TEST SET 1: Text Cleaning & Math Preservation
  // ----------------------------------------------------
  console.log('--- TEST 1: Text Cleaning & Math Preservation ---');
  const dirtyMathText = "  Operating Systems Notes   \n\n\n\nCPU Scheduling:  $$T_{wait} = T_{start} - T_{arrival}$$   and $\\sum_{i=1}^n w_i$  \n\r\n";
  const cleaned = cleanDocumentText(dirtyMathText);
  assert(cleaned.includes('$$T_{wait} = T_{start} - T_{arrival}$$'), 'Preserved block LaTeX formula');
  assert(cleaned.includes('$\\sum_{i=1}^n w_i$'), 'Preserved inline LaTeX summation formula');
  assert(!cleaned.includes('\n\n\n\n'), 'Collapsed excessive newlines');

  // ----------------------------------------------------
  // TEST SET 2: Document Chunking with Page Attribution
  // ----------------------------------------------------
  console.log('\n--- TEST 2: Layout-Aware Chunking & Page Attribution ---');
  const osDocument = {
    id: 'os_doc_101',
    name: 'Operating_Systems_Notes.pdf',
    pagesData: [
      {
        pageNum: 1,
        text: `# CHAPTER 1: INTRODUCTION TO PROCESSES\nA process is a program in execution. A process includes program counter, stack, and data section. Process states include New, Ready, Running, Waiting, and Terminated.`,
      },
      {
        pageNum: 14,
        text: `### CPU SCHEDULING ALGORITHMS\nProcess scheduling allows the operating system to allocate CPU time to processes. Preemptive scheduling allows the OS to interrupt a running process (e.g. Round Robin, SRTF). Non-preemptive scheduling does not interrupt a process until it terminates or yields (e.g. FCFS, SJF). First-Come First-Served (FCFS) assigns CPU to processes in arrival order. Average waiting time for FCFS: $$W_{avg} = \\frac{1}{n} \\sum_{i=1}^n (T_{start} - T_{arrival})$$.`,
      },
      {
        pageNum: 25,
        text: `### DEADLOCK AND SYNCHRONIZATION\nDeadlock occurs when processes hold resources and wait for others. Four Coffman conditions: Mutual Exclusion, Hold and Wait, No Preemption, Circular Wait.`,
      },
    ],
  };

  const chunks = chunkDocument(osDocument);
  assert(chunks.length >= 3, `Generated ${chunks.length} chunks from 3 pages`);

  const page14Chunk = chunks.find((c) => c.pageNum === 14);
  assert(page14Chunk !== undefined, 'Preserved exact page number 14 for scheduling chunk');
  assert(page14Chunk.docName === 'Operating_Systems_Notes.pdf', 'Preserved original document name');
  assert(page14Chunk.text.includes('Preemptive scheduling'), 'Chunk text contains target concept');
  assert(page14Chunk.heading.includes('SCHEDULING'), `Detected heading: "${page14Chunk.heading}"`);

  // ----------------------------------------------------
  // TEST SET 3: BM25 Lexical Retrieval Accuracy
  // ----------------------------------------------------
  console.log('\n--- TEST 3: BM25 Lexical Retrieval Accuracy ---');
  const bm25 = new BM25Index();
  bm25.index(chunks);

  const bm25Results = bm25.search('preemptive scheduling FCFS algorithm', 3);
  assert(bm25Results.length > 0, 'BM25 returned matches');
  assert(bm25Results[0].chunk.pageNum === 14, `BM25 top hit is Page 14 (score: ${bm25Results[0].score.toFixed(2)})`);
  assert(bm25Results[0].chunk.text.includes('FCFS'), 'BM25 top result contains exact term FCFS');

  // ----------------------------------------------------
  // TEST SET 4: Vector Semantic Retrieval Accuracy
  // ----------------------------------------------------
  console.log('\n--- TEST 4: Vector Semantic Retrieval Accuracy ---');
  const vecIndex = new VectorIndex(256);
  vecIndex.index(chunks);

  const vecResults = vecIndex.search('Explain how CPU allocates execution time to waiting tasks', 3);
  assert(vecResults.length > 0, 'Vector search returned semantic matches');
  assert(vecResults[0].chunk.pageNum === 14, `Vector search top hit matches Page 14 (score: ${vecResults[0].score.toFixed(3)})`);

  // ----------------------------------------------------
  // TEST SET 5: Hybrid Retrieval (BM25 + Dense Vector)
  // ----------------------------------------------------
  console.log('\n--- TEST 5: Hybrid Retrieval Engine ---');
  const hybrid = new HybridRetriever(0.5, 0.5);
  hybrid.indexChunks(chunks);

  const hybridResults = hybrid.retrieve('What is the difference between preemptive and non-preemptive scheduling?', 3);
  assert(hybridResults.length > 0, 'Hybrid retrieval returned results');
  assert(hybridResults[0].pageNum === 14, `Hybrid top match is Page 14 with score ${hybridResults[0].score.toFixed(2)}`);
  assert(hybridResults[0].excerpt.length > 0, `Excerpt generated: "${hybridResults[0].excerpt.slice(0, 60)}..."`);

  // ----------------------------------------------------
  // TEST SET 6: Multiple Reference Document Support (Module 9)
  // ----------------------------------------------------
  console.log('\n--- TEST 6: Multiple Reference Document Support ---');
  const networksDocument = {
    id: 'cn_doc_202',
    name: 'Computer_Networks_Reference.pdf',
    pagesData: [
      {
        pageNum: 8,
        text: `### OSI REFERENCE MODEL\nThe OSI model has 7 layers: Physical, Data Link, Network, Transport, Session, Presentation, Application. The Transport Layer provides end-to-end communication using TCP (connection-oriented, reliable) or UDP (connectionless, fast).`,
      },
      {
        pageNum: 20,
        text: `### ROUTING ALGORITHMS\nDijkstra algorithm finds shortest path in weighted graphs. Distance Vector routing uses Bellman-Ford algorithm with exchange of routing tables.`,
      },
    ],
  };

  const mathDocument = {
    id: 'math_doc_303',
    name: 'Discrete_Mathematics_Textbook.pdf',
    pagesData: [
      {
        pageNum: 42,
        text: `### RELATIONS AND EQUIVALENCE\nA relation R on set A is an equivalence relation if and only if it is: 1. Reflexive: $(a, a) \\in R$ 2. Symmetric: $(a, b) \\in R \\implies (b, a) \\in R$ 3. Transitive: $(a, b) \\in R \\land (b, c) \\in R \\implies (a, c) \\in R$.`,
      },
      {
        pageNum: 55,
        text: `### MATHEMATICAL INDUCTION\nTo prove P(n) for all $n \\geq 1$: 1. Base Step: Show P(1) is true. 2. Inductive Step: Assume P(k) is true (inductive hypothesis), prove $P(k+1)$ is true.`,
      },
    ],
  };

  const allMultiChunks = [
    ...chunks,
    ...chunkDocument(networksDocument),
    ...chunkDocument(mathDocument),
  ];

  hybrid.indexChunks(allMultiChunks);

  // Query 6A: Routing in Computer Networks
  const cnResults = hybrid.retrieve('How does Dijkstra shortest path algorithm work in networks?', 2);
  assert(cnResults[0].docName === 'Computer_Networks_Reference.pdf', `Retrieved correct document: ${cnResults[0].docName}`);
  assert(cnResults[0].pageNum === 20, `Retrieved correct page: Page ${cnResults[0].pageNum}`);

  // Query 6B: Equivalence relations in Discrete Math
  const mathResults = hybrid.retrieve('What are the three conditions for an equivalence relation?', 2);
  assert(mathResults[0].docName === 'Discrete_Mathematics_Textbook.pdf', `Retrieved correct document: ${mathResults[0].docName}`);
  assert(mathResults[0].pageNum === 42, `Retrieved correct page: Page ${mathResults[0].pageNum}`);
  assert(mathResults[0].text.includes('Reflexive'), 'Contains mathematical definition terms');

  // ----------------------------------------------------
  // TEST SET 7: Contextual Multi-Turn Conversation (Module 7)
  // ----------------------------------------------------
  console.log('\n--- TEST 7: Contextual Multi-Turn Conversation Query ---');
  const history = [
    { role: 'user', content: 'Explain process scheduling in operating systems.' },
    { role: 'assistant', content: 'Process scheduling allocates CPU time to active processes using various algorithms.' },
  ];

  // User asks follow-up with ambiguous pronoun "its"
  const followUp1 = 'What are its types?';
  const contextualized1 = contextualizeQuery(followUp1, history);
  assert(contextualized1.toLowerCase().includes('process scheduling'), `Augmented query contains resolved subject: "${contextualized1}"`);

  // User asks second follow-up
  const history2 = [
    ...history,
    { role: 'user', content: 'What are its types?' },
    { role: 'assistant', content: 'The two main types are preemptive scheduling and non-preemptive scheduling.' },
  ];
  const followUp2 = 'Explain the second one with an example.';
  const contextualized2 = contextualizeQuery(followUp2, history2);
  assert(contextualized2.toLowerCase().includes('process scheduling') || contextualized2.toLowerCase().includes('types'), `Resolved follow-up query context: "${contextualized2}"`);

  // ----------------------------------------------------
  // TEST SET 8: Conversation Export to TXT (Module 10)
  // ----------------------------------------------------
  console.log('\n--- TEST 8: Export Conversation to TXT ---');
  const testMessages = [
    {
      role: 'user',
      content: 'What is the difference between preemptive and non-preemptive scheduling?',
      timestamp: new Date().toISOString(),
    },
    {
      role: 'assistant',
      content: 'Preemptive scheduling allows the OS to interrupt a running process, whereas non-preemptive does not.',
      sources: [
        { docName: 'Operating_Systems_Notes.pdf', pageNum: 14, heading: 'CPU SCHEDULING ALGORITHMS' },
      ],
      timestamp: new Date().toISOString(),
    },
  ];

  const txtExport = exportConversationAsTxt(testMessages, [
    { name: 'Operating_Systems_Notes.pdf', numPages: 30 },
  ]);

  assert(txtExport.includes('SOLVESPHERE - CHAT WITH YOUR NOTES TRANSCRIPT'), 'TXT contains SolveSphere header');
  assert(txtExport.includes('Operating_Systems_Notes.pdf'), 'TXT contains document name');
  assert(txtExport.includes('Page: 14'), 'TXT contains source page number 14');
  assert(txtExport.includes('Preemptive scheduling allows the OS'), 'TXT contains assistant answer');

  // ----------------------------------------------------
  // TEST SET 9: Conversation Export to PDF (Module 10)
  // ----------------------------------------------------
  console.log('\n--- TEST 9: Export Conversation to PDF ---');
  const pdfBytes = await exportConversationAsPdf(
    testMessages,
    [{ name: 'Operating_Systems_Notes.pdf', numPages: 30 }],
    'Operating Systems Consultation'
  );

  assert(pdfBytes instanceof Uint8Array, 'PDF export returned Uint8Array');
  assert(pdfBytes.length > 800, `PDF generated successfully (${pdfBytes.length} bytes)`);

  // Check PDF signature %PDF
  const pdfHeader = String.fromCharCode(...pdfBytes.slice(0, 5));
  assert(pdfHeader.startsWith('%PDF'), `Valid PDF signature detected: "${pdfHeader}"`);

  // ----------------------------------------------------
  // SUMMARY
  // ----------------------------------------------------
  console.log('\n====================================================');
  console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('====================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runRagTests().catch((err) => {
  console.error('Test Suite Error:', err);
  process.exit(1);
});
