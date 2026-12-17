import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  DivergingDatum,
  SchoolDiagnosticSummary,
  StudentDiagnosticStatus,
  formatPtNumber
} from '../components/DashboardAnalyticsPrimitives';

export interface VotingOptionResultItem {
  id: string;
  name: string;
  identificador: string;
  category: string;
  votos: number;
  percentual: number;
}

export interface ClassRankingItem {
  name: string;
  total: number;
  voters: number;
  nonVoters: number;
  pct: number;
}

export interface AuditLogItem {
  id: string;
  matricula: string;
  studentName: string;
  sala: string;
  turma: string;
  turno: string;
  category: string;
  votedFor: string;
  timestamp: string;
}

export interface VotingPdfReportPayload {
  filtersSummary: {
    category: string;
    session: string;
    period: string;
    turno: string;
    serie: string;
    attendanceRefDate: string | null;
  };
  kpis: {
    totalStudents: number;
    presentCount: number;
    presenceRatePct: number;
    absentCount: number;
    absenceRatePct: number;
    uniqueVoterCount: number;
    totalVotesCount: number;
    overallTurnoutPct: number;
    participationAmongPresentPct: number;
    hasAttendanceBase: boolean;
    abstentionCount: number;
    abstentionRatePct: number;
    categoriesCount: number;
    leadingOptionLabel: string;
    positiveCount: number;
    positivePct: number;
    alertCount: number;
    alertPct: number;
  };
  divergingLabel: string;
  divergingData: DivergingDatum[];
  optionResults: VotingOptionResultItem[];
  classRanking: ClassRankingItem[];
  diagnostics: SchoolDiagnosticSummary;
  auditList: AuditLogItem[];
}

const TEAL: [number, number, number] = [13, 148, 136];
const CORAL: [number, number, number] = [224, 68, 68];
const AMBER: [number, number, number] = [217, 119, 6];
const SLATE_900: [number, number, number] = [15, 23, 42];
const SLATE_700: [number, number, number] = [51, 65, 85];
const SLATE_500: [number, number, number] = [100, 116, 139];
const SLATE_200: [number, number, number] = [226, 232, 240];
const SLATE_50: [number, number, number] = [248, 250, 252];

function statusText(status: StudentDiagnosticStatus): string {
  switch (status) {
    case 'critico':
      return 'Crítico (Presença e Voto)';
    case 'baixa_presenca':
      return 'Baixa Presença (< 75%)';
    case 'baixa_participacao':
      return 'Baixa Participação (< 50%)';
    case 'positivo':
      return 'Destaque Positivo';
    case 'regular':
      return 'Regular';
    default:
      return 'Sem Registros';
  }
}

