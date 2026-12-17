
import React, { useState, useEffect, useMemo } from 'react';
import { Layout, TopNavItem, TopUserProfile } from './components/Layout';
import { StatsDashboard } from './components/StatsDashboard';
import { AdminDashboard, AdminSectionTab } from './components/AdminDashboard';
import { UserManagementDashboard } from './components/UserManagementDashboard';
import { MasterDashboard } from './components/MasterDashboard';
import { LandingPage } from './components/LandingPage';
import { Student, Selection, MealOption, AdminUser, School, VotingSession, AttendanceRecord } from './types';
import { db } from './firebase';
import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  limit,
  onSnapshot
} from 'firebase/firestore';
import { 
  getCachedData, 
  setCachedData, 
  CACHE_KEYS, 
  getLastSyncTime 
} from './utils/storageCache';
import { handleFirestoreError, OperationType } from './utils/firestoreErrorHandler';
import { sanitizeForFirestore } from './utils/firestoreSanitize';
import { StudentVotingDashboard } from './components/StudentVotingDashboard';
import { StudentProfileModal } from './components/StudentProfileModal';
import { StudentPasswordModal } from './components/StudentPasswordModal';
import { testDatabaseConnection } from './firebase';

function dedupeByKey<T>(items: T[], key: keyof T): T[] {
  if (!Array.isArray(items)) return [];
  const map = new Map<any, T>();
  for (const item of items) {
    if (item && item[key] !== undefined) {
      map.set(item[key], item);
    }
  }
  return Array.from(map.values());
}

