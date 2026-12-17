import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  getDocs, 
  onSnapshot,
  query, 
  where,
  QuerySnapshot,
  DocumentData
} from 'firebase/firestore';
import { db } from '../firebase';
import { 
  School, 
  AdminUser, 
  Student, 
  MealOption, 
  VotingSession, 
  AttendanceRecord, 
  Selection 
} from '../types';
import { sanitizeForFirestore } from '../utils/firestoreSanitize';

/**
 * Serviço centralizado do banco de dados Firebase Firestore (edumenu-7310d).
 * Garante que qualquer criação, edição, atualização ou exclusão confirmada
 * pelo usuário nos botões de ação seja gravada imediatamente no banco de dados.
 */

// --- ESCOLAS (/schools) ---
export async function dbSaveSchool(school: School): Promise<School> {
  const clean = sanitizeForFirestore(school);
  await setDoc(doc(db, 'schools', clean.id), clean);
  return clean;
}

export async function dbDeleteSchool(schoolId: string): Promise<void> {
  await deleteDoc(doc(db, 'schools', schoolId));
}

// --- ADMINISTRADORES E GESTORES (/admins) ---
export async function dbSaveAdmin(admin: AdminUser): Promise<AdminUser> {
  const clean = sanitizeForFirestore(admin);
  await setDoc(doc(db, 'admins', clean.id), clean);
  return clean;
}

export async function dbDeleteAdmin(adminId: string): Promise<void> {
  await deleteDoc(doc(db, 'admins', adminId));
}

// --- ALUNOS E DISCENTES (/students) ---
export async function dbSaveStudent(student: Student): Promise<Student> {
  const clean = sanitizeForFirestore(student);
  await setDoc(doc(db, 'students', clean.matricula), clean);
  return clean;
}

export async function dbDeleteStudent(matricula: string): Promise<void> {
  await deleteDoc(doc(db, 'students', matricula));
}

// --- OPÇÕES E CANDIDATOS (/meals) ---
export async function dbSaveMealOption(option: MealOption): Promise<MealOption> {
  const clean = sanitizeForFirestore(option);
  await setDoc(doc(db, 'meals', clean.id), clean);
  return clean;
}

export async function dbDeleteMealOption(optionId: string): Promise<void> {
  await deleteDoc(doc(db, 'meals', optionId));
}

// --- SESSÕES DE VOTAÇÃO (/voting_sessions) ---
export async function dbSaveVotingSession(session: VotingSession): Promise<VotingSession> {
  const clean = sanitizeForFirestore(session);
  await setDoc(doc(db, 'voting_sessions', clean.id), clean);
  return clean;
}

export async function dbDeleteVotingSession(sessionId: string): Promise<void> {
  await deleteDoc(doc(db, 'voting_sessions', sessionId));
}

// --- FREQUÊNCIA ESCOLAR (/attendance) ---
export async function dbSaveAttendance(record: AttendanceRecord): Promise<AttendanceRecord> {
  const clean = sanitizeForFirestore(record);
  await setDoc(doc(db, 'attendance', clean.id), clean);
  return clean;
}

// --- VOTOS COMPUTADOS (/selections) ---
export async function dbSaveSelection(selection: Selection): Promise<Selection> {
  const clean = sanitizeForFirestore(selection);
  const docId = `${clean.matricula}_${clean.votingSessionId || clean.category}_${clean.timestamp.replace(/[:.]/g, '-')}`;
  await setDoc(doc(db, 'selections', docId), clean);
  return clean;
}

// --- CATEGORIAS PERSONALIZADAS (/categories) ---
export interface VotingCategory {
  id: string;
  name: string;
  createdAt: string;
}

function buildCategoryId(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9_-]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '') || `cat_${Date.now()}`
  );
}

function extractCategoriesFromSnapshot(snap: QuerySnapshot<DocumentData>): string[] {
  const map = new Map<string, string>();
  snap.forEach(d => {
    const data = d.data();
    const rawName = typeof data?.name === 'string' && data.name.trim() ? data.name.trim() : '';
    if (!rawName) return;
    const key = rawName.toUpperCase();
    if (!map.has(key)) {
      map.set(key, rawName);
    }
  });
  return Array.from(map.values());
}

