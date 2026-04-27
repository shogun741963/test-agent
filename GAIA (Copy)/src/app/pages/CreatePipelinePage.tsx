import React, { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useApp } from '../store/AppContext';
import {
  ArrowLeft, ArrowRight, Check, Sparkles,
  GitBranch, Zap, Info, Copy, AlertCircle, Bot, User, Code2,
  BookOpen, X, CheckCircle2, UploadCloud, FileCode2, ChevronDown,
  Database, Wind, FolderOpen, RadioTower, Pencil,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────
interface ChatMessage {
  role: 'agent' | 'user';
  content: string;
  timestamp: Date;
}

interface UploadedFile {
  id: string;
  file: File;
  selected: boolean;
}

// ─── XML Guide ────────────────────────────────────────────────────────────────
const XML_GUIDE = `# Informatica XML Format Guide

## Supported Exports
- PowerCenter Workflow (.xml)
- Mapping Designer export (.xml)
- Repository Object export (.xml)

## Export Steps (PowerCenter)
1. Open Repository Manager
2. Right-click folder → Export Objects
3. Select Workflows / Mappings
4. Save as XML format

## XML Structure
<?xml version="1.0"?>
<POWERMART ...>
  <REPOSITORY ...>
    <FOLDER ...>
      <MAPPING NAME="m_SRC_TGT">
        <TRANSFORMATION ...>
        <CONNECTOR ...>
      </MAPPING>
      <WORKFLOW NAME="wf_Daily">
        <SESSION ...>
      </WORKFLOW>
    </FOLDER>
  </REPOSITORY>
</POWERMART>

## Tips
- Export both Mapping and Workflow objects
- Ensure file encoding is UTF-8
- Max file size: 50 MB`;

// ─── Code Generator ───────────────────────────────────────────────────────────
function generateSparkCode(params: {
  pipelineName: string;
  xmlFileName: string;
  targetDetail: string;
  transformDesc: string;
}): string {
  const { pipelineName, xmlFileName, targetDetail, transformDesc } = params;
  const appName = pipelineName.replace(/[^a-zA-Z0-9]/g, '') || 'DataPipeline';
  const transforms = transformDesc
    ? `# Based on requirements: "${transformDesc}"\ndf_transformed = df_source \\\n    .filter(F.col("STATUS") == "ACTIVE") \\\n    .withColumn("load_date", F.current_date()) \\\n    .withColumn("load_ts", F.current_timestamp()) \\\n    .dropDuplicates(["id"])`
    : `# Transformations from Informatica XML mapping\ndf_transformed = df_source \\\n    .filter(F.col("STATUS").isNotNull()) \\\n    .withColumn("load_date", F.current_date()) \\\n    .withColumn("load_ts", F.current_timestamp()) \\\n    .dropDuplicates()`;
  return `from pyspark.sql import SparkSession
from pyspark.sql import functions as F
from pyspark.sql.types import *

# PIPELINE: ${pipelineName}
# Source: Informatica XML → ${xmlFileName}
# Target: Spark Parquet via Airflow
spark = SparkSession.builder \\
    .appName("${appName}") \\
    .config("spark.jars", "ojdbc8.jar") \\
    .getOrCreate()

oracle_url = "jdbc:oracle:thin:@//oracle-source.internal:1521/ORCL"
oracle_props = {
    "user": "etl_user",
    "password": "\${ORACLE_PASSWORD}",
    "driver": "oracle.jdbc.OracleDriver",
    "fetchsize": "10000",
    "numPartitions": "8"
}
df_source = spark.read.jdbc(url=oracle_url, table="SOURCE_SCHEMA.SOURCE_TABLE", properties=oracle_props)
print(f"Source count: {df_source.count()}")

${transforms}

output_path = "${targetDetail || '/data/parquet/output/'}"
df_transformed.write.format("parquet").mode("overwrite").partitionBy("load_date").save(output_path)
print(f"Done! Output: {output_path}")
spark.stop()`;
}

// ─── Agent helpers ────────────────────────────────────────────────────────────
function getAgentGreeting(xmlFileName?: string): string {
  return `Hello! I'm your Pipeline Agent — I'll help you convert Informatica → Spark 🚀

📌 **Your Configuration:**
- **Source:** Informatica XML${xmlFileName ? ` (\`${xmlFileName}\`)` : ''}
- **Target:** Spark Parquet via Airflow

${xmlFileName
    ? `✅ XML file received. Analyzing workflow definition...

To generate a complete Spark code, please provide:

1. **Source table** the mapping points to (e.g. \`CRM.CUSTOMERS\`)
2. **Filter condition** required (e.g. \`STATUS = 'ACTIVE'\`)
3. **Columns** to select (or SELECT *)

Please reply with the details above 👇`
    : `⚠️ No XML source selected. Please go back to Step 2 to select or upload an XML file.`
  }`;
}

function getAgentResponse(stage: number): string {
  if (stage === 1) {
    return `Thank you! ✅

Now please describe your **transformation requirements**:

- Which columns do you need to select / rename?
- Any aggregation or join with another table?
- Special business logic? (e.g. age bucket, data cleansing)
- Partition column? (recommended: a date column)

The more detail you provide, the more accurate the generated code will be 🎯`;
  }
  if (stage === 2) {
    return `Great! Converting Informatica XML → PySpark... ⚙️

**What will be implemented:**
✅ Informatica Source Qualifier → JDBC Reader
✅ Expression Transformation → withColumn / F.expr()
✅ Filter Transformation → .filter()
✅ Write Parquet via Airflow DAG

Click **"Generate Pipeline Code"** to see the code! 🚀`;
  }
  return `Got it! Need any adjustments? Or click **"Generate Pipeline Code"** to proceed.`;
}

// ─── Step Indicator ───────────────────────────────────────────────────────────
function StepIndicator({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="flex items-center">
      {steps.map((label, i) => (
        <React.Fragment key={i}>
          <div className="flex items-center gap-1.5">
            <div
              className={`w-5 h-5 rounded-full flex items-center justify-center transition-all flex-shrink-0
                ${i < current
                  ? 'bg-primary text-primary-foreground'
                  : i === current
                  ? 'bg-primary text-primary-foreground ring-2 ring-primary/30 ring-offset-1 ring-offset-background'
                  : 'bg-muted border border-border text-muted-foreground'
                }`}
              style={{ fontSize: 9, fontWeight: 700 }}
            >
              {i < current ? <Check size={9} /> : i + 1}
            </div>
            <span
              className={`text-xs hidden sm:block whitespace-nowrap
                ${i === current ? 'text-foreground' : i < current ? 'text-muted-foreground' : 'text-muted-foreground/50'}`}
              style={{ fontWeight: i === current ? 500 : 400 }}
            >
              {label}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div className={`h-px flex-1 mx-2 transition-all ${i < current ? 'bg-primary' : 'bg-border'}`} style={{ minWidth: 16 }} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

// ─── Tree Branch ──────────────────────────────────────────────────────────────
function TreeBranch({
  label, icon, iconClass = 'text-muted-foreground',
  depth = 0, defaultOpen = true, children, badge,
}: {
  label: string; icon: React.ReactNode; iconClass?: string;
  depth?: number; defaultOpen?: boolean; children?: React.ReactNode; badge?: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <button type="button" onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 w-full text-left px-2 py-1.5 rounded-lg hover:bg-muted/60 transition-colors"
        style={{ paddingLeft: depth * 16 + 8 }}>
        <span className={`transition-transform duration-150 text-muted-foreground flex-shrink-0 ${open ? '' : '-rotate-90'}`}>
          <ChevronDown size={12} />
        </span>
        <span className={`flex-shrink-0 ${iconClass}`}>{icon}</span>
        <span className="text-foreground text-sm flex-1" style={{ fontWeight: 500 }}>{label}</span>
        {badge}
      </button>
      {open && children && (
        <div className="relative">
          <div className="absolute top-0 bottom-2 border-l border-border" style={{ left: depth * 16 + 18 }} />
          {children}
        </div>
      )}
    </div>
  );
}

// ─── Tree Leaf ────────────────────────────────────────────────────────────────
function TreeLeaf({
  label, sublabel, icon, iconClass = 'text-muted-foreground',
  depth = 0, selected, onClick, badge, onRemove,
}: {
  label: string; sublabel?: string; icon: React.ReactNode; iconClass?: string;
  depth?: number; selected?: boolean; onClick?: () => void; badge?: React.ReactNode;
  onRemove?: (e: React.MouseEvent) => void;
}) {
  return (
    <button type="button" onClick={onClick}
      className={`flex items-center gap-2 w-full text-left px-2 py-2 rounded-lg transition-all group
        ${selected ? 'bg-primary/15 border border-primary/30' : 'hover:bg-muted/60 border border-transparent'}`}
      style={{ paddingLeft: depth * 16 + 28 }}>
      <div className={`w-3.5 h-3.5 rounded flex-shrink-0 flex items-center justify-center border transition-all
        ${selected ? 'border-primary bg-primary' : 'border-border group-hover:border-muted-foreground bg-transparent'}`}>
        {selected && <Check size={9} className="text-primary-foreground" strokeWidth={3} />}
      </div>
      <span className={`flex-shrink-0 ${iconClass}`}>{icon}</span>
      <div className="flex-1 min-w-0">
        <div className={`text-sm truncate ${selected ? 'text-primary' : 'text-foreground/80'}`} style={{ fontWeight: selected ? 500 : 400 }}>
          {label}
        </div>
        {sublabel && <div className="text-muted-foreground text-xs truncate mt-0.5 font-mono">{sublabel}</div>}
      </div>
      {badge}
      {onRemove && (
        <span role="button" onClick={onRemove}
          className="ml-1 text-muted-foreground/40 hover:text-destructive transition-colors p-0.5 flex-shrink-0 opacity-0 group-hover:opacity-100">
          <X size={11} />
        </span>
      )}
    </button>
  );
}

// ─── Upload Zone ──────────────────────────────────────────────────────────────
function UploadZone({ depth = 0, dragOver, xmlError, onFilesChange, onDragOver, onDragLeave, onDrop }: {
  depth?: number; dragOver: boolean; xmlError: string;
  onFilesChange: (files: File[]) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div style={{ paddingLeft: depth * 16 + 28 }} className="mt-1 space-y-1">
      <input ref={ref} type="file" accept=".xml" multiple className="hidden"
        onChange={e => { const files = Array.from(e.target.files ?? []); if (files.length) onFilesChange(files); e.target.value = ''; }} />
      <div onClick={() => ref.current?.click()} onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed cursor-pointer transition-all
          ${dragOver ? 'border-primary bg-primary/8 text-primary' : 'border-border hover:border-primary/50 hover:bg-muted/40 text-muted-foreground hover:text-foreground'}`}>
        <UploadCloud size={13} className="flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <span className="text-xs">Upload XML file(s)</span>
          <span className="text-xs opacity-50 ml-1">— click or drag & drop</span>
        </div>
      </div>
      {xmlError && (
        <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
          <AlertCircle size={11} /> {xmlError}
        </div>
      )}
    </div>
  );
}