const App: React.FC = () => {
  const [userRole, setUserRole] = useState<'student' | 'admin' | 'master' | null>(() => {
    return (localStorage.getItem('userRole') as any) || null;
  });
  const [view, setView] = useState<'student' | 'admin' | 'users' | 'master_admins'>(() => {
    return (localStorage.getItem('view') as any) || 'student';
  });
  const [adminTab, setAdminTab] = useState<AdminSectionTab>('criar_votacao');
  const [masterTab, setMasterTab] = useState<'schools' | 'admins'>('schools');
  const [loginStep, setLoginStep] = useState<'landing' | 'role_selection' | 'student_login' | 'admin_login'>('landing');
  const [loginId, setLoginId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [dbLatency, setDbLatency] = useState<number | null>(null);
  const [isTestingDb, setIsTestingDb] = useState(false);
  const [toast, setToast] = useState<{ message: string; type?: 'success' | 'info' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Testa conexão com Firestore ao inicializar para aquecer a rota de rede
  useEffect(() => {
    testDatabaseConnection().then(res => {
      if (res.success) {
        setDbLatency(res.latencyMs);
      }
    }).catch(() => {});
  }, []);

  const handleTestDatabase = async () => {
    setIsTestingDb(true);
    try {
      const res = await testDatabaseConnection();
      if (res.success) {
        setDbLatency(res.latencyMs);
        showToast(`Banco Firestore testado com sucesso! Resposta em ${res.latencyMs}ms`, 'success');
      } else {
        showToast(`Alerta no teste do banco: ${res.error}`, 'error');
      }
    } catch (e: any) {
      showToast(`Erro ao testar banco: ${e.message}`, 'error');
    } finally {
      setIsTestingDb(false);
    }
  };

  const [currentStudent, setCurrentStudent] = useState<Student | null>(() => {
    const saved = localStorage.getItem('currentStudent');
    return saved ? JSON.parse(saved) : null;
  });
  const [showStudentProfileModal, setShowStudentProfileModal] = useState(false);
  const [showStudentPasswordModal, setShowStudentPasswordModal] = useState(false);
  const [registeredStudents, setRegisteredStudents] = useState<Student[]>(() => {
    return dedupeByKey(getCachedData<Student[]>(CACHE_KEYS.STUDENTS) || [], 'matricula');
  });
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>(() => {
    return dedupeByKey(getCachedData<AdminUser[]>(CACHE_KEYS.ADMINS) || [], 'id');
  });
  const [schools, setSchools] = useState<School[]>(() => {
    return dedupeByKey(getCachedData<School[]>(CACHE_KEYS.SCHOOLS) || [], 'id');
  });
  const [currentSchoolId, setCurrentSchoolId] = useState<string | null>(() => {
    return localStorage.getItem('currentSchoolId') || null;
  });
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>(() => {
    return dedupeByKey(getCachedData<AttendanceRecord[]>(CACHE_KEYS.ATTENDANCE) || [], 'id');
  });
  const [selections, setSelections] = useState<Selection[]>(() => {
    const savedRole = localStorage.getItem('userRole');
    const savedStudentStr = localStorage.getItem('currentStudent');
    if (savedRole === 'student' && savedStudentStr) {
      try {
        const student = JSON.parse(savedStudentStr);
        const cachedVotes = getCachedData<Selection[]>(CACHE_KEYS.STUDENT_VOTES(student.matricula));
        if (cachedVotes) return cachedVotes;
      } catch (e) {}
    }
    return getCachedData<Selection[]>(CACHE_KEYS.SELECTIONS) || [];
  });
  const [mealOptions, setMealOptions] = useState<MealOption[]>(() => {
    return dedupeByKey(getCachedData<MealOption[]>(CACHE_KEYS.MEALS) || [], 'id');
  });
  const [votingSessions, setVotingSessions] = useState<VotingSession[]>(() => {
    const cached = getCachedData<VotingSession[]>(CACHE_KEYS.SESSIONS);
    if (cached && Array.isArray(cached) && cached.length > 0) {
      const clean = cached.filter(s => !s.id.startsWith('session-gremio-') && !s.id.startsWith('session-rep-') && !s.id.startsWith('session-alim-') && !s.id.startsWith('session-outros-'));
      return dedupeByKey(clean, 'id');
    }
    return [];
  });
  const [selectedCategory, setSelectedCategory] = useState<'Gremio' | 'Representante' | 'Alimentação' | 'Outros'>('Gremio');
  const [showSummary, setShowSummary] = useState(false);
  const [selectedMealId, setSelectedMealId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(() => 
    getLastSyncTime(CACHE_KEYS.SELECTIONS) || getLastSyncTime(CACHE_KEYS.SESSIONS)
  );

  // Limpeza preventiva de dados mock obsoletos do localStorage do navegador
  useEffect(() => {
    try {
      const rawSessions = localStorage.getItem('votingSessions');
      if (rawSessions && (rawSessions.includes('session-gremio-2026') || rawSessions.includes('session-rep-2026') || rawSessions.includes('session-alim-2026'))) {
        localStorage.removeItem('votingSessions');
        localStorage.removeItem(CACHE_KEYS.SESSIONS);
      }
    } catch (e) {}
  }, []);

  const schoolMealOptions = dedupeByKey(mealOptions.filter(m => userRole === 'master' || !currentSchoolId || !m.schoolId || m.schoolId === currentSchoolId), 'id');
  const schoolSelections = selections.filter(s => userRole === 'master' || !currentSchoolId || !s.schoolId || s.schoolId === currentSchoolId);
  const schoolStudents = dedupeByKey(registeredStudents.filter(s => userRole === 'master' || !currentSchoolId || !s.schoolId || s.schoolId === currentSchoolId), 'matricula');
  const schoolVotingSessions = dedupeByKey(votingSessions.filter(v => userRole === 'master' || !currentSchoolId || !v.schoolId || v.schoolId === currentSchoolId), 'id');


  // Carregamento e sincronização em tempo real para o aluno com o banco de dados Firestore
  const loadStudentData = async (student: Student, forceRefresh = false) => {
    setIsSyncing(true);
    try {
      // 1. Carrega dados válidos do cache imediatamente para renderizar a interface sem esperar
      let cachedSessions = getCachedData<VotingSession[]>(CACHE_KEYS.SESSIONS, 5);
      if (cachedSessions && Array.isArray(cachedSessions)) {
        const clean = dedupeByKey(cachedSessions.filter(s => !s.id.startsWith('session-gremio-') && !s.id.startsWith('session-rep-') && !s.id.startsWith('session-alim-') && !s.id.startsWith('session-outros-')), 'id');
        if (clean.length > 0) setVotingSessions(clean);
      }

      let cachedMeals = getCachedData<MealOption[]>(CACHE_KEYS.MEALS, 5);
      if (cachedMeals && Array.isArray(cachedMeals) && cachedMeals.length > 0) {
        setMealOptions(dedupeByKey(cachedMeals, 'id'));
      }

      let cachedVotes = getCachedData<Selection[]>(CACHE_KEYS.STUDENT_VOTES(student.matricula), 5);
      if (cachedVotes) setSelections(cachedVotes);

      let cachedAtt = getCachedData<AttendanceRecord[]>(CACHE_KEYS.ATTENDANCE, 5);
      if (cachedAtt) setAttendanceRecords(dedupeByKey(cachedAtt, 'id'));

      // 2. Busca SEMPRE todas as informações mais recentes diretamente do banco de dados Firestore
      const [sessionsSnap, mealsSnap, votesSnap, attSnap] = await Promise.all([
        getDocs(collection(db, 'voting_sessions')),
        getDocs(collection(db, 'meals')),
        getDocs(query(collection(db, 'selections'), where('matricula', '==', student.matricula))),
        getDocs(collection(db, 'attendance'))
      ]);

      const liveSessions: VotingSession[] = [];
      sessionsSnap.forEach((d: any) => {
        const s = { id: d.id, ...d.data() } as VotingSession;
        // Descarta sessões antigas de mock se houver resquício
        if (!s.id.startsWith('session-gremio-') && !s.id.startsWith('session-rep-') && !s.id.startsWith('session-alim-') && !s.id.startsWith('session-outros-')) {
          liveSessions.push({
            ...s,
            optionIds: Array.isArray(s.optionIds) ? Array.from(new Set(s.optionIds)) : []
          });
        }
      });
      const uniqueLiveSessions = dedupeByKey(liveSessions, 'id');
      setVotingSessions(uniqueLiveSessions);
      setCachedData(CACHE_KEYS.SESSIONS, uniqueLiveSessions);

      const liveMeals: MealOption[] = [];
      mealsSnap.forEach((d: any) => {
        const m = d.data() as any;
        liveMeals.push({
          ...m,
          category: (m.category === 'Padrao' ? 'Gremio' : m.category === 'Vegetariana' ? 'Alimentação' : m.category === 'Especial' ? 'Outros' : m.category) || 'Outros'
        });
      });
      const uniqueLiveMeals = dedupeByKey(liveMeals, 'id');
      setMealOptions(uniqueLiveMeals);
      setCachedData(CACHE_KEYS.MEALS, uniqueLiveMeals);

      const liveVotes: Selection[] = [];
      votesSnap.forEach((d: any) => liveVotes.push(d.data() as Selection));
      setSelections(liveVotes);
      setCachedData(CACHE_KEYS.STUDENT_VOTES(student.matricula), liveVotes);

      const liveAtt: AttendanceRecord[] = [];
      attSnap.forEach((d: any) => liveAtt.push(d.data() as AttendanceRecord));
      setAttendanceRecords(liveAtt);
      setCachedData(CACHE_KEYS.ATTENDANCE, liveAtt);

      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLastSync(nowTime);
    } catch (err) {
      console.warn("Aviso ao carregar dados do aluno do Firestore:", err);
    } finally {
      setIsSyncing(false);
    }
  };

  // Carregamento para a gestão/admin com cache e consultas paralelas otimizadas
  const loadAdminData = async (forceRefresh = false, overrideSchoolId?: string, overrideRole?: string) => {
    setIsSyncing(true);
    try {
      const activeRole = overrideRole || userRole;
      const activeSchoolId = overrideSchoolId || currentSchoolId;

      const cachedSchools = getCachedData<School[]>(CACHE_KEYS.SCHOOLS, 30);
      const cachedAdmins = getCachedData<AdminUser[]>(CACHE_KEYS.ADMINS, 30);
      const cachedSessions = getCachedData<VotingSession[]>(CACHE_KEYS.SESSIONS, 20);
      const cachedMeals = getCachedData<MealOption[]>(CACHE_KEYS.MEALS, 20);
      const cachedStudents = getCachedData<Student[]>(CACHE_KEYS.STUDENTS, 15);
      const cachedSelections = getCachedData<Selection[]>(CACHE_KEYS.SELECTIONS, 10);
      const cachedAttendance = getCachedData<AttendanceRecord[]>(CACHE_KEYS.ATTENDANCE, 15);

      // Preenche os dados locais imediatamente para não travar a interface
      if (cachedSchools) setSchools(dedupeByKey(cachedSchools, 'id'));
      if (cachedAdmins) setAdminUsers(dedupeByKey(cachedAdmins, 'id'));
      if (cachedSessions) setVotingSessions(dedupeByKey(cachedSessions, 'id'));
      if (cachedMeals) setMealOptions(dedupeByKey(cachedMeals, 'id'));
      if (cachedStudents) setRegisteredStudents(dedupeByKey(cachedStudents, 'matricula'));
      if (cachedSelections) setSelections(cachedSelections);
      if (cachedAttendance) setAttendanceRecords(dedupeByKey(cachedAttendance, 'id'));

      // Se houver dados válidos em cache e não for atualização manual, não consome nenhuma leitura
      if (!forceRefresh && cachedSchools && cachedAdmins && cachedSessions && cachedMeals && cachedStudents && cachedSelections && cachedAttendance) {
        setIsSyncing(false);
        setLastSync(getLastSyncTime(CACHE_KEYS.SELECTIONS) || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        return;
      }

      const promises: Promise<any>[] = [
        getDocs(collection(db, 'schools')),
        getDocs(collection(db, 'admins')),
        getDocs(collection(db, 'meals')),
        getDocs(collection(db, 'voting_sessions')),
        getDocs(collection(db, 'attendance'))
      ];

      // Se for gestor escolar, filtra alunos e votos apenas da escola para economizar leituras
      if (activeRole === 'admin' && activeSchoolId) {
        promises.push(getDocs(query(collection(db, 'students'), where('schoolId', '==', activeSchoolId))));
        promises.push(getDocs(query(collection(db, 'selections'), where('schoolId', '==', activeSchoolId))));
      } else {
        promises.push(getDocs(collection(db, 'students')));
        promises.push(getDocs(collection(db, 'selections')));
      }

      const [schoolsSnap, adminsSnap, mealsSnap, sessionsSnap, attendanceSnap, studentsSnap, selectionsSnap] = await Promise.all(promises);


      const schoolsData: School[] = [];
      schoolsSnap.forEach((d: any) => schoolsData.push(d.data() as School));
      setSchools(schoolsData);
      setCachedData(CACHE_KEYS.SCHOOLS, schoolsData);

      const adminsData: AdminUser[] = [];
      adminsSnap.forEach((d: any) => adminsData.push(d.data() as AdminUser));
      setAdminUsers(adminsData);
      setCachedData(CACHE_KEYS.ADMINS, adminsData);

      const attendanceData: AttendanceRecord[] = [];
      attendanceSnap.forEach((d: any) => attendanceData.push(d.data() as AttendanceRecord));
      setAttendanceRecords(attendanceData);
      setCachedData(CACHE_KEYS.ATTENDANCE, attendanceData);

      const mealsData: MealOption[] = [];
      mealsSnap.forEach((d: any) => {
        const m = d.data() as any;
        mealsData.push({
          ...m,
          category: (m.category === 'Padrao' ? 'Gremio' : m.category === 'Vegetariana' ? 'Alimentação' : m.category === 'Especial' ? 'Outros' : m.category) || 'Outros'
        });
      });
      if (mealsData.length > 0) {
        const uniqueMeals = dedupeByKey(mealsData, 'id');
        setMealOptions(uniqueMeals);
        setCachedData(CACHE_KEYS.MEALS, uniqueMeals);
      }

      const sessionsData: VotingSession[] = [];
      sessionsSnap.forEach((d: any) => {
        const s = { id: d.id, ...d.data() } as VotingSession;
        if (!s.id.startsWith('session-gremio-') && !s.id.startsWith('session-rep-') && !s.id.startsWith('session-alim-') && !s.id.startsWith('session-outros-')) {
          sessionsData.push({
            ...s,
            optionIds: Array.isArray(s.optionIds) ? Array.from(new Set(s.optionIds)) : []
          });
        }
      });
      const uniqueSessions = dedupeByKey(sessionsData, 'id');
      setVotingSessions(uniqueSessions);
      setCachedData(CACHE_KEYS.SESSIONS, uniqueSessions);

      const studentsData: Student[] = [];
      studentsSnap.forEach((d: any) => {
        const s = d.data() as Student;
        studentsData.push({
          ...s,
          turno: s.turno || 'Integral',
          sala: s.sala || '1º Ano',
          turma: s.turma || 'A'
        });
      });
      if (studentsData.length > 0) {
        const uniqueStudents = dedupeByKey(studentsData, 'matricula');
        setRegisteredStudents(uniqueStudents);
        setCachedData(CACHE_KEYS.STUDENTS, uniqueStudents);
      }

      const selectionsData: Selection[] = [];
      selectionsSnap.forEach((d: any) => selectionsData.push(d.data() as Selection));
      setSelections(selectionsData);
      setCachedData(CACHE_KEYS.SELECTIONS, selectionsData);

      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setLastSync(nowTime);
    } catch (error: any) {
      handleFirestoreError(error, OperationType.LIST, 'admin_fetch');
      if (error.message?.includes('permission')) {
        setError('Acesso negado ao Firebase: Verifique as Regras de Segurança do Firestore.');
      }
    } finally {
      setIsSyncing(false);
    }
  };

  // Carrega apenas no carregamento inicial da página (reload) caso o usuário já tenha sessão salva
  useEffect(() => {
    const savedRole = localStorage.getItem('userRole');
    if (savedRole === 'student') {
      const savedStudent = localStorage.getItem('currentStudent');
      if (savedStudent) {
        try {
          loadStudentData(JSON.parse(savedStudent));
        } catch (e) {}
      }
    } else if (savedRole === 'admin' || savedRole === 'master') {
      loadAdminData();
    }
  }, []);

  // Sincronização em Tempo Real (Realtime Listener) com o Firestore para votações, opções, votos, presença e alunos
  useEffect(() => {
    if (!userRole) return;

    const unsubSessions = onSnapshot(collection(db, 'voting_sessions'), (snap) => {
      const list: VotingSession[] = [];
      snap.forEach(d => {
        const s = { id: d.id, ...d.data() } as VotingSession;
        if (!s.id.startsWith('session-gremio-') && !s.id.startsWith('session-rep-') && !s.id.startsWith('session-alim-') && !s.id.startsWith('session-outros-')) {
          list.push({
            ...s,
            optionIds: Array.isArray(s.optionIds) ? Array.from(new Set(s.optionIds)) : []
          });
        }
      });
      const uniqueList = dedupeByKey(list, 'id');
      setVotingSessions(uniqueList);
      setCachedData(CACHE_KEYS.SESSIONS, uniqueList);
      setLastSync(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, (err) => {
      console.warn("Aviso no listener de sessões em tempo real:", err);
    });

    const unsubMeals = onSnapshot(collection(db, 'meals'), (snap) => {
      const list: MealOption[] = [];
      snap.forEach(d => {
        const m = d.data() as any;
        list.push({
          ...m,
          category: (m.category === 'Padrao' ? 'Gremio' : m.category === 'Vegetariana' ? 'Alimentação' : m.category === 'Especial' ? 'Outros' : m.category) || 'Outros'
        });
      });
      const uniqueList = dedupeByKey(list, 'id');
      setMealOptions(uniqueList);
      setCachedData(CACHE_KEYS.MEALS, uniqueList);
    }, (err) => {
      console.warn("Aviso no listener de opções em tempo real:", err);
    });

    const unsubAttendance = onSnapshot(collection(db, 'attendance'), (snap) => {
      const list: AttendanceRecord[] = [];
      snap.forEach(d => list.push(d.data() as AttendanceRecord));
      const uniqueList = dedupeByKey(list, 'id');
      setAttendanceRecords(uniqueList);
      setCachedData(CACHE_KEYS.ATTENDANCE, uniqueList);
    }, (err) => {
      console.warn("Aviso no listener de frequência em tempo real:", err);
    });

    let unsubSelections: (() => void) | null = null;
    let unsubStudents: (() => void) | null = null;

    if (userRole === 'admin' || userRole === 'master') {
      unsubSelections = onSnapshot(collection(db, 'selections'), (snap) => {
        const map = new Map<string, Selection>();
        snap.forEach(d => {
          const s = d.data() as Selection;
          const key = `${s.matricula}_${s.votingSessionId || s.category}_${s.timestamp}`;
          map.set(key, s);
        });
        const uniqueVotes = Array.from(map.values());
        setSelections(uniqueVotes);
        setCachedData(CACHE_KEYS.SELECTIONS, uniqueVotes);
        setLastSync(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      }, (err) => {
        console.warn("Aviso no listener de votos em tempo real:", err);
      });

      unsubStudents = onSnapshot(collection(db, 'students'), (snap) => {
        const list: Student[] = [];
        snap.forEach(d => {
          const s = d.data() as Student;
          list.push({
            ...s,
            turno: s.turno || 'Integral',
            sala: s.sala || '1º Ano',
            turma: s.turma || 'A'
          });
        });
        if (list.length > 0) {
          const uniqueStudents = dedupeByKey(list, 'matricula');
          setRegisteredStudents(uniqueStudents);
          setCachedData(CACHE_KEYS.STUDENTS, uniqueStudents);
        }
      }, (err) => {
        console.warn("Aviso no listener de alunos em tempo real:", err);
      });
    }

    return () => {
      unsubSessions();
      unsubMeals();
      unsubAttendance();
      if (unsubSelections) unsubSelections();
      if (unsubStudents) unsubStudents();
    };
  }, [userRole]);

  // Pré-carrega a lista de alunos em segundo plano ao abrir a tela de login para que a validação seja instantânea
  useEffect(() => {
    if (loginStep === 'student_login' && registeredStudents.length === 0) {
      getDocs(collection(db, 'students')).then(snap => {
        if (!snap.empty) {
          const list: Student[] = [];
          snap.forEach(d => list.push(d.data() as Student));
          setRegisteredStudents(list);
          setCachedData(CACHE_KEYS.STUDENTS, list);
        }
      }).catch(err => console.warn('Preload alunos:', err));
    }
  }, [loginStep]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    if (!loginId.trim() || !loginPassword.trim()) {
      setError("Por favor, preencha todos os campos.");
      return;
    }

    const cleanId = loginId.trim();
    const cleanPass = loginPassword.trim();
    setIsLoggingIn(true);

    try {
      if (loginStep === 'student_login') {
        // 1. Verifica no cache local/alunos pré-carregados (0 leituras no Firestore!)
        let student = registeredStudents.find(s => s.matricula === cleanId && s.password === cleanPass);

        // 2. Se não estiver no cache local, busca pontualmente APENAS o documento deste aluno no Firestore (1 leitura única!)
        if (!student) {
          try {
            const docSnap = await getDoc(doc(db, 'students', cleanId));
            if (docSnap.exists()) {
              const data = docSnap.data() as Student;
              if (data.password === cleanPass) {
                student = {
                  ...data,
                  turno: data.turno || 'Integral',
                  sala: data.sala || '1º Ano',
                  turma: data.turma || 'A'
                };
                setRegisteredStudents(prev => {
                  const next = [...prev.filter(s => s.matricula !== cleanId), student!];
                  setCachedData(CACHE_KEYS.STUDENTS, next);
                  return next;
                });
              }
            }
          } catch (err) {
            console.error("Erro ao validar login do aluno:", err);
          }
        }

        if (student) {
          setUserRole('student');
          setCurrentStudent(student);
          setView('student');
          if (student.schoolId) {
            setCurrentSchoolId(student.schoolId);
            localStorage.setItem('currentSchoolId', student.schoolId);
          }
          localStorage.setItem('userRole', 'student');
          localStorage.setItem('view', 'student');
          localStorage.setItem('currentStudent', JSON.stringify(student));
          // Carrega os dados do aluno em paralelo
          await loadStudentData(student);
        } else {
          setError("Matrícula ou senha inválidas.");
        }
      } else if (loginStep === 'admin_login') {
        // Login Master via variáveis de ambiente configuradas com segurança
        const masterLogin = import.meta.env.VITE_MASTER_LOGIN;
        const masterPass = import.meta.env.VITE_MASTER_PASSWORD;
        if (masterLogin && masterPass && cleanId === masterLogin && cleanPass === masterPass) {
          setUserRole('master');
          setView('master_admins');
          localStorage.setItem('userRole', 'master');
          localStorage.setItem('view', 'master_admins');
          await loadAdminData(false, undefined, 'master');
          return;
        }

        // Verifica admins no cache
        let admin = adminUsers.find(a => a.login === cleanId && a.password === cleanPass);

        // Se não encontrou no cache, faz busca pontual por login (1 leitura única!)
        if (!admin) {
          try {
            const q = query(collection(db, 'admins'), where('login', '==', cleanId), limit(1));
            const snap = await getDocs(q);
            if (!snap.empty) {
              const data = snap.docs[0].data() as AdminUser;
              if (data.password === cleanPass) {
                admin = data;
                setAdminUsers(prev => {
                  const next = [...prev.filter(a => a.id !== admin!.id), admin!];
                  setCachedData(CACHE_KEYS.ADMINS, next);
                  return next;
                });
              }
            }
          } catch (err) {
            console.error("Erro ao validar login do admin:", err);
          }
        }

        if (admin) {
          const isMaster = (admin as any).role === 'master' || admin.schoolId === 'master';
          if (isMaster) {
            setUserRole('master');
            setView('master_admins');
            localStorage.setItem('userRole', 'master');
            localStorage.setItem('view', 'master_admins');
            await loadAdminData(false, undefined, 'master');
          } else {
            setUserRole('admin');
            setView('admin');
            const schId = admin.schoolId || '';
            if (schId) {
              setCurrentSchoolId(schId);
              localStorage.setItem('currentSchoolId', schId);
            }
            localStorage.setItem('userRole', 'admin');
            localStorage.setItem('view', 'admin');
            await loadAdminData(false, schId, 'admin');
          }
        } else {
          setError("Login ou senha inválidos.");
        }
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleMealSelection = async (mealId: string) => {
    if (!currentStudent) return;
    setSelectedMealId(mealId);
  };

  const handleAddMeal = async (meal: MealOption) => {
    const mealToSave = sanitizeForFirestore({
      ...meal,
      schoolId: currentSchoolId || meal.schoolId || ''
    });
    try {
      await setDoc(doc(db, 'meals', mealToSave.id), mealToSave);
      setMealOptions(prev => {
        const next = dedupeByKey([...prev.filter(m => m.id !== mealToSave.id), mealToSave], 'id');
        setCachedData(CACHE_KEYS.MEALS, next);
        return next;
      });
      showToast('Opção cadastrada e salva no banco de dados!');
    } catch (error) {
      showToast('Erro ao salvar opção no banco de dados.', 'error');
      handleFirestoreError(error, OperationType.CREATE, `meals/${meal.id}`);
    }
  };

  const handleUpdateMeal = async (meal: MealOption) => {
    const mealToSave = sanitizeForFirestore({
      ...meal,
      schoolId: currentSchoolId || meal.schoolId || ''
    });
    try {
      await setDoc(doc(db, 'meals', mealToSave.id), mealToSave);
      setMealOptions(prev => {
        const next = dedupeByKey(prev.map(m => m.id === meal.id ? mealToSave : m), 'id');
        setCachedData(CACHE_KEYS.MEALS, next);
        return next;
      });
      showToast('Opção atualizada no banco de dados!');
    } catch (error) {
      showToast('Erro ao atualizar opção no banco de dados.', 'error');
      handleFirestoreError(error, OperationType.UPDATE, `meals/${meal.id}`);
    }
  };

  const handleDeleteMeal = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'meals', id));
      setMealOptions(prev => {
        const next = prev.filter(m => m.id !== id);
        setCachedData(CACHE_KEYS.MEALS, next);
        return next;
      });
      showToast('Opção excluída do banco de dados!');
    } catch (error) {
      showToast('Erro ao excluir opção no banco de dados.', 'error');
      handleFirestoreError(error, OperationType.DELETE, `meals/${id}`);
    }
  };

  const handleAddVotingSession = async (session: VotingSession): Promise<boolean> => {
    const sessionToSave = sanitizeForFirestore({
      ...session,
      optionIds: Array.isArray(session.optionIds) ? Array.from(new Set(session.optionIds)) : [],
      schoolId: currentSchoolId || session.schoolId || ''
    });

    // Atualiza imediatamente o estado local e o cache para resposta instantânea na lista
    setVotingSessions(prev => {
      const next = dedupeByKey([sessionToSave, ...prev.filter(s => s.id !== sessionToSave.id)], 'id');
      setCachedData(CACHE_KEYS.SESSIONS, next);
      return next;
    });

    try {
      await setDoc(doc(db, 'voting_sessions', sessionToSave.id), sessionToSave);
      showToast('Votação criada e salva no banco de dados!');
      return true;
    } catch (error) {
      console.error('Erro ao gravar votação no Firestore:', error);
      showToast('Votação registrada localmente, mas houve falha ao sincronizar com o banco.', 'error');
      return false;
    }
  };

  const handleUpdateVotingSession = async (session: VotingSession) => {
    const sessionToSave = sanitizeForFirestore({
      ...session,
      optionIds: Array.isArray(session.optionIds) ? Array.from(new Set(session.optionIds)) : [],
      schoolId: currentSchoolId || session.schoolId || ''
    });

    setVotingSessions(prev => {
      const next = dedupeByKey(prev.map(s => s.id === sessionToSave.id ? sessionToSave : s), 'id');
      setCachedData(CACHE_KEYS.SESSIONS, next);
      return next;
    });

    try {
      await setDoc(doc(db, 'voting_sessions', sessionToSave.id), sessionToSave);
      showToast('Votação atualizada no banco de dados!');
    } catch (error) {
      console.error('Erro ao atualizar votação no Firestore:', error);
      showToast('Erro ao atualizar votação no banco de dados.', 'error');
    }
  };

  const handleDeleteVotingSession = async (id: string) => {
    setVotingSessions(prev => {
      const next = prev.filter(s => s.id !== id);
      setCachedData(CACHE_KEYS.SESSIONS, next);
      return next;
    });

    try {
      await deleteDoc(doc(db, 'voting_sessions', id));
      showToast('Votação excluída do banco de dados!');
    } catch (error) {
      console.error('Erro ao excluir votação no Firestore:', error);
      showToast('Erro ao excluir votação no banco de dados.', 'error');
    }
  };

  const handleAddStudent = async (student: Student) => {
    const studentToSave = sanitizeForFirestore({
      ...student,
      schoolId: currentSchoolId || student.schoolId || ''
    });
    try {
      await setDoc(doc(db, 'students', studentToSave.matricula), studentToSave);
      setRegisteredStudents(prev => {
        const next = dedupeByKey([...prev.filter(s => s.matricula !== studentToSave.matricula), studentToSave], 'matricula');
        setCachedData(CACHE_KEYS.STUDENTS, next);
        return next;
      });
      showToast('Aluno cadastrado e salvo no banco de dados!');
    } catch (error) {
      showToast('Erro ao cadastrar aluno no banco de dados.', 'error');
      handleFirestoreError(error, OperationType.CREATE, `students/${student.matricula}`);
    }
  };

  const handleUpdateStudent = async (student: Student) => {
    const studentToSave = sanitizeForFirestore({
      ...student,
      schoolId: currentSchoolId || student.schoolId || ''
    });
    try {
      await setDoc(doc(db, 'students', studentToSave.matricula), studentToSave);
      setRegisteredStudents(prev => {
        const next = prev.map(s => s.matricula === student.matricula ? studentToSave : s);
        setCachedData(CACHE_KEYS.STUDENTS, next);
        return next;
      });
      if (currentStudent && currentStudent.matricula === student.matricula) {
        setCurrentStudent(studentToSave);
        localStorage.setItem('currentStudent', JSON.stringify(studentToSave));
      }
      showToast('Dados cadastrais atualizados com sucesso no banco de dados!');
    } catch (error) {
      showToast('Erro ao atualizar dados do aluno.', 'error');
      handleFirestoreError(error, OperationType.UPDATE, `students/${student.matricula}`);
      throw error;
    }
  };

  const handleDeleteStudent = async (matricula: string) => {
    try {
      await deleteDoc(doc(db, 'students', matricula));
      setRegisteredStudents(prev => {
        const next = prev.filter(s => s.matricula !== matricula);
        setCachedData(CACHE_KEYS.STUDENTS, next);
        return next;
      });
      showToast('Aluno excluído do banco de dados!');
    } catch (error) {
      showToast('Erro ao excluir aluno.', 'error');
      handleFirestoreError(error, OperationType.DELETE, `students/${matricula}`);
    }
  };

  const handleAddSchool = async (school: School) => {
    const cleanSchool = sanitizeForFirestore(school);
    try {
      await setDoc(doc(db, 'schools', cleanSchool.id), cleanSchool);
      setSchools(prev => {
        const next = dedupeByKey([...prev.filter(s => s.id !== cleanSchool.id), cleanSchool], 'id');
        setCachedData(CACHE_KEYS.SCHOOLS, next);
        return next;
      });
      showToast('Escola cadastrada e salva no banco de dados!');
    } catch (error) {
      showToast('Erro ao cadastrar escola.', 'error');
      handleFirestoreError(error, OperationType.CREATE, `schools/${school.id}`);
    }
  };

  const handleDeleteSchool = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'schools', id));
      setSchools(prev => {
        const next = prev.filter(s => s.id !== id);
        setCachedData(CACHE_KEYS.SCHOOLS, next);
        return next;
      });
      showToast('Escola excluída do banco de dados!');
    } catch (error) {
      showToast('Erro ao excluir escola.', 'error');
      handleFirestoreError(error, OperationType.DELETE, `schools/${id}`);
    }
  };

  const handleAddAdmin = async (admin: AdminUser) => {
    const cleanAdmin = sanitizeForFirestore(admin);
    try {
      await setDoc(doc(db, 'admins', cleanAdmin.id), cleanAdmin);
      setAdminUsers(prev => {
        const next = dedupeByKey([...prev.filter(a => a.id !== cleanAdmin.id), cleanAdmin], 'id');
        setCachedData(CACHE_KEYS.ADMINS, next);
        return next;
      });
      showToast('Gestor cadastrado e salvo no banco de dados!');
    } catch (error) {
      showToast('Erro ao cadastrar gestor.', 'error');
      handleFirestoreError(error, OperationType.CREATE, `admins/${admin.id}`);
    }
  };

  const handleUpdateAdmin = async (admin: AdminUser) => {
    const cleanAdmin = sanitizeForFirestore(admin);
    try {
      await setDoc(doc(db, 'admins', cleanAdmin.id), cleanAdmin);
      setAdminUsers(prev => {
        const next = prev.map(a => a.id === cleanAdmin.id ? cleanAdmin : a);
        setCachedData(CACHE_KEYS.ADMINS, next);
        return next;
      });
      showToast('Gestor atualizado no banco de dados!');
    } catch (error) {
      showToast('Erro ao atualizar gestor.', 'error');
      handleFirestoreError(error, OperationType.UPDATE, `admins/${admin.id}`);
    }
  };

  const handleDeleteAdmin = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'admins', id));
      setAdminUsers(prev => {
        const next = prev.filter(a => a.id !== id);
        setCachedData(CACHE_KEYS.ADMINS, next);
        return next;
      });
      showToast('Gestor excluído do banco de dados!');
    } catch (error) {
      showToast('Erro ao excluir gestor.', 'error');
      handleFirestoreError(error, OperationType.DELETE, `admins/${id}`);
    }
  };

  const handleCastVoteInSession = async (session: VotingSession, optionId: string) => {
    if (!currentStudent || !optionId) return;

    // Checagem de Frequência Escolar do Aluno para a data da eleição
    // Regra: Por padrão, todo aluno inicia como faltoso (bloqueado).
    // O voto só é habilitado após a chamada escolar ser realizada e sua presença confirmada.
    const sessionDate = session.date || new Date().toISOString().split('T')[0];
    const attRecord = attendanceRecords.find(a => a.date === sessionDate);
    if (!attRecord) {
      setError(`Voto bloqueado: Por padrão, todos os discentes iniciam como faltosos. A frequência escolar de ${sessionDate.split('-').reverse().join('/')} ainda não foi confirmada pela coordenação.`);
      return;
    }

    if (!attRecord.presentMatriculas.includes(currentStudent.matricula)) {
      setError(`Voto bloqueado: Você consta como faltoso na chamada escolar de ${sessionDate.split('-').reverse().join('/')}. Apenas alunos com presença confirmada em aula podem votar.`);
      return;
    }

    const alreadyVoted = schoolSelections.some(
      s => s.matricula === currentStudent.matricula && 
           (s.votingSessionId === session.id || (!s.votingSessionId && s.category === session.category))
    );
    if (alreadyVoted) {
      setError(`Você já registrou seu voto nesta eleição (${session.title}).`);
      return;
    }

    const newSelection = sanitizeForFirestore<Selection>({
      matricula: currentStudent.matricula,
      mealId: optionId,
      category: session.category,
      votingSessionId: session.id,
      timestamp: new Date().toISOString(),
      turno: currentStudent.turno || 'Integral',
      sala: currentStudent.sala || '1º Ano',
      turma: currentStudent.turma || 'A',
      schoolId: currentSchoolId || currentStudent.schoolId || ''
    });

    try {
      const docId = `${newSelection.matricula}_${session.id}_${newSelection.timestamp.replace(/[:.]/g, '-')}`;
      await setDoc(doc(db, 'selections', docId), newSelection);
      setSelections(prev => {
        const next = [...prev, newSelection];
        setCachedData(CACHE_KEYS.STUDENT_VOTES(currentStudent.matricula), next);
        return next;
      });
      showToast('Voto confirmado e registrado no banco de dados com sucesso!');
    } catch (error) {
      console.error('Erro ao registrar voto no Firestore:', error);
      showToast('Erro ao registrar voto no banco de dados.', 'error');
      handleFirestoreError(error, OperationType.CREATE, 'selections');
    }
  };

  const handleSaveAttendance = async (date: string, presentMatriculas: string[]) => {
    const schoolId = currentSchoolId || 'escola-principal';
    const recordId = `${date}_${schoolId}`;
    const newRecord = sanitizeForFirestore<AttendanceRecord>({
      id: recordId,
      date,
      schoolId,
      presentMatriculas,
      updatedAt: new Date().toISOString()
    });

    // 1. Atualização Otimista local imediata + Cache com 0 leituras
    setAttendanceRecords(prev => {
      const filtered = prev.filter(r => !(r.date === date && (r.schoolId === schoolId || !r.schoolId)));
      const updated = [newRecord, ...filtered];
      setCachedData(CACHE_KEYS.ATTENDANCE, updated);
      return updated;
    });

    // 2. Gravação no Firestore
    try {
      await setDoc(doc(db, 'attendance', recordId), newRecord);
      showToast('Frequência escolar gravada no banco de dados!');
    } catch (err: any) {
      console.error("Erro ao persistir frequência no Firestore:", err);
      showToast('Erro ao salvar frequência no banco de dados.', 'error');
      handleFirestoreError(err, OperationType.WRITE, `attendance/${recordId}`);
    }
  };

  const confirmSelection = async () => {
    if (!currentStudent || !selectedMealId) return;

    const alreadyVoted = schoolSelections.some(
      s => s.matricula === currentStudent.matricula && s.category === selectedCategory
    );
    if (alreadyVoted) {
      setError(`Você já registrou seu voto na categoria ${selectedCategory === 'Gremio' ? 'Grêmio Escolar' : selectedCategory === 'Representante' ? 'Representante de Classe' : selectedCategory === 'Alimentação' ? 'Alimentação / Merenda' : 'Outros'}.`);
      return;
    }

    const newSelection = sanitizeForFirestore<Selection>({
      matricula: currentStudent.matricula,
      mealId: selectedMealId,
      category: selectedCategory,
      timestamp: new Date().toISOString(),
      turno: currentStudent.turno || 'Integral',
      sala: currentStudent.sala || '1º Ano',
      turma: currentStudent.turma || 'A',
      schoolId: currentSchoolId || currentStudent.schoolId || ''
    });

    try {
      await setDoc(doc(db, 'selections', `${newSelection.matricula}_${selectedCategory}_${newSelection.timestamp.replace(/[:.]/g, '-')}`), newSelection);
      setSelections(prev => {
        const next = [...prev, newSelection];
        setCachedData(CACHE_KEYS.STUDENT_VOTES(currentStudent.matricula), next);
        return next;
      });
      setSelectedMealId(null);
    } catch (error) {
      showToast('Erro ao registrar voto.', 'error');
      handleFirestoreError(error, OperationType.CREATE, 'selections');
    }
  };

  const logout = () => {
    setUserRole(null);
    setCurrentStudent(null);
    setLoginId('');
    setLoginPassword('');
    setShowLoginPassword(false);
    setSelectedMealId(null);
    setError(null);
    setLoginStep('landing');
    setCurrentSchoolId(null);
    localStorage.removeItem('userRole');
    localStorage.removeItem('view');
    localStorage.removeItem('currentStudent');
    localStorage.removeItem('currentSchoolId');
  };

  // Active voting session for current category (matching today's date if scheduled, or active session)
  const activeSessionForCategory = useMemo(() => {
    const today = new Date();
    const todayStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    
    const todaySession = schoolVotingSessions.find(
      s => s.category === selectedCategory && s.active && s.date === todayStr
    );
    if (todaySession) return todaySession;

    return schoolVotingSessions.find(
      s => s.category === selectedCategory && s.active
    );
  }, [schoolVotingSessions, selectedCategory]);

  // Only show active options belonging to the currently selected category
  const activeMeals = useMemo(() => {
    if (activeSessionForCategory && activeSessionForCategory.optionIds && activeSessionForCategory.optionIds.length > 0) {
      return schoolMealOptions.filter(
        m => m.active && m.category === selectedCategory && activeSessionForCategory.optionIds.includes(m.id)
      );
    }
    return schoolMealOptions.filter(m => m.active && m.category === selectedCategory);
  }, [schoolMealOptions, selectedCategory, activeSessionForCategory]);

  const hasAlreadyVoted = useMemo(() => {
    return schoolSelections.some(
      s => s.matricula === currentStudent?.matricula && s.category === selectedCategory
    );
  }, [selections, currentStudent, selectedCategory]);

  const nextPendingCategory = useMemo(() => {
    const categories: ('Gremio' | 'Representante' | 'Alimentação' | 'Outros')[] = ['Gremio', 'Representante', 'Alimentação', 'Outros'];
    return categories.find(cat => {
      const hasVoted = schoolSelections.some(s => s.matricula === currentStudent?.matricula && s.category === cat);
      return !hasVoted;
    });
  }, [selections, currentStudent]);


  const handleRoleSelect = (role: 'student' | 'admin') => {
    setLoginStep(role === 'student' ? 'student_login' : 'admin_login');
    setError(null);
    setLoginId('');
    setLoginPassword('');
    setShowLoginPassword(false);
  };

  const handleExit = () => {
    logout();
  };


  if (!userRole) {
    if (loginStep === 'landing') {
      return (
        <div className="min-h-screen flex flex-col bg-slate-50">
          <header className="bg-slate-900 text-white shadow-sm sticky top-0 z-50 border-b border-slate-800 w-full">
            <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-3.5 flex justify-between items-center gap-4">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-slate-800 text-white border border-slate-700 flex items-center justify-center font-black text-sm">
                  <i className="fas fa-check-to-slot"></i>
                </div>
                <div>
                  <h1 className="text-base font-black tracking-tight leading-none text-white">EDUVOTAÇÃO</h1>
                  <span className="text-[10px] text-slate-400 font-semibold tracking-wide">Merenda & Gestão Escolar</span>
                </div>
              </div>

              {/* Links de Navegação */}
              <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold text-slate-300">
                <a href="#beneficios" className="hover:text-white transition-colors">Benefícios</a>
                <a href="#demonstracao" className="hover:text-white transition-colors">Demonstração</a>
                <a href="#funcionalidades" className="hover:text-white transition-colors">Funcionalidades</a>
                <a href="#calculadora" className="hover:text-white transition-colors">Calculadora PNAE</a>
                <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
              </nav>

              <div className="flex items-center gap-2 sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => handleRoleSelect('student')}
                  className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <i className="fas fa-user-graduate text-slate-400 text-xs"></i>
                  <span className="hidden sm:inline">Portal do Aluno</span>
                  <span className="sm:hidden">Aluno</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLoginStep('role_selection')}
                  className="px-3.5 py-1.5 sm:px-4 sm:py-2 bg-white hover:bg-slate-100 text-slate-900 font-bold rounded-xl text-xs transition-colors shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Entrar no Sistema</span>
                  <i className="fas fa-arrow-right text-[10px]"></i>
                </button>
              </div>
            </div>
          </header>
          <main className="flex-grow">
            <LandingPage 
              onEnterApp={() => setLoginStep('role_selection')} 
              onSelectRole={(role) => handleRoleSelect(role)}
            />
          </main>
        </div>
      );
    }

    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-12 animate-fadeIn py-16">
          <div className="text-center space-y-4">
            <h2 className="text-4xl font-extrabold text-slate-900 tracking-tight sm:text-5xl">Bem-vindo ao EDUVOTAÇÃO</h2>
            <p className="text-slate-500 text-lg max-w-2xl mx-auto">
              {loginStep === 'role_selection' ? 'Selecione seu perfil de acesso para continuar.' : 'Faça login para acessar o sistema.'}
            </p>
          </div>

          {error && error.includes('Firebase') && (
            <div className="max-w-2xl mx-auto mb-8 bg-rose-50 border border-rose-200 text-rose-800 px-6 py-4 rounded-2xl shadow-sm flex items-start gap-4">
               <i className="fas fa-exclamation-triangle mt-1 text-rose-600 text-2xl"></i>
               <div>
                  <h4 className="font-bold text-rose-900 text-lg">Erro de Banco de Dados</h4>
                  <p className="text-sm mt-1 leading-relaxed">{error}</p>
               </div>
            </div>
          )}
          
          {loginStep === 'role_selection' ? (
            <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl px-4">
              <button 
                onClick={() => handleRoleSelect('student')}
                className="group relative bg-white p-8 rounded-3xl shadow-sm hover:shadow-md border border-slate-200 hover:border-slate-400 transition-all duration-300 text-left flex flex-col items-center justify-center gap-6 h-64 cursor-pointer"
              >
                <div className="w-20 h-20 bg-slate-100 rounded-2xl flex items-center justify-center group-hover:scale-105 transition-transform duration-300 border border-slate-200">
                  <i className="fas fa-user-graduate text-4xl text-slate-700"></i>
                </div>
                <div className="text-center space-y-2">
                  <h3 className="text-2xl font-bold text-slate-900 transition-colors">Sou Aluno</h3>
                  <p className="text-slate-500 text-sm">Acesse o portal para exercer sua cidadania e votar nas opções vigentes.</p>
                </div>
              </button>

              <button 
                onClick={() => handleRoleSelect('admin')}
                className="group relative bg-white p-8 rounded-3xl shadow-sm hover:shadow-md border border-slate-200 hover:border-slate-400 transition-all duration-300 text-left flex flex-col items-center justify-center gap-6 h-64 cursor-pointer"
              >
                <div className="w-20 h-20 bg-slate-100 rounded-2xl flex items-center justify-center group-hover:scale-105 transition-transform duration-300 border border-slate-200">
                  <i className="fas fa-user-shield text-4xl text-slate-700"></i>
                </div>
                <div className="text-center space-y-2">
                  <h3 className="text-2xl font-bold text-slate-900 transition-colors">Sou Gestão</h3>
                  <p className="text-slate-500 text-sm">Gere enquetes, revise os resultados e administre os eleitores.</p>
                </div>
              </button>
            </div>

            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={handleTestDatabase}
                disabled={isTestingDb}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
                title="Clique para testar a comunicação e medir a latência do Firestore"
              >
                <span className={`w-2.5 h-2.5 rounded-full ${isTestingDb ? 'bg-slate-400 animate-ping' : dbLatency ? 'bg-emerald-600' : 'bg-slate-400'}`}></span>
                <span>{isTestingDb ? 'Testando conexão com o banco...' : dbLatency ? `Banco de Dados Online (${dbLatency}ms)` : 'Testar Conexão com Banco de Dados'}</span>
                <i className={`fas fa-sync-alt text-xs ${isTestingDb ? 'fa-spin' : ''}`}></i>
              </button>
            </div>
          </>
          ) : (
            <div className="bg-white p-8 rounded-3xl shadow-lg border border-slate-200 w-full max-w-md animate-fadeIn">
              <form onSubmit={handleLoginSubmit} className="space-y-6">
                <div className="space-y-2 text-center">
                  <div className="w-16 h-16 bg-slate-100 border border-slate-200 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i className={`fas ${loginStep === 'student_login' ? 'fa-user-graduate' : 'fa-user-shield'} text-2xl text-slate-700`}></i>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900">
                    {loginStep === 'student_login' ? 'Login do Aluno' : 'Login da Gestão'}
                  </h3>
                </div>
                
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide block">
                      {loginStep === 'student_login' ? 'Matrícula' : 'Login'}
                    </label>
                    <div className="relative">
                      <i className={`fas ${loginStep === 'student_login' ? 'fa-id-card' : 'fa-user'} absolute left-4 top-1/2 -translate-y-1/2 text-slate-400`}></i>
                      <input 
                        type="text" 
                        required
                        disabled={isLoggingIn}
                        placeholder={loginStep === 'student_login' ? 'Ex: 2023001' : 'Seu login'}
                        className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-slate-400 focus:border-slate-500 outline-none transition-all text-lg font-medium disabled:opacity-60"
                        value={loginId}
                        onChange={(e) => setLoginId(e.target.value)}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide block">Senha</label>
                    <div className="relative">
                      <i className="fas fa-lock absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
                      <input 
                        type={showLoginPassword ? "text" : "password"} 
                        required
                        disabled={isLoggingIn}
                        placeholder="***"
                        className="w-full pl-12 pr-12 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-slate-400 focus:border-slate-500 outline-none transition-all text-lg font-medium disabled:opacity-60"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        tabIndex={-1}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-2 rounded-lg transition-colors focus:outline-none cursor-pointer"
                        title={showLoginPassword ? "Ocultar senha" : "Ver senha"}
                        aria-label={showLoginPassword ? "Ocultar senha" : "Ver senha"}
                      >
                        <i className={`fas ${showLoginPassword ? 'fa-eye-slash text-slate-700' : 'fa-eye'} text-lg`}></i>
                      </button>
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="text-rose-700 text-sm bg-rose-50 p-4 rounded-xl border border-rose-200 flex items-start gap-3 animate-shake">
                    <i className="fas fa-exclamation-triangle mt-1"></i>
                    <span>{error}</span>
                  </div>
                )}

                <div className="space-y-3 pt-2">
                  <button 
                    type="submit"
                    disabled={isLoggingIn}
                    className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white font-bold py-4 px-6 rounded-2xl shadow-sm transition-all active:scale-95 text-lg flex items-center justify-center gap-3 cursor-pointer"
                  >
                    {isLoggingIn ? (
                      <>
                        <i className="fas fa-circle-notch fa-spin text-xl"></i>
                        <span>Entrando no sistema...</span>
                      </>
                    ) : (
                      <span>Entrar</span>
                    )}
                  </button>
                  <button 
                    type="button"
                    disabled={isLoggingIn}
                    onClick={() => {
                      setLoginStep('role_selection');
                      setShowLoginPassword(false);
                    }}
                    className="w-full bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold py-4 px-6 rounded-2xl transition-all text-sm disabled:opacity-50 border border-slate-200 cursor-pointer"
                  >
                    Voltar
                  </button>
                </div>
              </form>

              {/* Diagnóstico em tempo real da velocidade do Banco de Dados */}
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleTestDatabase}
                  disabled={isTestingDb}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 transition-colors shadow-2xs cursor-pointer"
                  title="Clique para medir a velocidade de resposta do Firestore agora"
                >
                  <span className={`w-2 h-2 rounded-full ${isTestingDb ? 'bg-slate-400 animate-ping' : dbLatency ? 'bg-emerald-600' : 'bg-slate-400'}`}></span>
                  <span>{isTestingDb ? 'Testando conexão...' : dbLatency ? `Banco Firestore: ${dbLatency}ms (Online)` : 'Testar Conexão com Banco'}</span>
                  <i className={`fas fa-sync-alt text-[10px] ${isTestingDb ? 'fa-spin' : ''}`}></i>
                </button>
              </div>
            </div>
          )}
        </div>
      </Layout>
    );
  }

  const currentSchoolName = currentSchoolId
    ? schools.find(s => s.id === currentSchoolId)?.name || 'Escola'
    : undefined;

  const topMenuItems: TopNavItem[] =
    userRole === 'admin'
      ? [
          {
            id: 'criar_votacao',
            label: 'Criar Votação',
            icon: 'fa-calendar-plus',
            badge: schoolVotingSessions.length,
            active: view === 'admin' && adminTab === 'criar_votacao',
            onClick: () => {
              setView('admin');
              setAdminTab('criar_votacao');
            }
          },
          {
            id: 'dashboard_votacoes',
            label: 'Dashboard de Votações',
            icon: 'fa-chart-pie',
            active: view === 'admin' && adminTab === 'dashboard_votacoes',
            onClick: () => {
              setView('admin');
              setAdminTab('dashboard_votacoes');
            }
          },
          {
            id: 'dashboard_frequencias',
            label: 'Dashboard de Frequências',
            icon: 'fa-user-check',
            active: view === 'admin' && adminTab === 'dashboard_frequencias',
            onClick: () => {
              setView('admin');
              setAdminTab('dashboard_frequencias');
            }
          },
          {
            id: 'usuarios',
            label: 'Usuários',
            icon: 'fa-users',
            active: view === 'users',
            onClick: () => setView('users')
          }
        ]
      : userRole === 'master'
        ? [
            {
              id: 'schools',
              label: 'Escolas',
              icon: 'fa-school',
              badge: schools.length,
              active: masterTab === 'schools',
              onClick: () => setMasterTab('schools')
            },
            {
              id: 'admins',
              label: 'Gestores',
              icon: 'fa-users-cog',
              badge: adminUsers.length,
              active: masterTab === 'admins',
              onClick: () => setMasterTab('admins')
            }
          ]
        : userRole === 'student' && currentStudent
          ? [
              {
                id: 'student_votacoes',
                label: 'Votações',
                icon: 'fa-vote-yea',
                active: !showStudentProfileModal && !showStudentPasswordModal,
                onClick: () => {
                  setShowStudentProfileModal(false);
                  setShowStudentPasswordModal(false);
                }
              },
              {
                id: 'student_contatos',
                label: 'Contatos',
                icon: 'fa-address-book',
                active: showStudentProfileModal,
                onClick: () => {
                  setShowStudentPasswordModal(false);
                  setShowStudentProfileModal(true);
                }
              },
              {
                id: 'student_senha',
                label: 'Senha',
                icon: 'fa-key',
                active: showStudentPasswordModal,
                onClick: () => {
                  setShowStudentProfileModal(false);
                  setShowStudentPasswordModal(true);
                }
              }
            ]
          : [];

  const topUserProfile: TopUserProfile =
    userRole === 'admin'
      ? {
          icon: 'fa-user-shield',
          label: 'Gestão',
          subtitle: currentSchoolName || 'Administrativa',
          onLogout: handleExit
        }
      : userRole === 'master'
        ? {
            icon: 'fa-crown',
            label: 'Master',
            subtitle: 'Administrador',
            onLogout: handleExit
          }
        : {
            icon: 'fa-user-graduate',
            label: currentStudent?.name || 'Aluno',
            subtitle: 'Aluno',
            onLogout: handleExit
          };

  return (
    <Layout
      userRole={userRole}
      menuItems={topMenuItems}
      userProfile={topUserProfile}
      isSyncing={isSyncing}
    >
      <div className="w-full space-y-6 animate-fadeIn pb-20 min-w-0">
        {/* Modal de Atualização de Perfil para o Discente */}
        {showStudentProfileModal && currentStudent && (
          <StudentProfileModal
            isOpen={showStudentProfileModal}
            onClose={() => setShowStudentProfileModal(false)}
            student={currentStudent}
            onSave={handleUpdateStudent}
          />
        )}

        {/* Modal de Atualização de Senha para o Discente */}
        {showStudentPasswordModal && currentStudent && (
          <StudentPasswordModal
            isOpen={showStudentPasswordModal}
            onClose={() => setShowStudentPasswordModal(false)}
            student={currentStudent}
            onSave={handleUpdateStudent}
          />
        )}

        {userRole === 'master' ? (
          <MasterDashboard 
            activeTab={masterTab}
            schools={schools}
            admins={adminUsers}
            onAddSchool={handleAddSchool}
            onDeleteSchool={handleDeleteSchool}
            onAddAdmin={handleAddAdmin}
            onUpdateAdmin={handleUpdateAdmin}
            onDeleteAdmin={handleDeleteAdmin}
          />
        ) : userRole === 'admin' ? (
          view === 'admin' ? (
            <AdminDashboard 
              activeTab={adminTab}
              selections={schoolSelections} 
              mealOptions={schoolMealOptions} 
              votingSessions={schoolVotingSessions}
              onAddMeal={handleAddMeal}
              onUpdateMeal={handleUpdateMeal}
              onDeleteMeal={handleDeleteMeal}
              onAddVotingSession={handleAddVotingSession}
              onUpdateVotingSession={handleUpdateVotingSession}
              onDeleteVotingSession={handleDeleteVotingSession}
              students={schoolStudents}
              attendanceRecords={attendanceRecords}
              onSaveAttendance={handleSaveAttendance}
              currentSchoolId={currentSchoolId}
              onSyncDatabase={() => loadAdminData(true)}
              isSyncing={isSyncing}
              lastSync={lastSync}
            />
          ) : (
            <UserManagementDashboard 
              students={schoolStudents}
              onAddStudent={handleAddStudent}
              onUpdateStudent={handleUpdateStudent}
              onDeleteStudent={handleDeleteStudent}
            />
          )
        ) : (
          <>
            {!currentStudent ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center max-w-4xl mx-auto">
                <div className="order-2 md:order-1 md:col-span-2">
                  <StatsDashboard selections={schoolSelections} mealOptions={schoolMealOptions} />
                </div>
              </div>
            ) : (
              <StudentVotingDashboard
                currentStudent={currentStudent}
                votingSessions={schoolVotingSessions}
                mealOptions={mealOptions}
                selections={schoolSelections}
                attendanceRecords={attendanceRecords}
                isSyncing={isSyncing}
                lastSyncTime={lastSync}
                onRefresh={() => currentStudent ? loadStudentData(currentStudent, true) : undefined}
                onCastVote={handleCastVoteInSession}
                onLogout={logout}
                onUpdateStudent={handleUpdateStudent}
                onOpenPasswordModal={() => setShowStudentPasswordModal(true)}
              />
            )}
          </>
        )}
      </div>

      {/* Floating Real-Time Action Feedback Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fadeIn pointer-events-auto">
          <div className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl border text-sm font-bold backdrop-blur-md ${
            toast.type === 'error' 
              ? 'bg-red-900/90 text-white border-red-500 shadow-red-900/30' 
              : 'bg-slate-900/95 text-white border-slate-700 shadow-slate-900/40'
          }`}>
            <span className={`w-2.5 h-2.5 rounded-full ${toast.type === 'error' ? 'bg-red-400' : 'bg-emerald-400 animate-ping'}`}></span>
            <span>{toast.message}</span>
            <button 
              type="button"
              onClick={() => setToast(null)}
              className="ml-2 text-white/50 hover:text-white text-xs p-1 transition-colors"
              title="Fechar notificação"
            >
              <i className="fas fa-times"></i>
            </button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.4s ease-out forwards;
        }
        .animate-shake {
          animation: shake 0.3s ease-in-out;
        }
      `}</style>
    </Layout>
  );
};

export default App;
