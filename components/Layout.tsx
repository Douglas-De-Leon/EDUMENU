
import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
  userRole?: 'student' | 'admin' | 'master' | null;
  onSync?: () => void;
  isSyncing?: boolean;
  lastSyncTime?: string | null;
}

export const Layout: React.FC<LayoutProps> = ({ 
  children,
  userRole,
  onSync,
  isSyncing = false,
  lastSyncTime
}) => {
  return (
    <div className="min-h-screen flex flex-col w-full">
      <header className="bg-slate-900 text-white shadow-sm border-b border-slate-800 sticky top-0 z-50 w-full">
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-3 sm:py-4 flex justify-between items-center gap-3">
          <div className="flex items-center space-x-2.5">
            <i className="fas fa-check-to-slot text-xl text-slate-300"></i>
            <span className="text-xl font-black tracking-tight">EDUVOTAÇÃO</span>
          </div>

          <div className="flex items-center gap-3">
            {isSyncing && (
              <div className="flex items-center gap-2 bg-slate-800 px-3 py-1.5 rounded-xl text-xs text-slate-200 border border-slate-700">
                <i className="fas fa-circle-notch animate-spin text-slate-300"></i>
                <span className="text-[11px] font-medium">Salvando no banco...</span>
              </div>
            )}
            <div className="text-xs font-medium hidden lg:block text-slate-400">
              Portal de Votação Estudantil
            </div>
          </div>
        </div>
      </header>

      <main className="flex-grow w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8">
        {children}
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 w-full">
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 text-center text-slate-500 text-sm">
          &copy; {new Date().getFullYear()} EDUVOTAÇÃO. Portal de Decisão e Participação Escolar.
        </div>
      </footer>
    </div>
  );
};

