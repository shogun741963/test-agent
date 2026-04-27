import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router';
import { useApp, PipelineRun } from '../store/AppContext';
import { StatusBadge } from '../components/StatusBadge';
import {
  ArrowLeft, Play, Copy, Code2, History, Clock, Activity,
  Database, Zap, ChevronDown, ChevronRight, CheckCircle2,
  XCircle, RefreshCw, Terminal, Download, Hash, FileText,
  GitBranch, Calendar, Tag, Loader2
} from 'lucide-react';

function generateRunId() {
  return 'run-' + Date.now().toString(36);
}

const FAKE_LOG_LINES = [
  'Initializing SparkSession...',
  'Spark UI available at http://spark-master:4040',
  'Connecting to source database...',
  'Authentication successful',
  'Starting data extraction...',
  'Reading partition 1/8...',
  'Reading partition 2/8...',
  'Reading partition 3/8...',
  'Reading partition 4/8...',
  'Reading partition 5/8...',
  'Reading partition 6/8...',
  'Reading partition 7/8...',
  'Reading partition 8/8...',
  'Extraction complete. Raw records: {count}',
  'Applying transformations...',
  'Running data quality checks...',
  '  ✓ Null check passed',
  '  ✓ Duplicate check passed',
  '  ✓ Schema validation passed',
  'Transformations complete',
  'Writing to target location...',
  'Committing transaction...',
  'Pipeline completed successfully ✓',
  'Final record count: {count_final}',
  'Execution time: {time}',
  'SparkSession stopped',
];

