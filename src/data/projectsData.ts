import type { Project, SkillDomain } from '../types/portfolio'

export const projectsData: Project[] = [
  {
    id: 'codebase-cartographer',
    index: '01',
    name: 'Codebase Cartographer',
    type: 'STRUCTURAL FORENSICS ENGINE',
    utility:
      'Transforms repositories into a navigable Neo4j knowledge graph of files, dependencies, and Git history. Features a hybrid structural + semantic risk model and a two-tier AI architecture—using TypeSafe Jev for deterministic classification and Gemini/Ollama for generative architectural reasoning.',
    stack: ['Next.js 16', 'React 19', 'TypeScript', 'Python', 'FastAPI', 'Rust', 'Tree-sitter', 'Neo4j', 'TypeSafe Jev', 'Gemini'],
    metrics: [
      ['Graph', 'files + symbols + imports'],
      ['History', 'up to 500 commits'],
      ['Search', 'Neo4j vector index'],
      ['Jev Bonds', '10 structured decisions'],
    ],
    repo: 'https://github.com/mahinigam/codebase-cartographer',
  },
  {
    id: 'chemiverse',
    index: '02',
    name: 'Chemiverse',
    type: 'CHEMICAL INTELLIGENCE ENGINE',
    utility:
      'A periodic system and universal chemical reaction instrument powered by a first-principles computational engine. Computes multi-element feasibility, Pauling ionic character, VSEPR geometries, and 0 K–6000 K thermal states alongside interactive Three.js 3D quantum orbitals and crystal topologies.',
    stack: ['JavaScript', 'Three.js', 'WebGL', 'HTML5', 'CSS3'],
    metrics: [
      ['Elements', '118 live states'],
      ['Thermal', '0 K – 6000 K'],
      ['3D Engine', 'Three.js r128'],
      ['Solver', 'VSEPR + Pauling'],
    ],
    repo: 'https://github.com/mahinigam/chemiverse',
  },
  {
    id: 'gitpolis',
    index: '03',
    name: 'GitPolis',
    type: 'PROCEDURAL 3D GITHUB CITY',
    utility:
      'Turns any public GitHub profile into a deterministic, procedural 3D metropolis where repositories become municipal districts and commit histories extrude skyscrapers. Pairs a Three.js WebGL renderer with a Gemini 3.5 Flash AI Mayor engine and zero-cost Vercel serverless functions.',
    stack: ['React 19', 'TypeScript', 'Three.js', 'Tailwind CSS v4', 'Vite', 'Gemini 3.5 Flash', 'Vercel'],
    metrics: [
      ['Rendering', 'Three.js WebGL'],
      ['AI Engine', 'Gemini 3.5 Flash'],
      ['Layout', 'Deterministic seed'],
      ['Deploy', 'Vercel serverless'],
    ],
    repo: 'https://github.com/mahinigam/gitpolis',
    demo: 'https://gitpolis-tau.vercel.app',
  },
  {
    id: 'archatlas',
    index: '04',
    name: 'ArchAtlas',
    type: 'SYSTEM DESIGN WORKBENCH',
    utility:
      'An interactive FAANG system design knowledge map, live topology simulator, and distributed consensus workbench. Models queuing theory, Little’s Law latency amplification, Raft split-brain elections, LSM-Tree vs. B+Tree storage, and staff-level architecture linting.',
    stack: ['React 19', 'TypeScript', 'Vite', 'Tailwind CSS v4', 'SVG', 'Canvas'],
    metrics: [
      ['Curriculum', '25 modules'],
      ['Physics', "Little's Law + QPS"],
      ['Consensus', '5-node Raft + 2PC'],
      ['Linter', 'SPOF & saturation'],
    ],
    repo: 'https://github.com/mahinigam/archatlas',
  },
  {
    id: 'breakpoint',
    index: '05',
    name: 'Breakpoint',
    type: 'CREDIT-RISK DECISION SYSTEM',
    utility:
      'A calibrated credit-risk decision system training a 200-feature LightGBM model on 458,913 American Express customers. Calibrates out-of-fold probabilities and optimizes a constrained Grow / Hold / Restrict policy that beats binary minimax across every economic scenario.',
    stack: ['Python', 'LightGBM', 'Scikit-learn', 'SHAP', 'DuckDB', 'PyArrow', 'Tableau'],
    metrics: [
      ['Calibrated AUC', '0.9584'],
      ['Policy', 'Grow / Hold / Restrict'],
      ['Profit uplift', '+5.1% to +9.7%'],
      ['Worst regret', '1.83%'],
    ],
    repo: 'https://github.com/mahinigam/breakpoint',
    demo: 'https://mahinigam.github.io/breakpoint/',
  },
  {
    id: 'disvent',
    index: '06',
    name: 'Disvent',
    type: 'EVENT-STREAMING ENGINE',
    utility:
      'A real-time event-streaming and analytical engine designed for financial risk operations and fraud detection. Implements Avro-partitioned ingestion, stateful stream processing over sliding windows, low-latency OLAP serving, and a dual-route API.',
    stack: ['Redpanda', 'ClickHouse', 'PySpark', 'FastAPI', 'DuckDB', 'Prometheus', 'Grafana', 'Streamlit'],
    metrics: [
      ['Throughput', '2,500+ tx/sec'],
      ['Risk Engine', '60s event-time'],
      ['Analytics', 'Sub-second OLAP'],
      ['Tests', '28 passing'],
    ],
    repo: 'https://github.com/mahinigam/disvent',
  },
  {
    id: '4xl',
    index: '07',
    name: '4XL',
    type: 'HYBRID IMAGE UPSCALING',
    utility:
      'Performs 4x neural image upscaling through a privacy-first hybrid inference path: WebGPU/WASM in the browser when possible, server fallback when needed. Local mode keeps images on-device after the model cache is populated.',
    stack: ['React', 'Vite', 'ONNX Runtime Web', 'WebGPU', 'WASM', 'Gradio', 'Real-ESRGAN', 'nginx'],
    metrics: [
      ['Scale', '4x fixed'],
      ['Input max', '1024x1024px'],
      ['Tile', '192px + 16px overlap'],
      ['Timeout', '60 seconds'],
    ],
    repo: 'https://github.com/mahinigam/4xl',
    demo: 'https://huggingface.co/spaces/mahinigam/4xl',
  },
  {
    id: 'ai-risk-manager',
    index: '08',
    name: 'AI Risk Manager',
    type: 'FRAUD DEFENSE SYSTEM',
    utility:
      'A production-grade fraud defense system combining merchant-level risk aggregation, NetworkX-powered abuse-ring graph analysis, ROI-optimized decision thresholding, and Gemini-backed threat intelligence reporting.',
    stack: ['Python', 'NetworkX', 'Streamlit', 'LightGBM', 'XGBoost', 'Gemini 3.6 Flash', 'Optuna', 'SHAP'],
    metrics: [
      ['Datasets', '6.3M rows'],
      ['Detection', 'Abuse-Ring Graph'],
      ['Inference', '<100ms target'],
      ['ROI', '93.9% net savings'],
    ],
    repo: 'https://github.com/mahinigam/ai-risk-manager',
  },
  {
    id: 'vocab',
    index: '09',
    name: 'Vocab',
    type: 'IOS WORD GALAXY',
    utility:
      'A cinematic vocabulary journal for building a personal word graph with definitions, synonyms, and persistent local storage. The project focuses on interaction polish, tailored onboarding, and a constellation-style learning surface.',
    stack: ['Swift', 'SwiftData', 'iOS 17', 'Xcode 15'],
    metrics: [
      ['Platform', 'iOS 17+'],
      ['Storage', 'SwiftData'],
      ['Language', 'Swift 5.9'],
      ['Interface', 'graph-like UI'],
    ],
    repo: 'https://github.com/mahinigam/vocab',
  },
  {
    id: 'aegismind',
    index: '10',
    name: 'AegisMind',
    type: 'SERVERLESS DOCUMENT INTELLIGENCE',
    utility:
      'Audits financial and legal documents with multimodal Gemini inference, deterministic Pydantic outputs, and visual grounding back to exact pages. The system is event-driven on GCP so it can process asynchronously with zero runtime idle cost.',
    stack: ['Python', 'FastAPI', 'Pydantic', 'Firestore', 'Gemini 2.5 Flash', 'Cloud Run', 'GCS', 'Eventarc'],
    metrics: [
      ['Runtime', 'serverless'],
      ['Grounding', 'page bounding boxes'],
      ['Queueing', 'Pub/Sub DLQ'],
      ['Review', 'human-in-loop'],
    ],
    repo: 'https://github.com/mahinigam/aegismind',
  },
  {
    id: 'task-scheduler',
    index: '11',
    name: 'Distributed Task Scheduler',
    type: 'BACKEND RELIABILITY SYSTEM',
    utility:
      'Implements priority task submission, async workers, retry backoff, dead letter queues, idempotent Lua claims, and worker heartbeat reclamation. It is designed as a production-grade queueing system rather than a toy scheduler.',
    stack: ['FastAPI', 'Redis', 'PostgreSQL', 'Docker', 'Lua', 'JSON logs'],
    metrics: [
      ['Rate limit', '50 tasks/min/IP'],
      ['Retries', '2s -> 4s -> 8s'],
      ['Queue', 'Redis ZSET priority'],
      ['Failure sink', 'PostgreSQL DLQ'],
    ],
    repo: 'https://github.com/mahinigam/task-scheduler',
  },
  {
    id: 'atlas-intelligence',
    index: '12',
    name: 'Atlas.Intelligence',
    type: 'GEOPOLITICAL COMMAND SURFACE',
    utility:
      'Fetches geopolitical news from multiple providers, then deduplicates, ranks, clusters, and summarizes country intelligence through a map-first interface. It exposes provider health and pipeline state instead of hiding uncertainty behind a polished headline feed.',
    stack: ['Next.js 16', 'React 19', 'TypeScript', 'FastAPI', 'Redis', 'MapTiler SDK', 'Gemini 2.5 Flash-Lite'],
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

export const skillMatrix: SkillDomain[] = [
  {
    number: '01',
    domain: 'INTELLIGENCE & ML',
    items: ['LightGBM', 'XGBoost', 'Scikit-learn', 'SHAP', 'Optuna', 'Gemini AI', 'TypeSafe Jev'],
  },
  {
    number: '02',
    domain: 'DATA & DISTRIBUTED',
    items: ['Python', 'FastAPI', 'Redpanda', 'ClickHouse', 'PySpark', 'DuckDB', 'Neo4j', 'Redis', 'PostgreSQL', 'Firestore'],
  },
  {
    number: '03',
    domain: 'INTERFACES & 3D',
    items: ['React 19', 'Next.js 16', 'TypeScript', 'Three.js', 'WebGL', 'WebGPU', 'ONNX Web', 'Tailwind CSS'],
  },
  {
    number: '04',
    domain: 'SYSTEMS & RUNTIME',
    items: ['Rust', 'Tree-sitter', 'Swift', 'Lua', 'Docker', 'Cloud Run'],
  },
]
