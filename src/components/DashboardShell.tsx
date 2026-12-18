import { useState, type ReactNode } from 'react';
import {
  BarChart2,
  BookOpen,
  ClipboardCheck,
  Compass,
  LayoutDashboard,
  Map,
  Menu,
  MessageSquareText,
  Search,
  Settings,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { TopicLearningPlan, UserProfile } from '../types/learnfly.ts';
import { LearnFlyLogo } from './LearnFlyLogo.tsx';

export type NavTabId =
  | 'dashboard'
  | 'explore'
  | 'learning'
  | 'roadmap'
  | 'assistant'
  | 'assessments'
  | 'analytics'
  | 'profile'
  | 'settings';

interface DashboardShellProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  profile: UserProfile;
  topics: TopicLearningPlan[];
  activeTopic: TopicLearningPlan | null;
  onSelectTopic: (topicId: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: NavTabId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'explore', label: 'Explore Topics', icon: Compass },
  { id: 'learning', label: 'My Learning', icon: BookOpen },
  { id: 'roadmap', label: 'Learning Roadmap', icon: Map },
  { id: 'assistant', label: 'AI Learning Assistant', icon: MessageSquareText },
  { id: 'assessments', label: 'Assessments', icon: ClipboardCheck },
  { id: 'analytics', label: 'Progress & Analytics', icon: BarChart2 },
  { id: 'profile', label: 'Profile', icon: UserIcon },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function DashboardShell({
  activeTab,
  onSelectTab,
  profile,
  topics,
  activeTopic,
  onSelectTopic,
  searchQuery,
  onSearchChange,
  children,
}: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (id: NavTabId) => {
    onSelectTab(id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => handleNavClick('dashboard')}
          className="cursor-pointer"
        >
          <LearnFlyLogo />
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Active Topic Context Selector */}
      {topics.length > 0 && activeTopic && (
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
          <label
            htmlFor="sidebar-topic-select"
            className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
          >
            Active Learning Topic
          </label>
          <select
            id="sidebar-topic-select"
            value={activeTopic.id}
            onChange={(e) => onSelectTopic(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.topicName} · {t.skillLevel}
              </option>
            ))}
          </select>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const disabled =
            !activeTopic &&
            ['dashboard', 'learning', 'roadmap', 'assistant', 'assessments', 'analytics'].includes(
              item.id
            );

          return (
            <button
              key={item.id}
              disabled={disabled}
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isActive
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Profile Footer */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800">
        <button
          onClick={() => handleNavClick('profile')}
          className="w-full flex items-center gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 p-1.5 rounded-lg transition-colors cursor-pointer"
        >
          {profile.photoURL ? (
            <img
              src={profile.photoURL}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              {profile.displayName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
              {profile.displayName}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
              {profile.streakDays}d streak · {profile.totalLearningMinutes}m
            </p>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Bar */}
        <header className="sticky top-0 z-20 h-16 bg-[#F8FAFC]/90 dark:bg-slate-950/90 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative max-w-md w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (e.target.value.trim() && activeTab !== 'learning' && activeTab !== 'dashboard') {
                    onSelectTab('learning');
                  }
                }}
                placeholder="Search resources, tutorials, or objectives..."
                aria-label="Search learning resources"
                className="w-full pl-9 pr-4 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-3 shrink-0">
            <button
              onClick={() => onSelectTab('explore')}
              className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Assessment
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
