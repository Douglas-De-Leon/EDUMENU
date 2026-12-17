import React, { useState, useMemo, useEffect } from 'react';
import { MealOption, VotingSession } from '../types';
import {
  dbSaveCategory,
  dbDeleteCategory,
  dbClearAllCategories,
  dbSubscribeCategories
} from '../services/databaseService';
import { getSessionTimingStatus } from '../utils/votingStatus';

interface VotingManagementProps {
  mealOptions: MealOption[];
  votingSessions: VotingSession[];
  onAddVotingSession: (session: VotingSession) => Promise<boolean> | void;
  onUpdateVotingSession: (session: VotingSession) => Promise<void> | void;
  onDeleteVotingSession: (id: string) => Promise<void> | void;
  onNavigateToOptions?: () => void;
  onAddMeal?: (meal: MealOption) => void;
}

export const VotingManagement: React.FC<VotingManagementProps> = ({
  mealOptions,
  votingSessions,
  onAddVotingSession,
  onUpdateVotingSession,
  onDeleteVotingSession,
  onAddMeal
}) => {
  const getTodayStr = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  // Categorias carregadas exclusivamente do banco de dados Firestore em tempo real
  const [dbCategories, setDbCategories] = useState<string[]>([]);

  useEffect(() => {
    try {
      localStorage.removeItem('voting_categories');
    } catch (e) {}

    const unsubscribe = dbSubscribeCategories(cats => {
      setDbCategories(cats);
    });
    return () => unsubscribe();
  }, []);

  // Lista normalizada contendo apenas as categorias cadastradas no banco de dados
  const allAvailableCategories = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of dbCategories) {
      if (!c) continue;
      const trimmed = c.trim();
      const key = trimmed.toUpperCase();
      if (trimmed && !map.has(key)) {
        map.set(key, trimmed);
      }
    }
    return Array.from(map.values());
  }, [dbCategories]);

  // Estado do Formulário
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('');
  const [isCreatingNewCategory, setIsCreatingNewCategory] = useState(false);
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [confirmClearCategories, setConfirmClearCategories] = useState(false);
  const [votingDate, setVotingDate] = useState<string>(getTodayStr);
  const [closingTime, setClosingTime] = useState<string>('17:00');
  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([]);
  const [currentSelectedDropdownOption, setCurrentSelectedDropdownOption] = useState<string>('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<VotingSession | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [statusFilterTab, setStatusFilterTab] = useState<'all' | 'active_today' | 'upcoming' | 'finalized'>('all');

  const openCreateModal = () => {
    setEditingSession(null);
    setTitle('');
    setDescription('');
    setCategory(allAvailableCategories[0] || '');
    setVotingDate(getTodayStr());
    setClosingTime('17:00');
    setSelectedOptionIds([]);
    setCurrentSelectedDropdownOption('');
    setFormError(null);
    setConfirmClearCategories(false);
    setIsCreatingNewCategory(false);
    setCustomCategoryInput('');
    setShowAddOptionForm(false);
    setIsCreateModalOpen(true);
  };

  const openEditModal = (session: VotingSession) => {
    setEditingSession(session);
    setTitle(session.title || '');
    setDescription(session.description || '');
    const matchedDbCat = allAvailableCategories.find(
      c => c.trim().toUpperCase() === (session.category || '').trim().toUpperCase()
    );
    setCategory(matchedDbCat || session.category || allAvailableCategories[0] || '');
    setVotingDate(session.date || getTodayStr());
    setClosingTime(session.closingTime || '');
    setSelectedOptionIds(Array.isArray(session.optionIds) ? [...session.optionIds] : []);
    setCurrentSelectedDropdownOption('');
    setFormError(null);
    setConfirmClearCategories(false);
    setIsCreatingNewCategory(false);
    setCustomCategoryInput('');
    setShowAddOptionForm(false);
    setIsCreateModalOpen(true);
  };

  const closeCreateModal = () => {
    if (isSubmitting) return;
    setIsCreateModalOpen(false);
    setEditingSession(null);
    setFormError(null);
    setConfirmClearCategories(false);
  };

  useEffect(() => {
    if (!isCreateModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        setIsCreateModalOpen(false);
        setEditingSession(null);
        setFormError(null);
        setConfirmClearCategories(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCreateModalOpen, isSubmitting]);

  useEffect(() => {
    if (allAvailableCategories.length === 0) {
      if (category) setCategory('');
      if (filterCategory !== 'all') setFilterCategory('all');
      return;
    }

    const existsInDb = allAvailableCategories.some(
      c => c.trim().toUpperCase() === category.trim().toUpperCase()
    );
    if (!category || !existsInDb) {
      setCategory(allAvailableCategories[0]);
    }

    if (
      filterCategory !== 'all' &&
      !allAvailableCategories.some(
        c => c.trim().toUpperCase() === filterCategory.trim().toUpperCase()
      )
    ) {
      setFilterCategory('all');
    }
  }, [allAvailableCategories, category, filterCategory]);

  // Estado de criação de opção inline
  const [showAddOptionForm, setShowAddOptionForm] = useState(false);
  const [newOptionName, setNewOptionName] = useState('');
  const [newOptionDesc, setNewOptionDesc] = useState('');
  const [newOptionIdent, setNewOptionIdent] = useState('');

  // Modal de reutilização em dias diferentes
  const [reuseModalSession, setReuseModalSession] = useState<VotingSession | null>(null);
  const [reuseTargetDate, setReuseTargetDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  });
  const [reuseClosingTime, setReuseClosingTime] = useState<string>('17:00');
  const [reuseTitle, setReuseTitle] = useState('');

  const getCategoryLabel = (cat: string) => {
    if (!cat || !cat.trim()) return 'Sem categoria';
    return cat.trim();
  };

  // Opções habilitadas para a categoria selecionada (comparação case-insensitive)
  const enabledOptionsForCategory = useMemo(() => {
    if (!category) return [];
    const targetKey = category.trim().toUpperCase();
    return mealOptions.filter(m => m.category?.trim().toUpperCase() === targetKey && m.active !== false);
  }, [mealOptions, category]);

  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat);
    setIsCreatingNewCategory(false);
    setCurrentSelectedDropdownOption('');
    const targetKey = newCat.trim().toUpperCase();
    const validIds = mealOptions
      .filter(m => m.category?.trim().toUpperCase() === targetKey && m.active !== false)
      .map(m => m.id);
    setSelectedOptionIds(prev => prev.filter(id => validIds.includes(id)));
    setFormError(null);
  };

  const handleApplyCustomCategory = async () => {
    const trimmed = customCategoryInput.trim();
    if (!trimmed) return;

    try {
      await dbSaveCategory(trimmed);
    } catch (err) {
      console.warn('Aviso ao salvar categoria no banco:', err);
    }

    setDbCategories(prev => {
      if (prev.some(c => c.trim().toUpperCase() === trimmed.toUpperCase())) return prev;
      return [...prev, trimmed];
    });

    setCategory(trimmed);
    setIsCreatingNewCategory(false);
    setCustomCategoryInput('');
    setFormError(null);
  };

  const handleDeleteCategory = async (catToDelete: string) => {
    if (!catToDelete) return;
    try {
      await dbDeleteCategory(catToDelete);
    } catch (err) {
      console.warn('Aviso ao deletar categoria do banco:', err);
    }

    const updated = dbCategories.filter(c => c.trim().toUpperCase() !== catToDelete.trim().toUpperCase());
    setDbCategories(updated);

    if (filterCategory !== 'all' && filterCategory.trim().toUpperCase() === catToDelete.trim().toUpperCase()) {
      setFilterCategory('all');
    }
    setCategory(updated.length > 0 ? updated[0] : '');
  };

  const handleClearAllCategories = async () => {
    try {
      await dbClearAllCategories();
    } catch (err) {
      console.warn('Aviso ao limpar categorias:', err);
    }

    setDbCategories([]);
    setFilterCategory('all');
    setCategory('');
    setIsCreatingNewCategory(true);
    setConfirmClearCategories(false);
    setFormError(null);
  };

  const handleAddOptionFromDropdown = (optionIdToAdd?: string) => {
    const idToAdd = optionIdToAdd || currentSelectedDropdownOption;
    if (!idToAdd) return;
    if (!selectedOptionIds.includes(idToAdd)) {
      setSelectedOptionIds(prev => [...prev, idToAdd]);
    }
    setCurrentSelectedDropdownOption('');
    setFormError(null);
  };

  const handleRemoveOption = (idToRemove: string) => {
    setSelectedOptionIds(prev => prev.filter(id => id !== idToRemove));
  };

  const createOptionObject = (): MealOption => {
    const newId = 'opt_' + Date.now().toString() + '_' + Math.random().toString(36).substring(2, 7);
    return {
      id: newId,
      name: newOptionName.trim(),
      description: newOptionDesc.trim() || 'Opção cadastrada diretamente na votação',
      category: category as any,
      calories: newOptionIdent.trim(),
      active: true
    };
  };

  const handleCreateAndAttachOption = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOptionName.trim()) {
      setFormError('Informe o nome da nova opção.');
      return;
    }

    const newMeal = createOptionObject();
    if (onAddMeal) {
      onAddMeal(newMeal);
    }

    setSelectedOptionIds(prev => [...prev, newMeal.id]);
    setNewOptionName('');
    setNewOptionDesc('');
    setNewOptionIdent('');
    setShowAddOptionForm(false);
    setFormError(null);
  };

  const setQuickDate = (offsetDays: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const dateStr = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    setVotingDate(dateStr);
  };

  // Criação e salvamento da votação
  const handleCreateVoting = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const effectiveCategory = isCreatingNewCategory && customCategoryInput.trim()
      ? customCategoryInput.trim()
      : category.trim();

    if (!votingDate) {
      setFormError('Por favor, selecione uma data específica para a votação.');
      return;
    }
    if (!effectiveCategory) {
      setFormError('Por favor, selecione ou cadastre uma categoria usando o botão "Adicionar nova categoria".');
      return;
    }

    // Se o usuário digitou uma opção no formulário inline aberto e clicou direto em criar votação, inclui automaticamente
    let finalOptionIds = [...selectedOptionIds];
    if (showAddOptionForm && newOptionName.trim()) {
      const pendingMeal = createOptionObject();
      if (onAddMeal) {
        onAddMeal({ ...pendingMeal, category: effectiveCategory as any });
      }
      finalOptionIds.push(pendingMeal.id);
      setNewOptionName('');
      setNewOptionDesc('');
      setNewOptionIdent('');
      setShowAddOptionForm(false);
    }

    if (finalOptionIds.length === 0) {
      setFormError('Selecione ou adicione pelo menos uma opção de voto na cédula (Etapa 4) antes de cadastrar a votação.');
      return;
    }

    if (isCreatingNewCategory && customCategoryInput.trim()) {
      await handleApplyCustomCategory();
    }

    const defaultTitle = title.trim() || `Votação de ${getCategoryLabel(effectiveCategory)} - ${new Date(votingDate + 'T12:00:00').toLocaleDateString('pt-BR')}`;

    const cleanDesc = description.trim();
    const cleanClosing = closingTime.trim();

    setIsSubmitting(true);
    try {
      if (editingSession) {
        const updatedSession: VotingSession = {
          id: editingSession.id,
          title: defaultTitle,
          ...(cleanDesc ? { description: cleanDesc } : {}),
          category: effectiveCategory,
          date: votingDate,
          ...(cleanClosing ? { closingTime: cleanClosing } : {}),
          optionIds: Array.from(new Set(finalOptionIds)),
          active: editingSession.active,
          ...(editingSession.parentSessionId ? { parentSessionId: editingSession.parentSessionId } : {}),
          ...(editingSession.schoolId ? { schoolId: editingSession.schoolId } : {}),
          createdAt: editingSession.createdAt || new Date().toISOString()
        };

        await onUpdateVotingSession(updatedSession);
        setFormSuccess(`Votação "${defaultTitle}" atualizada com sucesso.`);
      } else {
        const newSession: VotingSession = {
          id: 'session_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
          title: defaultTitle,
          ...(cleanDesc ? { description: cleanDesc } : {}),
          category: effectiveCategory,
          date: votingDate,
          ...(cleanClosing ? { closingTime: cleanClosing } : {}),
          optionIds: Array.from(new Set(finalOptionIds)),
          active: true,
          createdAt: new Date().toISOString()
        };

        await onAddVotingSession(newSession);
        setFilterCategory('all');
        setStatusFilterTab('all');
        setFormSuccess(`Votação "${defaultTitle}" cadastrada e exibida na lista.`);
      }

      // Limpa o formulário e fecha o card modal após confirmar
      setTitle('');
      setDescription('');
      setSelectedOptionIds([]);
      setCurrentSelectedDropdownOption('');
      setFormError(null);
      setEditingSession(null);
      setIsCreateModalOpen(false);
      setTimeout(() => setFormSuccess(null), 5000);
    } catch (err: any) {
      setFormError(err?.message || 'Não foi possível salvar a votação. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reutilizar / Medir em Novo Dia
  const handleConfirmReuse = async () => {
    if (!reuseModalSession || !reuseTargetDate) return;

    const baseTitle = reuseTitle.trim() || reuseModalSession.title;
    const [y, m, d] = reuseTargetDate.split('-').map(Number);
    const targetDateBR = new Date(y, m - 1, d).toLocaleDateString('pt-BR');
    const cleanClosing = reuseClosingTime.trim() || reuseModalSession.closingTime;

    const newReusedSession: VotingSession = {
      id: 'session_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      title: `${baseTitle} (Medição ${targetDateBR})`,
      ...(reuseModalSession.description ? { description: reuseModalSession.description } : {}),
      category: reuseModalSession.category,
      date: reuseTargetDate,
      ...(cleanClosing ? { closingTime: cleanClosing } : {}),
      optionIds: [...reuseModalSession.optionIds],
      active: true,
      parentSessionId: reuseModalSession.parentSessionId || reuseModalSession.id,
      createdAt: new Date().toISOString()
    };

    await onAddVotingSession(newReusedSession);
    setFilterCategory('all');
    setStatusFilterTab('all');
    setReuseModalSession(null);
    setReuseTitle('');
  };

  const handleToggleActive = (session: VotingSession) => {
    onUpdateVotingSession({
      ...session,
      active: !session.active
    });
  };

  const statusCounts = useMemo(() => {
    let activeToday = 0;
    let upcoming = 0;
    let finalized = 0;

    votingSessions.forEach(s => {
      const timing = getSessionTimingStatus(s);
      if (timing.isFinalized) finalized++;
      else if (timing.isFutureDay) upcoming++;
      else if (timing.isToday && !timing.isTimeExpired && s.active) activeToday++;
    });

    return {
      all: votingSessions.length,
      activeToday,
      upcoming,
      finalized
    };
  }, [votingSessions]);

  const filteredSessions = useMemo(() => {
    let list = [...votingSessions];

    if (statusFilterTab === 'active_today') {
      list = list.filter(s => {
        const t = getSessionTimingStatus(s);
        return t.isToday && !t.isTimeExpired && s.active;
      });
    } else if (statusFilterTab === 'upcoming') {
      list = list.filter(s => {
        const t = getSessionTimingStatus(s);
        return t.isFutureDay && !t.isFinalized;
      });
    } else if (statusFilterTab === 'finalized') {
      list = list.filter(s => {
        const t = getSessionTimingStatus(s);
        return t.isFinalized;
      });
    }

    if (filterCategory !== 'all') {
      list = list.filter(s => s.category?.trim().toUpperCase() === filterCategory.trim().toUpperCase());
    }

    return list.sort((a, b) => {
      const dateCmp = (b.date || '').localeCompare(a.date || '');
      if (dateCmp !== 0) return dateCmp;
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
  }, [votingSessions, statusFilterTab, filterCategory]);

  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return 'Data não definida';
    const [year, month, day] = dateStr.split('-').map(Number);
    const dateObj = new Date(year, month - 1, day);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(dateObj);
    target.setHours(0, 0, 0, 0);

    const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    const formatted = dateObj.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

    if (diffDays === 0) return `${formatted} (Hoje)`;
    if (diffDays === 1) return `${formatted} (Amanhã)`;
    if (diffDays === -1) return `${formatted} (Ontem)`;
    if (diffDays > 1) return `${formatted} (em ${diffDays} dias)`;
    return `${formatted} (Encerrada)`;
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Modal de Confirmação de Exclusão */}
      {sessionToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-200 space-y-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-rose-50 text-rose-600 border border-rose-200 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl">
                <i className="fas fa-trash-alt"></i>
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Excluir Votação?</h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                Esta ação removerá esta sessão de votação agendada. Os votos já registrados no banco histórico permanecerão arquivados.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setSessionToDelete(null)}
                className="flex-1 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors text-sm cursor-pointer"
              >
                Voltar
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteVotingSession(sessionToDelete);
                  setSessionToDelete(null);
                }}
                className="flex-1 px-4 py-3 bg-rose-700 hover:bg-rose-800 text-white font-bold rounded-xl transition-colors text-sm cursor-pointer"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Reutilizar Votação para Outro Dia */}
      {reuseModalSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-200 space-y-6 animate-scaleIn">
            <div>
              <div className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider mb-2 border border-slate-200">
                <i className="fas fa-redo-alt"></i> Mensuração em Dias Diferentes
              </div>
              <h3 className="text-xl font-black text-slate-900">
                Reutilizar Votação para Novo Dia
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Programe esta mesma votação com as mesmas opções de votos ({reuseModalSession.optionIds.length} opções) para ser mensurada em uma nova data. A <strong>regra de presença em sala de aula</strong> será exigida para os alunos na nova data escolhida.
              </p>
            </div>

            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Votação Base:</span>
              <p className="font-bold text-slate-800">{reuseModalSession.title}</p>
              <p className="text-slate-500">Categoria: <strong>{getCategoryLabel(reuseModalSession.category)}</strong></p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-600 uppercase tracking-wider block mb-1">
                    Nova Data da Medição:
                  </label>
                  <input
                    type="date"
                    value={reuseTargetDate}
                    onChange={e => setReuseTargetDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-bold text-slate-800 focus:ring-2 focus:ring-slate-400 outline-none font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-600 uppercase tracking-wider block mb-1">
                    Horário Limite de Bloqueio:
                  </label>
                  <input
                    type="time"
                    value={reuseClosingTime}
                    onChange={e => setReuseClosingTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-bold text-slate-800 focus:ring-2 focus:ring-slate-400 outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-black text-slate-600 uppercase tracking-wider block mb-1">
                  Título Personalizado (Opcional):
                </label>
                <input
                  type="text"
                  placeholder={reuseModalSession.title}
                  value={reuseTitle}
                  onChange={e => setReuseTitle(e.target.value)}
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-slate-400 outline-none"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setReuseModalSession(null)}
                className="flex-1 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors text-sm cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmReuse}
                className="flex-1 px-4 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition-all text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <i className="fas fa-calendar-check"></i>
                Agendar Medição
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Card Modal: Criar Nova Votação */}
      {isCreateModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm animate-fadeIn p-4 overflow-y-auto"
          onClick={closeCreateModal}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200/80 overflow-hidden max-h-[92vh] flex flex-col animate-scaleIn"
            onClick={e => e.stopPropagation()}
          >
            {/* Cabeçalho do Card */}
            <div className="bg-slate-900 text-white p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center text-lg text-white shrink-0">
                  <i className={`fas ${editingSession ? 'fa-edit' : 'fa-layer-group'}`}></i>
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg sm:text-xl font-black tracking-tight text-white">
                      {editingSession ? 'Editar Votação' : 'Criar Nova Votação'}
                    </h3>
                    <span className="text-[10px] bg-slate-800 text-slate-200 border border-slate-700 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                      {editingSession ? 'Em Edição' : 'Cadastro Unificado'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {editingSession
                      ? 'Atualize título, data, horário de bloqueio, categoria ou opções da cédula.'
                      : 'Cadastre a votação, crie categorias personalizadas e adicione uma ou mais opções na cédula.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeCreateModal}
                disabled={isSubmitting}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 ml-2"
                title="Fechar"
              >
                <i className="fas fa-times text-xs"></i>
              </button>
            </div>

            {/* Corpo / Formulário */}
            <form onSubmit={handleCreateVoting} className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-start gap-2 animate-shake">
                  <i className="fas fa-exclamation-circle text-base mt-0.5 shrink-0"></i>
                  <span>{formError}</span>
                </div>
              )}

              {/* 1. Seleção & Criação de Categoria */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center gap-2 flex-wrap">
                  <label className="text-xs font-black text-slate-600 uppercase tracking-wider block">
                    1. Categoria da Votação
                  </label>
                  <div className="flex items-center gap-2">
                    {allAvailableCategories.length > 0 && !isCreatingNewCategory && !confirmClearCategories && (
                      <button
                        type="button"
                        onClick={() => setConfirmClearCategories(true)}
                        className="text-[10px] font-bold text-slate-500 hover:text-rose-700 transition-colors flex items-center gap-1 cursor-pointer"
                        title="Limpar categorias do banco de dados"
                      >
                        <i className="fas fa-trash-alt text-[9px]"></i>
                        Limpar Categorias
                      </button>
                    )}
                    {confirmClearCategories && (
                      <span className="inline-flex items-center gap-1.5 text-[10px] bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-lg">
                        <span className="font-bold text-slate-700">Confirmar?</span>
                        <button
                          type="button"
                          onClick={handleClearAllCategories}
                          className="font-black text-rose-700 hover:underline cursor-pointer"
                        >
                          Sim
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearCategories(false)}
                          className="font-bold text-slate-500 hover:underline cursor-pointer"
                        >
                          Não
                        </button>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsCreatingNewCategory(prev => !prev)}
                      className="text-xs font-bold text-slate-700 hover:text-slate-900 flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <i className={`fas ${isCreatingNewCategory ? 'fa-times' : 'fa-plus'}`}></i>
                      <span>{isCreatingNewCategory ? 'Selecionar existente' : 'Adicionar nova categoria'}</span>
                    </button>
                  </div>
                </div>

                {!isCreatingNewCategory ? (
                  allAvailableCategories.length > 0 ? (
                    <div className="flex gap-2">
                      <select
                        className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-400 outline-none text-sm font-semibold text-slate-800"
                        value={category}
                        onChange={e => handleCategoryChange(e.target.value)}
                        required
                      >
                        {allAvailableCategories.map(cat => (
                          <option key={cat} value={cat}>
                            {getCategoryLabel(cat)}
                          </option>
                        ))}
                      </select>
                      {category && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(category)}
                          title={`Excluir categoria "${category}" do banco de dados`}
                          className="px-3 py-2.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors border border-slate-200 shrink-0 cursor-pointer"
                        >
                          <i className="fas fa-trash-alt text-xs"></i>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 flex items-center justify-between">
                      <span>Nenhuma categoria cadastrada.</span>
                      <button
                        type="button"
                        onClick={() => setIsCreatingNewCategory(true)}
                        className="font-bold text-slate-800 hover:text-slate-950 flex items-center gap-1 ml-2 shrink-0 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs cursor-pointer"
                      >
                        <i className="fas fa-plus"></i>
                        <span>Adicionar nova categoria</span>
                      </button>
                    </div>
                  )
                ) : (
                  <div className="flex gap-2 animate-fadeIn">
                    <input
                      type="text"
                      value={customCategoryInput}
                      onChange={e => setCustomCategoryInput(e.target.value)}
                      placeholder="Nome da nova categoria (Ex: Almoço Saudável, Projetos...)"
                      className="flex-1 px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-slate-400 outline-none shadow-xs"
                      autoFocus
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleApplyCustomCategory();
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleApplyCustomCategory}
                      disabled={!customCategoryInput.trim()}
                      className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-bold rounded-xl text-xs transition-colors shrink-0 flex items-center gap-1.5 cursor-pointer"
                    >
                      <i className="fas fa-check"></i>
                      <span>Salvar</span>
                    </button>
                  </div>
                )}
              </div>

              {/* 2. Data e Horário de Bloqueio */}
              <div className="space-y-3 p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-black text-slate-700 uppercase tracking-wider block">
                        2. Data da Votação
                      </label>
                      <span className="text-[10px] text-slate-500 font-bold uppercase">Obrigatório</span>
                    </div>
                    <input
                      type="date"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-400 outline-none text-xs font-bold text-slate-800 font-mono shadow-2xs"
                      value={votingDate}
                      onChange={e => {
                        setVotingDate(e.target.value);
                        setFormError(null);
                      }}
                      required
                    />
                    <div className="flex gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setQuickDate(0)}
                        className="text-[10px] font-bold px-2 py-0.5 bg-white hover:bg-slate-100 text-slate-600 rounded-md border border-slate-200 transition-colors cursor-pointer"
                      >
                        Hoje
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickDate(1)}
                        className="text-[10px] font-bold px-2 py-0.5 bg-white hover:bg-slate-100 text-slate-600 rounded-md border border-slate-200 transition-colors cursor-pointer"
                      >
                        Amanhã
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickDate(7)}
                        className="text-[10px] font-bold px-2 py-0.5 bg-white hover:bg-slate-100 text-slate-600 rounded-md border border-slate-200 transition-colors cursor-pointer"
                      >
                        Em 7 dias
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-black text-slate-700 uppercase tracking-wider block">
                        Horário de Bloqueio
                      </label>
                      <span className="text-[10px] text-slate-500 font-bold uppercase">Automático</span>
                    </div>
                    <input
                      type="time"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-400 outline-none text-xs font-bold text-slate-800 font-mono shadow-2xs"
                      value={closingTime}
                      onChange={e => setClosingTime(e.target.value)}
                      placeholder="17:00"
                    />
                    <div className="flex gap-1.5 pt-0.5">
                      {['12:00', '14:30', '17:00', '22:00'].map(t => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setClosingTime(t)}
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border transition-colors cursor-pointer ${
                            closingTime === t ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-2.5 bg-white border border-slate-200 rounded-xl flex items-start gap-2 text-[11px] text-slate-700 leading-relaxed">
                  <i className="fas fa-clock text-slate-500 text-xs mt-0.5 shrink-0"></i>
                  <span>
                    <strong>Regra de Bloqueio:</strong> Ao atingir <strong>{closingTime || 'o fim do dia'}</strong> no dia <strong>{votingDate ? votingDate.split('-').reverse().join('/') : 'selecionado'}</strong>, a votação será bloqueada para os estudantes. Ao finalizar o dia, será automaticamente ocultada e arquivada na aba <strong>"Votações Finalizadas"</strong>.
                  </span>
                </div>
              </div>

              {/* 3. Título */}
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-600 uppercase tracking-wider block">
                  3. Título da Votação
                </label>
                <input
                  type="text"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-400 outline-none text-sm placeholder:text-slate-400 font-medium text-slate-800"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder={category ? `Ex: Votação de ${getCategoryLabel(category)}` : 'Ex: Votação Escolar'}
                />
              </div>

              {/* 4. Opções de Voto da Cédula */}
              <div className="pt-3 border-t border-slate-200/80 space-y-3">
                <div className="flex justify-between items-center gap-2 flex-wrap">
                  <div>
                    <label className="text-xs font-black text-slate-700 uppercase tracking-wider block">
                      4. Opções de Voto da Cédula
                    </label>
                    <span className="text-[11px] text-slate-400">
                      Crie opções no ato ou selecione as já cadastradas:
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAddOptionForm(prev => !prev)}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <i className={`fas ${showAddOptionForm ? 'fa-minus' : 'fa-plus'}`}></i>
                    <span>{showAddOptionForm ? 'Fechar Cadastro' : 'Adicionar Opção na Cédula'}</span>
                  </button>
                </div>

                {showAddOptionForm && (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 animate-fadeIn">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                        <i className="fas fa-plus-circle text-slate-600"></i>
                        Nova Opção de Voto / Prato
                      </span>
                      <span className="text-[10px] text-slate-600 font-bold bg-white px-2 py-0.5 rounded-full border border-slate-200">
                        Categoria: {getCategoryLabel(category)}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <input
                        type="text"
                        placeholder="Nome da Opção / Prato / Candidato (Ex: Carne Vermelha, Chapa 1...)"
                        value={newOptionName}
                        onChange={e => setNewOptionName(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-slate-400 outline-none"
                      />

                      <input
                        type="text"
                        placeholder="Identificador / Calorias (Ex: 450 kcal, Nº 10)"
                        value={newOptionIdent}
                        onChange={e => setNewOptionIdent(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-slate-400 outline-none"
                      />

                      <textarea
                        placeholder="Descrição, ingredientes ou propostas..."
                        value={newOptionDesc}
                        onChange={e => setNewOptionDesc(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-slate-400 outline-none h-16 placeholder:text-slate-400"
                      />

                      <button
                        type="button"
                        onClick={handleCreateAndAttachOption}
                        disabled={!newOptionName.trim()}
                        className="w-full py-2.5 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <i className="fas fa-check"></i>
                        Salvar e Incluir Nesta Votação
                      </button>
                    </div>
                  </div>
                )}

                {enabledOptionsForCategory.length > 0 && (
                  <div className="flex gap-2">
                    <select
                      className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-400 outline-none text-xs font-medium text-slate-800"
                      value={currentSelectedDropdownOption}
                      onChange={e => {
                        const val = e.target.value;
                        setCurrentSelectedDropdownOption(val);
                        if (val) handleAddOptionFromDropdown(val);
                      }}
                    >
                      <option value="">Selecione uma opção já cadastrada...</option>
                      {enabledOptionsForCategory.map(opt => {
                        const isAlreadySelected = selectedOptionIds.includes(opt.id);
                        return (
                          <option key={opt.id} value={opt.id} disabled={isAlreadySelected}>
                            {opt.name} {opt.calories ? `(${opt.calories})` : ''} {isAlreadySelected ? '✓ (Incluído)' : ''}
                          </option>
                        );
                      })}
                    </select>

                    <button
                      type="button"
                      onClick={() => handleAddOptionFromDropdown()}
                      disabled={!currentSelectedDropdownOption || selectedOptionIds.includes(currentSelectedDropdownOption)}
                      className="px-3 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer"
                    >
                      <i className="fas fa-plus"></i>
                    </button>
                  </div>
                )}

                {/* Lista de opções selecionadas */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-wider text-slate-400">
                    <span>Opções na Cédula ({selectedOptionIds.length}):</span>
                    {selectedOptionIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedOptionIds([])}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        Limpar
                      </button>
                    )}
                  </div>

                  {selectedOptionIds.length > 0 ? (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {selectedOptionIds.map(optId => {
                        const opt = mealOptions.find(m => m.id === optId);
                        if (!opt) return null;
                        return (
                          <div
                            key={opt.id}
                            className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          >
                            <div className="flex items-center gap-2 overflow-hidden">
                              <span className="w-2 h-2 rounded-full bg-slate-600 shrink-0"></span>
                              <div className="truncate">
                                <span className="font-bold text-slate-800 block truncate">{opt.name}</span>
                                {opt.calories && (
                                  <span className="text-[10px] text-slate-400 font-mono">ID: {opt.calories}</span>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveOption(opt.id)}
                              className="text-slate-400 hover:text-rose-600 p-1 transition-colors shrink-0 cursor-pointer"
                              title="Remover da cédula"
                            >
                              <i className="fas fa-times"></i>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400 italic bg-slate-50/70 p-3 rounded-xl border border-dashed border-slate-200 text-center">
                      Nenhuma opção incluída ainda. Crie uma nova opção acima ou selecione uma existente.
                    </p>
                  )}
                </div>
              </div>

              {/* 5. Descrição */}
              <div className="space-y-1">
                <label className="text-xs font-black text-slate-600 uppercase tracking-wider block">
                  5. Descrição / Instruções aos Alunos (Opcional)
                </label>
                <textarea
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-400 outline-none text-xs h-18 placeholder:text-slate-400"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Ex: Refeição do dia com sobremesa inclusa..."
                />
              </div>

              {/* Botões de Ação */}
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeCreateModal}
                  disabled={isSubmitting}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-bold rounded-xl transition-all text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold rounded-xl shadow-sm transition-all active:scale-95 text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <i className="fas fa-circle-notch fa-spin"></i>
                      <span>{editingSession ? 'Salvando Alterações...' : 'Salvando Votação...'}</span>
                    </>
                  ) : (
                    <>
                      <i className={`fas ${editingSession ? 'fa-save' : 'fa-check-circle'}`}></i>
                      <span>{editingSession ? 'Salvar Alterações' : 'Criar e Agendar Votação'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LISTA EM LARGURA TOTAL: Votações Cadastradas e Agendadas */}
      <section className="w-full min-w-0 bg-white p-5 sm:p-7 rounded-3xl border border-slate-200/90 shadow-sm space-y-5">
        <div className="space-y-3.5">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-100">
            <div className="min-w-0">
              <h3 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2 flex-wrap">
                <i className="fas fa-calendar-check text-slate-700"></i>
                <span>Votações Cadastradas e Agendadas</span>
                <span className="bg-slate-100 text-slate-700 border border-slate-200 text-xs px-2.5 py-0.5 rounded-full font-mono font-bold">
                  {filteredSessions.length} de {votingSessions.length}
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Votações abertas, agendadas e controle de bloqueio por horário e data
              </p>
            </div>

            <button
              type="button"
              onClick={openCreateModal}
              className="w-full sm:w-auto px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-sm transition-all active:scale-95 text-xs sm:text-sm flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <i className="fas fa-plus-circle"></i>
              <span>Criar Votação</span>
            </button>
          </div>

          {formSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-start justify-between gap-2 animate-fadeIn">
              <div className="flex items-start gap-2">
                <i className="fas fa-check-circle text-base mt-0.5 shrink-0"></i>
                <span>{formSuccess}</span>
              </div>
              <button
                type="button"
                onClick={() => setFormSuccess(null)}
                className="text-emerald-700 hover:text-emerald-900 p-0.5 cursor-pointer shrink-0"
                title="Fechar aviso"
              >
                <i className="fas fa-times text-xs"></i>
              </button>
            </div>
          )}

            {/* Filtro de Categorias */}
            <div className="w-full flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-50 rounded-2xl border border-slate-200">
              <span className="text-[11px] font-black text-slate-400 px-2 uppercase tracking-wider shrink-0 flex items-center gap-1">
                <i className="fas fa-filter text-[10px]"></i>
                <span>Categoria:</span>
              </span>
              <button
                type="button"
                onClick={() => setFilterCategory('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterCategory === 'all'
                    ? 'bg-slate-900 text-white shadow-xs font-black'
                    : 'text-slate-600 hover:text-slate-800 hover:bg-slate-200/60'
                }`}
              >
                Todas ({votingSessions.length})
              </button>
              {allAvailableCategories.map(cat => {
                const count = votingSessions.filter(s => s.category?.trim().toUpperCase() === cat.trim().toUpperCase()).length;
                const isSelected = filterCategory.trim().toUpperCase() === cat.trim().toUpperCase();
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilterCategory(isSelected ? 'all' : cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 text-white shadow-xs font-black'
                        : 'text-slate-600 hover:text-slate-800 hover:bg-slate-200/60'
                    }`}
                  >
                    <span>{getCategoryLabel(cat)}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                      isSelected ? 'bg-slate-700 text-white font-bold' : 'bg-slate-200 text-slate-700'
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Abas de Status */}
            <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-100/80 rounded-2xl border border-slate-200">
              <button
                type="button"
                onClick={() => setStatusFilterTab('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                  statusFilterTab === 'all'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Todas as Votações</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${statusFilterTab === 'all' ? 'bg-slate-700 text-white' : 'bg-slate-200/80 text-slate-700'}`}>
                  {statusCounts.all}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setStatusFilterTab('active_today')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                  statusFilterTab === 'active_today'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <i className="fas fa-play-circle text-[11px]"></i>
                <span>Ativas / Hoje</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${statusFilterTab === 'active_today' ? 'bg-slate-700 text-white' : 'bg-slate-200 text-slate-700'}`}>
                  {statusCounts.activeToday}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setStatusFilterTab('upcoming')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                  statusFilterTab === 'upcoming'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <i className="fas fa-calendar-alt text-[11px]"></i>
                <span>Agendadas (Futuras)</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${statusFilterTab === 'upcoming' ? 'bg-slate-700 text-white' : 'bg-slate-200 text-slate-700'}`}>
                  {statusCounts.upcoming}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setStatusFilterTab('finalized')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                  statusFilterTab === 'finalized'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <i className="fas fa-flag-checkered text-[11px]"></i>
                <span>Votações Finalizadas</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${statusFilterTab === 'finalized' ? 'bg-slate-700 text-white' : 'bg-slate-200 text-slate-700'}`}>
                  {statusCounts.finalized}
                </span>
              </button>
            </div>
          </div>

          {/* Lista de Cartões das Votações */}
          <div className="space-y-4">
            {filteredSessions.length > 0 ? (
              filteredSessions.map(session => {
                const includedOptions = mealOptions.filter(m => session.optionIds.includes(m.id));
                const timing = getSessionTimingStatus(session);

                return (
                  <div
                    key={session.id}
                    className={`w-full min-w-0 p-5 rounded-3xl border transition-all shadow-xs ${
                      timing.isFinalized
                        ? 'bg-slate-100/70 border-slate-300 opacity-90'
                        : session.active
                          ? 'bg-slate-50/70 border-slate-200/90 hover:border-slate-400'
                          : 'bg-slate-100/50 border-slate-200 opacity-75'
                    }`}
                  >
                    <div className="pb-3.5 border-b border-slate-200/70 w-full min-w-0">
                      <div className="space-y-1.5 w-full min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-slate-800 text-white tracking-wide shrink-0">
                            {getCategoryLabel(session.category)}
                          </span>

                          {timing.isPastDay ? (
                            <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-md bg-slate-200 text-slate-700 flex items-center gap-1 shrink-0">
                              <i className="fas fa-flag-checkered"></i> Votação Finalizada (Dia Encerrado)
                            </span>
                          ) : timing.isTimeExpired ? (
                            <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1 shrink-0">
                              <i className="fas fa-lock"></i> Bloqueada no Horário ({session.closingTime})
                            </span>
                          ) : !session.active ? (
                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-slate-200 text-slate-600 shrink-0">
                              Suspensa
                            </span>
                          ) : timing.isToday ? (
                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 shrink-0">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                              Aberta para Voto {session.closingTime ? `(até ${session.closingTime})` : ''}
                            </span>
                          ) : (
                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                              Agendada
                            </span>
                          )}

                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 font-mono shrink-0 flex items-center gap-1">
                            <i className="far fa-calendar-alt text-[9px] text-slate-500"></i>
                            <span>{formatDateDisplay(session.date)}</span>
                          </span>

                          {session.closingTime && !timing.isPastDay && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 font-mono shrink-0">
                              <i className="fas fa-clock text-[9px] mr-1"></i>
                              Bloqueio: {session.closingTime}
                            </span>
                          )}

                          {session.parentSessionId && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                              <i className="fas fa-link text-[9px] mr-1"></i> Medição Recorrente
                            </span>
                          )}
                        </div>

                        <h4 className="text-base sm:text-lg font-black text-slate-900 break-words leading-snug">
                          {session.title}
                        </h4>
                        {session.description && (
                          <p className="text-xs text-slate-600 break-words leading-relaxed">
                            {session.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Opções participantes */}
                    <div className="pt-3">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider">
                          Itens / Opções na Cédula ({includedOptions.length}):
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {includedOptions.map(opt => (
                          <span
                            key={opt.id}
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-xl border max-w-full break-words ${
                              opt.active !== false
                                ? 'bg-white text-slate-700 border-slate-200 shadow-2xs'
                                : 'bg-slate-200/70 text-slate-500 border-slate-300'
                            }`}
                          >
                            <span className="w-2 h-2 rounded-full bg-slate-500 shrink-0"></span>
                            <span className="break-words">{opt.name}</span>
                            {opt.calories && (
                              <span className="text-[10px] text-slate-400 font-mono shrink-0">({opt.calories})</span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Ações do Cartão */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-200/50">
                      <button
                        type="button"
                        onClick={() => {
                          setReuseModalSession(session);
                          setReuseTitle(session.title);
                        }}
                        className="text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Reutilizar esta votação com as mesmas opções para mensurar em outra data"
                      >
                        <i className="fas fa-redo-alt"></i>
                        Reutilizar em Outro Dia
                      </button>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(session)}
                          className="text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                          title="Editar dados, data, horário ou opções desta votação"
                        >
                          <i className="fas fa-pencil-alt"></i>
                          Editar
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleActive(session)}
                          className="text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <i className={`fas ${session.active ? 'fa-pause' : 'fa-play'}`}></i>
                          {session.active ? 'Pausar Votação' : 'Ativar Votação'}
                        </button>

                        <button
                          type="button"
                          onClick={() => setSessionToDelete(session.id)}
                          className="text-xs font-bold px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <i className="fas fa-trash"></i>
                          Excluir
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-16 px-4 border-2 border-dashed border-slate-200 rounded-3xl bg-slate-50/50">
                <div className="w-16 h-16 bg-slate-100 text-slate-500 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
                  <i className="fas fa-calendar-plus"></i>
                </div>
                <h4 className="text-base font-bold text-slate-700 mb-1">Nenhuma votação encontrada</h4>
                <p className="text-xs text-slate-400 max-w-sm mx-auto mb-5">
                  Clique no botão abaixo para cadastrar uma nova votação, criar opções na hora e agendar as datas de medição.
                </p>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-sm transition-all active:scale-95 text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <i className="fas fa-plus-circle"></i>
                  <span>Criar Votação</span>
                </button>
              </div>
            )}
          </div>
      </section>
    </div>
  );
};
