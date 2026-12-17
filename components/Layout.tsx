import React, { useState } from 'react';

export interface TopNavItem {
  id: string;
  label: string;
  icon: string;
  active?: boolean;
  badge?: number;
  onClick: () => void;
}

export interface TopUserProfile {
  icon: string;
  label: string;
  subtitle?: string;
  onLogout: () => void;
}

interface LayoutProps {
  children: React.ReactNode;
  userRole?: 'student' | 'admin' | 'master' | null;
  menuItems?: TopNavItem[];
  userProfile?: TopUserProfile | null;
  onSync?: () => void;
  isSyncing?: boolean;
  lastSyncTime?: string | null;
}

export const Layout: React.FC<LayoutProps> = ({
  children,
  menuItems = [],
  userProfile = null,
  isSyncing = false
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const hasMenu = menuItems.length > 0;

  return (
    <div className="min-h-screen flex flex-col w-full">
      <header className="bg-slate-900 text-white shadow-sm border-b border-slate-800 sticky top-0 z-50 w-full">
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10">
          {/* Barra Superior Única: Esquerda = Logo | Centro = Menu Único | Direita = Usuário */}
          <div className="min-h-[64px] py-2.5 flex items-center justify-between gap-3 lg:gap-6">
            {/* Esquerda: Logo */}
            <div className="flex items-center space-x-2.5 shrink-0">
              <i className="fas fa-check-to-slot text-xl text-slate-300"></i>
              <span className="text-lg sm:text-xl font-black tracking-tight text-white">EDUVOTAÇÃO</span>
            </div>

            {/* Centro: Menu Único com Todas as Opções de Tela */}
            {hasMenu && (
              <nav
                aria-label="Menu principal"
                className="hidden lg:flex items-center justify-center flex-1 min-w-0 px-1"
              >
                <div className="inline-flex items-center gap-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700/80 max-w-full overflow-x-auto">
                  {menuItems.map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.onClick}
                      className={`px-2.5 xl:px-3.5 py-2 rounded-lg text-xs xl:text-[13px] flex items-center gap-1.5 xl:gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                        item.active
                          ? 'bg-white text-slate-900 font-bold shadow-xs'
                          : 'text-slate-300 hover:text-white hover:bg-slate-700/70 font-medium'
                      }`}
                    >
                      <i className={`fas ${item.icon} text-xs shrink-0`}></i>
                      <span>{item.label}</span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold leading-none shrink-0 ${
                            item.active ? 'bg-slate-900 text-white' : 'bg-slate-700 text-slate-200'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </nav>
            )}

            {/* Direita: Ícone do Usuário + Descrição Simples do Perfil + Sair */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {isSyncing && (
                <div className="hidden 2xl:flex items-center gap-1.5 bg-slate-800 px-2.5 py-1.5 rounded-lg text-[11px] text-slate-300 border border-slate-700">
                  <i className="fas fa-circle-notch animate-spin text-slate-300"></i>
                  <span>Sincronizando...</span>
                </div>
              )}

              {userProfile ? (
                <div className="flex items-center gap-2 sm:gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-200 shrink-0"
                      title={`${userProfile.label}${userProfile.subtitle ? ` — ${userProfile.subtitle}` : ''}`}
                    >
                      <i className={`fas ${userProfile.icon} text-sm`}></i>
                    </div>
                    <div className="hidden sm:flex lg:hidden xl:flex flex-col leading-tight min-w-0">
                      <span className="text-xs font-bold text-white truncate max-w-[130px]">
                        {userProfile.label}
                      </span>
                      {userProfile.subtitle && (
                        <span
                          className="text-[11px] text-slate-400 truncate max-w-[140px] 2xl:max-w-[175px]"
                          title={userProfile.subtitle}
                        >
                          {userProfile.subtitle}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={userProfile.onLogout}
                    className="px-2.5 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
                    title="Sair do sistema"
                    aria-label="Sair do sistema"
                  >
                    <i className="fas fa-sign-out-alt"></i>
                    <span className="hidden 2xl:inline">Sair</span>
                  </button>

                  {hasMenu && (
                    <button
                      type="button"
                      onClick={() => setIsMobileMenuOpen(prev => !prev)}
                      className="lg:hidden w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      aria-label={isMobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
                      aria-expanded={isMobileMenuOpen}
                    >
                      <i className={`fas ${isMobileMenuOpen ? 'fa-times' : 'fa-bars'} text-sm`}></i>
                    </button>
                  )}
                </div>
              ) : (
                <div className="text-xs font-medium hidden lg:block text-slate-400">
                  Portal de Votação Estudantil
                </div>
              )}
            </div>
          </div>

          {/* Menu Responsivo (Mobile / Tablet) */}
          {hasMenu && isMobileMenuOpen && (
            <div className="lg:hidden pb-3 pt-2 border-t border-slate-800 space-y-2 animate-fadeIn">
              {userProfile && (
                <div className="sm:hidden flex items-center justify-between px-2 py-1.5 bg-slate-800/60 rounded-lg border border-slate-800">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{userProfile.label}</p>
                    {userProfile.subtitle && (
                      <p className="text-[11px] text-slate-400 truncate">{userProfile.subtitle}</p>
                    )}
                  </div>
                </div>
              )}
              <nav aria-label="Menu principal móvel" className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {menuItems.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      item.onClick();
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      item.active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'bg-slate-800/70 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <i className={`fas ${item.icon} text-xs shrink-0`}></i>
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold shrink-0 ${
                          item.active ? 'bg-slate-900 text-white' : 'bg-slate-700 text-slate-200'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </nav>
            </div>
          )}
        </div>
      </header>

      <main className="flex-grow w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8">
        {children}
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 w-full">
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 text-center text-slate-500 text-sm space-y-1">
          <p>&copy; {new Date().getFullYear()} EDUVOTAÇÃO. Portal de Decisão e Participação Escolar.</p>
          <p>
            <a
              href="https://www.deleonfreelancer.com.br"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-600 hover:text-slate-900 font-medium underline underline-offset-2 transition-colors"
            >
              De leon Freelancer
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
};