// ─── Target Leaf ──────────────────────────────────────────────────────────────
function TargetLeaf({ depth = 0 }: { depth?: number }) {
  return (
    <div className="flex items-center gap-2 px-2 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/25"
      style={{ paddingLeft: depth * 16 + 28 }}>
      <div className="w-3.5 h-3.5 rounded-full border border-emerald-500 bg-emerald-500 flex-shrink-0 flex items-center justify-center">
        <div className="w-1.5 h-1.5 rounded-full bg-white" />
      </div>
      <Zap size={13} className="text-emerald-400 flex-shrink-0" />
      <div className="flex-1">
        <div className="text-emerald-400 text-sm" style={{ fontWeight: 500 }}>Spark Parquet</div>
        <div className="text-muted-foreground text-xs">Columnar Parquet via PySpark</div>
      </div>
      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-xs border border-emerald-500/20">Selected</span>
    </div>
  );
}

// ─── Editable Title ───────────────────────────────────────────────────────────
function EditableTitle({ value, onChange, onBlur }: {
  value: string;
  onChange: (v: string) => void;
  onBlur: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (editing) inputRef.current?.select(); }, [editing]);

  if (editing) {
    return (
      <input
        ref={inputRef}
        value={value}
        onChange={e => onChange(e.target.value)}
        onBlur={() => { setEditing(false); onBlur(); }}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') { setEditing(false); onBlur(); } }}
        className="bg-transparent text-foreground border-b-2 border-primary outline-none min-w-0 flex-1"
        style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, lineHeight: 1.4 }}
        placeholder="Pipeline Name"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      className="group flex items-center gap-2 text-left"
    >
      <span className="text-foreground" style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>
        {value || 'New Pipeline'}
      </span>
      <Pencil size={14} className="text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
    </button>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function CreatePipelinePage() {
  const { projectId, pipelineId: resumeId } = useParams<{ projectId: string; pipelineId?: string }>();
  const navigate = useNavigate();
  const { getProject, projects, createPipeline, updatePipeline } = useApp();
  const project = getProject(projectId!);

  // Draft pipeline ID (may come from resume route)
  const [draftId, setDraftId] = useState<string | null>(resumeId || null);
  const draftCreatedRef = useRef(false);

  // Wizard state
  const [step, setStep] = useState(0);
  const [flowType, setFlowType] = useState<'new' | 'existing'>('new');
  const [existingPipelineId, setExistingPipelineId] = useState('');
  const [pipelineName, setPipelineName] = useState(() => {
    if (resumeId && project) {
      return project.pipelines.find(p => p.id === resumeId)?.name || 'New Pipeline';
    }
    return 'New Pipeline';
  });
  const [pipelineDesc, setPipelineDesc] = useState(() => {
    if (resumeId && project) {
      return project.pipelines.find(p => p.id === resumeId)?.description || '';
    }
    return '';
  });
  const [targetDetail, setTargetDetail] = useState('/data/parquet/output/');

  // Source
  const [selectedSourceIds, setSelectedSourceIds] = useState<string[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [xmlError, setXmlError] = useState('');
  const [dragOver, setDragOver] = useState(false);

  // Agent chat
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatStage, setChatStage] = useState(0);
  const [codeGenerated, setCodeGenerated] = useState(false);
  const [generatedCode, setGeneratedCode] = useState('');
  const [generating, setGenerating] = useState(false);
  const [agentTyping, setAgentTyping] = useState(false);
  const [transformDesc, setTransformDesc] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  const steps = ['Flow Type', 'Configure', 'AI Agent', 'Review'];
  const allPipelines = projects.flatMap(p => p.pipelines.map(pl => ({ ...pl, projectName: p.name })));
  const projectXmlSources = project?.sources.filter(s => s.type === 'xml') ?? [];
  const selectedUploadedFiles = uploadedFiles.filter(u => u.selected);
  const totalSelected = selectedSourceIds.length + selectedUploadedFiles.length;
  const hasSourceSelected = totalSelected > 0;
  const activeXmlName =
    selectedUploadedFiles[0]?.file.name ??
    projectXmlSources.find(s => s.id === selectedSourceIds[0])?.filePath ??
    undefined;

  useEffect(() => { if (!project) navigate('/projects'); }, [project, navigate]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, agentTyping]);

  // Create draft pipeline on mount (only once, only for new creation)
  useEffect(() => {
    if (!resumeId && project && !draftCreatedRef.current) {
      draftCreatedRef.current = true;
      const draft = createPipeline(projectId!, {
        name: 'New Pipeline',
        description: '',
        sourceType: 'xml',
        targetType: 'spark-parquet',
        sourceName: '',
        targetPath: '/data/parquet/output/',
        code: '',
        tags: ['informatica', 'xml', 'airflow'],
        flowType: 'new',
      }, 'draft');
      if (draft) setDraftId(draft.id);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync name to context when title changes (on blur)
  const handleNameBlur = () => {
    const name = pipelineName.trim() || 'New Pipeline';
    setPipelineName(name);
    if (draftId) updatePipeline(projectId!, draftId, { name });
  };

  // Start agent chat when entering step 2
  useEffect(() => {
    if (step === 2 && messages.length === 0) {
      setMessages([{ role: 'agent', content: getAgentGreeting(activeXmlName), timestamp: new Date() }]);
      setChatStage(0);
    }
  }, [step]);

  // ─── XML handlers ───────────────────────────────────────────────────────────
  const handleFilesUpload = (files: File[]) => {
    setXmlError('');
    const errors: string[] = [];
    const valid: UploadedFile[] = [];
    for (const file of files) {
      if (!file.name.toLowerCase().endsWith('.xml')) { errors.push(`"${file.name}" is not a .xml file`); continue; }
      if (file.size > 50 * 1024 * 1024) { errors.push(`"${file.name}" exceeds 50 MB`); continue; }
      if (uploadedFiles.some(u => u.file.name === file.name && u.file.size === file.size)) { errors.push(`"${file.name}" already uploaded`); continue; }
      valid.push({ id: `${Date.now()}-${Math.random()}`, file, selected: true });
    }
    if (errors.length) setXmlError(errors.join(' · '));
    if (valid.length) setUploadedFiles(prev => [...prev, ...valid]);
  };

  const handleToggleUploaded = (id: string) => setUploadedFiles(prev => prev.map(u => u.id === id ? { ...u, selected: !u.selected } : u));
  const handleRemoveUploaded = (id: string, e: React.MouseEvent) => { e.stopPropagation(); setUploadedFiles(prev => prev.filter(u => u.id !== id)); };
  const handleToggleExisting = (id: string) => setSelectedSourceIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragOver(true); };
  const handleDragLeave = () => setDragOver(false);
  const handleDrop = (e: React.DragEvent) => { e.preventDefault(); setDragOver(false); const files = Array.from(e.dataTransfer.files); if (files.length) handleFilesUpload(files); };

  // ─── Agent ──────────────────────────────────────────────────────────────────
  const sendMessage = () => {
    if (!chatInput.trim()) return;
    const userMsg = chatInput.trim();
    setChatInput('');
    const newStage = chatStage + 1;
    if (chatStage === 1) setTransformDesc(userMsg);
    setMessages(prev => [...prev, { role: 'user', content: userMsg, timestamp: new Date() }]);
    setAgentTyping(true);
    setTimeout(() => {
      setMessages(prev => [...prev, { role: 'agent', content: getAgentResponse(newStage), timestamp: new Date() }]);
      setChatStage(newStage);
      setAgentTyping(false);
    }, 1200 + Math.random() * 800);
  };

  const generateCode = () => {
    setGenerating(true);
    setTimeout(() => {
      const code = generateSparkCode({
        pipelineName: pipelineName || 'My Pipeline',
        xmlFileName: activeXmlName || 'informatica_workflow.xml',
        targetDetail,
        transformDesc,
      });
      setGeneratedCode(code);
      setCodeGenerated(true);
      setGenerating(false);
      // Sync code to draft
      if (draftId) updatePipeline(projectId!, draftId, { code });
      setMessages(prev => [...prev, {
        role: 'agent',
        content: `Pipeline code generated successfully! ✨\n\nConverted \`${activeXmlName || 'workflow.xml'}\` → PySpark. Review the code on the right, then click **"Next → Review"**.`,
        timestamp: new Date(),
      }]);
    }, 2200);
  };

  // Reset chat to allow re-prompting
  const resetChat = () => {
    setMessages([{ role: 'agent', content: getAgentGreeting(activeXmlName), timestamp: new Date() }]);
    setChatStage(0);
    setCodeGenerated(false);
    setGeneratedCode('');
    setTransformDesc('');
    setChatInput('');
  };

  // ─── Final Confirm ──────────────────────────────────────────────────────────
  const handleConfirm = () => {
    if (!project || !draftId) return;
    const xmlFileName = activeXmlName || 'informatica_workflow.xml';
    const code = codeGenerated
      ? generatedCode
      : generateSparkCode({ pipelineName, xmlFileName, targetDetail, transformDesc });
    updatePipeline(projectId!, draftId, {
      name: pipelineName.trim() || 'New Pipeline',
      description: pipelineDesc,
      sourceType: 'xml',
      targetType: 'spark-parquet',
      sourceName: `Informatica XML: ${xmlFileName}`,
      targetPath: targetDetail || '/data/parquet/output/',
      code,
      tags: ['informatica', 'xml', 'airflow', 'parquet'],
      flowType,
      status: 'pending',
    });
    navigate(`/projects/${projectId}/pipelines/${draftId}`);
  };

  if (!project) return null;

  const canProceed = () => {
    if (step === 0) return flowType === 'new' || existingPipelineId !== '';
    if (step === 1) return hasSourceSelected;
    return true;
  };

  // ─── Step renders ────────────────────────────────────────────────────────────
  const renderStep = () => {
    switch (step) {

      // ── Step 0: Flow Type ────────────────────────────────────────────────────
      case 0:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-foreground mb-1">Select Flow Type</h2>
              <p className="text-muted-foreground text-sm">Choose the type of pipeline to create</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { value: 'new' as const, label: 'New Flow', icon: Zap, desc: 'Create a fresh pipeline from scratch with AI assistance', tag: 'Recommended' },
                { value: 'existing' as const, label: 'From Existing Flow', icon: GitBranch, desc: 'Clone and modify an existing pipeline', tag: null },
              ].map(opt => (
                <button key={opt.value} onClick={() => setFlowType(opt.value)}
                  className={`relative text-left p-5 rounded-xl border transition-all ${flowType === opt.value ? 'border-primary bg-primary/10' : 'border-border bg-muted/30 hover:border-primary/40'}`}>
                  {opt.tag && <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-primary/20 text-primary text-xs">{opt.tag}</span>}
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${flowType === opt.value ? 'bg-primary' : 'bg-muted'}`}>
                    <opt.icon size={20} className={flowType === opt.value ? 'text-primary-foreground' : 'text-muted-foreground'} />
                  </div>
                  <div className="text-foreground text-sm mb-1" style={{ fontWeight: 600 }}>{opt.label}</div>
                  <div className="text-muted-foreground text-xs">{opt.desc}</div>
                </button>
              ))}
            </div>

            <div>
              <h3 className="text-foreground text-sm mb-3" style={{ fontWeight: 500 }}>Pipeline Type</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  { label: 'Data Pipeline Flow', desc: 'ETL/ELT data transformation', on: true },
                  { label: 'Workflow Orchestration', desc: 'Multi-step workflow automation', on: false },
                  { label: 'Stream Processing', desc: 'Real-time data streaming', on: false },
                ].map(t => (
                  <div key={t.label} className={`p-4 rounded-xl border ${t.on ? 'border-primary bg-primary/10' : 'border-border bg-muted/20 opacity-40'}`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-foreground text-sm" style={{ fontWeight: 500 }}>{t.label}</span>
                      {t.on ? <CheckCircle2 size={15} className="text-primary" /> : <span className="text-xs text-muted-foreground">Soon</span>}
                    </div>
                    <div className="text-muted-foreground text-xs">{t.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            {flowType === 'existing' && (
              <div>
                <h3 className="text-foreground text-sm mb-3" style={{ fontWeight: 500 }}>Select Pipeline to Clone</h3>
                {allPipelines.length === 0 ? (
                  <div className="p-4 rounded-xl border border-border bg-muted text-muted-foreground text-sm text-center">No pipelines found. Create a new one first.</div>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {allPipelines.map(pl => (
                      <button key={pl.id} onClick={() => setExistingPipelineId(pl.id)}
                        className={`w-full text-left p-3 rounded-xl border transition-all ${existingPipelineId === pl.id ? 'border-primary bg-primary/10' : 'border-border bg-muted/30 hover:border-primary/40'}`}>
                        <div className="text-foreground text-sm" style={{ fontWeight: 500 }}>{pl.name}</div>
                        <div className="text-muted-foreground text-xs mt-0.5">{(pl as any).projectName} · {pl.sourceType} → {pl.targetType}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        );

      // ── Step 1: Configure ────────────────────────────────────────────────────
      case 1:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-foreground mb-1">Configure Pipeline</h2>
              <p className="text-muted-foreground text-sm">Set up your pipeline description and configure source/target</p>
            </div>

            <div>
              <label className="block text-xs text-muted-foreground mb-1.5">Description <span className="text-muted-foreground/50">(optional)</span></label>
              <input value={pipelineDesc} onChange={e => setPipelineDesc(e.target.value)}
                placeholder="Brief description of what this pipeline does..."
                className="w-full px-3 py-2 rounded-lg bg-input-background border border-border text-foreground placeholder-muted-foreground text-sm focus:outline-none focus:border-primary transition-colors" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* SOURCE TREE */}
              <div className="bg-card border border-border rounded-xl overflow-hidden flex flex-col">
                <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border flex-shrink-0">
                  <div className="w-7 h-7 rounded-lg bg-primary/20 flex items-center justify-center">
                    <FolderOpen size={14} className="text-primary" />
                  </div>
                  <div className="flex-1">
                    <div className="text-foreground text-sm" style={{ fontWeight: 600 }}>Source</div>
                    <div className="text-muted-foreground text-xs">Informatica XML mapping</div>
                  </div>
                  {hasSourceSelected && (
                    <span className="text-xs px-1.5 py-0.5 rounded bg-primary/20 text-primary border border-primary/20">{totalSelected} selected</span>
                  )}
                </div>

                <div className="p-3 space-y-0.5 flex-1">
                  <TreeBranch label="Informatica" icon={<RadioTower size={14} />} iconClass="text-primary" depth={0} defaultOpen>
                    <TreeBranch label="Oracle" icon={<Database size={13} />} iconClass="text-red-400" depth={1} defaultOpen
                      badge={(projectXmlSources.length + uploadedFiles.length) > 0
                        ? <span className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{projectXmlSources.length + uploadedFiles.length}</span>
                        : undefined
                      }>
                      {projectXmlSources.map(src => (
                        <TreeLeaf key={src.id} label={src.name} sublabel={src.filePath}
                          icon={<FileCode2 size={13} />} iconClass="text-primary" depth={2}
                          selected={selectedSourceIds.includes(src.id)}
                          onClick={() => handleToggleExisting(src.id)}
                          badge={<span className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground flex-shrink-0">Connected</span>} />
                      ))}
                      {uploadedFiles.map(uf => (
                        <TreeLeaf key={uf.id} label={uf.file.name}
                          sublabel={`${(uf.file.size / 1024).toFixed(1)} KB · uploaded`}
                          icon={<FileCode2 size={13} />} iconClass="text-emerald-400" depth={2}
                          selected={uf.selected} onClick={() => handleToggleUploaded(uf.id)}
                          onRemove={(e) => handleRemoveUploaded(uf.id, e)}
                          badge={<span className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 flex-shrink-0">New</span>} />
                      ))}
                      {projectXmlSources.length === 0 && uploadedFiles.length === 0 && (
                        <div className="flex items-center gap-2 text-muted-foreground/60 text-xs py-1.5" style={{ paddingLeft: 2 * 16 + 28 }}>
                          <FileCode2 size={11} /> No XML sources yet
                        </div>
                      )}
                      <UploadZone depth={2} dragOver={dragOver} xmlError={xmlError}
                        onFilesChange={handleFilesUpload} onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave} onDrop={handleDrop} />
                    </TreeBranch>
                  </TreeBranch>
                </div>

                {hasSourceSelected && (
                  <div className="px-3 pb-3 flex flex-wrap gap-1.5">
                    {selectedSourceIds.map(id => {
                      const src = projectXmlSources.find(s => s.id === id);
                      if (!src) return null;
                      return (
                        <div key={id} className="flex items-center gap-1 px-2 py-1 rounded-lg bg-primary/10 border border-primary/20">
                          <CheckCircle2 size={10} className="text-primary flex-shrink-0" />
                          <span className="text-primary text-xs truncate max-w-36">{src.name}</span>
                          <button type="button" onClick={() => handleToggleExisting(id)} className="text-muted-foreground hover:text-destructive transition-colors ml-0.5"><X size={10} /></button>
                        </div>
                      );
                    })}
                    {selectedUploadedFiles.map(uf => (
                      <div key={uf.id} className="flex items-center gap-1 px-2 py-1 rounded-lg bg-primary/10 border border-primary/20">
                        <CheckCircle2 size={10} className="text-primary flex-shrink-0" />
                        <span className="text-primary text-xs truncate max-w-36">{uf.file.name}</span>
                        <button type="button" onClick={() => handleToggleUploaded(uf.id)} className="text-muted-foreground hover:text-destructive transition-colors ml-0.5"><X size={10} /></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* TARGET TREE */}
              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                    <Wind size={14} className="text-emerald-400" />
                  </div>
                  <div className="flex-1">
                    <div className="text-foreground text-sm" style={{ fontWeight: 600 }}>Target</div>
                    <div className="text-muted-foreground text-xs">Airflow orchestration</div>
                  </div>
                  <span className="text-xs px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/20">Auto</span>
                </div>
                <div className="p-3 space-y-0.5">
                  <TreeBranch label="Airflow" icon={<Wind size={14} />} iconClass="text-sky-400" depth={0} defaultOpen>
                    <TreeBranch label="Spark" icon={<Zap size={13} />} iconClass="text-yellow-400" depth={1} defaultOpen>
                      <TargetLeaf depth={2} />
                    </TreeBranch>
                  </TreeBranch>
                </div>
                <div className="px-3 pb-3">
                  <label className="block text-xs text-muted-foreground mb-1.5 mt-1">Output Path</label>
                  <input value={targetDetail} onChange={e => setTargetDetail(e.target.value)}
                    placeholder="/data/parquet/output/"
                    className="w-full px-3 py-2 rounded-lg bg-input-background border border-border text-foreground placeholder-muted-foreground text-xs font-mono focus:outline-none focus:border-emerald-500 transition-colors" />
                </div>
              </div>
            </div>

            {!hasSourceSelected && (
              <div className="flex items-center gap-2 text-amber-400/80 text-xs">
                <AlertCircle size={12} />
                Please select an XML source or upload a new file in the Source panel to continue.
              </div>
            )}
          </div>
        );

      // ── Step 2: Agent Chat ───────────────────────────────────────────────────
      case 2:
        return (
          <div className="flex gap-4" style={{ minHeight: 500 }}>
            <div className="flex-1 flex flex-col bg-muted/30 border border-border rounded-xl overflow-hidden">
              <div className="flex items-center gap-3 px-4 py-3 border-b border-border flex-shrink-0">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-chart-2 flex items-center justify-center">
                  <Bot size={16} className="text-white" />
                </div>
                <div>
                  <div className="text-foreground text-sm" style={{ fontWeight: 500 }}>Pipeline Agent</div>
                  <div className="text-emerald-400 text-xs flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" /> Online
                  </div>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  {activeXmlName && (
                    <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-primary/10 border border-primary/20">
                      <FileCode2 size={11} className="text-primary" />
                      <span className="text-primary text-xs truncate max-w-32">{activeXmlName}</span>
                    </div>
                  )}
                  <button onClick={resetChat} title="Reset chat & re-prompt"
                    className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors border border-border">
                    <Sparkles size={11} /> Re-prompt
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-1
                      ${msg.role === 'agent' ? 'bg-gradient-to-br from-primary to-chart-2' : 'bg-muted border border-border'}`}>
                      {msg.role === 'agent' ? <Bot size={14} className="text-white" /> : <User size={14} className="text-muted-foreground" />}
                    </div>
                    <div className={`max-w-sm rounded-2xl px-4 py-3 text-sm
                      ${msg.role === 'agent' ? 'bg-card border border-border text-foreground rounded-tl-sm' : 'bg-primary text-primary-foreground rounded-tr-sm'}`}>
                      <pre className="whitespace-pre-wrap font-sans leading-relaxed" style={{ fontSize: '0.8rem' }}>{msg.content}</pre>
                    </div>
                  </div>
                ))}
                {agentTyping && (
                  <div className="flex gap-3">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-chart-2 flex items-center justify-center flex-shrink-0">
                      <Bot size={14} className="text-white" />
                    </div>
                    <div className="bg-card border border-border rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1.5">
                      {[0, 1, 2].map(i => (
                        <span key={i} className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="border-t border-border p-3 flex-shrink-0">
                {chatStage >= 2 && !codeGenerated && (
                  <button onClick={generateCode} disabled={generating}
                    className="w-full mb-2 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-primary to-chart-2 hover:opacity-90 text-white text-sm transition-all disabled:opacity-50">
                    {generating
                      ? <><span className="animate-spin border-2 border-white border-t-transparent rounded-full w-4 h-4" />Converting XML → PySpark...</>
                      : <><Code2 size={15} /> Generate Pipeline Code</>}
                  </button>
                )}
                {codeGenerated && (
                  <div className="mb-2 flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs">
                    <CheckCircle2 size={14} /> Code generated! Click Next to review.
                  </div>
                )}
                <div className="flex gap-2">
                  <input value={chatInput} onChange={e => setChatInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                    placeholder="Type your message... (Enter to send)"
                    disabled={agentTyping || generating}
                    className="flex-1 px-3 py-2 rounded-lg bg-input-background border border-border text-foreground placeholder-muted-foreground text-sm focus:outline-none focus:border-primary transition-colors disabled:opacity-50" />
                  <button onClick={sendMessage} disabled={!chatInput.trim() || agentTyping || generating}
                    className="px-3 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-30 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                  </button>
                </div>
              </div>
            </div>

            {/* Side panel */}
            <div className="w-80 flex-shrink-0 hidden xl:flex flex-col">
              {codeGenerated ? (
                <div className="flex-1 flex flex-col bg-card border border-border rounded-xl overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border flex-shrink-0">
                    <div className="flex items-center gap-2 text-sm text-foreground">
                      <Code2 size={14} className="text-primary" /> Generated PySpark
                    </div>
                    <button onClick={() => navigator.clipboard.writeText(generatedCode)}
                      className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded">
                      <Copy size={14} />
                    </button>
                  </div>
                  <div className="flex-1 overflow-auto p-4">
                    <pre className="text-xs text-foreground/80 leading-relaxed font-mono whitespace-pre-wrap">{generatedCode}</pre>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col bg-card border border-border rounded-xl overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-3 border-b border-border flex-shrink-0">
                    <BookOpen size={14} className="text-primary" />
                    <span className="text-sm text-foreground">XML Format Guide</span>
                  </div>
                  <div className="flex-1 overflow-auto p-4">
                    <pre className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap font-mono">{XML_GUIDE}</pre>
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      // ── Step 3: Review ───────────────────────────────────────────────────────
      case 3: {
        const finalCode = codeGenerated ? generatedCode : generateSparkCode({
          pipelineName: pipelineName || 'My Pipeline',
          xmlFileName: activeXmlName || 'informatica_workflow.xml',
          targetDetail, transformDesc,
        });
        const reviewSrcItems = [
          ...selectedSourceIds.map(id => {
            const s = projectXmlSources.find(x => x.id === id);
            return s ? { key: id, label: s.name, path: s.filePath, tag: 'Connected' } : null;
          }).filter(Boolean),
          ...selectedUploadedFiles.map(uf => ({ key: uf.id, label: uf.file.name, path: uf.file.name, tag: 'New' })),
        ];

        return (
          <div className="space-y-5">
            <div>
              <h2 className="text-foreground mb-1">Review Pipeline</h2>
              <p className="text-muted-foreground text-sm">Review your configuration before confirming</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-card border border-border space-y-3">
                <h3 className="text-foreground text-sm" style={{ fontWeight: 600 }}>Pipeline Info</h3>
                {[
                  { label: 'Name', value: pipelineName || '(unnamed)' },
                  { label: 'Description', value: pipelineDesc || '-' },
                  { label: 'Flow Type', value: flowType === 'new' ? 'New Flow' : 'From Existing' },
                  { label: 'Project', value: project.name },
                ].map(r => (
                  <div key={r.label}>
                    <div className="text-muted-foreground text-xs mb-0.5">{r.label}</div>
                    <div className="text-foreground text-sm">{r.value}</div>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-card border border-border space-y-3">
                <h3 className="text-foreground text-sm" style={{ fontWeight: 600 }}>Data Flow</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex items-start gap-1.5 text-muted-foreground flex-wrap">
                    <RadioTower size={12} className="text-primary mt-0.5 flex-shrink-0" />
                    <span>Informatica</span>
                    <span className="text-muted-foreground/40">→</span>
                    <Database size={11} className="text-red-400 mt-0.5 flex-shrink-0" />
                    <span>Oracle</span>
                    <span className="text-muted-foreground/40">→</span>
                    <div className="flex flex-col gap-1">
                      {reviewSrcItems.map((src: any) => (
                        <div key={src.key} className="flex items-center gap-1">
                          <FileCode2 size={11} className="text-primary flex-shrink-0" />
                          <span className="text-foreground truncate max-w-28">{src.label}</span>
                          <span className={`text-xs px-1 rounded ${src.tag === 'New' ? 'text-emerald-400' : 'text-muted-foreground'}`}>({src.tag})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="h-px bg-border" />
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Wind size={12} className="text-sky-400" />
                    <span>Airflow</span>
                    <span className="text-muted-foreground/40">→</span>
                    <Zap size={11} className="text-yellow-400" />
                    <span>Spark</span>
                    <span className="text-muted-foreground/40">→</span>
                    <span className="text-emerald-400">Spark Parquet</span>
                  </div>
                  {targetDetail && <div className="text-muted-foreground font-mono pl-4">{targetDetail}</div>}
                </div>
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <div className="flex items-center gap-2 text-foreground text-sm">
                  <Code2 size={14} className="text-primary" /> Pipeline Code Preview (PySpark)
                </div>
                <button onClick={() => navigator.clipboard.writeText(finalCode)}
                  className="flex items-center gap-1 text-muted-foreground hover:text-foreground text-xs transition-colors px-2 py-1 rounded hover:bg-muted">
                  <Copy size={12} /> Copy
                </button>
              </div>
              <div className="max-h-60 overflow-auto p-4">
                <pre className="text-xs text-foreground/80 leading-relaxed font-mono">
                  {finalCode.slice(0, 1500)}{finalCode.length > 1500 ? '\n...(truncated)' : ''}
                </pre>
              </div>
            </div>

            <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs">
              <Info size={14} className="flex-shrink-0" />
              Confirming will finalize the pipeline and change its status from Draft → Pending. You can run it from the pipeline page.
            </div>
          </div>
        );
      }
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Back */}
      <button onClick={() => navigate(`/projects/${projectId}`)}
        className="flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm mb-5 transition-colors">
        <ArrowLeft size={15} /> Back to {project.name}
      </button>

      {/* Editable title + draft badge */}
      <div className="flex items-center gap-3 mb-1">
        <EditableTitle value={pipelineName} onChange={setPipelineName} onBlur={handleNameBlur} />
        <span className="px-2 py-0.5 rounded-full bg-muted border border-border text-muted-foreground text-xs flex-shrink-0">Draft</span>
      </div>
      <p className="text-muted-foreground text-sm mb-7">Informatica XML → Apache Spark via Airflow</p>

      {/* Step indicator */}
      <div className="mb-7 px-1">
        <StepIndicator steps={steps} current={step} />
      </div>

      {/* Step content */}
      <div className="mb-7">{renderStep()}</div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => step > 0 ? setStep(step - 1) : navigate(`/projects/${projectId}`)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border text-muted-foreground text-sm hover:bg-muted hover:text-foreground transition-colors"
        >
          <ArrowLeft size={15} /> {step === 0 ? 'Cancel' : 'Back'}
        </button>

        {step < steps.length - 1 ? (
          <button onClick={() => setStep(step + 1)} disabled={!canProceed()}
            className="flex items-center gap-2 px-5 py-2 rounded-lg bg-primary hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed text-primary-foreground text-sm transition-colors">
            Next <ArrowRight size={15} />
          </button>
        ) : (
          <button onClick={handleConfirm}
            className="flex items-center gap-2 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm transition-colors">
            <Check size={15} /> Create Pipeline
          </button>
        )}
      </div>
    </div>
  );
}
