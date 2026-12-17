import React, { useState, useMemo, useEffect } from 'react';
import { Student, AttendanceRecord, Selection, VotingSession } from '../types';
import {
  ExecutiveKpiMosaic,
  DivergingBalanceChart,
  DivergingDatum,
  ProgressDonutCard,
  StudentDiagnosticsPanel,
  evaluateStudentsEngagement,
  formatPtNumber
} from './DashboardAnalyticsPrimitives';

interface IntelligentAttendanceDashboardProps {
  students: Student[];
  attendanceRecords: AttendanceRecord[];
  onSaveAttendance: (date: string, presentMatriculas: string[]) => Promise<void> | void;
  selections?: Selection[];
  votingSessions?: VotingSession[];
  currentSchoolId?: string | null;
}

export const IntelligentAttendanceDashboard: React.FC<IntelligentAttendanceDashboardProps> = ({
  students,
  attendanceRecords,
  onSaveAttendance,
  selections = [],
  votingSessions = []
}) => {
  const getTodayDateStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const todayStr = getTodayDateStr();
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  // Attendance state for selected date
  const [presentMatriculas, setPresentMatriculas] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Chart dimension toggle
  const [divergingView, setDivergingView] = useState<'dia' | 'serie' | 'turno'>('dia');

  // Calling list filters
  const [activeListTab, setActiveListTab] = useState<'all' | 'present' | 'absent'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSala, setSelectedSala] = useState<string>('all');
  const [selectedTurno, setSelectedTurno] = useState<string>('all');
  const [isListExpanded, setIsListExpanded] = useState(true);

  useEffect(() => {
    const existing = attendanceRecords.find(a => a.date === selectedDate);
    if (existing) {
      setPresentMatriculas(existing.presentMatriculas || []);
    } else {
      // Por padrão, todo aluno inicia como faltoso (bloqueado para votar até ser marcado presente)
      setPresentMatriculas([]);
    }
    setSaveFeedback(null);
  }, [selectedDate, attendanceRecords]);

  const availableSalas = useMemo(() => {
    const set = new Set<string>(['1º Ano', '2º Ano', '3º Ano']);
    students.forEach(s => s.sala && set.add(s.sala));
    return Array.from(set);
  }, [students]);

  const availableTurnos = useMemo(() => {
    const set = new Set<string>(['Integral', 'Manhã', 'Tarde', 'Noite']);
    students.forEach(s => s.turno && set.add(s.turno));
    return Array.from(set);
  }, [students]);

  const toggleStudentPresence = (matricula: string) => {
    setPresentMatriculas(prev =>
      prev.includes(matricula) ? prev.filter(m => m !== matricula) : [...prev, matricula]
    );
  };

  const selectAll = () => setPresentMatriculas(students.map(s => s.matricula));
  const deselectAll = () => setPresentMatriculas([]);
  const invertSelection = () =>
    setPresentMatriculas(prev => students.map(s => s.matricula).filter(m => !prev.includes(m)));

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSaveAttendance(selectedDate, presentMatriculas);
      setSaveFeedback('Chamada escolar salva no banco com sucesso!');
      setTimeout(() => setSaveFeedback(null), 4000);
    } catch (err: any) {
      setSaveFeedback('Erro ao salvar presença: ' + (err.message || 'Falha na rede'));
    } finally {
      setIsSaving(false);
    }
  };

  // Selected date in PT-BR
  const [sY, sM, sD] = selectedDate.split('-').map(Number);
  const selectedDateBR = new Date(sY, sM - 1, sD).toLocaleDateString('pt-BR');

  // Votes cast on selectedDate
  const votesOnSelectedDate = useMemo(() => {
    return selections.filter(s => {
      if (!s.timestamp) return false;
      const vDateBR = new Date(s.timestamp).toLocaleDateString('pt-BR');
      return vDateBR === selectedDateBR;
    });
  }, [selections, selectedDateBR]);

  const uniqueVoterMatriculasOnDate = useMemo(
    () => new Set(votesOnSelectedDate.map(s => s.matricula)),
    [votesOnSelectedDate]
  );

  // Core Attendance KPIs for Selected Date
  const totalStudents = students.length;
  const presentSet = useMemo(() => new Set(presentMatriculas), [presentMatriculas]);
  const presentCount = presentSet.size;
  const absentCount = Math.max(0, totalStudents - presentCount);
  const presenceRate = totalStudents > 0 ? Number(((presentCount / totalStudents) * 100).toFixed(1)) : 0;
  const absenceRate = totalStudents > 0 ? Number(((absentCount / totalStudents) * 100).toFixed(1)) : 0;

  // Present students who voted vs abstained on selected date
  const presentWhoVotedCount = useMemo(() => {
    let count = 0;
    presentSet.forEach(mat => {
      if (uniqueVoterMatriculasOnDate.has(mat)) count += 1;
    });
    return count;
  }, [presentSet, uniqueVoterMatriculasOnDate]);

  const votedCount = uniqueVoterMatriculasOnDate.size;
  const voteConversionRate =
    presentCount > 0 ? Number(((presentWhoVotedCount / presentCount) * 100).toFixed(1)) : 0;
  const presentNotVotedCount = Math.max(0, presentCount - presentWhoVotedCount);
  const presentAbstentionRate =
    presentCount > 0 ? Number(((presentNotVotedCount / presentCount) * 100).toFixed(1)) : 0;

  // Effective attendance records including current unsaved edits for selectedDate
  const effectiveAttendanceRecords = useMemo(() => {
    const hasRecord = attendanceRecords.some(r => r.date === selectedDate);
    if (hasRecord) {
      return attendanceRecords.map(r =>
        r.date === selectedDate ? { ...r, presentMatriculas } : r
      );
    }
    if (presentCount > 0) {
      return [
        ...attendanceRecords,
        {
          id: `draft_${selectedDate}`,
          date: selectedDate,
          presentMatriculas,
          updatedAt: new Date().toISOString()
        }
      ];
    }
    return attendanceRecords;
  }, [attendanceRecords, selectedDate, presentMatriculas, presentCount]);

  // Intelligent Student Engagement Diagnostics (Attendance + Elections)
  const diagnostics = useMemo(
    () => evaluateStudentsEngagement(students, effectiveAttendanceRecords, selections, votingSessions),
    [students, effectiveAttendanceRecords, selections, votingSessions]
  );

  const diagnosticsByMatricula = useMemo(() => {
    const map: Record<string, (typeof diagnostics.rows)[number]> = {};
    diagnostics.rows.forEach(row => {
      map[row.student.matricula] = row;
    });
    return map;
  }, [diagnostics.rows]);

  const deltaVsHistorical =
    diagnostics.totalAttendanceDays > 0
      ? Number((presenceRate - diagnostics.avgAttendancePct).toFixed(1))
      : 0;

  const studentsMeetingAttendanceCount = useMemo(
    () => diagnostics.rows.filter(r => r.attendancePct !== null && r.attendancePct >= 75).length,
    [diagnostics.rows]
  );

  const positiveAttendancePct =
    totalStudents > 0 ? Number(((studentsMeetingAttendanceCount / totalStudents) * 100).toFixed(1)) : 0;
  const alertStudentsPct =
    totalStudents > 0 ? Number(((diagnostics.anyAlertCount / totalStudents) * 100).toFixed(1)) : 0;

  // Diverging Positive vs Negative Chart Data (Reference BI Model)
  const divergingChartData: DivergingDatum[] = useMemo(() => {
    if (divergingView === 'dia') {
      const sorted = [...effectiveAttendanceRecords].sort((a, b) => a.date.localeCompare(b.date)).slice(-12);
      if (sorted.length === 0) {
        return [
          {
            label: selectedDateBR.slice(0, 5),
            fullLabel: selectedDateBR,
            positive: presentCount,
            negative: -absentCount,
            balance: presentCount - absentCount
          }
        ];
      }
      return sorted.map(rec => {
        const [y, m, d] = rec.date.split('-').map(Number);
        const dateShort = new Date(y, m - 1, d).toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: '2-digit'
        });
        const pres = new Set(rec.presentMatriculas || []).size;
        const abs = Math.max(0, totalStudents - pres);
        return {
          label: dateShort,
          fullLabel: `${dateShort}/${y}`,
          positive: pres,
          negative: -abs,
          balance: pres - abs
        };
      });
    }

    if (divergingView === 'serie') {
      return availableSalas
        .map(serie => {
          const serieStudents = students.filter(s => (s.sala || '1º Ano') === serie);
          const total = serieStudents.length;
          if (total === 0) return null;
          const pres = serieStudents.filter(s => presentSet.has(s.matricula)).length;
          const abs = Math.max(0, total - pres);
          return {
            label: serie,
            fullLabel: `${serie} (${total} alunos)`,
            positive: pres,
            negative: -abs,
            balance: pres - abs
          };
        })
        .filter((item): item is DivergingDatum => item !== null);
    }

    // By Turno
    return availableTurnos
      .map(turno => {
        const turnoStudents = students.filter(s => (s.turno || 'Integral') === turno);
        const total = turnoStudents.length;
        if (total === 0) return null;
        const pres = turnoStudents.filter(s => presentSet.has(s.matricula)).length;
        const abs = Math.max(0, total - pres);
        return {
          label: turno,
          fullLabel: `${turno} (${total} alunos)`,
          positive: pres,
          negative: -abs,
          balance: pres - abs
        };
      })
      .filter((item): item is DivergingDatum => item !== null);
  }, [
    divergingView,
    effectiveAttendanceRecords,
    selectedDateBR,
    presentCount,
    absentCount,
    totalStudents,
    availableSalas,
    availableTurnos,
    students,
    presentSet
  ]);

  // Filtered students for the calling roster
  const filteredStudents = useMemo(() => {
    return students.filter(student => {
      if (selectedSala !== 'all' && student.sala !== selectedSala) return false;
      if (selectedTurno !== 'all' && student.turno !== selectedTurno) return false;

      const isPresent = presentSet.has(student.matricula);
      if (activeListTab === 'present' && !isPresent) return false;
      if (activeListTab === 'absent' && isPresent) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          student.name.toLowerCase().includes(q) ||
          student.matricula.toLowerCase().includes(q) ||
          (student.turma || '').toLowerCase().includes(q)
        );
      }

      return true;
    });
  }, [students, selectedSala, selectedTurno, activeListTab, searchQuery, presentSet]);

  const targetPresentCount = Math.ceil(totalStudents * 0.75);
  const balanceVsTarget = presentCount - targetPresentCount;

  return (
    <div className="w-full space-y-5 animate-fadeIn min-w-0">
      {/* Compact Executive Toolbar with Date Picker & Save Action */}
      <div className="bg-white border border-slate-200/90 rounded-lg p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
            Dashboard de Frequências
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Chamada de {selectedDateBR} · Acompanhamento de presenças, faltas e participação eleitoral dos discentes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
            <i className="fas fa-calendar-day text-slate-500 text-xs"></i>
            <label className="text-[11px] font-medium text-slate-500 whitespace-nowrap">Data:</label>
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="bg-transparent border-none outline-none text-xs font-bold text-slate-900 cursor-pointer font-mono"
            />
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <i className="fas fa-circle-notch fa-spin"></i>
                <span>Salvando...</span>
              </>
            ) : (
              <>
                <i className="fas fa-cloud-upload-alt"></i>
                <span>Salvar Frequência</span>
              </>
            )}
          </button>
        </div>
      </div>

      {saveFeedback && (
        <div
          className={`px-4 py-3 rounded-lg text-xs font-semibold flex items-center gap-2.5 border ${
            saveFeedback.includes('sucesso')
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <i
            className={`fas ${
              saveFeedback.includes('sucesso') ? 'fa-check-circle text-emerald-600' : 'fa-exclamation-triangle text-rose-600'
            }`}
          ></i>
          <span>{saveFeedback}</span>
        </div>
      )}

      {/* SECTION 1: Executive BI Mosaic (2x2 Left + Central Signature Ring + 2x2 Right) */}
      <ExecutiveKpiMosaic
        leftTop={[
          {
            title: 'Total de Alunos',
            value: formatPtNumber(totalStudents),
            deltaText: `${availableSalas.length} séries cadastradas`,
            deltaTone: 'neutral',
            subtitle: 'Base total matriculada'
          },
          {
            title: 'Alunos Presentes',
            value: formatPtNumber(presentCount),
            deltaText:
              diagnostics.totalAttendanceDays > 0
                ? `${deltaVsHistorical >= 0 ? '+' : ''}${formatPtNumber(deltaVsHistorical, 1)}% vs média`
                : `${formatPtNumber(presenceRate, 1)}% da escola`,
            deltaTone: deltaVsHistorical >= 0 && presentCount > 0 ? 'positive' : 'negative',
            subtitle: 'Habilitados para votar'
          }
        ]}
        leftBottom={[
          {
            title: 'Alunos Faltosos',
            value: formatPtNumber(absentCount),
            deltaText: `${formatPtNumber(absenceRate, 1)}% ausentes`,
            deltaTone: absentCount > 0 ? 'negative' : 'positive',
            subtitle: 'Bloqueados na urna hoje'
          },
          {
            title: 'Presentes que Votaram',
            value: formatPtNumber(votedCount),
            deltaText: `${formatPtNumber(voteConversionRate, 1)}% dos presentes`,
            deltaTone: voteConversionRate >= 75 ? 'positive' : presentCount > 0 ? 'negative' : 'neutral',
            subtitle: `Votos registrados em ${selectedDateBR}`
          }
        ]}
        centerGauge={{
          title: '% Assiduidade Escolar',
          percentage: presenceRate,
          targetLabel: 'Objetivo: 75,0%',
          targetValue: 75,
          subDetail: `${presentCount} de ${totalStudents} alunos`
        }}
        rightTop={[
          {
            title: 'Presentes sem Voto',
            value: formatPtNumber(presentNotVotedCount),
            deltaText: `${formatPtNumber(presentAbstentionRate, 1)}% de abstenção`,
            deltaTone: presentAbstentionRate > 25 ? 'negative' : 'positive',
            subtitle: 'Aptos que ainda não votaram'
          },
          {
            title: 'Média Histórica',
            value: `${formatPtNumber(diagnostics.avgAttendancePct, 1)}%`,
            deltaText: `${formatPtNumber(diagnostics.totalAttendanceDays)} chamadas registradas`,
            deltaTone: diagnostics.avgAttendancePct >= 75 ? 'positive' : 'negative',
            subtitle: 'Frequência média acumulada'
          }
        ]}
        rightBottom={[
          {
            title: 'Índice Positivo (≥ 75%)',
            value: `${formatPtNumber(positiveAttendancePct, 1)}%`,
            valueTone: positiveAttendancePct >= 75 ? 'positive' : 'default',
            emphasisSubtitle: `${studentsMeetingAttendanceCount} alunos assíduos`,
            subtitle: 'Dentro da meta escolar'
          },
          {
            title: 'Índice Baixo (Em Alerta)',
            value: `${formatPtNumber(alertStudentsPct, 1)}%`,
            valueTone: diagnostics.anyAlertCount > 0 ? 'negative' : 'positive',
            emphasisSubtitle: `${diagnostics.anyAlertCount} alunos em risco`,
            subtitle: 'Baixa presença ou participação'
          }
        ]}
      />

      {/* SECTION 2: Bottom BI Row (50% Diverging Positive/Negative Chart + 25% Positive Donut + 25% Negative Donut) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        <div className="lg:col-span-6">
          <DivergingBalanceChart
            title="Presentes vs. Faltosos — Balanço de Frequência"
            subtitle="Barras acima de zero mostram alunos presentes; abaixo de zero mostram faltosos e a linha indica o saldo"
            data={divergingChartData}
            positiveLabel="Presentes"
            negativeLabel="Faltosos"
            balanceLabel="Saldo Líquido"
            rightControls={
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                {[
                  { id: 'dia', label: 'Por Dia' },
                  { id: 'serie', label: 'Por Série' },
                  { id: 'turno', label: 'Por Turno' }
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
            title="% Presença na Data"
            percentage={presenceRate}
            variant="positive"
            rows={[
              {
                label: 'Meta escolar (75%)',
                value: `${formatPtNumber(targetPresentCount)} alunos`
              },
              {
                label: 'Saldo vs Meta',
                value: `${balanceVsTarget >= 0 ? '+' : ''}${formatPtNumber(balanceVsTarget)} alunos`,
                tone: balanceVsTarget >= 0 ? 'positive' : 'negative'
              }
            ]}
          />
        </div>

        <div className="lg:col-span-3">
          <ProgressDonutCard
            title="% Faltosos na Data"
            percentage={absenceRate}
            variant="negative"
            rows={[
              {
                label: 'Baixa presença (< 75%)',
                value: `${formatPtNumber(diagnostics.lowAttendanceCount)} alunos`,
                tone: diagnostics.lowAttendanceCount > 0 ? 'negative' : 'default'
              },
              {
                label: 'Baixa participação (< 50%)',
                value: `${formatPtNumber(diagnostics.lowVotingCount)} alunos`,
                tone: diagnostics.lowVotingCount > 0 ? 'negative' : 'default'
              }
            ]}
          />
        </div>
      </div>

      {/* SECTION 3: Intelligent Student Diagnostics (Low Attendance & Low Election Participation) */}
      <StudentDiagnosticsPanel summary={diagnostics} />

      {/* SECTION 4: Interactive Student Calling Panel (Chamada de Sala) */}
      <div className="bg-white border border-slate-200/90 rounded-lg overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50/50">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Registro Nominal da Chamada Escolar · {presentCount} de {totalStudents} presentes
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Marque os alunos presentes em {selectedDateBR} para liberar o acesso individual às urnas (todo aluno inicia como faltoso)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <button
              type="button"
              onClick={selectAll}
              className="text-xs font-semibold px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Todos Presentes
            </button>
            <button
              type="button"
              onClick={deselectAll}
              className="text-xs font-semibold px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors border border-slate-200 cursor-pointer whitespace-nowrap"
            >
              Todos Faltosos
            </button>
            <button
              type="button"
              onClick={invertSelection}
              className="text-xs font-semibold px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors border border-slate-200 cursor-pointer whitespace-nowrap"
            >
              Inverter
            </button>
            <button
              type="button"
              onClick={() => setIsListExpanded(!isListExpanded)}
              className="text-xs font-semibold px-3 py-1.5 bg-white text-slate-700 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200 cursor-pointer whitespace-nowrap"
            >
              <i className={`fas ${isListExpanded ? 'fa-chevron-up' : 'fa-chevron-down'} mr-1.5`}></i>
              {isListExpanded ? 'Recolher' : 'Expandir'}
            </button>
          </div>
        </div>

        {isListExpanded && (
          <div className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
              {/* Segmented Tabs */}
              <div className="flex bg-slate-100 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setActiveListTab('all')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    activeListTab === 'all'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Todos ({students.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveListTab('present')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    activeListTab === 'present'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Presentes ({presentCount})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveListTab('absent')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    activeListTab === 'absent'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Faltosos ({absentCount})
                </button>
              </div>

              {/* Search & Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:w-56">
                  <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                  <input
                    type="text"
                    placeholder="Filtrar aluno..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-slate-300"
                  />
                </div>

                <select
                  value={selectedSala}
                  onChange={e => setSelectedSala(e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none cursor-pointer"
                >
                  <option value="all">Todas as Séries</option>
                  {availableSalas.map(s => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedTurno}
                  onChange={e => setSelectedTurno(e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none cursor-pointer"
                >
                  <option value="all">Todos os Turnos</option>
                  {availableTurnos.map(t => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Students Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-96 overflow-y-auto pr-1">
              {filteredStudents.length > 0 ? (
                filteredStudents.map(student => {
                  const isPresent = presentSet.has(student.matricula);
                  const hasVoted = uniqueVoterMatriculasOnDate.has(student.matricula);
                  const diag = diagnosticsByMatricula[student.matricula];

                  return (
                    <div
                      key={student.matricula}
                      onClick={() => toggleStudentPresence(student.matricula)}
                      className={`p-3 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isPresent
                          ? 'bg-teal-50/40 border-[#0D9488]'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 text-[10px] ${
                            isPresent
                              ? 'bg-[#0D9488] text-white'
                              : 'bg-slate-100 text-slate-400 border border-slate-300'
                          }`}
                        >
                          {isPresent && <i className="fas fa-check"></i>}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">{student.name}</p>
                          <p className="text-[10px] text-slate-500 font-mono truncate tabular-nums">
                            {student.matricula} · {student.sala}
                            {student.turma ? ` ${student.turma}` : ''}
                            {diag && diag.isLowAttendance && diag.attendancePct !== null
                              ? ` · Freq. ${formatPtNumber(diag.attendancePct, 0)}%`
                              : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end shrink-0 gap-0.5 text-right">
                        <span
                          className={`text-[11px] font-bold ${
                            isPresent ? 'text-[#0D9488]' : 'text-[#E04444]'
                          }`}
                        >
                          {isPresent ? 'Presente' : 'Faltoso'}
                        </span>
                        {hasVoted ? (
                          <span className="text-[10px] font-medium text-slate-600">Votou</span>
                        ) : diag && (diag.isLowAttendance || diag.isLowVoting) ? (
                          <span className="text-[10px] font-semibold text-[#D97706]">Índice baixo</span>
                        ) : null}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="col-span-full py-10 text-center text-slate-400 text-xs">
                  Nenhum aluno encontrado para os filtros selecionados.
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-3">
              <span className="text-xs text-slate-500 tabular-nums">
                Mostrando <strong className="text-slate-800">{filteredStudents.length}</strong> de{' '}
                {totalStudents} discentes
              </span>
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSaving ? 'Salvando no banco...' : 'Confirmar e Salvar Chamada'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