export function PipelineDetailPage() {
  const { projectId, pipelineId } = useParams<{ projectId: string; pipelineId: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { getProject, updatePipelineRun, updatePipelineStatus } = useApp();

  const project = getProject(projectId!);
  const pipeline = project?.pipelines.find(p => p.id === pipelineId);

  const [activeTab, setActiveTab] = useState<'code' | 'runs' | 'logs'>('code');
  const [isRunning, setIsRunning] = useState(false);
  const [currentLogs, setCurrentLogs] = useState<string[]>([]);
  const [currentRunId, setCurrentRunId] = useState<string | null>(null);
  const [expandedRun, setExpandedRun] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const logsEndRef = useRef<HTMLDivElement>(null);
  const logIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!pipeline) navigate(`/projects/${projectId}`);
  }, [pipeline, navigate, projectId]);

  // Auto-run if navigated with ?run=1
  useEffect(() => {
    if (searchParams.get('run') === '1' && pipeline && !isRunning) {
      setTimeout(() => startRun(), 300);
    }
  }, []);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentLogs]);

  useEffect(() => {
    return () => { if (logIntervalRef.current) clearInterval(logIntervalRef.current); };
  }, []);

  const startRun = () => {
    if (!pipeline || isRunning) return;
    setIsRunning(true);
    setCurrentLogs([]);
    setActiveTab('logs');
    const runId = generateRunId();
    setCurrentRunId(runId);

    const startTime = new Date().toISOString();
    const rawCount = (Math.floor(Math.random() * 900000) + 100000).toLocaleString();
    const finalCount = (Math.floor(Math.random() * 850000) + 90000).toLocaleString();
    const mins = Math.floor(Math.random() * 8) + 1;
    const secs = Math.floor(Math.random() * 59);

    updatePipelineStatus(projectId!, pipelineId!, 'running', startTime);

    const run: PipelineRun = {
      id: runId,
      startTime,
      endTime: null,
      status: 'running',
      logs: [],
      recordsProcessed: null,
      duration: null,
    };
    updatePipelineRun(projectId!, pipelineId!, run);

    const logs = FAKE_LOG_LINES.map(l =>
      l.replace('{count}', rawCount).replace('{count_final}', finalCount).replace('{time}', `${mins}m ${secs}s`)
    );

    let idx = 0;
    const addLog = (log: string) => {
      const ts = new Date().toLocaleTimeString('en-US', { hour12: false });
      const formatted = `[${ts}] ${log}`;
      setCurrentLogs(prev => [...prev, formatted]);
      return formatted;
    };

    const collectedLogs: string[] = [];

    logIntervalRef.current = setInterval(() => {
      if (idx < logs.length) {
        const formatted = addLog(logs[idx]);
        collectedLogs.push(formatted);
        idx++;
      } else {
        clearInterval(logIntervalRef.current!);
        setIsRunning(false);
        const endTime = new Date().toISOString();
        const isSuccess = Math.random() > 0.1; // 90% success rate

        const finalRun: PipelineRun = {
          id: runId,
          startTime,
          endTime,
          status: isSuccess ? 'success' : 'failed',
          logs: collectedLogs,
          recordsProcessed: isSuccess ? parseInt(finalCount.replace(/,/g, '')) : null,
          duration: `${mins}m ${secs}s`,
        };
        updatePipelineRun(projectId!, pipelineId!, finalRun);
        updatePipelineStatus(projectId!, pipelineId!, isSuccess ? 'success' : 'failed', endTime);
      }
    }, 280);
  };

  const copyCode = () => {
    navigator.clipboard.writeText(pipeline?.code ?? '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!pipeline || !project) return null;

  const latestRun = pipeline.runs[0];

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border bg-card">
        <button onClick={() => navigate(`/projects/${projectId}`)} className="flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm mb-3 transition-colors">
          <ArrowLeft size={14} /> {project.name}
        </button>

        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0">
              <GitBranch size={22} className="text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-3 flex-wrap mb-1">
                <h1 className="text-foreground">{pipeline.name}</h1>
                <StatusBadge status={pipeline.status} />
              </div>
              <p className="text-muted-foreground text-sm mb-2">{pipeline.description}</p>
              <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                <span className="flex items-center gap-1"><Database size={11} />{pipeline.sourceName}</span>
                <span>→</span>
                <span className="flex items-center gap-1"><Zap size={11} />{pipeline.targetPath}</span>
                {pipeline.lastRunAt && (
                  <span className="flex items-center gap-1"><Clock size={11} />Last run {new Date(pipeline.lastRunAt).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' })}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={startRun}
              disabled={isRunning}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm transition-colors"
            >
              {isRunning ? (
                <><Loader2 size={16} className="animate-spin" /> Running...</>
              ) : (
                <><Play size={16} /> Run Pipeline</>
              )}
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="flex gap-4 mt-4 flex-wrap">
          {[
            { icon: Activity, label: 'Total Runs', value: pipeline.runs.length },
            { icon: CheckCircle2, label: 'Success', value: pipeline.runs.filter(r => r.status === 'success').length, color: 'text-emerald-400' },
            { icon: XCircle, label: 'Failed', value: pipeline.runs.filter(r => r.status === 'failed').length, color: 'text-destructive' },
            { icon: Clock, label: 'Last Duration', value: latestRun?.duration ?? '—', color: 'text-primary' },
          ].map(s => (
            <div key={s.label} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted border border-border">
              <s.icon size={13} className={s.color ?? 'text-muted-foreground'} />
              <span className="text-muted-foreground text-xs">{s.label}:</span>
              <span className={`text-sm ${s.color ?? 'text-foreground'}`} style={{ fontWeight: 600 }}>{s.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex-shrink-0 flex gap-1 px-6 pt-4 pb-0 border-b border-border bg-card">
        {[
          { key: 'code' as const, icon: Code2, label: 'Pipeline Code' },
          { key: 'runs' as const, icon: History, label: `Run History (${pipeline.runs.length})` },
          { key: 'logs' as const, icon: Terminal, label: isRunning ? 'Live Logs 🔴' : 'Logs' },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 text-sm border-b-2 transition-colors -mb-px ${activeTab === tab.key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
            <tab.icon size={14} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'code' && (
          <div className="h-full flex flex-col">
            <div className="flex items-center justify-between px-6 py-3 border-b border-border flex-shrink-0 bg-card">
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Hash size={11} />{pipeline.code.split('\n').length} lines</span>
                <span className="text-emerald-400">Python / PySpark</span>
                <span className="flex items-center gap-1"><Tag size={11} />{pipeline.tags.join(', ')}</span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={copyCode}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-colors ${copied ? 'bg-emerald-500/20 text-emerald-400' : 'bg-muted text-muted-foreground hover:text-foreground hover:bg-secondary'}`}>
                  {copied ? <><CheckCircle2 size={12} /> Copied!</> : <><Copy size={12} /> Copy Code</>}
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-background">
              <div className="flex">
                <div className="select-none px-4 py-5 text-right text-muted-foreground/40 text-xs font-mono leading-6 border-r border-border flex-shrink-0">
                  {pipeline.code.split('\n').map((_, i) => <div key={i}>{i + 1}</div>)}
                </div>
                <pre className="flex-1 px-5 py-5 text-xs text-foreground/80 font-mono leading-6 overflow-x-auto whitespace-pre">
                  {pipeline.code}
                </pre>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'runs' && (
          <div className="h-full overflow-auto">
            {pipeline.runs.length === 0 ? (
              <div className="text-center py-20">
                <div className="w-14 h-14 rounded-2xl bg-muted border border-border flex items-center justify-center mx-auto mb-4">
                  <History size={24} className="text-muted-foreground" />
                </div>
                <div className="text-foreground mb-1">No runs yet</div>
                <div className="text-muted-foreground text-sm mb-4">Click "Run Pipeline" to execute this pipeline</div>
                <button onClick={startRun} disabled={isRunning}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm transition-colors inline-flex items-center gap-2">
                  <Play size={14} /> Run Now
                </button>
              </div>
            ) : (
              <div className="p-6 space-y-3">
                {pipeline.runs.map(run => (
                  <div key={run.id} className="bg-card border border-border rounded-xl overflow-hidden">
                    <div
                      className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => setExpandedRun(expandedRun === run.id ? null : run.id)}
                    >
                      <StatusBadge status={run.status} />
                      <div className="flex-1 min-w-0">
                        <div className="text-foreground text-sm" style={{ fontWeight: 500 }}>
                          Run {run.id.slice(-6).toUpperCase()}
                        </div>
                        <div className="text-muted-foreground text-xs mt-0.5 flex items-center gap-3">
                          <span className="flex items-center gap-1"><Calendar size={10} />{new Date(run.startTime).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'medium' })}</span>
                          {run.duration && <span className="flex items-center gap-1"><Clock size={10} />{run.duration}</span>}
                          {run.recordsProcessed && <span className="flex items-center gap-1"><Activity size={10} />{run.recordsProcessed.toLocaleString()} records</span>}
                        </div>
                      </div>
                      {expandedRun === run.id ? <ChevronDown size={16} className="text-muted-foreground" /> : <ChevronRight size={16} className="text-muted-foreground" />}
                    </div>

                    {expandedRun === run.id && run.logs.length > 0 && (
                      <div className="border-t border-border bg-background p-4">
                        <pre className="text-xs text-muted-foreground font-mono leading-6">{run.logs.join('\n')}</pre>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'logs' && (
          <div className="h-full flex flex-col bg-background">
            <div className="flex items-center justify-between px-6 py-3 border-b border-border flex-shrink-0 bg-card">
              <div className="flex items-center gap-2 text-sm text-foreground">
                <Terminal size={14} className="text-emerald-400" />
                {isRunning ? (
                  <span className="text-emerald-400 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Pipeline Running...
                  </span>
                ) : currentLogs.length > 0 ? 'Run Complete' : 'No logs yet'}
              </div>
              {!isRunning && (
                <button onClick={startRun}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 text-xs hover:bg-emerald-500/20 transition-colors">
                  <RefreshCw size={12} /> Run Again
                </button>
              )}
            </div>
            <div className="flex-1 overflow-auto p-4">
              {currentLogs.length === 0 ? (
                <div className="text-center py-16">
                  <Terminal size={24} className="text-muted-foreground/30 mx-auto mb-3" />
                  <div className="text-muted-foreground text-sm">Click "Run Pipeline" to see live logs</div>
                </div>
              ) : (
                <div className="font-mono text-xs leading-6">
                  {currentLogs.map((log, i) => {
                    const isError = log.toLowerCase().includes('error') || log.toLowerCase().includes('failed');
                    const isSuccess = log.includes('✓') || log.includes('successfully');
                    return (
                      <div key={i} className={isError ? 'text-destructive' : isSuccess ? 'text-emerald-400' : 'text-foreground/70'}>
                        {log}
                      </div>
                    );
                  })}
                  {isRunning && (
                    <div className="flex items-center gap-2 text-muted-foreground mt-1">
                      <Loader2 size={12} className="animate-spin" />
                      <span>Running...</span>
                    </div>
                  )}
                </div>
              )}
              <div ref={logsEndRef} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}