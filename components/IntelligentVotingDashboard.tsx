import React, { useState, useMemo, useEffect } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell
} from 'recharts';
import { Selection, MealOption, Student, VotingSession, AttendanceRecord } from '../types';
import { dbSubscribeCategories } from '../services/databaseService';
import {
  BI_COLORS,
  ExecutiveKpiMosaic,
  DivergingBalanceChart,
  DivergingDatum,
  ProgressDonutCard,
  StudentDiagnosticsPanel,
  evaluateStudentsEngagement,
  formatPtNumber
} from './DashboardAnalyticsPrimitives';
import { generateVotingDashboardA4Pdf } from '../utils/pdfReportGenerator';

interface IntelligentVotingDashboardProps {
  selections: Selection[];
  mealOptions: MealOption[];
  votingSessions?: VotingSession[];
  students: Student[];
  attendanceRecords?: AttendanceRecord[];
  lastSync?: string | null;
  onRefresh?: () => void;
  isSyncing?: boolean;
}

const OPTION_BAR_COLORS = [
  '#0D9488',
  '#1E293B',
  '#0F766E',
  '#334155',
  '#14B8A6',
  '#475569',
  '#64748B',
  '#94A3B8'
];

const CustomYAxisTick: React.FC<any> = ({ x, y, payload }) => {
  const fullText = String(payload?.value || '');
  const maxLen = 28;
  const displayLabel = fullText.length > maxLen ? `${fullText.slice(0, maxLen - 1).trim()}…` : fullText;

  return (
    <g transform={`translate(${x},${y})`}>
      <title>{fullText}</title>
      <text
        x={-8}
        y={0}
        dy={4}
        textAnchor="end"
        fill="#334155"
        fontSize={12}
        fontWeight={600}
      >
        {displayLabel}
      </text>
    </g>
  );
};