export async function dbSaveCategory(name: string): Promise<string> {
  const cleanName = name.trim();
  const id = buildCategoryId(cleanName);
  await setDoc(doc(db, 'categories', id), {
    id,
    name: cleanName,
    createdAt: new Date().toISOString()
  });
  return cleanName;
}

export async function dbDeleteCategory(name: string): Promise<void> {
  const targetUpper = name.trim().toUpperCase();
  const normalizedId = buildCategoryId(name);
  const legacyId = name.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');

  const snap = await getDocs(collection(db, 'categories'));
  const deletes: Promise<void>[] = [];

  snap.forEach(d => {
    const data = d.data();
    const docNameUpper = typeof data?.name === 'string' ? data.name.trim().toUpperCase() : '';
    if (docNameUpper === targetUpper || d.id === normalizedId || d.id === legacyId) {
      deletes.push(deleteDoc(d.ref));
    }
  });

  if (deletes.length > 0) {
    await Promise.all(deletes);
  } else {
    await deleteDoc(doc(db, 'categories', normalizedId));
  }
}

export async function dbClearAllCategories(): Promise<void> {
  try {
    const snap = await getDocs(collection(db, 'categories'));
    const promises = snap.docs.map(d => deleteDoc(d.ref));
    await Promise.all(promises);
  } catch (err) {
    console.warn('Aviso ao limpar categorias do Firestore:', err);
  }
}

export async function dbFetchCategories(): Promise<string[]> {
  try {
    const snap = await getDocs(collection(db, 'categories'));
    return extractCategoriesFromSnapshot(snap);
  } catch (e) {
    console.warn('Erro ao carregar categorias do Firestore:', e);
    return [];
  }
}

export function dbSubscribeCategories(
  onUpdate: (categories: string[]) => void
): () => void {
  return onSnapshot(
    collection(db, 'categories'),
    snap => {
      onUpdate(extractCategoriesFromSnapshot(snap));
    },
    err => {
      console.warn('Erro ao sincronizar categorias do Firestore:', err);
    }
  );
}

// --- BUSCA GERAL DE TODAS AS INFORMAÇÕES SALVAS NO BANCO ---
export interface AllDatabaseData {
  schools: School[];
  admins: AdminUser[];
  students: Student[];
  meals: MealOption[];
  votingSessions: VotingSession[];
  attendance: AttendanceRecord[];
  selections: Selection[];
}

export async function dbFetchAllData(): Promise<AllDatabaseData> {
  const [
    schoolsSnap,
    adminsSnap,
    studentsSnap,
    mealsSnap,
    sessionsSnap,
    attendanceSnap,
    selectionsSnap
  ] = await Promise.all([
    getDocs(collection(db, 'schools')),
    getDocs(collection(db, 'admins')),
    getDocs(collection(db, 'students')),
    getDocs(collection(db, 'meals')),
    getDocs(collection(db, 'voting_sessions')),
    getDocs(collection(db, 'attendance')),
    getDocs(collection(db, 'selections'))
  ]);

  const schools: School[] = [];
  schoolsSnap.forEach(d => schools.push(d.data() as School));

  const admins: AdminUser[] = [];
  adminsSnap.forEach(d => admins.push(d.data() as AdminUser));

  const students: Student[] = [];
  studentsSnap.forEach(d => {
    const s = d.data() as Student;
    students.push({
      ...s,
      turno: s.turno || 'Integral',
      sala: s.sala || '1º Ano',
      turma: s.turma || 'A'
    });
  });

  const meals: MealOption[] = [];
  mealsSnap.forEach(d => {
    const m = d.data() as any;
    meals.push({
      ...m,
      category: (m.category === 'Padrao' ? 'Gremio' : m.category === 'Vegetariana' ? 'Alimentação' : m.category === 'Especial' ? 'Outros' : m.category) || 'Outros'
    });
  });

  const votingSessions: VotingSession[] = [];
  sessionsSnap.forEach(d => votingSessions.push(d.data() as VotingSession));

  const attendance: AttendanceRecord[] = [];
  attendanceSnap.forEach(d => attendance.push(d.data() as AttendanceRecord));

  const selections: Selection[] = [];
  selectionsSnap.forEach(d => selections.push(d.data() as Selection));

  return {
    schools,
    admins,
    students,
    meals,
    votingSessions,
    attendance,
    selections
  };
}

