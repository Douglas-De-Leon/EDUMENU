import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';
import { Student, AttendanceRecord, Selection, VotingSession } from '../types';

export const BI_COLORS = {
  positive: '#0D9488',     // Teal 600 (matches reference model positive)
  positiveLight: '#CCFBF1',
  negative: '#F05252',     // Coral Red (matches reference model negative)
  negativeLight: '#FEE2E2',
  neutralLine: '#1E293B',  // Deep Slate for balance line
  track: '#D8DDE3',        // Clean silver-gray ring track
  amber: '#D97706'
};

export const formatPtNumber = (val: number, decimals = 0): string => {
  return val.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
};

export interface KpiTileData {
  title: string;
  value: string;
  valueTone?: 'default' | 'positive' | 'negative';
  deltaText?: string;
  deltaTone?: 'positive' | 'negative' | 'neutral';
  subtitle: string;
  emphasisSubtitle?: string;
}

export const KpiTile: React.FC<KpiTileData> = ({
  title,
  value,
  valueTone = 'default',
  deltaText,
  deltaTone = 'neutral',
  subtitle,
  emphasisSubtitle
}) => {
  const valueColor =
    valueTone === 'positive'
      ? 'text-[#0D9488]'
      : valueTone === 'negative'
      ? 'text-[#E04444]'
      : 'text-slate-800';

  const deltaColor =
    deltaTone === 'positive'
      ? 'text-[#0D9488]'
      : deltaTone === 'negative'
      ? 'text-[#E04444]'
      : 'text-slate-600';

  return (
    <div className="bg-white border border-slate-200/90 rounded-lg px-4 py-4 flex flex-col items-center justify-center text-center min-h-[118px] transition-colors hover:border-slate-300">
      <p className="text-xs font-medium text-slate-600 leading-tight mb-2">{title}</p>
      <p className={`text-2xl xl:text-[28px] font-bold tracking-tight tabular-nums leading-none ${valueColor}`}>
        {value}
      </p>
      {deltaText && (
        <p className={`text-xs font-semibold tabular-nums mt-2 leading-tight ${deltaColor}`}>
          {deltaText}
        </p>
      )}
      {emphasisSubtitle && (
        <p className="text-xs font-bold text-slate-800 mt-1.5 leading-tight tabular-nums">
          {emphasisSubtitle}
        </p>
      )}
      <p className="text-[11px] text-slate-500 mt-1 leading-tight">{subtitle}</p>
    </div>
  );
};

interface CentralGaugeProps {
  title: string;
  percentage: number;
  targetLabel: string;
  targetValue?: number;
  subDetail?: string;
}

