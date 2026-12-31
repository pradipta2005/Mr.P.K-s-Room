// Structured résumé data for PK XP (the on-screen CV and the About Me window).
// Kept in step with Pradipta_Khan_Resume_final.pdf (in site/data/ and site/room/).
// Deliberately excluded: phone numbers and voice/speech APIs.
// Contact links (website, github, linkedin, contactEmail) are also mirrored in site/data/site.json.

export const resume = {
  name: 'Pradipta Khan',
  nickname: 'PK',
  tagline: 'Data · AI · Engineering',
  motto: 'Be Happy & Kind',
  location: 'Howrah, West Bengal, India',

  summary:
    'B.Tech Computer Science Engineering (Data Science) student at NSHM Knowledge Campus, Durgapur (2022 – Jul 2026, CGPA: 7.91). ' +
    'Data Science & Analytics Intern at ZIDIO Development (Aug – Nov 2024) and Data Science Trainee at Codes on Bytes. ' +
    'Builds multi-tenant lakehouse platforms, multilingual AI systems, SQL warehouses, AutoML tools and serverless cloud pipelines.',

  // the numbers a reader should leave with (a strip under the summary)
  stats: [
    { n: '7.91', l: 'B.Tech CGPA (Data Science)' },
    { n: '13', l: 'shipped Data, AI & Web builds' },
    { n: '89.7%', l: 'Samadhan Setu Top-1 accuracy' },
    { n: '2.85s', l: 'DataFjord streaming AI query' },
  ],

  experience: [
    {
      title: 'Data Science & Analytics Intern',
      org: 'ZIDIO Development',
      location: 'India',
      dates: 'Aug 2024 - Nov 2024',
      bullets: [
        'Worked on data science and analytics workflows including data preparation, exploratory analysis and insight reporting.',
        'Applied structured analytics practices to transform raw datasets into actionable business outputs.',
      ],
    },
    {
      title: 'Data Science Trainee',
      org: 'Codes on Bytes',
      location: 'India',
      dates: 'Trainee',
      bullets: [
        'Completed hands-on data science training covering analytical workflows, data modeling and practical problem solving.',
      ],
    },
  ],

  ventures: [],

  projects: [
    {
      title: 'DataFjord (Quarry / vektor-studio)',
      org: 'Lakehouse & AI · Live on Vercel',
      location: 'github.com/pradipta2005/vektor-studio',
      dates: '2026',
      bullets: ['Multi-tenant Medallion Lakehouse & AI Analytics Workbench with 2.85s uncached (0.68s cached) SSE AI pipeline, AST-guarded SQL+Python Compute Canvas, Live Pulse BI, AutoML and DAG Flow Engine.'],
    },
    {
      title: 'Samadhan Setu',
      org: 'Solo · BharatGen Embeddathon (IIT Bombay)',
      location: 'github.com/pradipta2005/samadhan-setu',
      dates: '2026',
      bullets: ['Zero-LLM multilingual civic grievance portal & triage dashboard: 89.71% Top-1, 89.05% Macro-F1, 95.59% cross-lingual Recall@3, and 19,300 offline PIN codes across 15+ Indian scripts using param2-embedding.'],
    },
    {
      title: 'SQL DataWarehouse Project',
      org: 'Data Engineering',
      location: 'github.com/pradipta2005/SQL-DataWarehouse-Project',
      dates: '2026',
      bullets: ['SQL Server Medallion Architecture (Bronze, Silver, Gold) and Star Schema integrating CRM & ERP CSVs (250K+ rows) with 13+ SQL scripts.'],
    },
    {
      title: 'Madhyamik AI',
      org: 'EdTech & AI · Live on Render',
      location: 'github.com/pradipta2005/madhyamik-AI-mitra',
      dates: '2026',
      bullets: ['Autonomous bilingual study companion with 10-year WBBSE PYQ bank (2016–2026), Interactive Blackboard Teacher, ~1.5–2.5s SSE streaming, and 33 automated tests.'],
    },
    {
      title: 'PhonePe BI (Payment Failure Diagnostics)',
      org: 'Fintech Analytics',
      location: 'github.com/pradipta2005/payment-failure-diagnostics',
      dates: '2026',
      bullets: ['SQL payment failure diagnostics and Power BI KPI reporting across Recharge, Insurance, Loans, and Money Transfers (4 services, 6 SQL scripts).'],
    },
    {
      title: 'Plotiva 2.0',
      org: 'No-Code AutoML · Live on Streamlit',
      location: 'github.com/pradipta2005/PLOTIVA-2.O',
      dates: '2026',
      bullets: ['No-code Data Science & AutoML workbench for dataset profiling, preprocessing, visualization, and supervised ML training.'],
    },
    {
      title: 'AWS Serverless ETL Pipeline',
      org: 'Cloud Data Engineering',
      location: 'github.com/pradipta2005/AWS-ETL-Pipeline',
      dates: '2026',
      bullets: ['Event-driven serverless ETL pipeline orchestrated with Amazon S3, AWS Lambda, AWS Glue and Amazon Athena.'],
    },
    {
      title: 'Lego Explorer · Order Analysis · Behavior EDA',
      org: 'Analytics & BI',
      location: 'github.com/pradipta2005',
      dates: '2026',
      bullets: ['MySQL + Power BI historical LEGO analysis, SQL menu/basket analytics with CTEs & window functions, and Python/Pandas/Seaborn customer cohort EDA.'],
    },
    {
      title: 'Career AI · CarValue Pro · Client Portfolio',
      org: 'ML & Web',
      location: 'github.com/pradipta2005',
      dates: '2025 - 2026',
      bullets: ['Gemini-powered career suite on Render, Flask vehicle valuation regression API (10K+ records), and responsive editorial photography portfolio on Vercel.'],
    },
  ],

  earlier: [],

  education: [
    {
      title: 'B.Tech in Computer Science Engineering (Data Science)',
      org: 'NSHM Knowledge Campus, Durgapur',
      location: 'Durgapur, West Bengal, India',
      dates: '2022 - Jul 2026',
      note: 'CGPA: 7.91',
    },
  ],

  skills: [
    { label: 'Data & Lakehouse', items: ['SQL Server / T-SQL', 'MySQL', 'DuckDB', 'Medallion Architecture', 'Star Schema', 'Power BI & DAX'] },
    { label: 'Cloud & ETL', items: ['Amazon S3', 'AWS Lambda', 'AWS Glue', 'Amazon Athena', 'Serverless ETL'] },
    { label: 'AI & ML', items: ['Python', 'Pandas', 'Scikit-learn', 'Gemini Flash', 'param2-embedding', 'Multilingual NLP', 'AutoML'] },
    { label: 'Backend & Web', items: ['FastAPI', 'Flask', 'Express', 'Streamlit', 'Supabase PostgreSQL RLS', 'Next.js 14', 'React', 'TypeScript'] },
  ],
  tools: ['FastAPI', 'DuckDB', 'Supabase PostgreSQL', 'Next.js 14', 'SQL Server', 'Power BI', 'AWS S3 / Lambda / Glue / Athena', 'Gemini Flash'],
  languages: ['English', 'Bengali', 'Hindi'],
  interests: ['Be Happy & Kind'],

  // Short highlight cards (About Me window)
  highlights: [
    { key: 'lakehouse', title: 'DataFjord (vektor-studio)', text: 'Multi-tenant Medallion Lakehouse & AI Analytics Workbench with 2.85s streaming AI queries (DuckDB, FastAPI, Supabase RLS, Next.js).' },
    { key: 'ai', title: 'Samadhan Setu', text: 'BharatGen Embeddathon (IIT Bombay) zero-LLM multilingual civic grievance portal: 89.71% Top-1 across 15+ Indian scripts.' },
    { key: 'cloud', title: 'SQL DWH & AWS ETL', text: '250K+ row CRM/ERP Medallion Star Schema warehouse and serverless S3 -> Lambda -> Glue -> Athena ingestion pipeline.' },
    { key: 'automl', title: 'Plotiva 2.0 & BI Suite', text: 'No-code Streamlit AutoML workbench, PhonePe BI diagnostics, Lego Explorer, Order Analysis and Behavior EDA.' },
  ],

  // Chips for the About Me window
  chips: ['FastAPI', 'DuckDB', 'Supabase', 'PostgreSQL RLS', 'Next.js 14', 'Gemini Flash', 'param2-embedding', 'Medallion Lakehouse', 'Star Schema', 'SQL Server', 'Power BI', 'AutoML', 'AWS S3', 'AWS Lambda', 'AWS Glue', 'Amazon Athena', 'Be Happy & Kind'],
};

export default resume;