/**
 * Verificação de integridade sem inserção de dados de demonstração ou PII.
 * O sistema opera exclusivamente com dados cadastrados pelos usuários legítimos.
 */
export async function dbAutoInitIfEmpty(): Promise<boolean> {
  return false;
}

/**
 * Atualiza o banco de dados Firestore com a nova atualização da Categoria ALIMENTAÇÃO:
 * - Registra a categoria oficial 'ALIMENTAÇÃO'
 * - Cadastra as 4 opções oficiais de carnes (Vermelha, Branca, Peixe, Fígado) com dados nutricionais
 * - Cadastra a sessão de votação ativa na Categoria Alimentação
 */
export async function dbSyncNutritionUpdate(schoolId?: string | null): Promise<{
  success: boolean;
  mealsCreated: number;
  sessionCreated: boolean;
  timestamp: string;
}> {
  const cleanSchoolId = schoolId || '';
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  // 1. Garante que a Categoria ALIMENTAÇÃO está gravada no Firestore
  await setDoc(doc(db, 'categories', 'alimentacao'), {
    id: 'alimentacao',
    name: 'ALIMENTAÇÃO',
    createdAt: now.toISOString()
  });

  // 2. As 4 Cédulas Oficiais de Carnes solicitadas (Vermelha, Branca, Peixe, Fígado)
  const officialMeals: MealOption[] = [
    {
      id: 'alim-carne-vermelha',
      name: 'Carne Vermelha: Iscas de Patinho com Cenoura & Ervas',
      description: 'Carne bovina magra com cenoura e vagem no vapor. Rica em ferro heme e vitamina B12. Sobremesa: Laranja em gomos.',
      category: 'Alimentação',
      calories: '540 kcal',
      active: true,
      mealType: 'Almoço',
      schoolId: cleanSchoolId || undefined
    },
    {
      id: 'alim-carne-branca',
      name: 'Carne Branca: Filé de Frango Grelhado com Milho',
      description: 'Peito de frango selecionado com ervas finas e brócolis ao alho. Proteína magra de alto valor biológico. Sobremesa: Banana Prata.',
      category: 'Alimentação',
      calories: '495 kcal',
      active: true,
      mealType: 'Almoço',
      schoolId: cleanSchoolId || undefined
    },
    {
      id: 'alim-peixe',
      name: 'Peixe: Filé de Tilápia Assada ao Limão & Azeite',
      description: 'Pescado fresco assado com azeite e purê de abóbora cabotiá. Fonte de Ômega-3 e fósforo para concentração. Sobremesa: Maçã.',
      category: 'Alimentação',
      calories: '465 kcal',
      active: true,
      mealType: 'Almoço',
      schoolId: cleanSchoolId || undefined
    },
    {
      id: 'alim-figado',
      name: 'Fígado: Fígado Bovino Acebolado com Cheiro-Verde',
      description: 'Fígado bovino marinado no limão com couve refogada no azeite. 6.8mg de ferro e 500% IDR de Vitamina A. Sobremesa: Laranja em gomos.',
      category: 'Alimentação',
      calories: '515 kcal',
      active: true,
      mealType: 'Almoço',
      schoolId: cleanSchoolId || undefined
    }
  ];

  for (const meal of officialMeals) {
    await setDoc(doc(db, 'meals', meal.id), sanitizeForFirestore(meal));
  }

  // 3. Cadastra ou atualiza a Sessão de Votação da Merenda na Categoria Alimentação
  const sessionId = `session-alim-nutricao-${todayStr}`;
  const sessionDoc: VotingSession = {
    id: sessionId,
    title: 'Cardápio Escolar: Escolha da Proteína da Merenda',
    description: 'Votação oficial para escolha do cardápio balanceado: Carne Vermelha, Carne Branca, Peixe ou Fígado.',
    category: 'Alimentação',
    date: todayStr,
    closingTime: '11:30',
    optionIds: officialMeals.map(m => m.id),
    active: true,
    ...(cleanSchoolId ? { schoolId: cleanSchoolId } : {}),
    createdAt: now.toISOString()
  };

  await setDoc(doc(db, 'voting_sessions', sessionId), sanitizeForFirestore(sessionDoc));

  return {
    success: true,
    mealsCreated: officialMeals.length,
    sessionCreated: true,
    timestamp: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  };
}