export function generateVotingDashboardA4Pdf(payload: VotingPdfReportPayload): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 12;
  const contentWidth = pageWidth - marginX * 2; // 186mm
  const nowStr = new Date().toLocaleString('pt-BR');

  let cursorY = 12;

  const ensureSpace = (neededMm: number) => {
    if (cursorY + neededMm > pageHeight - 16) {
      doc.addPage();
      cursorY = 14;
    }
  };

  const drawSectionHeading = (title: string, subtitle?: string) => {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...SLATE_900);
    doc.text(title, marginX, cursorY);
    cursorY += 4.2;

    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...SLATE_500);
      doc.text(subtitle, marginX, cursorY);
      cursorY += 3.5;
    }

    doc.setDrawColor(...SLATE_200);
    doc.setLineWidth(0.3);
    doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
    cursorY += 4;
  };

  // ==========================================================================
  // HEADER BANNER (Executive Institutional A4 Header)
  // ==========================================================================
  doc.setFillColor(...SLATE_900);
  doc.roundedRect(marginX, cursorY, contentWidth, 24, 2, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text('EDUVOTAÇÃO — Relatório Completo de Votações', marginX + 5, cursorY + 8.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    'Avaliação analítica das eleições escolares, frequência discente, desempenho por turma e auditoria nominal',
    marginX + 5,
    cursorY + 14.5
  );

  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`Emitido em: ${nowStr}   |   Formato: A4`, marginX + 5, cursorY + 20);

  cursorY += 28;

  // Active Filters Strip
  doc.setFillColor(...SLATE_50);
  doc.setDrawColor(...SLATE_200);
  doc.setLineWidth(0.25);
  doc.roundedRect(marginX, cursorY, contentWidth, 11, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...SLATE_700);
  const f = payload.filtersSummary;
  const filterLine1 = `Categoria: ${f.category}   |   Eleição: ${f.session}   |   Período: ${f.period}`;
  const filterLine2 = `Turno: ${f.turno}   |   Série: ${f.serie}   |   Chamada ref.: ${f.attendanceRefDate || 'Sem chamada registrada'}`;
  doc.text(filterLine1, marginX + 3.5, cursorY + 4.5, { maxWidth: contentWidth - 7 });
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...SLATE_500);
  doc.text(filterLine2, marginX + 3.5, cursorY + 8.8, { maxWidth: contentWidth - 7 });

  cursorY += 16;

  // ==========================================================================
  // SECTION 1: EXECUTIVE BI INDICATORS
  // ==========================================================================
  drawSectionHeading(
    '1. Indicadores Executivos de Participação e Assiduidade',
    'Resumo consolidado considerando total matriculado, alunos presentes, faltosos, abstenções e metas escolares'
  );

  const k = payload.kpis;
  const highlightTitle = k.hasAttendanceBase ? '% Participação dos Presentes' : '% Participação nas Urnas';
  const metGoal = k.participationAmongPresentPct >= 75;

  // Primary Highlight Bar (Central Gauge Equivalent)
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...(metGoal ? TEAL : CORAL));
  doc.setLineWidth(0.5);
  doc.roundedRect(marginX, cursorY, contentWidth, 17, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...SLATE_700);
  doc.text(highlightTitle, marginX + 4, cursorY + 6);

  doc.setFontSize(16);
  doc.setTextColor(...(metGoal ? TEAL : CORAL));
  doc.text(`${formatPtNumber(k.participationAmongPresentPct, 1)}%`, marginX + 4, cursorY + 13.5);

  // Horizontal Goal Progress Bar inside Highlight Card
  const barX = marginX + 56;
  const barW = contentWidth - 62;
  const barY = cursorY + 6.5;
  doc.setFillColor(226, 232, 240);
  doc.roundedRect(barX, barY, barW, 4, 1.5, 1.5, 'F');
  const fillW = Math.max(0, Math.min(barW, (k.participationAmongPresentPct / 100) * barW));
  if (fillW > 0) {
    doc.setFillColor(...(metGoal ? TEAL : CORAL));
    doc.roundedRect(barX, barY, fillW, 4, 1.5, 1.5, 'F');
  }
  // 75% target marker
  const markerX = barX + barW * 0.75;
  doc.setDrawColor(...SLATE_900);
  doc.setLineWidth(0.45);
  doc.line(markerX, barY - 1.2, markerX, barY + 5.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...SLATE_500);
  doc.text(
    `Objetivo: 75,0%   |   Votos computados: ${formatPtNumber(k.totalVotesCount)}   |   Opção líder: ${k.leadingOptionLabel}`,
    barX,
    cursorY + 14.2,
    { maxWidth: barW }
  );

  cursorY += 20;

  // 2x4 KPI Grid
  const kpiCards: Array<{
    label: string;
    value: string;
    sub: string;
    color: [number, number, number];
  }> = [
    {
      label: 'Total de Alunos',
      value: formatPtNumber(k.totalStudents),
      sub: 'Matriculados no recorte',
      color: SLATE_900
    },
    {
      label: 'Alunos Presentes',
      value: formatPtNumber(k.presentCount),
      sub: `${formatPtNumber(k.presenceRatePct, 1)}% de assiduidade`,
      color: k.presenceRatePct >= 75 ? TEAL : CORAL
    },
    {
      label: 'Eleitores Participantes',
      value: formatPtNumber(k.uniqueVoterCount),
      sub: `${formatPtNumber(k.overallTurnoutPct, 1)}% do total de alunos`,
      color: k.uniqueVoterCount > 0 ? TEAL : SLATE_700
    },
    {
      label: 'Alunos Faltosos',
      value: formatPtNumber(k.absentCount),
      sub: `${formatPtNumber(k.absenceRatePct, 1)}% ausentes`,
      color: k.absentCount > 0 ? CORAL : TEAL
    },
    {
      label: 'Abstenções (s/ Voto)',
      value: formatPtNumber(k.abstentionCount),
      sub: `${formatPtNumber(k.abstentionRatePct, 1)}% não votaram`,
      color: k.abstentionRatePct > 25 ? CORAL : TEAL
    },
    {
      label: 'Categorias Avaliadas',
      value: formatPtNumber(k.categoriesCount),
      sub: 'Cadastradas no sistema',
      color: SLATE_900
    },
    {
      label: 'Destaques Positivos',
      value: `${formatPtNumber(k.positivePct, 1)}%`,
      sub: `${formatPtNumber(k.positiveCount)} alunos (≥ 75%)`,
      color: k.positiveCount > 0 ? TEAL : SLATE_700
    },
    {
      label: 'Alunos em Alerta',
      value: `${formatPtNumber(k.alertPct, 1)}%`,
      sub: `${formatPtNumber(k.alertCount)} em índice baixo`,
      color: k.alertCount > 0 ? CORAL : TEAL
    }
  ];

  const colGap = 3;
  const cardW = (contentWidth - colGap * 3) / 4;
  const cardH = 18;

  kpiCards.forEach((card, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const x = marginX + col * (cardW + colGap);
    const y = cursorY + row * (cardH + 3);

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...SLATE_200);
    doc.setLineWidth(0.25);
    doc.roundedRect(x, y, cardW, cardH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...SLATE_500);
    doc.text(card.label, x + cardW / 2, y + 4.8, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...card.color);
    doc.text(card.value, x + cardW / 2, y + 11.2, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...SLATE_500);
    doc.text(card.sub, x + cardW / 2, y + 15.6, { align: 'center', maxWidth: cardW - 3 });
  });

  cursorY += cardH * 2 + 10;

  // ==========================================================================
  // SECTION 2: DIVERGING POSITIVE VS NEGATIVE VISUAL CHART
  // ==========================================================================
  drawSectionHeading(
    `2. Comparativo Positivo vs. Negativo (${payload.divergingLabel})`,
    'Verde-azulado indica alunos votantes; vermelho indica faltosos/abstenções; saldo líquido = votantes menos não votantes'
  );

  if (payload.divergingData.length > 0) {
    const chartRows = payload.divergingData.slice(0, 12);
    const maxMag = Math.max(
      1,
      ...chartRows.map(r => Math.max(r.positive, Math.abs(r.negative)))
    );

    const rowH = 7.5;
    const neededChartH = chartRows.length * rowH + 10;
    ensureSpace(neededChartH);

    const labelColW = 42;
    const balanceColW = 24;
    const plotW = contentWidth - labelColW - balanceColW - 4;
    const zeroX = marginX + labelColW + plotW / 2;
    const halfPlotW = plotW / 2 - 4;

    // Column mini-headers
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...SLATE_500);
    doc.text('Dimensão', marginX, cursorY);
    doc.setTextColor(...CORAL);
    doc.text('Faltas e Abstenções', zeroX - 2, cursorY, { align: 'right' });
    doc.setTextColor(...TEAL);
    doc.text('Alunos que Votaram', zeroX + 2, cursorY, { align: 'left' });
    doc.setTextColor(...SLATE_700);
    doc.text('Saldo', pageWidth - marginX, cursorY, { align: 'right' });
    cursorY += 2.5;

    const plotStartY = cursorY;

    chartRows.forEach((item, idx) => {
      const y = plotStartY + idx * rowH;
      const negAbs = Math.abs(item.negative);

      // Subtle alternating band
      if (idx % 2 === 0) {
        doc.setFillColor(...SLATE_50);
        doc.rect(marginX, y, contentWidth, rowH, 'F');
      }

      // Label
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...SLATE_700);
      const lbl = (item.fullLabel || item.label).slice(0, 26);
      doc.text(lbl, marginX + 1.5, y + 4.8);

      // Negative bar extending left from zeroX
      const negW = (negAbs / maxMag) * halfPlotW;
      if (negW > 0) {
        doc.setFillColor(...CORAL);
        doc.rect(zeroX - negW, y + 1.8, negW, 3.8, 'F');
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(...CORAL);
      doc.text(`${negAbs}`, zeroX - negW - 1.2, y + 4.8, { align: 'right' });

      // Positive bar extending right from zeroX
      const posW = (item.positive / maxMag) * halfPlotW;
      if (posW > 0) {
        doc.setFillColor(...TEAL);
        doc.rect(zeroX, y + 1.8, posW, 3.8, 'F');
      }
      doc.setTextColor(...TEAL);
      doc.text(`${item.positive}`, zeroX + posW + 1.2, y + 4.8, { align: 'left' });

      // Net Balance
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...(item.balance >= 0 ? TEAL : CORAL));
      doc.text(
        item.balance > 0 ? `+${item.balance}` : `${item.balance}`,
        pageWidth - marginX - 1,
        y + 4.8,
        { align: 'right' }
      );
    });

    // Zero baseline vertical line
    doc.setDrawColor(...SLATE_700);
    doc.setLineWidth(0.35);
    doc.line(zeroX, plotStartY, zeroX, plotStartY + chartRows.length * rowH);

    cursorY = plotStartY + chartRows.length * rowH + 7;
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE_500);
    doc.text('Sem dados comparativos disponíveis para o filtro atual.', marginX, cursorY + 2);
    cursorY += 8;
  }

  // ==========================================================================
  // SECTION 3: RESULTADO DAS OPÇÕES NAS URNAS
  // ==========================================================================
  drawSectionHeading(
    '3. Resultado das Opções nas Urnas',
    `Percentuais calculados sobre a base de ${formatPtNumber(k.totalStudents)} alunos matriculados`
  );

  if (payload.optionResults.length > 0) {
    autoTable(doc, {
      startY: cursorY,
      margin: { left: marginX, right: marginX },
      head: [['Opção / Candidato', 'Categoria', 'Identificador', 'Votos', '% sobre Alunos']],
      body: payload.optionResults.map(opt => [
        opt.name,
        opt.category,
        opt.identificador,
        formatPtNumber(opt.votos),
        `${formatPtNumber(opt.percentual, 1)}%`
      ]),
      styles: { fontSize: 8, cellPadding: 2.2, textColor: SLATE_700 },
      headStyles: { fillColor: SLATE_900, textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: SLATE_50 },
      columnStyles: {
        3: { halign: 'right', fontStyle: 'bold' },
        4: { halign: 'right', fontStyle: 'bold' }
      }
    });
    cursorY = (doc as any).lastAutoTable.finalY + 8;
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE_500);
    doc.text('Nenhuma opção ou voto computado para o filtro atual.', marginX, cursorY + 2);
    cursorY += 8;
  }

  // ==========================================================================
  // SECTION 4: DESEMPENHO POR TURMA
  // ==========================================================================
  drawSectionHeading(
    '4. Desempenho por Turma',
    'Participação eleitoral por turma considerando a meta mínima escolar de 75%'
  );

  if (payload.classRanking.length > 0) {
    autoTable(doc, {
      startY: cursorY,
      margin: { left: marginX, right: marginX },
      head: [['Série · Turma', 'Total Alunos', 'Votantes', 'Sem Voto', 'Participação', 'Situação']],
      body: payload.classRanking.map(item => [
        item.name,
        formatPtNumber(item.total),
        formatPtNumber(item.voters),
        formatPtNumber(item.nonVoters),
        `${formatPtNumber(item.pct, 1)}%`,
        item.pct >= 75 ? 'Meta atingida' : item.pct < 50 ? 'Baixa participação' : 'Regular'
      ]),
      styles: { fontSize: 8, cellPadding: 2.2, textColor: SLATE_700 },
      headStyles: { fillColor: SLATE_900, textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: SLATE_50 },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right', fontStyle: 'bold' },
        3: { halign: 'right' },
        4: { halign: 'right', fontStyle: 'bold' },
        5: { halign: 'right', fontStyle: 'bold' }
      },
      didParseCell: data => {
        if (data.section === 'body' && data.column.index === 5) {
          const val = String(data.cell.raw || '');
          if (val === 'Meta atingida') data.cell.styles.textColor = TEAL;
          else if (val === 'Baixa participação') data.cell.styles.textColor = CORAL;
          else data.cell.styles.textColor = SLATE_700;
        }
      }
    });
    cursorY = (doc as any).lastAutoTable.finalY + 8;
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE_500);
    doc.text('Nenhuma turma encontrada no recorte.', marginX, cursorY + 2);
    cursorY += 8;
  }

  // ==========================================================================
  // SECTION 5: DIAGNÓSTICO INDIVIDUAL DE ALUNOS (PRESENÇA E PARTICIPAÇÃO)
  // ==========================================================================
  drawSectionHeading(
    '5. Diagnóstico Individual de Alunos — Presença e Participação Eleitoral',
    `Base: ${payload.diagnostics.totalAttendanceDays} chamadas · ${payload.diagnostics.totalSessions} eleições · ${payload.diagnostics.anyAlertCount} em alerta · ${payload.diagnostics.positiveCount} positivos`
  );

  if (payload.diagnostics.rows.length > 0) {
    autoTable(doc, {
      startY: cursorY,
      margin: { left: marginX, right: marginX },
      head: [['Matrícula', 'Estudante', 'Série / Turma / Turno', 'Presença', 'Eleições', 'Diagnóstico']],
      body: payload.diagnostics.rows.map(row => [
        row.student.matricula,
        row.student.name,
        `${row.student.sala}${row.student.turma ? ` · ${row.student.turma}` : ''}${row.student.turno ? ` · ${row.student.turno}` : ''}`,
        row.attendancePct !== null
          ? `${formatPtNumber(row.attendancePct, 1)}% (${row.daysPresent}/${row.totalAttendanceDays})`
          : 'Sem chamadas',
        row.votingPct !== null
          ? `${formatPtNumber(row.votingPct, 1)}% (${row.sessionsVoted}/${row.totalSessions})`
          : 'Sem eleições',
        statusText(row.status)
      ]),
      styles: { fontSize: 7.3, cellPadding: 2, textColor: SLATE_700 },
      headStyles: { fillColor: SLATE_900, textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: SLATE_50 },
      columnStyles: {
        0: { cellWidth: 24 },
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'right', fontStyle: 'bold' }
      },
      didParseCell: data => {
        if (data.section === 'body' && data.column.index === 5) {
          const val = String(data.cell.raw || '');
          if (val.includes('Crítico') || val.includes('Baixa Presença')) {
            data.cell.styles.textColor = CORAL;
          } else if (val.includes('Baixa Participação')) {
            data.cell.styles.textColor = AMBER;
          } else if (val.includes('Positivo')) {
            data.cell.styles.textColor = TEAL;
          }
        }
      }
    });
    cursorY = (doc as any).lastAutoTable.finalY + 8;
  }

  // ==========================================================================
  // SECTION 6: AUDITORIA & REGISTRO NOMINAL DE VOTOS
  // ==========================================================================
  drawSectionHeading(
    '6. Auditoria & Registro Nominal de Votos',
    `Total de ${formatPtNumber(payload.auditList.length)} registros computados no recorte filtrado`
  );

  if (payload.auditList.length > 0) {
    autoTable(doc, {
      startY: cursorY,
      margin: { left: marginX, right: marginX },
      head: [['Matrícula', 'Estudante', 'Série · Turma', 'Categoria', 'Opção Escolhida', 'Data / Hora']],
      body: payload.auditList.map(item => [
        item.matricula,
        item.studentName,
        `${item.sala} · ${item.turma}`,
        item.category,
        item.votedFor,
        new Date(item.timestamp).toLocaleString('pt-BR')
      ]),
      styles: { fontSize: 7.3, cellPadding: 2, textColor: SLATE_700 },
      headStyles: { fillColor: SLATE_900, textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: SLATE_50 },
      columnStyles: {
        0: { cellWidth: 24 },
        5: { halign: 'right', cellWidth: 30 }
      }
    });
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE_500);
    doc.text('Nenhum registro de voto encontrado para o filtro aplicado.', marginX, cursorY + 2);
  }

  // ==========================================================================
  // REPEATING A4 FOOTER WITH PAGE NUMBERS
  // ==========================================================================
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...SLATE_200);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageHeight - 11, pageWidth - marginX, pageHeight - 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...SLATE_500);
    doc.text(
      `EDUVOTAÇÃO · Relatório Oficial em Folha A4 · Gerado em ${nowStr}`,
      marginX,
      pageHeight - 6.8
    );
    doc.text(
      `Página ${p} de ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 6.8,
      { align: 'right' }
    );
  }

  const fileDate = new Date().toISOString().split('T')[0];
  doc.save(`relatorio_votacoes_A4_${fileDate}.pdf`);
}