export const IntelligentVotingDashboard: React.FC<IntelligentVotingDashboardProps> = ({
  selections,
  mealOptions,
  votingSessions = [],
  students,
  attendanceRecords = [],
  lastSync,
  onRefresh,
  isSyncing = false
}) => {
  const todayStr = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  // Filter States
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [selectedSessionId, setSelectedSessionId] = useState<string>('all');
  const [dateScope, setDateScope] = useState<'all' | 'today' | 'custom'>('all');
  const [customDate, setCustomDate] = useState<string>(todayStr);
  const [selectedTurno, setSelectedTurno] = useState<string>('all');
  const [selectedSala, setSelectedSala] = useState<string>('all');
  const [searchAuditQuery, setSearchAuditQuery] = useState<string>('');
  const [divergingView, setDivergingView] = useState<'categoria' | 'serie' | 'dia'>('categoria');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);

  const [dbCategories, setDbCategories] = useState<string[]>([]);

  useEffect(() => {
    const unsubscribe = dbSubscribeCategories(cats => {
      setDbCategories(cats);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (
      selectedCategory !== 'Todas' &&
      !dbCategories.some(c => c.trim().toUpperCase() === selectedCategory.trim().toUpperCase())
    ) {
      setSelectedCategory('Todas');
    }
  }, [dbCategories, selectedCategory]);

  // Categories loaded exclusively from Firestore database
  const availableCategories = useMemo(() => ['Todas', ...dbCategories], [dbCategories]);

  // Available series and turnos dynamically derived from enrolled students
  const availableSeries = useMemo(() => {
    const set = new Set<string>(['1º Ano', '2º Ano', '3º Ano']);
    students.forEach(s => s.sala && set.add(s.sala));
    return Array.from(set);
  }, [students]);

  const availableTurnos = useMemo(() => {
    const set = new Set<string>(['Integral', 'Manhã', 'Tarde', 'Noite']);
    students.forEach(s => s.turno && set.add(s.turno));
    return Array.from(set);
  }, [students]);

  // Target Date comparison string (PT-BR)
  const targetDateBR = useMemo(() => {
    if (dateScope === 'today') {
      const [y, m, d] = todayStr.split('-').map(Number);
      return new Date(y, m - 1, d).toLocaleDateString('pt-BR');
    }
    if (dateScope === 'custom' && customDate) {
      const [y, m, d] = customDate.split('-').map(Number);
      return new Date(y, m - 1, d).toLocaleDateString('pt-BR');
    }
    return null;
  }, [dateScope, todayStr, customDate]);

  // Students scoped by Turno and Série filters
  const scopedStudents = useMemo(() => {
    return students.filter(st => {
      if (selectedTurno !== 'all' && (st.turno || 'Integral') !== selectedTurno) return false;
      if (selectedSala !== 'all' && (st.sala || '1º Ano') !== selectedSala) return false;
      return true;
    });
  }, [students, selectedTurno, selectedSala]);

  const scopedStudentMatriculas = useMemo(
    () => new Set(scopedStudents.map(s => s.matricula)),
    [scopedStudents]
  );

  const totalStudentsCount = scopedStudents.length;

  // Filtered Sessions matching selected Category
  const sessionsInSelectedCategory = useMemo(() => {
    return votingSessions.filter(s => {
      if (
        selectedCategory !== 'Todas' &&
        (s.category || '').trim().toUpperCase() !== selectedCategory.trim().toUpperCase()
      ) {
        return false;
      }
      return true;
    });
  }, [votingSessions, selectedCategory]);

  const activeSession = useMemo(() => {
    if (selectedSessionId === 'all') return null;
    return votingSessions.find(s => s.id === selectedSessionId) || null;
  }, [votingSessions, selectedSessionId]);

  // Filtered Votes (Selections) based on all controls
  const filteredSelections = useMemo(() => {
    return selections.filter(s => {
      if (
        selectedCategory !== 'Todas' &&
        (s.category || '').trim().toUpperCase() !== selectedCategory.trim().toUpperCase()
      ) {
        return false;
      }

      if (selectedSessionId !== 'all') {
        if (s.votingSessionId !== selectedSessionId) {
          if (
            !activeSession ||
            (s.category || '').trim().toUpperCase() !== (activeSession.category || '').trim().toUpperCase()
          ) {
            return false;
          }
        }
      }

      if (targetDateBR) {
        if (!s.timestamp) return false;
        const voteDateBR = new Date(s.timestamp).toLocaleDateString('pt-BR');
        if (voteDateBR !== targetDateBR) return false;
      }

      const student = students.find(st => st.matricula === s.matricula);
      const voteTurno = s.turno || student?.turno || 'Integral';
      if (selectedTurno !== 'all' && voteTurno !== selectedTurno) return false;

      const voteSala = s.sala || student?.sala || '1º Ano';
      if (selectedSala !== 'all' && voteSala !== selectedSala) return false;

      return true;
    });
  }, [
    selections,
    selectedCategory,
    selectedSessionId,
    activeSession,
    targetDateBR,
    selectedTurno,
    selectedSala,
    students
  ]);

  // Reference Attendance Record (matches chosen date, active session date, or latest saved attendance)
  const refAttendanceRecord = useMemo(() => {
    if (dateScope === 'today') {
      return attendanceRecords.find(a => a.date === todayStr) || null;
    }
    if (dateScope === 'custom' && customDate) {
      return attendanceRecords.find(a => a.date === customDate) || null;
    }
    if (activeSession?.date) {
      const exact = attendanceRecords.find(a => a.date === activeSession.date);
      if (exact) return exact;
    }
    if (attendanceRecords.length > 0) {
      return [...attendanceRecords].sort((a, b) => b.date.localeCompare(a.date))[0];
    }
    return null;
  }, [attendanceRecords, dateScope, todayStr, customDate, activeSession]);

  const refAttendanceDateBR = useMemo(() => {
    if (!refAttendanceRecord?.date) return null;
    const [y, m, d] = refAttendanceRecord.date.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('pt-BR');
  }, [refAttendanceRecord]);

  // Presence & Absence Metrics within scoped students
  const presentSetOnRef = useMemo(() => {
    if (!refAttendanceRecord) return new Set<string>();
    const set = new Set<string>();
    (refAttendanceRecord.presentMatriculas || []).forEach(mat => {
      if (scopedStudentMatriculas.has(mat)) set.add(mat);
    });
    return set;
  }, [refAttendanceRecord, scopedStudentMatriculas]);

  const presentCountOnRef = presentSetOnRef.size;
  const absentCountOnRef = refAttendanceRecord
    ? Math.max(0, totalStudentsCount - presentCountOnRef)
    : totalStudentsCount;

  const uniqueVoterSet = useMemo(
    () => new Set(filteredSelections.map(s => s.matricula)),
    [filteredSelections]
  );
  const uniqueVoterCount = uniqueVoterSet.size;

  // Present students who voted vs abstained
  const presentWhoVotedCount = useMemo(() => {
    if (!refAttendanceRecord || presentCountOnRef === 0) return uniqueVoterCount;
    let count = 0;
    presentSetOnRef.forEach(mat => {
      if (uniqueVoterSet.has(mat)) count += 1;
    });
    return count;
  }, [refAttendanceRecord, presentCountOnRef, presentSetOnRef, uniqueVoterSet, uniqueVoterCount]);

  const abstentionAmongPresent = useMemo(() => {
    if (refAttendanceRecord && presentCountOnRef > 0) {
      return Math.max(0, presentCountOnRef - presentWhoVotedCount);
    }
    return Math.max(0, totalStudentsCount - uniqueVoterCount);
  }, [refAttendanceRecord, presentCountOnRef, presentWhoVotedCount, totalStudentsCount, uniqueVoterCount]);

  // Core Rates
  const presenceRatePct =
    totalStudentsCount > 0 ? Number(((presentCountOnRef / totalStudentsCount) * 100).toFixed(1)) : 0;
  const absenceRatePct =
    totalStudentsCount > 0 ? Number(((absentCountOnRef / totalStudentsCount) * 100).toFixed(1)) : 0;
  const overallTurnoutPct =
    totalStudentsCount > 0 ? Number(((uniqueVoterCount / totalStudentsCount) * 100).toFixed(1)) : 0;

  const hasAttendanceBase = Boolean(refAttendanceRecord && presentCountOnRef > 0);
  const participationAmongPresentPct = hasAttendanceBase
    ? Number(((presentWhoVotedCount / presentCountOnRef) * 100).toFixed(1))
    : overallTurnoutPct;

  const abstentionRatePct = hasAttendanceBase
    ? Number(((abstentionAmongPresent / presentCountOnRef) * 100).toFixed(1))
    : Number((100 - overallTurnoutPct).toFixed(1));

  const nonParticipationOverTotalPct =
    totalStudentsCount > 0
      ? Number((((totalStudentsCount - uniqueVoterCount) / totalStudentsCount) * 100).toFixed(1))
      : 0;

  // Student-level Intelligent Diagnostics (Attendance + Election Participation)
  const diagnostics = useMemo(
    () => evaluateStudentsEngagement(scopedStudents, attendanceRecords, selections, votingSessions),
    [scopedStudents, attendanceRecords, selections, votingSessions]
  );

  const positiveStudentsPct =
    totalStudentsCount > 0 ? Number(((diagnostics.positiveCount / totalStudentsCount) * 100).toFixed(1)) : 0;
  const alertStudentsPct =
    totalStudentsCount > 0 ? Number(((diagnostics.anyAlertCount / totalStudentsCount) * 100).toFixed(1)) : 0;

  // 1. Option / Candidate Results
  const optionResultsData = useMemo(() => {
    let relevantOptions: MealOption[] = [];
    if (activeSession && activeSession.optionIds && activeSession.optionIds.length > 0) {
      relevantOptions = mealOptions.filter(m => activeSession.optionIds.includes(m.id));
    } else if (selectedCategory !== 'Todas') {
      relevantOptions = mealOptions.filter(
        m => (m.category || '').trim().toUpperCase() === selectedCategory.trim().toUpperCase()
      );
    } else {
      relevantOptions = mealOptions;
    }

    const counts: Record<string, number> = {};
    filteredSelections.forEach(s => {
      counts[s.mealId] = (counts[s.mealId] || 0) + 1;
    });

    const result = relevantOptions.map((opt, idx) => {
      const votes = counts[opt.id] || 0;
      const pct = totalStudentsCount > 0 ? Number(((votes / totalStudentsCount) * 100).toFixed(1)) : 0;
      return {
        id: opt.id,
        name: opt.name,
        identificador: opt.calories || 'N/A',
        category: opt.category,
        votos: votes,
        percentual: pct,
        fillColor: OPTION_BAR_COLORS[idx % OPTION_BAR_COLORS.length]
      };
    });

    Object.keys(counts).forEach(mId => {
      if (!result.some(r => r.id === mId)) {
        const found = mealOptions.find(m => m.id === mId);
        const votes = counts[mId];
        const pct = totalStudentsCount > 0 ? Number(((votes / totalStudentsCount) * 100).toFixed(1)) : 0;
        result.push({
          id: mId,
          name: found ? found.name : 'Opção Registrada',
          identificador: found?.calories || 'N/A',
          category: found?.category || 'Geral',
          votos: votes,
          percentual: pct,
          fillColor: OPTION_BAR_COLORS[result.length % OPTION_BAR_COLORS.length]
        });
      }
    });

    return result.sort((a, b) => b.votos - a.votos);
  }, [filteredSelections, activeSession, selectedCategory, mealOptions, totalStudentsCount]);

  const leadingOption = optionResultsData.length > 0 && optionResultsData[0].votos > 0 ? optionResultsData[0] : null;

  // 2. Diverging Positive vs Negative Chart Data (Reference BI Model)
  const divergingChartData: DivergingDatum[] = useMemo(() => {
    if (divergingView === 'categoria') {
      const cats = dbCategories.length > 0 ? dbCategories : Array.from(new Set(selections.map(s => s.category).filter(Boolean)));
      return cats.map(cat => {
        const catVoters = new Set(
          filteredSelections
            .filter(s => (s.category || '').trim().toUpperCase() === cat.trim().toUpperCase())
            .map(s => s.matricula)
        ).size;
        const nonVoters = Math.max(0, totalStudentsCount - catVoters);
        const shortLabel = cat.length > 14 ? `${cat.slice(0, 13).trim()}…` : cat;
        return {
          label: shortLabel,
          fullLabel: cat,
          positive: catVoters,
          negative: -nonVoters,
          balance: catVoters - nonVoters
        };
      });
    }

    if (divergingView === 'serie') {
      return availableSeries
        .map(serie => {
          const serieStudents = scopedStudents.filter(st => (st.sala || '1º Ano') === serie);
          const serieTotal = serieStudents.length;
          if (serieTotal === 0) return null;
          const serieMatSet = new Set(serieStudents.map(st => st.matricula));
          const serieVoters = new Set(
            filteredSelections.filter(s => serieMatSet.has(s.matricula)).map(s => s.matricula)
          ).size;
          const serieNonVoters = Math.max(0, serieTotal - serieVoters);
          return {
            label: serie,
            fullLabel: `${serie} (${serieTotal} alunos)`,
            positive: serieVoters,
            negative: -serieNonVoters,
            balance: serieVoters - serieNonVoters
          };
        })
        .filter((item): item is DivergingDatum => item !== null);
    }

    // By day (combining attendance dates & vote dates)
    const dayMap: Record<string, Set<string>> = {};
    filteredSelections.forEach(s => {
      if (!s.timestamp) return;
      const dayISO = s.timestamp.split('T')[0];
      if (!dayMap[dayISO]) dayMap[dayISO] = new Set();
      dayMap[dayISO].add(s.matricula);
    });
    attendanceRecords.forEach(rec => {
      if (!dayMap[rec.date]) dayMap[rec.date] = new Set();
    });

    return Object.entries(dayMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([iso, voterSet]) => {
        const [y, m, d] = iso.split('-').map(Number);
        const shortDate = new Date(y, m - 1, d).toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: '2-digit'
        });
        const voted = voterSet.size;
        const notVoted = Math.max(0, totalStudentsCount - voted);
        return {
          label: shortDate,
          fullLabel: `${shortDate}/${y}`,
          positive: voted,
          negative: -notVoted,
          balance: voted - notVoted
        };
      });
  }, [
    divergingView,
    dbCategories,
    selections,
    filteredSelections,
    totalStudentsCount,
    availableSeries,
    scopedStudents,
    attendanceRecords
  ]);

  // 3. Ranking by Turmas (with Participation Rate per Class Total)
  const rankingTurmasData = useMemo(() => {
    const classTotals: Record<string, number> = {};
    const classVoters: Record<string, Set<string>> = {};

    scopedStudents.forEach(st => {
      const key = `${st.sala || '1º Ano'}${st.turma ? ` · ${st.turma}` : ''}`;
      classTotals[key] = (classTotals[key] || 0) + 1;
      if (!classVoters[key]) classVoters[key] = new Set();
    });

    filteredSelections.forEach(s => {
      const st = students.find(item => item.matricula === s.matricula);
      const key = `${s.sala || st?.sala || '1º Ano'}${s.turma || st?.turma ? ` · ${s.turma || st?.turma}` : ''}`;
      if (!classVoters[key]) classVoters[key] = new Set();
      classVoters[key].add(s.matricula);
    });

    return Object.keys(classTotals)
      .map(name => {
        const total = classTotals[name] || 0;
        const voters = classVoters[name]?.size || 0;
        const pct = total > 0 ? Number(((voters / total) * 100).toFixed(1)) : 0;
        return { name, total, voters, nonVoters: Math.max(0, total - voters), pct };
      })
      .sort((a, b) => b.pct - a.pct || b.voters - a.voters);
  }, [scopedStudents, filteredSelections, students]);

  // Audit List
  const auditList = useMemo(() => {
    return filteredSelections
      .map(s => {
        const student = students.find(st => st.matricula === s.matricula);
        const option = mealOptions.find(m => m.id === s.mealId);
        return {
          id: `${s.matricula}_${s.timestamp}_${s.mealId}`,
          matricula: s.matricula,
          studentName: student ? student.name : 'Aluno Removido',
          sala: s.sala || student?.sala || 'N/A',
          turma: s.turma || student?.turma || 'N/A',
          turno: s.turno || student?.turno || 'Integral',
          category: s.category,
          votedFor: option ? option.name : 'Opção Removida',
          timestamp: s.timestamp
        };
      })
      .filter(item => {
        if (!searchAuditQuery.trim()) return true;
        const q = searchAuditQuery.toLowerCase();
        return (
          item.studentName.toLowerCase().includes(q) ||
          item.matricula.toLowerCase().includes(q) ||
          item.votedFor.toLowerCase().includes(q) ||
          item.sala.toLowerCase().includes(q) ||
          item.turma.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [filteredSelections, students, mealOptions, searchAuditQuery]);

  const handlePrintPdfA4 = () => {
    setIsGeneratingPdf(true);
    try {
      const periodLabel =
        dateScope === 'all'
          ? 'Todo o Histórico'
          : dateScope === 'today'
          ? `Hoje (${new Date().toLocaleDateString('pt-BR')})`
          : targetDateBR || customDate;

      const divergingLabel =
        divergingView === 'categoria'
          ? 'Por Categoria'
          : divergingView === 'serie'
          ? 'Por Série'
          : 'Por Dia';

      generateVotingDashboardA4Pdf({
        filtersSummary: {
          category: selectedCategory === 'Todas' ? 'Todas as Categorias' : selectedCategory,
          session: activeSession ? activeSession.title : `Todas as Eleições (${sessionsInSelectedCategory.length})`,
          period: periodLabel,
          turno: selectedTurno === 'all' ? 'Todos os Turnos' : selectedTurno,
          serie: selectedSala === 'all' ? 'Todas as Séries' : selectedSala,
          attendanceRefDate: refAttendanceDateBR
        },
        kpis: {
          totalStudents: totalStudentsCount,
          presentCount: presentCountOnRef,
          presenceRatePct,
          absentCount: absentCountOnRef,
          absenceRatePct,
          uniqueVoterCount,
          totalVotesCount: filteredSelections.length,
          overallTurnoutPct,
          participationAmongPresentPct,
          hasAttendanceBase,
          abstentionCount: abstentionAmongPresent,
          abstentionRatePct,
          categoriesCount: dbCategories.length,
          leadingOptionLabel: leadingOption
            ? `${leadingOption.name} (${leadingOption.votos} votos · ${leadingOption.percentual}%)`
            : 'Aguardando votos',
          positiveCount: diagnostics.positiveCount,
          positivePct: positiveStudentsPct,
          alertCount: diagnostics.anyAlertCount,
          alertPct: alertStudentsPct
        },
        divergingLabel,
        divergingData: divergingChartData,
        optionResults: optionResultsData,
        classRanking: rankingTurmasData,
        diagnostics,
        auditList
      });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const eligibleBaseCount = hasAttendanceBase ? presentCountOnRef : totalStudentsCount;
  const targetVotersCount = Math.ceil(eligibleBaseCount * 0.75);
  const balanceVsVoteTarget = (hasAttendanceBase ? presentWhoVotedCount : uniqueVoterCount) - targetVotersCount;

  const hasActiveFilters =
    selectedCategory !== 'Todas' ||
    selectedSessionId !== 'all' ||
    dateScope !== 'all' ||
    selectedTurno !== 'all' ||
    selectedSala !== 'all';

  const barChartHeight = Math.max(240, optionResultsData.length * 42 + 36);

  return (
    <div className="w-full space-y-5 animate-fadeIn min-w-0">
      {/* Compact Executive Toolbar + Filters */}
      <div className="bg-white border border-slate-200/90 rounded-lg p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              Dashboard de Votações
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Avaliação das eleições escolares por categoria, adesão dos presentes e indicadores positivos e negativos
              {lastSync ? ` · Sincronizado às ${lastSync}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 no-print">
            <button
              type="button"
              onClick={handlePrintPdfA4}
              disabled={isGeneratingPdf}
              className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
              title="Gerar e imprimir relatório completo da página em PDF folha A4"
            >
              <i className={`fas ${isGeneratingPdf ? 'fa-circle-notch fa-spin' : 'fa-file-pdf'}`}></i>
              <span>{isGeneratingPdf ? 'Gerando PDF...' : 'Imprimir PDF (A4)'}</span>
            </button>
          </div>
        </div>

        {/* Inline Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-3 border-t border-slate-100">
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Categoria</label>
            <select
              value={selectedCategory}
              onChange={e => {
                setSelectedCategory(e.target.value);
                setSelectedSessionId('all');
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer"
            >
              {availableCategories.map(cat => (
                <option key={cat} value={cat}>
                  {cat === 'Todas' ? 'Todas as Categorias' : cat}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Eleição / Sessão</label>
            <select
              value={selectedSessionId}
              onChange={e => setSelectedSessionId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer"
            >
              <option value="all">Todas as Eleições ({sessionsInSelectedCategory.length})</option>
              {sessionsInSelectedCategory.map(sess => (
                <option key={sess.id} value={sess.id}>
                  {sess.title} {sess.date ? `(${sess.date.split('-').reverse().join('/')})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Período</label>
            <select
              value={dateScope}
              onChange={e => setDateScope(e.target.value as any)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer"
            >
              <option value="all">Todo o Histórico</option>
              <option value="today">Hoje ({new Date().toLocaleDateString('pt-BR')})</option>
              <option value="custom">Data Específica...</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Turno</label>
            <select
              value={selectedTurno}
              onChange={e => setSelectedTurno(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer"
            >
              <option value="all">Todos os Turnos</option>
              {availableTurnos.map(t => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Série</label>
            <select
              value={selectedSala}
              onChange={e => setSelectedSala(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer"
            >
              <option value="all">Todas as Séries</option>
              {availableSeries.map(s => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {(dateScope === 'custom' || hasActiveFilters) && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {dateScope === 'custom' ? (
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-medium text-slate-600">Data da apuração:</span>
                <input
                  type="date"
                  value={customDate}
                  onChange={e => setCustomDate(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-semibold text-slate-800 outline-none"
                />
              </div>
            ) : (
              <div />
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Todas');
                  setSelectedSessionId('all');
                  setDateScope('all');
                  setSelectedTurno('all');
                  setSelectedSala('all');
                }}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline cursor-pointer"
              >
                Limpar filtros
              </button>
            )}
          </div>
        )}
      </div>

      {/* SECTION 1: Executive BI Mosaic (2x2 Left + Central Signature Ring + 2x2 Right) */}
      <ExecutiveKpiMosaic
        leftTop={[
          {
            title: 'Total de Alunos',
            value: formatPtNumber(totalStudentsCount),
            deltaText: `${students.length > 0 ? formatPtNumber((totalStudentsCount / students.length) * 100, 1) : '0,0'}% da escola`,
            deltaTone: 'neutral',
            subtitle: 'Matriculados no recorte'
          },
          {
            title: 'Alunos Presentes',
            value: formatPtNumber(presentCountOnRef),
            deltaText: refAttendanceRecord
              ? `${formatPtNumber(presenceRatePct, 1)}% de assiduidade`
              : 'Sem chamada na data',
            deltaTone: !refAttendanceRecord ? 'neutral' : presenceRatePct >= 75 ? 'positive' : 'negative',
            subtitle: refAttendanceDateBR ? `Chamada de ${refAttendanceDateBR}` : 'Registre a chamada escolar'
          }
        ]}
        leftBottom={[
          {
            title: 'Eleitores Participantes',
            value: formatPtNumber(uniqueVoterCount),
            deltaText: `${formatPtNumber(filteredSelections.length)} votos computados`,
            deltaTone: uniqueVoterCount > 0 ? 'positive' : 'neutral',
            subtitle: `${formatPtNumber(overallTurnoutPct, 1)}% do total de alunos`
          },
          {
            title: 'Alunos Faltosos',
            value: formatPtNumber(absentCountOnRef),
            deltaText: `${formatPtNumber(absenceRatePct, 1)}% ausentes`,
            deltaTone: absentCountOnRef > 0 ? 'negative' : 'positive',
            subtitle: 'Inaptos para votar na data'
          }
        ]}
        centerGauge={{
          title: hasAttendanceBase ? '% Participação dos Presentes' : '% Participação nas Urnas',
          percentage: participationAmongPresentPct,
          targetLabel: 'Objetivo: 75,0%',
          targetValue: 75,
          subDetail: hasAttendanceBase
            ? `${presentWhoVotedCount} de ${presentCountOnRef} presentes`
            : `${uniqueVoterCount} de ${totalStudentsCount} alunos`
        }}
        rightTop={[
          {
            title: 'Abstenções',
            value: formatPtNumber(abstentionAmongPresent),
            deltaText: `${formatPtNumber(abstentionRatePct, 1)}% não votaram`,
            deltaTone: abstentionRatePct > 25 ? 'negative' : 'positive',
            subtitle: hasAttendanceBase ? 'Presentes sem voto' : 'Sem voto no recorte'
          },
          {
            title: 'Categorias Avaliadas',
            value: formatPtNumber(dbCategories.length),
            deltaText: leadingOption
              ? `Líder: ${leadingOption.name.slice(0, 18)}${leadingOption.name.length > 18 ? '…' : ''}`
              : `${sessionsInSelectedCategory.length} eleições`,
            deltaTone: leadingOption ? 'positive' : 'neutral',
            subtitle: leadingOption ? `${leadingOption.votos} votos (${leadingOption.percentual}%)` : 'Aguardando votos'
          }
        ]}
        rightBottom={[
          {
            title: 'Índice Positivo (Destaques)',
            value: `${formatPtNumber(positiveStudentsPct, 1)}%`,
            valueTone: positiveStudentsPct >= 70 ? 'positive' : 'default',
            emphasisSubtitle: `${diagnostics.positiveCount} alunos engajados`,
            subtitle: 'Presença e voto ≥ 75%'
          },
          {
            title: 'Índice Baixo (Em Alerta)',
            value: `${formatPtNumber(alertStudentsPct, 1)}%`,
            valueTone: diagnostics.anyAlertCount > 0 ? 'negative' : 'positive',
            emphasisSubtitle: `${diagnostics.anyAlertCount} alunos em risco`,
            subtitle: 'Presença < 75% ou Voto < 50%'
          }
        ]}
      />

      {/* SECTION 2: Bottom BI Row (50% Diverging Positive/Negative Chart + 25% Positive Donut + 25% Negative Donut) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        <div className="lg:col-span-6">
          <DivergingBalanceChart
            title="Participação Positiva vs. Ausência e Abstenção"
            subtitle="Barras acima de zero indicam alunos votantes; abaixo de zero indicam não votantes/faltosos"
            data={divergingChartData}
            positiveLabel="Alunos que Votaram"
            negativeLabel="Faltas e Abstenções"
            balanceLabel="Saldo Líquido"
            emptyMessage="Cadastre categorias ou registre votos para visualizar o comparativo."
            rightControls={
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                {[
                  { id: 'categoria', label: 'Categoria' },
                  { id: 'serie', label: 'Série' },
                  { id: 'dia', label: 'Dia' }
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDivergingView(opt.id as any)}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      divergingView === opt.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            }
          />
        </div>

        <div className="lg:col-span-3">
          <ProgressDonutCard
            title={hasAttendanceBase ? '% Adesão dos Presentes' : '% Participação Geral'}
            percentage={participationAmongPresentPct}
            variant="positive"
            rows={[
              {
                label: hasAttendanceBase ? 'Meta (75% presentes)' : 'Meta (75% alunos)',
                value: `${formatPtNumber(targetVotersCount)} alunos`
              },
              {
                label: 'Saldo vs Meta',
                value: `${balanceVsVoteTarget >= 0 ? '+' : ''}${formatPtNumber(balanceVsVoteTarget)} alunos`,
                tone: balanceVsVoteTarget >= 0 ? 'positive' : 'negative'
              }
            ]}
          />
        </div>

        <div className="lg:col-span-3">
          <ProgressDonutCard
            title="% Faltas e Abstenções"
            percentage={nonParticipationOverTotalPct}
            variant="negative"
            rows={[
              {
                label: 'Faltosos na data',
                value: `${formatPtNumber(absentCountOnRef)} alunos`,
                tone: absentCountOnRef > 0 ? 'negative' : 'default'
              },
              {
                label: 'Abstenções (s/ voto)',
                value: `${formatPtNumber(abstentionAmongPresent)} alunos`,
                tone: abstentionAmongPresent > 0 ? 'negative' : 'default'
              }
            ]}
          />
        </div>
      </div>

      {/* SECTION 3: Option Results per Ballot + Class Performance Ranking */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Option Results */}
        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-lg p-5 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Resultado das Opções nas Urnas</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Percentuais calculados sobre {formatPtNumber(totalStudentsCount)} alunos · {formatPtNumber(filteredSelections.length)} votos computados
              </p>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            {optionResultsData.length > 0 ? (
              <div className="min-w-[420px] w-full">
                <ResponsiveContainer width="100%" height={barChartHeight}>
                  <BarChart
                    data={optionResultsData}
                    layout="vertical"
                    margin={{ left: 8, right: 24, top: 4, bottom: 4 }}
                    barCategoryGap="24%"
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} vertical={true} stroke="#E2E8F0" />
                    <XAxis type="number" allowDecimals={false} fontSize={11} stroke="#94A3B8" />
                    <YAxis
                      dataKey="name"
                      type="category"
                      width={200}
                      interval={0}
                      tick={<CustomYAxisTick />}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                      formatter={(val: any, _name: any, item: any) => [
                        `${val} votos (${item.payload.percentual}% de ${totalStudentsCount} alunos)`,
                        item.payload.category
                      ]}
                    />
                    <Bar dataKey="votos" radius={[0, 4, 4, 0]} barSize={22}>
                      {optionResultsData.map((entry, idx) => (
                        <Cell key={`opt-${idx}`} fill={entry.fillColor} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-56 text-slate-400 text-xs">
                <i className="fas fa-inbox text-2xl mb-2 text-slate-300"></i>
                <p>Nenhuma opção ou voto registrado para o filtro atual.</p>
              </div>
            )}
          </div>
        </div>

        {/* Ranking de Turmas (Positive vs Negative Participation) */}
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-lg p-5 space-y-4 min-w-0">
          <div>
            <h3 className="text-sm font-bold text-slate-800">Desempenho por Turma</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Taxa de participação eleitoral sobre os alunos de cada turma (meta ≥ 75%)
            </p>
          </div>

          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
            {rankingTurmasData.length > 0 ? (
              rankingTurmasData.map(item => {
                const isLow = item.pct < 50;
                const isHigh = item.pct >= 75;
                return (
                  <div key={item.name} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-800 truncate" title={item.name}>
                        {item.name}
                      </span>
                      <span className="tabular-nums shrink-0 text-slate-600">
                        <strong className={isHigh ? 'text-[#0D9488]' : isLow ? 'text-[#E04444]' : 'text-slate-800'}>
                          {formatPtNumber(item.pct, 1)}%
                        </strong>{' '}
                        ({item.voters}/{item.total})
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, item.pct)}%`,
                          backgroundColor: isHigh ? BI_COLORS.positive : isLow ? BI_COLORS.negative : '#475569'
                        }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-12 text-center text-xs text-slate-400">
                Nenhuma turma encontrada no recorte.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 4: Intelligent Student Evaluation (Low Attendance & Low Election Participation) */}
      <StudentDiagnosticsPanel summary={diagnostics} />

      {/* SECTION 5: Audit Trail Table */}
      <div className="bg-white border border-slate-200/90 rounded-lg overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-800">Auditoria & Registro Nominal de Votos</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Histórico cronológico completo dos votos computados nas urnas escolares
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
            <input
              type="text"
              placeholder="Buscar aluno, matrícula, opção..."
              value={searchAuditQuery}
              onChange={e => setSearchAuditQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 outline-none focus:ring-2 focus:ring-slate-300"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead className="bg-slate-50 text-slate-500 text-[11px] font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">Matrícula</th>
                <th className="py-2.5 px-4">Estudante</th>
                <th className="py-2.5 px-4">Série · Turma · Turno</th>
                <th className="py-2.5 px-4">Categoria</th>
                <th className="py-2.5 px-4">Opção Escolhida</th>
                <th className="py-2.5 px-4 text-right">Data / Hora</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {auditList.length > 0 ? (
                auditList.slice(0, 100).map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-slate-500 tabular-nums">{item.matricula}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{item.studentName}</td>
                    <td className="py-2.5 px-4 text-slate-600">
                      {item.sala} · {item.turma} · {item.turno}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-700">{item.category}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{item.votedFor}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-[11px] text-slate-500 tabular-nums">
                      {new Date(item.timestamp).toLocaleString('pt-BR')}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Nenhum registro de voto encontrado para o filtro aplicado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {auditList.length > 100 && (
          <div className="p-3 bg-slate-50/70 border-t border-slate-100 text-center text-xs text-slate-500">
            Exibindo os 100 registros mais recentes de {formatPtNumber(auditList.length)}. Clique em Imprimir PDF (A4) para emitir o relatório completo.
          </div>
        )}
      </div>
    </div>
  );
};
