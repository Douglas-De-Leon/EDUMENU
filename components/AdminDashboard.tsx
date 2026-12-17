import React from 'react';
import { Selection, MealOption, Student, VotingSession, AttendanceRecord } from '../types';
import { VotingManagement } from './VotingManagement';
import { IntelligentVotingDashboard } from './IntelligentVotingDashboard';
import { IntelligentAttendanceDashboard } from './IntelligentAttendanceDashboard';

export type AdminSectionTab = 'criar_votacao' | 'dashboard_votacoes' | 'dashboard_frequencias';

interface AdminDashboardProps {
  activeTab: AdminSectionTab;
  selections: Selection[];
  mealOptions: MealOption[];
  votingSessions?: VotingSession[];
  onAddMeal: (meal: MealOption) => void;
  onUpdateMeal: (meal: MealOption) => void;
  onDeleteMeal: (id: string) => void;
  onAddVotingSession?: (session: VotingSession) => Promise<boolean> | void;
  onUpdateVotingSession?: (session: VotingSession) => Promise<void> | void;
  onDeleteVotingSession?: (id: string) => Promise<void> | void;
  students: Student[];
  attendanceRecords?: AttendanceRecord[];
  onSaveAttendance?: (date: string, presentMatriculas: string[]) => Promise<void> | void;
  currentSchoolId?: string | null;
  onSyncDatabase?: () => void;
  isSyncing?: boolean;
  lastSync?: string | null;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  activeTab,
  selections,
  mealOptions,
  votingSessions = [],
  onAddMeal,
  onAddVotingSession,
  onUpdateVotingSession,
  onDeleteVotingSession,
  students,
  attendanceRecords = [],
  onSaveAttendance,
  currentSchoolId,
  onSyncDatabase,
  isSyncing = false,
  lastSync
}) => {
  return (
    <div className="w-full space-y-6 animate-fadeIn min-w-0">
      {/* 1. Criar Votação */}
      {activeTab === 'criar_votacao' && (
        <VotingManagement
          mealOptions={mealOptions}
          votingSessions={votingSessions}
          onAddVotingSession={onAddVotingSession || (() => {})}
          onUpdateVotingSession={onUpdateVotingSession || (() => {})}
          onDeleteVotingSession={onDeleteVotingSession || (() => {})}
          onAddMeal={onAddMeal}
        />
      )}

      {/* 2. Dashboard Inteligente de Votações */}
      {activeTab === 'dashboard_votacoes' && (
        <IntelligentVotingDashboard
          selections={selections}
          mealOptions={mealOptions}
          votingSessions={votingSessions}
          students={students}
          attendanceRecords={attendanceRecords}
          lastSync={lastSync}
          onRefresh={onSyncDatabase}
          isSyncing={isSyncing}
        />
      )}

      {/* 3. Dashboard Inteligente de Frequências */}
      {activeTab === 'dashboard_frequencias' && (
        <IntelligentAttendanceDashboard
          students={students}
          attendanceRecords={attendanceRecords}
          onSaveAttendance={onSaveAttendance || (async () => {})}
          selections={selections}
          votingSessions={votingSessions}
          currentSchoolId={currentSchoolId}
        />
      )}
    </div>
  );
};

