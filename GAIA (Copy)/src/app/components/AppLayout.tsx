import React, { useState } from 'react';
import { Outlet, useNavigate, useParams, NavLink } from 'react-router';
import { useApp } from '../store/AppContext';
import {
  LayoutDashboard, FolderOpen, GitBranch, Database, Plus, ChevronLeft,
  LogOut, User, Bell, Zap, Menu, ChevronRight,
} from 'lucide-react';

export function AppLayout() {
  const { user, logout, projects, getProject } = useApp();
  const navigate = useNavigate();
  const { projectId } = useParams<{ projectId?: string }>();
  const currentProject = projectId ? getProject(projectId) : undefined;
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Sidebar */}
      <aside
        className={`${sidebarOpen ? 'w-60' : 'w-16'} transition-all duration-300 flex flex-col bg-sidebar border-r border-sidebar-border flex-shrink-0`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-sidebar-border">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
            <Zap size={16} className="text-primary-foreground" />
          </div>
          {sidebarOpen && (
            <div>
              <div className="text-sm text-sidebar-foreground" style={{ fontWeight: 600 }}>PipelineHub</div>
              <div className="text-xs text-muted-foreground">Informatica → Spark</div>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="ml-auto text-muted-foreground hover:text-sidebar-foreground transition-colors"
          >
            {sidebarOpen ? <ChevronLeft size={16} /> : <Menu size={16} />}
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-2">
          {currentProject ? (
            <>
              <button
                onClick={() => navigate('/projects')}
                className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors mb-2 text-sm"
              >
                <ChevronLeft size={16} className="flex-shrink-0" />
                {sidebarOpen && <span>All Projects</span>}
              </button>

              {sidebarOpen && (
                <div className="px-3 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: currentProject.color }} />
                    <span className="text-xs text-muted-foreground truncate">{currentProject.name}</span>
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <NavLink
                  to={`/projects/${projectId}`}
                  end
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${isActive ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent'}`
                  }
                >
                  <GitBranch size={16} className="flex-shrink-0" />
                  {sidebarOpen && <span>Pipelines</span>}
                </NavLink>
                <NavLink
                  to={`/projects/${projectId}?tab=sources`}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${isActive ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent'}`
                  }
                >
                  <Database size={16} className="flex-shrink-0" />
                  {sidebarOpen && <span>Sources</span>}
                </NavLink>
              </div>

              {sidebarOpen && (
                <div className="mt-4 px-2">
                  <button
                    onClick={() => navigate(`/projects/${projectId}/pipelines/create`)}
                    className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-sm transition-colors"
                  >
                    <Plus size={14} />
                    Create Pipeline
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-1">
              <NavLink
                to="/projects"
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${isActive ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent'}`
                }
              >
                <LayoutDashboard size={16} className="flex-shrink-0" />
                {sidebarOpen && <span>Projects</span>}
              </NavLink>
            </div>
          )}

          {/* Projects quick list */}
          {sidebarOpen && !currentProject && projects.length > 0 && (
            <div className="mt-6">
              <div className="px-3 mb-2 text-xs text-muted-foreground uppercase tracking-wider">Recent Projects</div>
              {projects.slice(0, 5).map(p => (
                <button
                  key={p.id}
                  onClick={() => navigate(`/projects/${p.id}`)}
                  className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
                >
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: p.color }} />
                  <span className="truncate">{p.name}</span>
                  <ChevronRight size={12} className="ml-auto flex-shrink-0 opacity-0 group-hover:opacity-100" />
                </button>
              ))}
            </div>
          )}
        </nav>

        {/* Bottom: user */}
        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0 text-xs text-primary-foreground"
              style={{ fontWeight: 600 }}
            >
              {user?.name.charAt(0).toUpperCase()}
            </div>
            {sidebarOpen && (
              <>
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-sidebar-foreground truncate" style={{ fontWeight: 500 }}>{user?.name}</div>
                  <div className="text-xs text-muted-foreground">{user?.role}</div>
                </div>
                <button onClick={handleLogout} className="text-muted-foreground hover:text-destructive transition-colors" title="Logout">
                  <LogOut size={14} />
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center gap-4 px-6 py-3 border-b border-border bg-card flex-shrink-0">
          <div className="flex-1" />
          <button className="text-muted-foreground hover:text-foreground transition-colors relative">
            <Bell size={18} />
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-primary" />
          </button>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <User size={14} />
            <span>{user?.name}</span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto bg-background">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
