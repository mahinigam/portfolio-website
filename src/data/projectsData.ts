import type { Domain, Project } from '../types/portfolio'

export const domains: readonly Domain[] = [
  {
    id: 'ml',
    label: 'Intelligence',
    short: 'ML',
    description: 'Models, calibration, and decision systems.',
  },
  {
    id: 'data',
    label: 'Data',
    short: 'Data',
    description: 'Graphs, streams, queues, and storage.',
  },
  {
    id: 'interface',
    label: 'Interface',
    short: 'UI',
    description: 'Maps, 3D surfaces, and interaction.',
  },
  {
    id: 'systems',
    label: 'Systems',
    short: 'Sys',
    description: 'Architecture, runtime, and delivery.',
  },
]

export const projectsData: readonly Project[] = [
  {
    id: 'codebase-cartographer',
    index: '01',
    name: 'Codebase Cartographer',
    shortName: 'Cartographer',
    claim: 'Turns a repository into a navigable graph of files, dependencies, and history.',
    type: 'Structural forensics engine',
    figureCaption: 'Repository graph',
    utility:
      'Ships as a standalone Tauri v2 desktop app (and optional Docker/Neo4j stack) that turns repositories into a navigable graph of files, symbols, dependencies, and Git history. Runs 100% offline for structural analysis and pairs deterministic AI classification (TypeSafe Jev or Gemini Decision API) with Gemini or Ollama reasoning.',
    domain: 'data',
    status: 'repo',
    featured: true,
    stack: ['Tauri v2', 'Rust', 'SQLite', 'Neo4j', 'Next.js 16', 'React 19', 'TypeScript', 'Python', 'FastAPI', 'Tree-sitter', 'TypeSafe Jev', 'Gemini', 'Ollama'],
    metrics: [
      ['Release', 'v1.0.2 desktop'],
      ['Graph store', 'SQLite + Neo4j'],
      ['Flask scan', '83 files · 1,622 symbols'],
      ['Core mode', '100% offline'],
    ],
    repo: 'https://github.com/mahinigam/codebase-cartographer',
    caseStudy: {
      problem:
        'A repository is a graph, but most tools still show it as a file tree. Reviewers, new hires, and architects have to rebuild the relationships in their heads before they can ask a useful question.',
      approach: [
        'Index files, symbols, imports, and Git history in a native Rust core (Tree-sitter, Python AST, git2), persisting to embedded SQLite on desktop or Neo4j 5 on the web stack.',
        'Score structural and semantic risk with fan-in/fan-out, complexity, churn, and load-bearing analysis before invoking an LLM.',
        'Split AI into deterministic decisions (TypeSafe Jev or Gemini Decision API) and generative reasoning (Gemini or local Ollama), with keys in the OS keychain.',
      ],
      evidence:
        'On pallets/flask (83 files, 1,622 symbols, 648 imports), impact analysis traces 6 direct and 100 transitive dependents from src/flask/app.py in one traversal.',
    },
  },
  {
    id: 'gitpolis',
    index: '02',
    name: 'GitPolis',
    claim: 'Grows a deterministic 3D city out of any GitHub profile.',
    type: 'Procedural 3D GitHub city',
    figureCaption: 'Procedural city',
    utility:
      'Turns any public GitHub profile into a deterministic, procedural 3D metropolis where repositories become municipal districts, commit histories extrude skyscrapers, and push velocity drives live weather. Pairs Three.js WebGL with a schema-validated Gemini 3.5 Flash AI mayor and zero-cost Vercel serverless functions.',
    domain: 'interface',
    status: 'live',
    featured: true,
    stack: ['React 19', 'TypeScript', 'Three.js', 'Tailwind CSS v4', 'Vite 6', 'Gemini 3.5 Flash', 'Vitest', 'Vercel'],
    metrics: [
      ['Tests', '405 passing (26 suites)'],
      ['AI engine', 'Gemini 3.5 Flash'],
      ['Timeline', '4D commit playback'],
      ['Rendering', 'Three.js WebGL'],
    ],
    repo: 'https://github.com/mahinigam/gitpolis',
    demo: 'https://gitpolis-tau.vercel.app',
    caseStudy: {
      problem:
        'A GitHub profile is a list of repositories. It does not show the shape of a body of work: scale, activity, language mix, or how the pieces relate.',
      approach: [
        'Map repositories to districts, languages to architecture, and commits to building height using a deterministic PRNG seeded by login (identical for the same profile and timestamp).',
        'Drive real-time weather, lighting, and 4D timeline playback from push velocity and commit recency in Three.js.',
        'Use Gemini 3.5 Flash (with schema validation and IndexedDB/localStorage caching) to generate transit networks, monuments, and civic plans over zero-cost Vercel serverless proxies.',
      ],
      evidence:
        'Backed by 405 automated tests across 26 Vitest suites covering deterministic city math, schema validation, and serverless proxy isolation.',
    },
  },
  {
    id: 'archatlas',
    index: '03',
    name: 'ArchAtlas',
    claim: 'Maps system-design primitives into a live, testable topology.',
    type: 'System design workbench',
    figureCaption: 'Topology workbench',
    utility:
      'An interactive FAANG system design knowledge map, live topology simulator, and distributed consensus workbench — 100% client-side. Models Little’s Law latency amplification, Raft split-brain elections, 2PC vs. Sagas, LSM-Tree vs. B+Tree storage, Chaos Mode fault injection, and a 6-primitive concurrency code vault.',
    domain: 'systems',
    status: 'live',
    featured: false,
    stack: ['React 19', 'TypeScript', 'Vite 8', 'Tailwind CSS v4', 'Motion', 'SVG'],
    metrics: [
      ['Curriculum', '25 modules'],
      ['Physics', "Little's Law + QPS"],
      ['Consensus', '5-node Raft + 2PC'],
      ['Linter', 'SPOF & saturation'],
    ],
    repo: 'https://github.com/mahinigam/archatlas',
    demo: 'https://archatlas-two.vercel.app',
  },
  {
    id: 'breakpoint',
    index: '04',
    name: 'Breakpoint',
    claim: 'Prices credit risk by profit, not by a threshold.',
    type: 'Credit-risk decision system',
    figureCaption: 'Policy surface',
    utility:
      'A calibrated credit-risk decision system training a 200-feature LightGBM model on 458,913 American Express customers. Calibrates out-of-fold probabilities and optimizes a constrained Grow / Hold / Restrict policy that beats binary minimax across every economic scenario.',
    domain: 'ml',
    status: 'live',
    featured: true,
    stack: ['Python', 'LightGBM', 'Scikit-learn', 'SHAP', 'DuckDB', 'PyArrow', 'Tableau'],
    metrics: [
      ['Calibrated AUC', '0.9584'],
      ['Policy', 'Grow / Hold / Restrict'],
      ['Profit uplift', '+5.1% to +9.7%'],
      ['Worst regret', '1.83%'],
    ],
    repo: 'https://github.com/mahinigam/breakpoint',
    demo: 'https://mahinigam.github.io/breakpoint/',
    caseStudy: {
      problem:
        'Credit decisions are usually reduced to approve or decline at a single threshold, which hides the profit and regret behind the cut.',
      approach: [
        'Train a 200-feature LightGBM model on 458,913 American Express customers with 20× negative-class weighting and cross-fitted isotonic calibration (Brier 0.012055, ECE 0.0075%).',
        'Replace the binary threshold with a constrained Grow / Hold / Restrict policy (60% Grow cap, 10% Hold floor, 10% expected-loss increase limit).',
        'Stress-test across four economic scenarios with 1,000-replicate paired bootstrap, power analysis, temporal PSI monitoring, and a packaged Tableau workbook.',
      ],
      evidence:
        'Beats binary minimax in every scenario tested: +5.1% to +9.7% profit uplift, 1.83% worst-case regret (vs. 4.26% binary), calibrated AUC 0.9584, Amex metric 0.7814, and score PSI 0.0003 across 52 tests.',
    },
  },
  {
    id: 'disvent',
    index: '05',
    name: 'Disvent',
    claim: 'Streams financial events into a sub-second risk and analytics loop.',
    type: 'Event-streaming engine',
    figureCaption: 'Stream window',
    utility:
      'A real-time event-streaming and analytical engine for financial fraud detection. Pairs 12-partition Avro ingestion (Redpanda) with stateful PySpark 60s sliding windows (impossible travel, micro-structuring, device fan-out), zero-code Kafka-to-ClickHouse OLAP, and a dual-route FastAPI serving layer backed by DuckDB over Parquet cold storage.',
    domain: 'data',
    status: 'repo',
    featured: false,
    stack: ['Python 3.11', 'Redpanda', 'Avro', 'PySpark', 'ClickHouse', 'FastAPI', 'DuckDB', 'Prometheus', 'Grafana', 'Streamlit'],
    metrics: [
      ['Throughput', '2,500+ tx/sec'],
      ['Risk rules', '3 × 60s windows'],
      ['Partitions', '12 Avro / Kafka'],
      ['Tests', '28 passing'],
    ],
    repo: 'https://github.com/mahinigam/disvent',
  },
  {
    id: '4xl',
    index: '06',
    name: '4XL',
    claim: 'Upscales images 4× on-device, with a server fallback when the device cannot.',
    type: 'Hybrid image upscaling',
    figureCaption: 'Hybrid upscale',
    utility:
      'Performs 4× neural image upscaling through a privacy-first hybrid inference path: WebGPU or WASM via ONNX Runtime Web in the browser (with Cache API model persistence), falling back seamlessly to a Gradio/Real-ESRGAN server with hourly temp-file purging. Supports 3 Real-ESRGAN models and PNG/JPEG/WebP export.',
    domain: 'systems',
    status: 'live',
    featured: false,
    stack: ['React 18.3', 'Vite 5.4', 'ONNX Runtime Web 1.21', 'WebGPU', 'WASM', 'Gradio 5.9', 'Real-ESRGAN', 'PyTorch 2.0', 'nginx'],
    metrics: [
      ['Scale', '4× fixed'],
      ['Models', '3 Real-ESRGAN'],
      ['Tile', '192px + 16px overlap'],
      ['Input max', '1024×1024px'],
    ],
    repo: 'https://github.com/mahinigam/4xl',
    demo: 'https://huggingface.co/spaces/mahinigam/4xl',
  },
  {
    id: 'ai-risk-manager',
    index: '07',
    name: 'AI Risk Manager',
    shortName: 'Risk Manager',
    claim: 'Finds fraud rings by graph, then prices the decision by ROI.',
    type: 'Fraud defense system',
    figureCaption: 'Abuse ring',
    utility:
      'Built for the Razorpay AI Buildathon (Track 2). Combines merchant-level risk aggregation, a three-stage imbalance pipeline (SMOTE, class weights, ROI threshold optimization), NetworkX abuse-ring graph analysis, and Gemini-backed threat intelligence reporting on a chronological 6.36M-transaction split.',
    domain: 'ml',
    status: 'repo',
    featured: false,
    stack: ['Python', 'LightGBM', 'XGBoost', 'CatBoost', 'NetworkX', 'Optuna', 'SHAP', 'MLflow', 'Streamlit', 'Gemini 3.6 Flash'],
    metrics: [
      ['Dataset', '6.36M PaySim tx'],
      ['PR-AUC', '85.81% (LGBM)'],
      ['Recall', '96.06% @ t=0.374'],
      ['Est. ROI', '93.9% (₹21.48M)'],
    ],
    repo: 'https://github.com/mahinigam/ai-risk-manager',
  },
  {
    id: 'vocab',
    index: '08',
    name: 'Vocab',
    claim: 'Builds a personal word galaxy you can walk through.',
    type: 'iOS word galaxy',
    figureCaption: 'Word galaxy',
    utility:
      'A native iOS vocabulary journal that renders personal words, definitions, and synonyms as an interactive constellation galaxy backed by SwiftData. Includes spaced repetition, pronunciation, haptic feedback, study time tracking, a bundled word seed library, and deck/library study views.',
    domain: 'interface',
    status: 'repo',
    featured: false,
    stack: ['Swift 5.9', 'SwiftData', 'iOS 17', 'Xcode 15'],
    metrics: [
      ['Platform', 'iOS 17+'],
      ['Storage', 'SwiftData'],
      ['Learning', 'Spaced repetition'],
      ['UX', 'Galaxy + haptics + audio'],
    ],
    repo: 'https://github.com/mahinigam/vocab',
  },
  {
    id: 'aegismind',
    index: '09',
    name: 'AegisMind',
    claim: 'Grounds document answers back to the exact page and box.',
    type: 'Serverless document intelligence',
    figureCaption: 'Grounded page',
    utility:
      'Audits financial and legal documents with multimodal Gemini inference across text, charts, and tables, returning strict Pydantic schemas and page-level bounding boxes. Runs event-driven on GCP with a Streamlit review dashboard for anomaly checks and inference economics.',
    domain: 'ml',
    status: 'repo',
    featured: false,
    stack: ['Python', 'FastAPI', 'Pydantic', 'Gemini 2.5 Flash', 'Streamlit', 'PyMuPDF', 'Cloud Run', 'GCS', 'Eventarc', 'Pub/Sub', 'BigQuery', 'Firestore'],
    metrics: [
      ['Runtime', 'Serverless'],
      ['Grounding', 'Page bounding boxes'],
      ['Queueing', 'Pub/Sub DLQ'],
      ['Review', 'Human in the loop'],
    ],
    repo: 'https://github.com/mahinigam/aegismind',
  },
  {
    id: 'task-scheduler',
    index: '10',
    name: 'Distributed Task Scheduler',
    shortName: 'Scheduler',
    claim: 'Keeps asynchronous work alive through retries, claims, and dead letters.',
    type: 'Backend reliability system',
    figureCaption: 'Retry ladder',
    utility:
      'Implements priority task submission, async workers, retry backoff, dead letter queues, idempotent Lua claims, and worker heartbeat reclamation. It is designed as a production-grade queueing system rather than a toy scheduler.',
    domain: 'data',
    status: 'repo',
    featured: false,
    stack: ['Python 3.11', 'FastAPI', 'SQLAlchemy', 'asyncpg', 'Redis 7', 'PostgreSQL', 'Lua', 'Docker', 'GitHub Actions'],
    metrics: [
      ['Rate limit', '50 tasks/min/IP'],
      ['Retries', '2s → 4s → 8s'],
      ['Queue', 'Redis ZSET priority'],
      ['Failure sink', 'PostgreSQL DLQ'],
    ],
    repo: 'https://github.com/mahinigam/task-scheduler',
  },
  {
    id: 'atlas-intelligence',
    index: '11',
    name: 'Atlas.Intelligence',
    shortName: 'Atlas.Intel',
    claim: 'Clusters geopolitical signal onto a map-first command surface.',
    type: 'Geopolitical command surface',
    figureCaption: 'Signal map',
    utility:
      'Fetches geopolitical news from multiple providers, then deduplicates, ranks, clusters, and summarizes country intelligence through a map-first interface. It exposes provider health and pipeline state instead of hiding uncertainty behind a polished headline feed.',
    domain: 'interface',
    status: 'live',
    featured: false,
    stack: ['Next.js 16', 'React 19', 'TypeScript', 'Tailwind CSS v4', 'MapLibre GL', 'FastAPI', 'Pydantic v2', 'Redis', 'Gemini 2.5 Flash-Lite'],
    metrics: [
      ['Providers', '6 parallel sources'],
      ['Core file', '1,695-line ranking pipeline'],
      ['Window', '3-day default'],
      ['Tests', '7 backend tests'],
    ],
    repo: 'https://github.com/mahinigam/atlas-intelligence',
    demo: 'https://atlas-intelligence-two.vercel.app',
  },
]

export const featuredProjects = projectsData.filter((project) => project.featured)

export const domainCounts = domains.map((domain) => ({
  ...domain,
  count: projectsData.filter((project) => project.domain === domain.id).length,
}))

export const liveCount = projectsData.filter((project) => project.status === 'live').length