export const CentralGaugeCard: React.FC<CentralGaugeProps> = ({
  title,
  percentage,
  targetLabel,
  targetValue = 75,
  subDetail
}) => {
  const clamped = Math.max(0, Math.min(100, percentage));
  const size = 212;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const isBelowTarget = clamped < targetValue;
  const activeStroke = clamped === 0 ? BI_COLORS.track : isBelowTarget ? BI_COLORS.negative : BI_COLORS.positive;

  return (
    <div className="bg-white border border-slate-200/90 rounded-full w-[224px] h-[224px] sm:w-[236px] sm:h-[236px] mx-auto flex items-center justify-center shadow-xs shrink-0 relative">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-label={`${title}: ${formatPtNumber(clamped, 1)}%`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={BI_COLORS.track}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={activeStroke}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="butt"
          className="transition-all duration-500"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-8">
        <span className="text-[11px] font-semibold text-slate-600 leading-tight max-w-[125px]">
          {title}
        </span>
        <span className="text-[32px] font-bold text-slate-800 tabular-nums leading-none mt-1.5">
          {formatPtNumber(clamped, 1)}%
        </span>
        <span className="text-[11px] text-slate-500 mt-1.5 tabular-nums font-medium">
          {targetLabel}
        </span>
        {subDetail && (
          <span className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
            {subDetail}
          </span>
        )}
      </div>
    </div>
  );
};

interface ExecutiveKpiMosaicProps {
  leftTop: [KpiTileData, KpiTileData];
  leftBottom: [KpiTileData, KpiTileData];
  centerGauge: CentralGaugeProps;
  rightTop: [KpiTileData, KpiTileData];
  rightBottom: [KpiTileData, KpiTileData];
}

export const ExecutiveKpiMosaic: React.FC<ExecutiveKpiMosaicProps> = ({
  leftTop,
  leftBottom,
  centerGauge,
  rightTop,
  rightBottom
}) => {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_244px_1fr] gap-3 items-center">
      {/* Left 2x2 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <KpiTile {...leftTop[0]} />
        <KpiTile {...leftTop[1]} />
        <KpiTile {...leftBottom[0]} />
        <KpiTile {...leftBottom[1]} />
      </div>

      {/* Central Signature Donut Ring */}
      <div className="flex items-center justify-center py-1">
        <CentralGaugeCard {...centerGauge} />
      </div>

      {/* Right 2x2 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <KpiTile {...rightTop[0]} />
        <KpiTile {...rightTop[1]} />
        <KpiTile {...rightBottom[0]} />
        <KpiTile {...rightBottom[1]} />
      </div>
    </div>
  );
};

export interface ProgressDonutRow {
  label: string;
  value: string;
  tone?: 'default' | 'positive' | 'negative';
}

interface ProgressDonutCardProps {
  title: string;
  percentage: number;
  variant: 'positive' | 'negative';
  rows: ProgressDonutRow[];
  emptyNote?: string;
}

export const ProgressDonutCard: React.FC<ProgressDonutCardProps> = ({
  title,
  percentage,
  variant,
  rows,
  emptyNote
}) => {
  const clamped = Math.max(0, Math.min(100, percentage));
  const size = 164;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const arcColor = variant === 'positive' ? BI_COLORS.positive : BI_COLORS.negative;

  return (
    <div className="bg-white border border-slate-200/90 rounded-lg p-5 flex flex-col justify-between h-full">
      <p className="text-xs font-semibold text-slate-700 text-center leading-snug">{title}</p>

      <div className="relative flex items-center justify-center my-4">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          aria-label={`${title}: ${formatPtNumber(clamped, 0)}%`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={BI_COLORS.track}
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={arcColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="butt"
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[28px] font-bold text-slate-800 tabular-nums leading-none">
            {formatPtNumber(clamped, 0)}%
          </span>
          {emptyNote && (
            <span className="text-[10px] text-slate-400 mt-1">{emptyNote}</span>
          )}
        </div>
      </div>

      <div className="space-y-2 pt-3 border-t border-slate-100">
        {rows.map((row, idx) => (
          <div key={idx} className="flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-600 font-medium truncate">{row.label}</span>
            <span
              className={`font-semibold tabular-nums shrink-0 ${
                row.tone === 'positive'
                  ? 'text-[#0D9488]'
                  : row.tone === 'negative'
                  ? 'text-[#E04444]'
                  : 'text-slate-800'
              }`}
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export interface DivergingDatum {
  label: string;
  fullLabel?: string;
  positive: number;
  negative: number; // Stored as <= 0 for downward plotting
  balance: number;  // positive + negative (net positive - negative)
}

interface DivergingBalanceChartProps {
  title: string;
  subtitle?: string;
  data: DivergingDatum[];
  positiveLabel: string;
  negativeLabel: string;
  balanceLabel: string;
  rightControls?: React.ReactNode;
  emptyMessage?: string;
}

const DivergingTooltip: React.FC<any> = ({
  active,
  payload,
  positiveLabel,
  negativeLabel,
  balanceLabel
}) => {
  if (!active || !payload || !payload.length) return null;
  const row: DivergingDatum = payload[0].payload;
  const negAbs = Math.abs(row.negative);

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-md px-3.5 py-2.5 text-xs space-y-1.5 min-w-[180px]">
      <p className="font-bold text-slate-800 border-b border-slate-100 pb-1">
        {row.fullLabel || row.label}
      </p>
      <div className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-1.5 text-slate-600">
          <span className="w-2.5 h-2.5 rounded-xs inline-block" style={{ backgroundColor: BI_COLORS.positive }} />
          {positiveLabel}
        </span>
        <span className="font-bold tabular-nums text-[#0D9488]">{row.positive}</span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-1.5 text-slate-600">
          <span className="w-2.5 h-2.5 rounded-xs inline-block" style={{ backgroundColor: BI_COLORS.negative }} />
          {negativeLabel}
        </span>
        <span className="font-bold tabular-nums text-[#E04444]">{negAbs}</span>
      </div>
      <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100">
        <span className="flex items-center gap-1.5 text-slate-700 font-medium">
          <span className="w-2.5 h-0.5 inline-block bg-slate-800" />
          {balanceLabel}
        </span>
        <span
          className={`font-bold tabular-nums ${
            row.balance >= 0 ? 'text-[#0D9488]' : 'text-[#E04444]'
          }`}
        >
          {row.balance > 0 ? `+${row.balance}` : row.balance}
        </span>
      </div>
    </div>
  );
};

export const DivergingBalanceChart: React.FC<DivergingBalanceChartProps> = ({
  title,
  subtitle,
  data,
  positiveLabel,
  negativeLabel,
  balanceLabel,
  rightControls,
  emptyMessage = 'Sem dados suficientes para exibir o comparativo.'
}) => {
  return (
    <div className="bg-white border border-slate-200/90 rounded-lg p-5 flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-800">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        {rightControls && <div className="shrink-0">{rightControls}</div>}
      </div>

      <div className="h-[245px] w-full">
        {data.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={data}
              stackOffset="sign"
              margin={{ top: 10, right: 12, left: -8, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis
                dataKey="label"
                fontSize={11}
                tick={{ fill: '#475569', fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                fontSize={11}
                tick={{ fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
                tickFormatter={(v: number) => `${v}`}
              />
              <Tooltip
                content={
                  <DivergingTooltip
                    positiveLabel={positiveLabel}
                    negativeLabel={negativeLabel}
                    balanceLabel={balanceLabel}
                  />
                }
              />
              <ReferenceLine y={0} stroke="#64748B" strokeWidth={1.2} />
              <Bar
                dataKey="positive"
                stackId="diverging"
                fill={BI_COLORS.positive}
                maxBarSize={30}
                radius={[3, 3, 0, 0]}
              />
              <Bar
                dataKey="negative"
                stackId="diverging"
                fill={BI_COLORS.negative}
                maxBarSize={30}
                radius={[3, 3, 0, 0]}
              />
              <Line
                type="monotone"
                dataKey="balance"
                stroke={BI_COLORS.neutralLine}
                strokeWidth={2.2}
                dot={{ r: 3, fill: BI_COLORS.neutralLine, strokeWidth: 0 }}
                activeDot={{ r: 5, fill: BI_COLORS.neutralLine }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs">
            <i className="fas fa-chart-bar text-2xl mb-2 text-slate-300"></i>
            <p>{emptyMessage}</p>
          </div>
        )}
      </div>

      {/* Clean Legend matching reference model */}
      <div className="flex flex-wrap items-center justify-center gap-5 pt-3 border-t border-slate-100 text-[11px] font-medium text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3.5 h-2 rounded-xs inline-block" style={{ backgroundColor: BI_COLORS.positive }} />
          {positiveLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3.5 h-2 rounded-xs inline-block" style={{ backgroundColor: BI_COLORS.negative }} />
          {negativeLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-0.5 inline-block bg-slate-800" />
          {balanceLabel}
        </span>
      </div>
    </div>
  );
};

// ============================================================================
// INTELLIGENT STUDENT DIAGNOSTICS ENGINE (Low Attendance & Low Participation)
// ============================================================================

export type StudentDiagnosticStatus =
  | 'critico'
  | 'baixa_presenca'
  | 'baixa_participacao'
  | 'positivo'
  | 'regular'
  | 'sem_dados';

export interface StudentEvaluationRow {
  student: Student;
  daysPresent: number;
  daysAbsent: number;
  totalAttendanceDays: number;
  attendancePct: number | null;
  sessionsVoted: number;
  totalSessions: number;
  votingPct: number | null;
  totalVotesCast: number;
  isLowAttendance: boolean;
  isLowVoting: boolean;
  status: StudentDiagnosticStatus;
}

export interface SchoolDiagnosticSummary {
  rows: StudentEvaluationRow[];
  totalStudents: number;
  criticoCount: number;
  lowAttendanceCount: number;
  lowVotingCount: number;
  anyAlertCount: number;
  positiveCount: number;
  regularCount: number;
  avgAttendancePct: number;
  avgVotingPct: number;
  totalAttendanceDays: number;
  totalSessions: number;
}

export const ATTENDANCE_TARGET_PCT = 75;
export const VOTING_MIN_PCT = 50;
export const VOTING_POSITIVE_PCT = 75;

export function evaluateStudentsEngagement(
  students: Student[],
  attendanceRecords: AttendanceRecord[],
  selections: Selection[],
  votingSessions: VotingSession[] = []
): SchoolDiagnosticSummary {
  const totalAttendanceDays = attendanceRecords.length;

  // Determine total evaluable elections (registered sessions or unique categories/sessions in selections)
  const sessionKeySet = new Set<string>();
  votingSessions.forEach(vs => {
    if (vs.id) sessionKeySet.add(vs.id);
  });
  if (sessionKeySet.size === 0) {
    selections.forEach(s => {
      sessionKeySet.add(s.votingSessionId || (s.category || 'Geral').trim().toUpperCase());
    });
  }
  const totalSessions = sessionKeySet.size;

  // Pre-index attendance counts per student
  const presentDaysMap: Record<string, number> = {};
  attendanceRecords.forEach(rec => {
    const uniquePresent = new Set(rec.presentMatriculas || []);
    uniquePresent.forEach(mat => {
      presentDaysMap[mat] = (presentDaysMap[mat] || 0) + 1;
    });
  });

  // Pre-index votes per student
  const studentSessionVotesMap: Record<string, Set<string>> = {};
  const studentTotalVotesMap: Record<string, number> = {};
  selections.forEach(s => {
    const mat = s.matricula;
    studentTotalVotesMap[mat] = (studentTotalVotesMap[mat] || 0) + 1;
    if (!studentSessionVotesMap[mat]) {
      studentSessionVotesMap[mat] = new Set<string>();
    }
    if (votingSessions.length > 0 && s.votingSessionId) {
      studentSessionVotesMap[mat].add(s.votingSessionId);
    } else if (votingSessions.length > 0) {
      // Match fallback by category
      const matched = votingSessions.find(
        vs => (vs.category || '').trim().toUpperCase() === (s.category || '').trim().toUpperCase()
      );
      studentSessionVotesMap[mat].add(matched ? matched.id : (s.category || 'Geral').trim().toUpperCase());
    } else {
      studentSessionVotesMap[mat].add(s.votingSessionId || (s.category || 'Geral').trim().toUpperCase());
    }
  });

  let criticoCount = 0;
  let lowAttendanceCount = 0;
  let lowVotingCount = 0;
  let anyAlertCount = 0;
  let positiveCount = 0;
  let regularCount = 0;
  let attendanceSum = 0;
  let attendanceRatedCount = 0;
  let votingSum = 0;
  let votingRatedCount = 0;

  const rows: StudentEvaluationRow[] = students.map(student => {
    const daysPresent = presentDaysMap[student.matricula] || 0;
    const daysAbsent = Math.max(0, totalAttendanceDays - daysPresent);
    const attendancePct =
      totalAttendanceDays > 0
        ? Number(((daysPresent / totalAttendanceDays) * 100).toFixed(1))
        : null;

    const rawVotedSessions = studentSessionVotesMap[student.matricula]?.size || 0;
    const sessionsVoted = totalSessions > 0 ? Math.min(rawVotedSessions, totalSessions) : rawVotedSessions;
    const votingPct =
      totalSessions > 0
        ? Number(((sessionsVoted / totalSessions) * 100).toFixed(1))
        : null;

    const totalVotesCast = studentTotalVotesMap[student.matricula] || 0;

    if (attendancePct !== null) {
      attendanceSum += attendancePct;
      attendanceRatedCount += 1;
    }
    if (votingPct !== null) {
      votingSum += votingPct;
      votingRatedCount += 1;
    }

    const isLowAttendance = attendancePct !== null && attendancePct < ATTENDANCE_TARGET_PCT;
    const isLowVoting = votingPct !== null && votingPct < VOTING_MIN_PCT;

    let status: StudentDiagnosticStatus = 'sem_dados';
    if (attendancePct === null && votingPct === null) {
      status = 'sem_dados';
    } else if (isLowAttendance && isLowVoting) {
      status = 'critico';
      criticoCount += 1;
      lowAttendanceCount += 1;
      lowVotingCount += 1;
      anyAlertCount += 1;
    } else if (isLowAttendance) {
      status = 'baixa_presenca';
      lowAttendanceCount += 1;
      anyAlertCount += 1;
    } else if (isLowVoting) {
      status = 'baixa_participacao';
      lowVotingCount += 1;
      anyAlertCount += 1;
    } else if (
      (attendancePct === null || attendancePct >= ATTENDANCE_TARGET_PCT) &&
      (votingPct === null || votingPct >= VOTING_POSITIVE_PCT)
    ) {
      status = 'positivo';
      positiveCount += 1;
    } else {
      status = 'regular';
      regularCount += 1;
    }

    return {
      student,
      daysPresent,
      daysAbsent,
      totalAttendanceDays,
      attendancePct,
      sessionsVoted,
      totalSessions,
      votingPct,
      totalVotesCast,
      isLowAttendance,
      isLowVoting,
      status
    };
  });

  // Sort: critical first, then low attendance, then low voting, then regular, then positive
  const priority: Record<StudentDiagnosticStatus, number> = {
    critico: 0,
    baixa_presenca: 1,
    baixa_participacao: 2,
    regular: 3,
    positivo: 4,
    sem_dados: 5
  };

  rows.sort((a, b) => {
    if (priority[a.status] !== priority[b.status]) {
      return priority[a.status] - priority[b.status];
    }
    const attA = a.attendancePct ?? 100;
    const attB = b.attendancePct ?? 100;
    if (attA !== attB) return attA - attB;
    return a.student.name.localeCompare(b.student.name);
  });

  return {
    rows,
    totalStudents: students.length,
    criticoCount,
    lowAttendanceCount,
    lowVotingCount,
    anyAlertCount,
    positiveCount,
    regularCount,
    avgAttendancePct: attendanceRatedCount > 0 ? Number((attendanceSum / attendanceRatedCount).toFixed(1)) : 0,
    avgVotingPct: votingRatedCount > 0 ? Number((votingSum / votingRatedCount).toFixed(1)) : 0,
    totalAttendanceDays,
    totalSessions
  };
}

interface StudentDiagnosticsPanelProps {
  summary: SchoolDiagnosticSummary;
  title?: string;
  subtitle?: string;
}

export const StudentDiagnosticsPanel: React.FC<StudentDiagnosticsPanelProps> = ({
  summary,
  title = 'Diagnóstico Individual — Presença e Participação Eleitoral',
  subtitle = 'Identifica alunos com baixo índice de frequência (< 75%), baixa participação em eleições (< 50%) e destaques positivos (≥ 75%)'
}) => {
  const [filterMode, setFilterMode] = useState<
    'todos' | 'alertas' | 'baixa_presenca' | 'baixa_participacao' | 'positivo'
  >('todos');
  const [search, setSearch] = useState('');
  const [serieFilter, setSerieFilter] = useState('all');
  const [visibleCount, setVisibleCount] = useState(25);

  const availableSeries = useMemo(() => {
    const set = new Set<string>();
    summary.rows.forEach(r => {
      if (r.student.sala) set.add(r.student.sala);
    });
    return Array.from(set).sort();
  }, [summary.rows]);

  const filteredRows = useMemo(() => {
    return summary.rows.filter(row => {
      if (filterMode === 'alertas' && !row.isLowAttendance && !row.isLowVoting) return false;
      if (filterMode === 'baixa_presenca' && !row.isLowAttendance) return false;
      if (filterMode === 'baixa_participacao' && !row.isLowVoting) return false;
      if (filterMode === 'positivo' && row.status !== 'positivo') return false;

      if (serieFilter !== 'all' && row.student.sala !== serieFilter) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          row.student.name.toLowerCase().includes(q) ||
          row.student.matricula.toLowerCase().includes(q) ||
          (row.student.turma || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [summary.rows, filterMode, serieFilter, search]);

  const renderStatusLabel = (status: StudentDiagnosticStatus) => {
    switch (status) {
      case 'critico':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#DC2626]">
            <i className="fas fa-exclamation-triangle text-[11px]"></i>
            Crítico: presença e voto
          </span>
        );
      case 'baixa_presenca':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E04444]">
            <i className="fas fa-user-clock text-[11px]"></i>
            Baixa presença
          </span>
        );
      case 'baixa_participacao':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D97706]">
            <i className="fas fa-vote-yea text-[11px]"></i>
            Baixa participação
          </span>
        );
      case 'positivo':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488]">
            <i className="fas fa-check-circle text-[11px]"></i>
            Destaque positivo
          </span>
        );
      case 'regular':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <i className="fas fa-minus-circle text-[11px] text-slate-400"></i>
            Regular
          </span>
        );
      default:
        return (
          <span className="text-xs text-slate-400">Sem registros</span>
        );
    }
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-lg overflow-hidden">
      {/* Header & Controls */}
      <div className="p-5 border-b border-slate-100 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-800">{title}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 tabular-nums">
            <span>
              Base: <strong className="text-slate-800">{summary.totalAttendanceDays}</strong> chamadas
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-slate-800">{summary.totalSessions}</strong> eleições
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#E04444] font-semibold">
              {summary.anyAlertCount} em alerta
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#0D9488] font-semibold">
              {summary.positiveCount} positivos
            </span>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Interactive Segmented Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {[
              { id: 'todos', label: `Todos (${summary.totalStudents})` },
              { id: 'alertas', label: `Em Alerta (${summary.anyAlertCount})` },
              { id: 'baixa_presenca', label: `Baixa Presença (${summary.lowAttendanceCount})` },
              { id: 'baixa_participacao', label: `Baixa Participação (${summary.lowVotingCount})` },
              { id: 'positivo', label: `Positivos (${summary.positiveCount})` }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilterMode(tab.id as any);
                  setVisibleCount(25);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterMode === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & Série */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-56">
              <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar aluno ou matrícula..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 outline-none focus:ring-2 focus:ring-slate-300"
              />
            </div>
            <select
              value={serieFilter}
              onChange={e => setSerieFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none cursor-pointer"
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
      </div>

      {/* High-density Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead className="bg-slate-50 text-slate-500 text-[11px] font-semibold border-b border-slate-200">
            <tr>
              <th className="py-2.5 px-4">Aluno / Matrícula</th>
              <th className="py-2.5 px-4">Série · Turma · Turno</th>
              <th className="py-2.5 px-4">Índice de Presença</th>
              <th className="py-2.5 px-4">Participação em Eleições</th>
              <th className="py-2.5 px-4 text-right">Diagnóstico</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {filteredRows.length > 0 ? (
              filteredRows.slice(0, visibleCount).map(row => (
                <tr key={row.student.matricula} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-2.5 px-4">
                    <p className="font-semibold text-slate-800 leading-tight">{row.student.name}</p>
                    <p className="text-[11px] font-mono text-slate-400 tabular-nums mt-0.5">
                      {row.student.matricula}
                    </p>
                  </td>

                  <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                    {row.student.sala}
                    {row.student.turma ? ` · ${row.student.turma}` : ''}
                    {row.student.turno ? ` · ${row.student.turno}` : ''}
                  </td>

                  <td className="py-2.5 px-4 min-w-[175px]">
                    {row.attendancePct !== null ? (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between tabular-nums">
                          <span
                            className={`font-bold ${
                              row.isLowAttendance ? 'text-[#E04444]' : 'text-[#0D9488]'
                            }`}
                          >
                            {formatPtNumber(row.attendancePct, 1)}%
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {row.daysPresent}/{row.totalAttendanceDays} dias ({row.daysAbsent} faltas)
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${Math.min(100, row.attendancePct)}%`,
                              backgroundColor: row.isLowAttendance ? BI_COLORS.negative : BI_COLORS.positive
                            }}
                          />
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-400">Sem chamadas registradas</span>
                    )}
                  </td>

                  <td className="py-2.5 px-4 min-w-[175px]">
                    {row.votingPct !== null ? (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between tabular-nums">
                          <span
                            className={`font-bold ${
                              row.isLowVoting ? 'text-[#E04444]' : 'text-[#0D9488]'
                            }`}
                          >
                            {formatPtNumber(row.votingPct, 1)}%
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {row.sessionsVoted}/{row.totalSessions} eleições ({row.totalVotesCast} votos)
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${Math.min(100, row.votingPct)}%`,
                              backgroundColor: row.isLowVoting ? BI_COLORS.negative : BI_COLORS.positive
                            }}
                          />
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-400">Sem eleições registradas</span>
                    )}
                  </td>

                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    {renderStatusLabel(row.status)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-400 text-xs">
                  Nenhum aluno corresponde ao filtro selecionado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {filteredRows.length > visibleCount && (
        <div className="p-3 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span className="tabular-nums">
            Exibindo {visibleCount} de {filteredRows.length} alunos
          </span>
          <button
            type="button"
            onClick={() => setVisibleCount(v => v + 40)}
            className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold rounded-md transition-colors cursor-pointer"
          >
            Carregar mais alunos
          </button>
        </div>
      )}
    </div>
  );
};
