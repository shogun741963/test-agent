import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { useApp, Project } from '../store/AppContext';
import { Plus, FolderOpen, GitBranch, Database, Calendar, Trash2, ArrowRight, X, Search } from 'lucide-react';

const PROJECT_COLORS = [
  '#f15b29', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#14b8a6',
];

function CreateProjectModal({ onClose, onCreate }: {
  onClose: () => void;
  onCreate: (data: { name: string; description: string; color: string }) => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(PROJECT_COLORS[0]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreate({ name: name.trim(), description: description.trim(), color });
  };

  const inputCls = "w-full px-3 py-2 rounded-lg bg-input-background border border-border text-foreground placeholder-muted-foreground text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-ring transition-colors";

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h3 className="text-card-foreground">Create New Project</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs text-muted-foreground mb-1.5">Project Name <span className="text-destructive">*</span></label>
            <input value={name} onChange={e => setName(e.target.value)}
              placeholder="e.g. DWH Migration, Sales Analytics"
              className={inputCls} autoFocus required />
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1.5">Description</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)}
              placeholder="Brief description of this project..."
              rows={3}
              className={`${inputCls} resize-none`} />
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-2">Project Color</label>
            <div className="flex gap-2 flex-wrap">
              {PROJECT_COLORS.map(c => (
                <button key={c} type="button" onClick={() => setColor(c)}
                  className={`w-7 h-7 rounded-full transition-transform ${color === c ? 'scale-125 ring-2 ring-foreground ring-offset-2 ring-offset-card' : 'hover:scale-110'}`}
                  style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 px-4 py-2 rounded-lg border border-border text-muted-foreground text-sm hover:bg-muted transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={!name.trim()}
              className="flex-1 px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 disabled:opacity-50 text-primary-foreground text-sm transition-colors">
              Create Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ProjectCard({ project, onOpen, onDelete }: { project: Project; onOpen: () => void; onDelete: () => void }) {
  const successCount = project.pipelines.filter(p => p.status === 'success').length;
  const failedCount = project.pipelines.filter(p => p.status === 'failed').length;
  const runningCount = project.pipelines.filter(p => p.status === 'running').length;

  return (
    <div
      className="group bg-card border border-border rounded-xl p-5 hover:border-primary/40 transition-all hover:shadow-lg cursor-pointer"
      onClick={onOpen}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: `${project.color}22` }}>
            <FolderOpen size={20} style={{ color: project.color }} />
          </div>
          <div>
            <div className="text-card-foreground text-sm" style={{ fontWeight: 600 }}>{project.name}</div>
            <div className="text-muted-foreground text-xs mt-0.5 flex items-center gap-1">
              <Calendar size={10} />
              {new Date(project.createdAt).toLocaleDateString('en-US', { dateStyle: 'medium' })}
            </div>
          </div>
        </div>
        <button
          onClick={e => { e.stopPropagation(); onDelete(); }}
          className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all p-1 rounded"
          title="Delete project"
        >
          <Trash2 size={14} />
        </button>
      </div>

      <p className="text-muted-foreground text-xs leading-relaxed mb-4 line-clamp-2">
        {project.description || 'No description provided.'}
      </p>

      <div className="flex items-center gap-4 mb-4">
        <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
          <GitBranch size={12} />
          <span>{project.pipelines.length} pipelines</span>
        </div>
        <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
          <Database size={12} />
          <span>{project.sources.length} sources</span>
        </div>
      </div>

      {project.pipelines.length > 0 && (
        <div className="flex gap-1.5 flex-wrap mb-4">
          {successCount > 0 && <span className="px-2 py-0.5 rounded-full bg-emerald-400/10 text-emerald-400 text-xs">{successCount} success</span>}
          {runningCount > 0 && <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs">{runningCount} running</span>}
          {failedCount > 0 && <span className="px-2 py-0.5 rounded-full bg-destructive/10 text-destructive text-xs">{failedCount} failed</span>}
        </div>
      )}

      <div className="h-0.5 rounded-full w-full" style={{ backgroundColor: `${project.color}30` }}>
        <div className="h-full rounded-full transition-all" style={{
          backgroundColor: project.color,
          width: `${Math.min(100, (successCount / Math.max(project.pipelines.length, 1)) * 100)}%`
        }} />
      </div>

      <div className="flex items-center justify-end mt-3">
        <span className="text-xs text-muted-foreground group-hover:text-primary flex items-center gap-1 transition-colors">
          Open project <ArrowRight size={12} />
        </span>
      </div>
    </div>
  );
}

export function ProjectsPage() {
  const { projects, createProject, deleteProject } = useApp();
  const navigate = useNavigate();
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const filtered = projects.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.description.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreate = (data: { name: string; description: string; color: string }) => {
    const project = createProject(data);
    setShowCreate(false);
    navigate(`/projects/${project.id}`);
  };

  const totalPipelines = projects.reduce((acc, p) => acc + p.pipelines.length, 0);
  const totalSources = projects.reduce((acc, p) => acc + p.sources.length, 0);
  const successPipelines = projects.reduce((acc, p) => acc + p.pipelines.filter(pl => pl.status === 'success').length, 0);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-foreground mb-1">Projects</h1>
          <p className="text-muted-foreground text-sm">Manage your data pipeline projects</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-sm transition-colors"
        >
          <Plus size={16} /> New Project
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Projects', value: projects.length, color: 'text-primary' },
          { label: 'Total Pipelines', value: totalPipelines, color: 'text-chart-2' },
          { label: 'Successful Runs', value: successPipelines, color: 'text-emerald-400' },
        ].map(stat => (
          <div key={stat.label} className="bg-card border border-border rounded-xl px-5 py-4">
            <div className={`text-2xl mb-0.5 ${stat.color}`} style={{ fontWeight: 700 }}>{stat.value}</div>
            <div className="text-muted-foreground text-xs">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="relative mb-5">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search projects..."
          className="w-full pl-9 pr-4 py-2 rounded-lg bg-card border border-border text-foreground placeholder-muted-foreground text-sm focus:outline-none focus:border-primary transition-colors"
        />
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-16 h-16 rounded-2xl bg-muted border border-border flex items-center justify-center mx-auto mb-4">
            <FolderOpen size={28} className="text-muted-foreground" />
          </div>
          <div className="text-foreground mb-2">{search ? 'No projects found' : 'No projects yet'}</div>
          <div className="text-muted-foreground text-sm mb-4">
            {search ? 'Try a different search term' : 'Create your first project to get started'}
          </div>
          {!search && (
            <button onClick={() => setShowCreate(true)}
              className="px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-sm transition-colors">
              Create Project
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(project => (
            <ProjectCard
              key={project.id}
              project={project}
              onOpen={() => navigate(`/projects/${project.id}`)}
              onDelete={() => setConfirmDelete(project.id)}
            />
          ))}
        </div>
      )}

      {showCreate && <CreateProjectModal onClose={() => setShowCreate(false)} onCreate={handleCreate} />}

      {confirmDelete && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-card-foreground mb-2">Delete Project?</h3>
            <p className="text-muted-foreground text-sm mb-5">
              This will permanently delete the project and all its pipelines and sources. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)}
                className="flex-1 px-4 py-2 rounded-lg border border-border text-muted-foreground text-sm hover:bg-muted transition-colors">
                Cancel
              </button>
              <button
                onClick={() => { deleteProject(confirmDelete); setConfirmDelete(null); }}
                className="flex-1 px-4 py-2 rounded-lg bg-destructive hover:bg-destructive/90 text-destructive-foreground text-sm transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
