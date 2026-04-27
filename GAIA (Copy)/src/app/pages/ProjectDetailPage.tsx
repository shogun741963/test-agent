import React, { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router';
import { useApp, Pipeline, Source, SharedUser } from '../store/AppContext';
import { StatusBadge } from '../components/StatusBadge';
import {
  Plus, GitBranch, Database, Play, Trash2, Clock,
  FileText, Table2, Cloud, X,
  CheckCircle2, AlertCircle, Eye, FileCode2, UploadCloud,
  Share2, Mail, Users, UserMinus, Search, Edit,
} from 'lucide-react';

const SOURCE_ICONS: Record<string, React.ElementType> = {
  oracle: Database, mysql: Database, postgresql: Database,
  csv: FileText, parquet: Table2, json: FileText, excel: FileText, s3: Cloud, xml: FileCode2,
};

const SOURCE_LABELS: Record<string, string> = {
  oracle: 'Oracle DB', mysql: 'MySQL', postgresql: 'PostgreSQL',
  csv: 'CSV File', parquet: 'Parquet', json: 'JSON', excel: 'Excel', s3: 'Amazon S3', xml: 'Informatica XML',
};

const TARGET_LABELS: Record<string, string> = {
  'spark-delta': 'Spark Delta Lake', 'spark-parquet': 'Spark Parquet',
  hdfs: 'HDFS', s3: 'Amazon S3', bigquery: 'BigQuery', hive: 'Hive',
};

// ─── Share Project Modal ──────────────────────────────────────────────────────
function ShareProjectModal({ projectId, sharedWith, onClose }: {
  projectId: string; sharedWith: SharedUser[]; onClose: () => void;
}) {
  const { shareProject, unshareProject } = useApp();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const handleShare = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true); setResult(null);
    setTimeout(() => {
      const status = shareProject(projectId, email.trim().toLowerCase());
      if (status === 'ok') { setResult({ type: 'success', message: `Access granted to ${email.trim().toLowerCase()}.` }); setEmail(''); }
      else if (status === 'not-found') setResult({ type: 'error', message: 'No account found with that email address.' });
      else if (status === 'already-shared') setResult({ type: 'error', message: 'This user already has access to this project.' });
      else if (status === 'self') setResult({ type: 'error', message: 'You cannot share a project with yourself.' });
      setLoading(false);
    }, 600);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
              <Share2 size={15} className="text-primary" />
            </div>
            <div>
              <h3 className="text-card-foreground">Share Project</h3>
              <p className="text-muted-foreground text-xs mt-0.5">Invite team members by email</p>
            </div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors"><X size={18} /></button>
        </div>

        <div className="p-6 space-y-5">
          <form onSubmit={handleShare} className="space-y-3">
            <label className="block text-xs text-muted-foreground">Invite by Email</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input ref={inputRef} type="email" value={email}
                  onChange={e => { setEmail(e.target.value); setResult(null); }}
                  placeholder="colleague@company.com"
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-input-background border border-border text-foreground placeholder-muted-foreground text-sm focus:outline-none focus:border-primary transition-colors" />
              </div>
              <button type="submit" disabled={loading || !email.trim()}
                className="px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-primary-foreground text-sm transition-colors flex-shrink-0"
                style={{ fontWeight: 500 }}>
                {loading ? <span className="animate-spin border-2 border-primary-foreground border-t-transparent rounded-full w-4 h-4 block" /> : 'Invite'}
              </button>
            </div>
            {result && (
              <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs border ${result.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-destructive/10 border-destructive/20 text-destructive'}`}>
                {result.type === 'success' ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
                {result.message}
              </div>
            )}
          </form>

          <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-muted border border-border">
            <Search size={12} className="text-muted-foreground flex-shrink-0 mt-0.5" />
            <p className="text-muted-foreground text-xs leading-relaxed">
              The email must belong to a registered PipelineHub account. Invited users gain read &amp; edit access.
            </p>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-3">
              <Users size={13} className="text-muted-foreground" />
              <span className="text-muted-foreground text-xs">
                {sharedWith.length === 0 ? 'Not shared with anyone yet' : `Shared with ${sharedWith.length} member${sharedWith.length !== 1 ? 's' : ''}`}
              </span>
            </div>
            {sharedWith.length > 0 && (
              <div className="space-y-2">
                {sharedWith.map(u => (
                  <div key={u.userId} className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-muted border border-border">
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0 text-xs text-primary-foreground" style={{ fontWeight: 600 }}>
                      {u.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-foreground text-sm truncate" style={{ fontWeight: 500 }}>{u.name}</div>
                      <div className="text-muted-foreground text-xs truncate">{u.email}</div>
                    </div>
                    <button onClick={() => unshareProject(projectId, u.userId)}
                      className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded hover:bg-destructive/10" title="Remove access">
                      <UserMinus size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 pb-5">
          <button onClick={onClose} className="w-full px-4 py-2 rounded-lg border border-border text-muted-foreground text-sm hover:bg-muted transition-colors">Done</button>
        </div>
      </div>
    </div>
  );
}

// ─── Add Source Modal ─────────────────────────────────────────────────────────
function AddSourceModal({ projectId, onClose, onSave }: { projectId: string; onClose: () => void; onSave: () => void }) {
  const { saveSource } = useApp();
  const [sourceName, setSourceName] = useState('');
  const [xmlFile, setXmlFile] = useState<File | null>(null);
  const [xmlError, setXmlError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleXmlUpload = (file: File) => {
    setXmlError('');
    if (!file.name.toLowerCase().endsWith('.xml')) { setXmlError('Only .xml files are supported. Please select an Informatica XML export.'); return; }
    if (file.size > 50 * 1024 * 1024) { setXmlError('File exceeds the 50 MB limit.'); return; }
    setXmlFile(file);
    if (!sourceName) setSourceName(file.name.replace(/\.xml$/i, ''));
  };

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragOver(true); };
  const handleDragLeave = () => setDragOver(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleXmlUpload(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceName.trim() || !xmlFile) return;
    saveSource(projectId, { name: sourceName.trim(), type: 'xml', filePath: xmlFile.name });
    onSave();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border sticky top-0 bg-card">
          <div>
            <h3 className="text-card-foreground">Add Data Source</h3>
            <p className="text-muted-foreground text-xs mt-0.5">Upload Informatica XML workflow/mapping file</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full bg-primary/20 border border-primary/30 text-primary text-xs">XML Only</span>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors"><X size={18} /></button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs text-muted-foreground mb-1.5">Source Name <span className="text-destructive">*</span></label>
            <input value={sourceName} onChange={e => setSourceName(e.target.value)}
              placeholder="e.g. CRM Informatica Workflow" required
              className="w-full px-3 py-2 rounded-lg bg-input-background border border-border text-foreground placeholder-muted-foreground text-sm focus:outline-none focus:border-primary transition-colors" />
          </div>

          <div>
            <label className="block text-xs text-muted-foreground mb-2">Informatica XML File <span className="text-destructive">*</span></label>
            <div onClick={() => !xmlFile && fileInputRef.current?.click()}
              onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl transition-all ${dragOver ? 'border-primary bg-primary/5 scale-[1.01]' : xmlFile ? 'border-emerald-500/60 bg-emerald-500/5' : 'border-border bg-muted/30 hover:border-primary/50 hover:bg-primary/5 cursor-pointer'}`}>
              <input ref={fileInputRef} type="file" accept=".xml" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleXmlUpload(f); e.target.value = ''; }} />
              {xmlFile ? (
                <div className="flex items-center gap-4 px-5 py-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center flex-shrink-0">
                    <FileCode2 size={18} className="text-emerald-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-emerald-400 text-sm" style={{ fontWeight: 600 }}>{xmlFile.name}</div>
                    <div className="text-muted-foreground text-xs mt-0.5">{(xmlFile.size / 1024).toFixed(1)} KB · <span className="text-emerald-400 inline-flex items-center gap-1"><CheckCircle2 size={10} /> Ready</span></div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}
                      className="px-2.5 py-1 rounded-lg border border-border text-muted-foreground text-xs hover:border-primary hover:text-primary transition-colors">Replace</button>
                    <button type="button" onClick={e => { e.stopPropagation(); setXmlFile(null); setXmlError(''); }}
                      className="p-1.5 text-muted-foreground hover:text-destructive rounded-lg hover:bg-destructive/10 transition-colors"><X size={13} /></button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 py-8 px-4 text-center">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${dragOver ? 'bg-primary/20 border border-primary/40' : 'bg-muted border border-border'}`}>
                    <UploadCloud size={22} className={dragOver ? 'text-primary' : 'text-muted-foreground'} />
                  </div>
                  <div>
                    <div className="text-foreground text-sm">{dragOver ? 'Drop file here...' : 'Drag & drop Informatica XML'}</div>
                    <div className="text-muted-foreground text-xs mt-0.5">or <span className="text-primary">click to browse</span></div>
                  </div>
                  <div className="text-muted-foreground text-xs">.xml · Max 50 MB · PowerCenter Export</div>
                </div>
              )}
            </div>
            {xmlError && (
              <div className="flex items-center gap-2 mt-2 px-3 py-2 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                <AlertCircle size={13} /> {xmlError}
              </div>
            )}
          </div>

          <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
            <p className="text-primary/80 text-xs">
              💡 Upload your Informatica PowerCenter workflow XML export. The system will parse and map it to Spark configuration automatically.
            </p>
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-border text-muted-foreground text-sm hover:bg-muted transition-colors">Cancel</button>
            <button type="submit" disabled={!sourceName.trim() || !xmlFile}
              className="flex-1 px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-primary-foreground text-sm transition-colors">
              Save Source
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Pipeline Row ─────────────────────────────────────────────────────────────
function PipelineRow({ pipeline, onRun, onDelete, onView, onSetup }: {
  pipeline: Pipeline; onRun: () => void; onDelete: () => void; onView: () => void; onSetup: () => void;
}) {
  const SIcon = SOURCE_ICONS[pipeline.sourceType] ?? Database;
  const isDraft = pipeline.status === 'draft';
  return (
    <div className="flex items-center gap-4 px-5 py-4 border-b border-border hover:bg-muted/40 transition-colors group">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <button
            onClick={isDraft ? onSetup : onView}
            className="text-foreground text-sm hover:text-primary transition-colors"
            style={{ fontWeight: 500 }}
          >
            {pipeline.name}
          </button>
          {isDraft && (
            <span className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground text-xs border border-border">
              Draft — click to continue setup
            </span>
          )}
          {!isDraft && pipeline.tags.map(tag => (
            <span key={tag} className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground text-xs">{tag}</span>
          ))}
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><SIcon size={10} />{SOURCE_LABELS[pipeline.sourceType]}</span>
          <span>→</span>
          <span>{TARGET_LABELS[pipeline.targetType]}</span>
          {pipeline.lastRunAt && (
            <span className="flex items-center gap-1">
              <Clock size={10} />
              {new Date(pipeline.lastRunAt).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' })}
            </span>
          )}
        </div>
      </div>
      <StatusBadge status={pipeline.status} />
      <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
        {isDraft ? (
          <>
            <button onClick={onSetup} title="Continue setup" className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
              <Edit size={15} />
            </button>
            <button onClick={onDelete} title="Delete draft" className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
              <Trash2 size={15} />
            </button>
          </>
        ) : (
          <>
            <button onClick={onView} title="View details" className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"><Eye size={15} /></button>
            <button onClick={onRun} title="Run pipeline" disabled={pipeline.status === 'running'}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-emerald-400 hover:bg-emerald-400/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"><Play size={15} /></button>
            <button onClick={onDelete} title="Delete" className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"><Trash2 size={15} /></button>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Source Row ───────────────────────────────────────────────────────────────
function SourceRow({ source, onDelete }: { source: Source; onDelete: () => void }) {
  const Icon = SOURCE_ICONS[source.type] ?? Database;
  return (
    <div className="flex items-center gap-4 px-5 py-4 border-b border-border hover:bg-muted/40 transition-colors group">
      <div className="w-9 h-9 rounded-lg bg-muted border border-border flex items-center justify-center flex-shrink-0">
        <Icon size={16} className="text-muted-foreground" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-foreground text-sm mb-0.5" style={{ fontWeight: 500 }}>{source.name}</div>
        <div className="text-muted-foreground text-xs">
          {SOURCE_LABELS[source.type]}
          {source.host && <> · <span className="text-foreground/60">{source.host}{source.port ? `:${source.port}` : ''}</span></>}
          {source.database && <> · <span>{source.database}</span></>}
          {source.schema && <> · <span>{source.schema}</span></>}
          {source.filePath && <> · <span className="font-mono text-xs">{source.filePath}</span></>}
        </div>
      </div>
      <StatusBadge status={source.status} />
      {source.lastTestedAt && (
        <div className="text-muted-foreground text-xs hidden md:block">Tested {new Date(source.lastTestedAt).toLocaleDateString('en-US')}</div>
      )}
      <button onClick={onDelete} className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"><Trash2 size={15} /></button>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { getProject, deletePipeline, deleteSource, updatePipelineStatus } = useApp();
  const project = getProject(projectId!);
  const [showAddSource, setShowAddSource] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{ type: 'pipeline' | 'source'; id: string } | null>(null);

  const tab = searchParams.get('tab') ?? 'pipelines';
  const setTab = (t: string) => setSearchParams({ tab: t });

  useEffect(() => { if (!project) navigate('/projects'); }, [project, navigate]);
  if (!project) return null;

  const successCount = project.pipelines.filter(p => p.status === 'success').length;
  const runningCount = project.pipelines.filter(p => p.status === 'running').length;
  const failedCount = project.pipelines.filter(p => p.status === 'failed').length;

  const handleDelete = () => {
    if (!confirmDelete) return;
    if (confirmDelete.type === 'pipeline') deletePipeline(projectId!, confirmDelete.id);
    else deleteSource(projectId!, confirmDelete.id);
    setConfirmDelete(null);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${project.color}22` }}>
            <GitBranch size={22} style={{ color: project.color }} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-foreground">{project.name}</h1>
              {project.sharedWith.length > 0 && (
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted border border-border flex-shrink-0">
                  <Users size={11} className="text-muted-foreground" />
                  <span className="text-muted-foreground text-xs">{project.sharedWith.length}</span>
                </div>
              )}
            </div>
            <p className="text-muted-foreground text-sm truncate">{project.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 ml-4">
          <button onClick={() => setShowShare(true)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border text-foreground text-sm hover:bg-muted hover:border-primary/40 transition-colors whitespace-nowrap">
            <Share2 size={14} /> Share
          </button>
          <button onClick={() => navigate(`/projects/${projectId}/pipelines/create`)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-sm transition-colors whitespace-nowrap">
            <Plus size={14} /> Create Pipeline
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Total Pipelines', value: project.pipelines.length, color: 'text-foreground' },
          { label: 'Success', value: successCount, color: 'text-emerald-400' },
          { label: 'Running', value: runningCount, color: 'text-primary' },
          { label: 'Failed', value: failedCount, color: 'text-destructive' },
        ].map(s => (
          <div key={s.label} className="bg-card border border-border rounded-xl px-4 py-3">
            <div className={`text-xl mb-0.5 ${s.color}`} style={{ fontWeight: 700 }}>{s.value}</div>
            <div className="text-muted-foreground text-xs">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-5 bg-card p-1 rounded-xl border border-border w-fit">
        {[
          { key: 'pipelines', icon: GitBranch, label: 'Pipelines', count: project.pipelines.length },
          { key: 'sources', icon: Database, label: 'Sources', count: project.sources.length },
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors ${tab === t.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
            <t.icon size={14} />
            {t.label}
            <span className={`px-1.5 py-0.5 rounded text-xs ${tab === t.key ? 'bg-primary-foreground/20' : 'bg-muted text-muted-foreground'}`}>{t.count}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {tab === 'pipelines' ? (
          <>
            {project.pipelines.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-14 h-14 rounded-2xl bg-muted border border-border flex items-center justify-center mx-auto mb-4">
                  <GitBranch size={24} className="text-muted-foreground" />
                </div>
                <div className="text-foreground mb-1">No pipelines yet</div>
                <div className="text-muted-foreground text-sm mb-4">Create your first pipeline with AI assistance</div>
                <button onClick={() => navigate(`/projects/${projectId}/pipelines/create`)}
                  className="px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-sm transition-colors inline-flex items-center gap-2">
                  <Plus size={14} /> Create Pipeline
                </button>
              </div>
            ) : project.pipelines.map(pipeline => (
              <PipelineRow key={pipeline.id} pipeline={pipeline}
                onRun={() => navigate(`/projects/${projectId}/pipelines/${pipeline.id}?run=1`)}
                onView={() => navigate(`/projects/${projectId}/pipelines/${pipeline.id}`)}
                onSetup={() => navigate(`/projects/${projectId}/pipelines/${pipeline.id}/setup`)}
                onDelete={() => setConfirmDelete({ type: 'pipeline', id: pipeline.id })} />
            ))}
          </>
        ) : (
          <>
            <div className="flex items-center justify-between px-5 py-3 border-b border-border">
              <span className="text-muted-foreground text-sm">{project.sources.length} data source{project.sources.length !== 1 ? 's' : ''}</span>
              <button onClick={() => setShowAddSource(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-muted hover:bg-secondary text-foreground text-sm transition-colors">
                <Plus size={14} /> Add Source
              </button>
            </div>
            {project.sources.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-14 h-14 rounded-2xl bg-muted border border-border flex items-center justify-center mx-auto mb-4">
                  <Database size={24} className="text-muted-foreground" />
                </div>
                <div className="text-foreground mb-1">No data sources</div>
                <div className="text-muted-foreground text-sm mb-4">Add sources like Oracle, MySQL, CSV files</div>
                <button onClick={() => setShowAddSource(true)}
                  className="px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-sm transition-colors inline-flex items-center gap-2">
                  <Plus size={14} /> Add Source
                </button>
              </div>
            ) : project.sources.map(source => (
              <SourceRow key={source.id} source={source}
                onDelete={() => setConfirmDelete({ type: 'source', id: source.id })} />
            ))}
          </>
        )}
      </div>

      {showAddSource && <AddSourceModal projectId={projectId!} onClose={() => setShowAddSource(false)} onSave={() => setShowAddSource(false)} />}
      {showShare && <ShareProjectModal projectId={projectId!} sharedWith={project.sharedWith} onClose={() => setShowShare(false)} />}

      {confirmDelete && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-card-foreground mb-2">Confirm Delete</h3>
            <p className="text-muted-foreground text-sm mb-5">Are you sure you want to delete this {confirmDelete.type}? This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)} className="flex-1 px-4 py-2 rounded-lg border border-border text-muted-foreground text-sm hover:bg-muted transition-colors">Cancel</button>
              <button onClick={handleDelete} className="flex-1 px-4 py-2 rounded-lg bg-destructive hover:bg-destructive/90 text-destructive-foreground text-sm transition-colors">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}