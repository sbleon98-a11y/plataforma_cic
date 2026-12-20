import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ROLE_PRESETS,
  authenticateStaff,
  deleteStaffUserFromCloud,
  readLocalStaff,
  saveLocalStaff,
  syncStaffFromCloud,
  upsertStaffUser,
  type StaffPermissions,
  type StaffRole,
  type StaffUser,
} from './staffUsers';
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  Check,
  CircleHelp,
  ClipboardCheck,
  Eye,
  FileText,
  GraduationCap,
  ImagePlus,
  KeyRound,
  Lock,
  LogOut,
  Menu,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
  Unlock,
  UserPlus,
  Users,
  X,
  UserCog,
  Home as HomeIcon,
} from 'lucide-react';
import { supabase } from './supabaseClient';

type Shift = 'Sábado Matutino' | 'Sábado Vespertino' | 'Domingo Matutino' | 'Domingo Vespertino';
type QuestionType = 'multiple' | 'matching' | 'ordering' | 'open';
type View = 'home' | 'student-login' | 'student-dashboard' | 'teacher-login' | 'teacher' | 'exam' | 'result';
type TeacherTab = 'students' | 'modules' | 'questions' | 'grades' | 'staff';
type Session = { kind: 'student'; studentId: string } | { kind: 'teacher'; admin: StaffUser };

type Student = {
  id: string;
  fullName: string;
  credential: string;
  shift: Shift;
  username: string;
  password: string;
  status?: 'activo' | 'baja';
  dropDate?: string;
  dropNotes?: string;
};

type Question = {
  id: string;
  type: QuestionType;
  prompt: string;
  image?: string;
  options: string[];
  correctAnswer: string;
  keywords: string[];
};

type Module = {
  id: string;
  name: string;
  teacher: string;
  description: string;
  locked: boolean;
  allowRetake: boolean;
  accessCode: string;
  questions: Question[];
};

type Grade = {
  id: string;
  studentId: string;
  studentName: string;
  credential: string;
  moduleId: string;
  moduleName: string;
  score: number;
  answers: Record<string, string>;
  submittedAt: string;
};

type StudentForm = { fullName: string; credential: string; shift: Shift };
type QuestionForm = { type: QuestionType; prompt: string; image: string; options: string; correctAnswer: string; keywords: string };

const SHIFTS: Shift[] = ['Sábado Matutino', 'Sábado Vespertino', 'Domingo Matutino', 'Domingo Vespertino'];
const MAX_RESULT_VIEWS = 10;
const STORAGE_KEYS = {
  students: 'cic_students',
  modules: 'cic_modules',
  grades: 'cic_grades',
  resultViews: 'cic_result_views',
};

const MATCHING_OPTIONS = [
  'A.- Preventivo',
  'B.- Preventivo Físico',
  'C.- Microsoft Scandisk',
  'D.- Liberador de espacio en disco duro',
  'E.- Mantenimiento de equipo de cómputo',
  'F.- Punto de recuperación',
  'G.- Preventivo Lógico',
  'H.- Copia de seguridad',
  'I.- Antivirus',
  'J.- Desfragmentador',
];

const defaultQuestions: Question[] = [
  {
    id: 'q-mant-1',
    type: 'matching',
    prompt: 'Se trata de actividades tanto físicas como lógicas que buscan reducir la posibilidad de fallas en los equipos de cómputo e inclusive la corrección de fallas menores.',
    options: MATCHING_OPTIONS,
    correctAnswer: '0',
    keywords: [],
  },
  {
    id: 'q-mant-2',
    type: 'matching',
    prompt: 'Es el conjunto de actividades encaminadas a proteger los equipos de cómputo de posibles fallas, utilizando métodos de limpieza física y también métodos basados en el uso de Software.',
    options: MATCHING_OPTIONS,
    correctAnswer: '1',
    keywords: [],
  },
  {
    id: 'q-mant-3',
    type: 'matching',
    prompt: 'Nos permite realizar inspecciones de funcionamiento de nuestro equipo, evaluar, hacer reparaciones y limpieza.',
    options: MATCHING_OPTIONS,
    correctAnswer: '4',
    keywords: [],
  },
  {
    id: 'q-mant-4',
    type: 'matching',
    prompt: 'Está orientado a la parte del software como: sistemas operativos, programas de aplicación, utilitarios y juegos.',
    options: MATCHING_OPTIONS,
    correctAnswer: '6',
    keywords: [],
  },
  {
    id: 'q-mant-5',
    type: 'matching',
    prompt: 'Herramienta útil para la búsqueda de errores en superficie de disco, así como la reparación de archivos dañados y reparación de clúster.',
    options: MATCHING_OPTIONS,
    correctAnswer: '2',
    keywords: [],
  },
  {
    id: 'q-mant-6',
    type: 'matching',
    prompt: 'Herramienta que reacomoda los archivos del disco duro sin dejar espacios y a la vez se optimiza el rendimiento del sistema haciendo más rápida la ejecución de aplicaciones y archivos.',
    options: MATCHING_OPTIONS,
    correctAnswer: '9',
    keywords: [],
  },
  {
    id: 'q-mant-7',
    type: 'matching',
    prompt: 'Herramienta que ayuda a liberar espacio en el disco local donde se aloja Windows.',
    options: MATCHING_OPTIONS,
    correctAnswer: '3',
    keywords: [],
  },
  {
    id: 'q-mant-8',
    type: 'matching',
    prompt: 'Herramienta que monitorea, corrige, borra y pone en cuarentena archivos de sistema o personales por virus detectados. De esta aplicación se pueden encontrar muchas compañías distintas.',
    options: MATCHING_OPTIONS,
    correctAnswer: '8',
    keywords: [],
  },
  {
    id: 'q-mant-9',
    type: 'matching',
    prompt: 'Herramienta para crear respaldo del sistema o archivos personales. Estas copias de seguridad pueden ser almacenadas en dispositivos externos como DVD, discos duros y Cintas Magnéticas.',
    options: MATCHING_OPTIONS,
    correctAnswer: '7',
    keywords: [],
  },
  {
    id: 'q-mant-10',
    type: 'matching',
    prompt: 'Herramienta para crear y regresar a un estado anterior en el que el equipo funcionaba bien.',
    options: MATCHING_OPTIONS,
    correctAnswer: '5',
    keywords: [],
  },
  {
    id: 'q-mant-11',
    type: 'multiple',
    prompt: '1.- ¿El mantenimiento de equipo de cómputo incluye no sólo computadoras, sino también?',
    options: ['El ratón, impresoras', 'Teclados, pantallas, etc.', 'Sistema Operativo', 'Todas las anteriores'],
    correctAnswer: '3',
    keywords: [],
  },
  {
    id: 'q-mant-12',
    type: 'multiple',
    prompt: '2.- ¿Cuáles son los tipos de mantenimiento?',
    options: ['Mantenimiento preventivo y correctivo', 'Mantenimiento Físico y Lógico', 'Mantenimiento Correctivo', 'Todas las anteriores'],
    correctAnswer: '0',
    keywords: [],
  },
  {
    id: 'q-mant-13',
    type: 'multiple',
    prompt: '3.- ¿Mantenimiento que se encarga de proteger los equipos de cómputo?',
    options: ['Correctivo', 'Preventivo', 'Físico', 'Todas las anteriores'],
    correctAnswer: '1',
    keywords: [],
  },
  {
    id: 'q-mant-14',
    type: 'multiple',
    prompt: '4.- ¿Cuáles son los tipos de mantenimiento preventivo?',
    options: [
      'Mantenimiento Preventivo Físico y Preventivo Lógico',
      'Mantenimiento Correctivo y Formateo',
      'Mantenimiento Interno y Externo',
      'Mantenimiento de Hardware y Redes',
    ],
    correctAnswer: '0',
    keywords: [],
  },
  {
    id: 'q-mant-15',
    type: 'multiple',
    prompt: '5.- ¿Cuáles son las precauciones que se deben de tomar en cuenta para realizar un mantenimiento preventivo Físico?',
    options: [
      'Desconectar de la fuente de energía el equipo.',
      'Nunca rocíe fluidos de limpieza directamente sobre los componentes de una computadora. Siempre debe ser sobre un paño.',
      'No permita que ningún líquido corra o gotee cerca de los dispositivos. Jamás los deje húmedos.',
      'Todas las anteriores',
    ],
    correctAnswer: '3',
    keywords: [],
  },
  {
    id: 'q-mant-16',
    type: 'multiple',
    prompt: '6.- Selecciona el orden correcto (del 1 al 4) para realizar el procedimiento del mantenimiento preventivo Físico:',
    options: [
      '1) Disponer de herramientas, 2) Desconectar de la energía, 3) Quitarse la estática, 4) Desarmar el equipo',
      '1) Desarmar el equipo, 2) Desconectar de la energía, 3) Quitarse la estática, 4) Disponer de herramientas',
      '1) Quitarse la estática, 2) Desarmar el equipo, 3) Disponer de herramientas, 4) Desconectar de la energía',
      '1) Desconectar de la energía, 2) Desarmar el equipo, 3) Disponer de herramientas, 4) Quitarse la estática',
    ],
    correctAnswer: '0',
    keywords: [],
  },
  {
    id: 'q-mant-17',
    type: 'multiple',
    prompt: '7.- ¿Es el conjunto de actividades encaminadas a corregir algunos daños de los equipos de cómputo de posibles fallas, reemplazar las partes físicas externas o internas y restaurar, eliminar o cambiar el Software?',
    options: [
      'Mantenimiento Preventivo Físico',
      'Mantenimiento Correctivo Lógico',
      'Mantenimiento Correctivo',
      'Mantenimiento Preventivo Lógico',
    ],
    correctAnswer: '2',
    keywords: [],
  },
  {
    id: 'q-mant-18',
    type: 'multiple',
    prompt: '8.- ¿Qué herramientas se utilizan principalmente para dar mantenimiento correctivo físico a las computadoras?',
    options: [
      'Destornilladores, brocha, aire comprimido, pasta térmica y pulsera antiestática',
      'Únicamente programas antivirus y desfragmentador de disco',
      'Solo un paño húmedo y agua destilada',
      'Liberador de espacio y copias de seguridad',
    ],
    correctAnswer: '0',
    keywords: [],
  },
  {
    id: 'q-mant-19',
    type: 'multiple',
    prompt: '9.- ¿Se refiere a la realización de un diagnóstico exacto sobre un equipo de cómputo, para poder corregir un daño que este haya recibido, y reemplazar las partes dañadas ya sean externas o internas?',
    options: [
      'Mantenimiento Preventivo Físico',
      'Mantenimiento Correctivo Lógico',
      'Mantenimiento Correctivo',
      'Mantenimiento Preventivo Lógico',
    ],
    correctAnswer: '2',
    keywords: [],
  },
  {
    id: 'q-mant-20',
    type: 'multiple',
    prompt: '10.- ¿Se refiere a la realización de un diagnóstico exacto sobre un equipo de cómputo, para poder corregir un daño lógico, formateando el SO o instalando un programa dañado o un driver?',
    options: [
      'Mantenimiento Preventivo Físico',
      'Mantenimiento Correctivo Lógico',
      'Mantenimiento Correctivo Físico',
      'Mantenimiento Preventivo Lógico',
    ],
    correctAnswer: '1',
    keywords: [],
  },
  {
    id: 'q-mant-21',
    type: 'multiple',
    prompt: 'Observa el diagrama de la tarjeta madre: ¿En qué número de conector o ranura se instala el Microprocesador (CPU)?',
    options: ['Número 1 (Socket central)', 'Número 3 (Ranuras DIMM)', 'Número 6 (ATX1)', 'Número 7 (PCI_E1)'],
    correctAnswer: '0',
    keywords: [],
  },
  {
    id: 'q-mant-22',
    type: 'multiple',
    prompt: 'Observa el diagrama de la tarjeta madre: ¿En qué número de ranuras se instala la Memoria RAM (DIMM1 y DIMM2)?',
    options: ['Número 2', 'Número 3', 'Número 4', 'Número 8'],
    correctAnswer: '1',
    keywords: [],
  },
  {
    id: 'q-mant-23',
    type: 'multiple',
    prompt: 'Observa el diagrama de la tarjeta madre: ¿En qué número de conector se conecta el Cable de datos HDD y Lectora de CD/DVD (IDE1)?',
    options: ['Número 4', 'Número 5', 'Número 7', 'Número 8'],
    correctAnswer: '0',
    keywords: [],
  },
  {
    id: 'q-mant-24',
    type: 'multiple',
    prompt: 'Observa el diagrama de la tarjeta madre: ¿Qué números corresponden a los conectores principales de alimentación de la Fuente de poder (PWRCONN1 y ATX1)?',
    options: ['Números 1 y 2', 'Números 3 y 4', 'Números 5 y 6', 'Números 7 y 8'],
    correctAnswer: '2',
    keywords: [],
  },
  {
    id: 'q-mant-25',
    type: 'multiple',
    prompt: 'Observa el diagrama de la tarjeta madre: ¿En qué número de ranura se instala la Tarjeta de video (PCI_E1)?',
    options: ['Número 2', 'Número 4', 'Número 6', 'Número 7'],
    correctAnswer: '3',
    keywords: [],
  },
  {
    id: 'q-mant-26',
    type: 'multiple',
    prompt: 'Observa el diagrama de la tarjeta madre: ¿En qué número de puerto se conecta el Cable de datos del Floppy (FDD1)?',
    options: ['Número 2 (CPUFAN1)', 'Número 4 (IDE1)', 'Número 6 (ATX1)', 'Número 8 (FDD1)'],
    correctAnswer: '3',
    keywords: [],
  },
];

const defaultModules: Module[] = [
  {
    id: 'module-maintenance',
    name: 'Mantenimiento Preventivo y Correctivo',
    teacher: 'Prof. Ing. Claudia Elena Vega López',
    description: 'Evaluación práctica y teórica sobre cuidado, diagnóstico y reparación de equipos de cómputo.',
    locked: false,
    allowRetake: true,
    accessCode: '',
    questions: defaultQuestions,
  },
];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function makeUsername(name: string, existing: Student[] = []): string {
  const letters = normalize(name).replace(/[^a-z]/g, '');
  const base = (letters.slice(0, 4) || 'alum').padEnd(4, 'x').slice(0, 4);
  if (!existing.some((student) => student.username === base)) return base;
  for (let index = 1; index < letters.length - 3; index += 1) {
    const candidate = letters.slice(index, index + 4).padEnd(4, 'x');
    if (!existing.some((student) => student.username === candidate)) return candidate;
  }
  return `${base.slice(0, 3)}${Math.floor(Math.random() * 10)}`;
}

function makePassword(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

function questionTypeLabel(type: QuestionType): string {
  return { multiple: 'Opción múltiple', matching: 'Relación de columnas', ordering: 'Ordenamiento', open: 'Pregunta abierta' }[type];
}

function scoreQuestion(question: Question, answer: string | undefined, allAnswers?: Record<string, string>): number {
  if (allAnswers && allAnswers[`__override_${question.id}`] !== undefined) {
    return allAnswers[`__override_${question.id}`] === '1' ? 1 : 0;
  }
  if (!answer) return 0;
  if (question.type === 'open') {
    const normalizedAnswer = normalize(answer);
    return question.keywords.some((keyword) => normalizedAnswer.includes(normalize(keyword))) ? 1 : 0;
  }
  return answer === question.correctAnswer ? 1 : 0;
}

function toDbStudent(s: Student) {
  return {
    id: s.id,
    full_name: s.fullName,
    credential: s.credential,
    shift: s.shift,
    username: s.username,
    password: s.password,
    status: s.status || 'activo',
    drop_date: s.dropDate || null,
    drop_notes: s.dropNotes || null,
  };
}

function fromDbStudent(r: Record<string, unknown>): Student {
  return {
    id: String(r.id),
    fullName: String(r.full_name ?? ''),
    credential: String(r.credential ?? ''),
    shift: (r.shift as Shift) || SHIFTS[0],
    username: String(r.username ?? ''),
    password: String(r.password ?? ''),
    status: (r.status as 'activo' | 'baja') || 'activo',
    dropDate: r.drop_date ? String(r.drop_date) : undefined,
    dropNotes: r.drop_notes ? String(r.drop_notes) : undefined,
  };
}

function toDbModule(m: Module) {
  return {
    id: m.id,
    name: m.name,
    teacher: m.teacher,
    description: m.description,
    locked: Boolean(m.locked),
    allow_retake: Boolean(m.allowRetake),
    access_code: m.accessCode || '',
    questions: m.questions,
  };
}

function fromDbModule(r: Record<string, unknown>): Module {
  return {
    id: String(r.id),
    name: String(r.name ?? ''),
    teacher: String(r.teacher ?? ''),
    description: String(r.description ?? ''),
    locked: Boolean(r.locked ?? false),
    allowRetake: Boolean(r.allow_retake ?? false),
    accessCode: String(r.access_code ?? ''),
    questions: Array.isArray(r.questions) ? (r.questions as Question[]) : [],
  };
}

function toDbGrade(g: Grade) {
  return {
    id: g.id,
    student_id: g.studentId,
    student_name: g.studentName,
    credential: g.credential,
    module_id: g.moduleId,
    module_name: g.moduleName,
    score: g.score,
    answers: g.answers,
    submitted_at: g.submittedAt,
  };
}

function fromDbGrade(r: Record<string, unknown>): Grade {
  return {
    id: String(r.id),
    studentId: String(r.student_id ?? ''),
    studentName: String(r.student_name ?? ''),
    credential: String(r.credential ?? ''),
    moduleId: String(r.module_id ?? ''),
    moduleName: String(r.module_name ?? ''),
    score: Number(r.score ?? 0),
    answers: (r.answers as Record<string, string>) || {},
    submittedAt: String(r.submitted_at ?? new Date().toISOString()),
  };
}

function App() {
  const [view, setView] = useState<View>('home');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [students, setStudents] = useState<Student[]>(() => readStorage(STORAGE_KEYS.students, []));
  const [modules, setModules] = useState<Module[]>(() =>
    readStorage<Module[]>(STORAGE_KEYS.modules, defaultModules).map((m) => ({
      ...m,
      locked: Boolean(m.locked),
      allowRetake: Boolean(m.allowRetake ?? !m.locked),
      accessCode: m.accessCode || '',
    }))
  );
  const [grades, setGrades] = useState<Grade[]>(() => readStorage(STORAGE_KEYS.grades, []));
  const [resultViews, setResultViews] = useState<Record<string, number>>(() => readStorage(STORAGE_KEYS.resultViews, {}));
  const [teacherTab, setTeacherTab] = useState<TeacherTab>('students');
  const [activeModuleId, setActiveModuleId] = useState<string>('');
  const [activeGradeId, setActiveGradeId] = useState<string>('');
  const [examAnswers, setExamAnswers] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string>('');
  const [refreshingData, setRefreshingData] = useState(false);

  const [staffUsers, setStaffUsers] = useState<StaffUser[]>(() => readLocalStaff());
  useEffect(() => saveLocalStaff(staffUsers), [staffUsers]);

  useEffect(() => localStorage.setItem(STORAGE_KEYS.students, JSON.stringify(students)), [students]);
  useEffect(() => localStorage.setItem(STORAGE_KEYS.modules, JSON.stringify(modules)), [modules]);
  useEffect(() => localStorage.setItem(STORAGE_KEYS.grades, JSON.stringify(grades)), [grades]);
  useEffect(() => localStorage.setItem(STORAGE_KEYS.resultViews, JSON.stringify(resultViews)), [resultViews]);

  async function refreshFromCloud(showToast = false) {
    if (!supabase) return;
    setRefreshingData(true);
    try {
      const [stRes, modRes, grRes] = await Promise.all([
        supabase.from('cic_students').select('*'),
        supabase.from('cic_modules').select('*'),
        supabase.from('cic_grades').select('*').order('submitted_at', { ascending: false }),
      ]);

      if (!stRes.error && stRes.data) {
        setStudents(stRes.data.map(fromDbStudent));
      }

      if (!modRes.error && modRes.data) {
        setModules(modRes.data.map(fromDbModule));
      }

      if (!grRes.error && grRes.data) {
        const cloudGrades = grRes.data.map(fromDbGrade);
        setGrades(cloudGrades);

        const validIds = new Set(cloudGrades.map((g) => g.id));
        setResultViews((prev) => {
          const cleaned: Record<string, number> = {};
          for (const [id, count] of Object.entries(prev)) {
            if (validIds.has(id)) cleaned[id] = count;
          }
          return cleaned;
        });
      }

      const cloudStaff = await syncStaffFromCloud();
      setStaffUsers(cloudStaff);

      if (showToast) {
        showNotice('Datos actualizados desde la nube.');
      }
    } catch (err) {
      console.error('Error sincronizando con Supabase:', err);
    } finally {
      setRefreshingData(false);
    }
  }

  useEffect(() => {
    refreshFromCloud(false);
  }, []);

  const activeModule = modules.find((module) => module.id === activeModuleId);
  const activeGrade = grades.find((grade) => grade.id === activeGradeId);
  const currentStudent = session?.kind === 'student' ? students.find((student) => student.id === session.studentId) : undefined;

  function go(nextView: View) {
    setSidebarOpen(false);
    setNotice('');
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function logout() {
    setSession(null);
    setExamAnswers({});
    setActiveModuleId('');
    setActiveGradeId('');
    go('home');
  }

  function showNotice(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3600);
  }

  async function beginExam(moduleId: string, enteredCode?: string): Promise<string | null> {
    let targetModule = modules.find((m) => m.id === moduleId);
    if (supabase) {
      const { data } = await supabase.from('cic_modules').select('*').eq('id', moduleId).maybeSingle();
      if (data) {
        targetModule = fromDbModule(data);
        setModules((prev) => prev.map((m) => (m.id === moduleId ? targetModule! : m)));
      }
    }
    if (!targetModule) return 'No se encontró el módulo seleccionado.';
    if (targetModule.locked) {
      return 'Este examen tiene el candado activo. Espera a que tu docente lo habilite.';
    }
    if (targetModule.accessCode.trim()) {
      if ((enteredCode || '').trim() !== targetModule.accessCode.trim()) {
        return 'El código de inicio del examen no es correcto.';
      }
    }
    setActiveModuleId(moduleId);
    setExamAnswers({});
    go('exam');
    return null;
  }

  function openResultWithLimit(gradeId: string) {
    const used = resultViews[gradeId] || 0;
    if (used >= MAX_RESULT_VIEWS) {
      showNotice('Ya utilizaste tus 10 oportunidades para visualizar las respuestas de este examen.');
      return;
    }
    setResultViews((prev) => ({ ...prev, [gradeId]: used + 1 }));
    setActiveGradeId(gradeId);
    go('result');
  }

  async function finishExam() {
    if (!activeModule || !currentStudent) return;
    const score = activeModule.questions.length
      ? Math.round(
        (activeModule.questions.reduce((total, question) => total + scoreQuestion(question, examAnswers[question.id], examAnswers), 0) /
          activeModule.questions.length) *
        100
      )
      : 0;

    const previousGrade = grades.find((g) => g.studentId === currentStudent.id && g.moduleId === activeModule.id);
    const grade: Grade = {
      id: previousGrade ? previousGrade.id : uid('grade'),
      studentId: currentStudent.id,
      studentName: currentStudent.fullName,
      credential: currentStudent.credential,
      moduleId: activeModule.id,
      moduleName: activeModule.name,
      score,
      answers: examAnswers,
      submittedAt: new Date().toISOString(),
    };

    setGrades((current) => [grade, ...current.filter((g) => g.id !== grade.id)]);
    if (supabase) {
      await supabase.from('cic_grades').upsert(toDbGrade(grade));
    }
    setResultViews((prev) => ({ ...prev, [grade.id]: 1 }));
    setActiveGradeId(grade.id);
    go('result');
  }

  async function saveManualReview(gradeId: string, updatedAnswers: Record<string, string>, newScore: number) {
    const reviewedAnswers: Record<string, string> = {
      ...updatedAnswers,
      __teacher_reviewed: new Date().toISOString(),
      __student_notified: 'false',
    };

    setGrades((current) =>
      current.map((g) => (g.id === gradeId ? { ...g, score: newScore, answers: reviewedAnswers } : g))
    );

    if (supabase) {
      await supabase
        .from('cic_grades')
        .update({ score: newScore, answers: reviewedAnswers })
        .eq('id', gradeId);
    }

    showNotice(`Revisión guardada (${newScore}/100). Se notificará al alumno cuando ingrese.`);
  }

  async function dismissReviewNotification(gradeId: string) {
    const target = grades.find((g) => g.id === gradeId);
    if (!target) return;
    const updatedAnswers: Record<string, string> = {
      ...target.answers,
      __student_notified: 'true',
    };

    setGrades((current) =>
      current.map((g) => (g.id === gradeId ? { ...g, answers: updatedAnswers } : g))
    );

    if (supabase) {
      await supabase.from('cic_grades').update({ answers: updatedAnswers }).eq('id', gradeId);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f9fc] text-slate-800">
      <Header
        session={session}
        studentName={currentStudent?.fullName}
        onLogo={() => go('home')}
        onMenu={() => setSidebarOpen((open) => !open)}
        onLogout={logout}
      />
      <Sidebar open={sidebarOpen} currentView={view} onClose={() => setSidebarOpen(false)} onNavigate={go} />
      {sidebarOpen && <button aria-label="Cerrar menú" className="fixed inset-0 z-30 bg-slate-950/40 md:bg-slate-950/20" onClick={() => setSidebarOpen(false)} />}

      <main className={`px-4 sm:px-6 lg:px-8 ${view === 'home' ? 'flex h-screen items-center justify-center overflow-hidden pt-[76px]' : 'min-h-[calc(100vh-76px)] pb-14 pt-24'}`}>
        <div className="mx-auto w-full max-w-7xl">
          {notice && <Notice message={notice} />}
          {view === 'home' && <Home />}
          {view === 'student-login' && (
            <StudentLogin
              students={students}
              onLogin={(student) => {
                setSession({ kind: 'student', studentId: student.id });
                refreshFromCloud(false);
                go('student-dashboard');
              }}
            />
          )}
          {view === 'student-dashboard' && currentStudent && (
            <StudentDashboard
              student={currentStudent}
              modules={modules}
              grades={grades}
              resultViews={resultViews}
              refreshing={refreshingData}
              onRefresh={() => refreshFromCloud(true)}
              onStart={beginExam}
              onViewResult={openResultWithLimit}
              onDismissNotification={dismissReviewNotification}
            />
          )}
          {view === 'teacher-login' && (
            <TeacherLogin
              staffUsers={staffUsers}
              onLogin={(admin) => {
                setSession({ kind: 'teacher', admin });
                setTeacherTab('students');
                refreshFromCloud(false);
                go('teacher');
              }}
            />
          )}
          {view === 'teacher' && session?.kind === 'teacher' && (
            <TeacherWorkspace
              admin={session.admin}
              tab={teacherTab}
              setTab={setTeacherTab}
              students={students}
              setStudents={setStudents}
              modules={modules}
              setModules={setModules}
              grades={grades}
              setGrades={setGrades}
              staffUsers={staffUsers}
              setStaffUsers={setStaffUsers}
              refreshingGrades={refreshingData}
              onRefreshGrades={() => refreshFromCloud(true)}
              onViewExam={(gradeId) => {
                setActiveGradeId(gradeId);
                go('result');
              }}
              onNotice={showNotice}
            />
          )}
          {view === 'exam' && session?.kind === 'student' && activeModule && currentStudent && (
            <ExamView module={activeModule} student={currentStudent} answers={examAnswers} setAnswers={setExamAnswers} onFinish={finishExam} />
          )}
          {view === 'result' && activeGrade && (
            <ResultView
              grade={activeGrade}
              module={modules.find((module) => module.id === activeGrade.moduleId)}
              viewsUsed={resultViews[activeGrade.id] || 1}
              isTeacher={session?.kind === 'teacher'}
              onSaveReview={saveManualReview}
              onBack={() => go(session?.kind === 'teacher' ? 'teacher' : 'student-dashboard')}
            />
          )}
        </div>
      </main>
    </div>
  );
}

function Header({
  session,
  studentName,
  onLogo,
  onMenu,
  onLogout,
}: {
  session: Session | null;
  studentName?: string;
  onLogo: () => void;
  onMenu: () => void;
  onLogout: () => void;
}) {
  return (
    <header className="fixed inset-x-0 top-0 z-50 h-[76px] border-b-2 border-[#E65100] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-full max-w-[1500px] items-center gap-3 px-4 sm:px-6">
        <button aria-label="Abrir menú" onClick={onMenu} className="icon-button text-slate-800 hover:bg-slate-100">
          <Menu size={23} />
        </button>
        <button onClick={onLogo} className="flex min-w-0 items-center gap-3 text-left" aria-label="Ir a Inicio">
          <img src="/CIC_LOGO.jpg" alt="Logotipo CIC" className="h-12 w-12 rounded-none object-contain" />
          <div className="hidden min-w-0 md:block">
            <p className="truncate text-base font-extrabold text-slate-900 lg:text-lg">Colegio Iberoamericano en Computación</p>
            <p className="text-xs font-bold text-[#0288D1]">Campus Zimapán | Plataforma de Evaluación</p>
          </div>
        </button>
        {session && (
          <div className="ml-auto flex items-center gap-2.5">
            {session.kind === 'teacher' && (
              <span className="hidden rounded-full bg-slate-900 px-3 py-1 text-xs font-extrabold text-[#FBC02D] sm:inline-block">
                {session.admin.role}: {session.admin.name}
              </span>
            )}
            {session.kind === 'student' && studentName && (
              <span className="hidden rounded-full bg-slate-900 px-3.5 py-1.5 text-sm font-extrabold text-[#38BDF8] sm:inline-block">
                Alumno: {studentName}
              </span>
            )}
            <button onClick={onLogout} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-[#E65100] hover:text-[#E65100] sm:px-4 sm:text-sm">
              <LogOut size={16} /> <span>Cerrar Sesión</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

function Sidebar({ open, currentView, onClose, onNavigate }: { open: boolean; currentView: View; onClose: () => void; onNavigate: (view: View) => void }) {
  const isHome = currentView === 'home';
  const isStudent = currentView === 'student-login' || ['student-dashboard', 'exam', 'result'].includes(currentView);
  const isTeacher = currentView === 'teacher-login' || currentView === 'teacher';

  return (
    <aside className={`fixed bottom-0 left-0 top-[76px] z-40 flex w-[min(300px,84vw)] flex-col bg-[#111827] text-white shadow-2xl transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
        <span className="text-xs font-extrabold uppercase tracking-[0.12em] text-slate-300">MENÚ PRINCIPAL</span>
        <button aria-label="Cerrar menú" onClick={onClose} className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white md:hidden">
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-4 py-5">
        <div>
          <button
            onClick={() => onNavigate('home')}
            className={`flex w-full items-center gap-3.5 rounded-2xl px-4 py-3.5 text-left text-sm font-extrabold transition ${isHome ? 'bg-[#EA580C] text-white shadow-lg shadow-[#EA580C]/25' : 'text-slate-200 hover:bg-white/5 hover:text-white'
              }`}
          >
            <HomeIcon size={20} className={isHome ? 'text-white' : 'text-[#EA580C]'} />
            <span>Inicio</span>
          </button>
        </div>

        <div>
          <p className="mb-2 px-4 text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate-400">PORTAL DEL ALUMNO</p>
          <button
            onClick={() => onNavigate('student-login')}
            className={`flex w-full items-center gap-3.5 rounded-2xl px-4 py-3.5 text-left text-sm font-bold transition ${isStudent ? 'bg-[#EA580C] text-white shadow-lg shadow-[#EA580C]/25' : 'text-slate-200 hover:bg-white/5 hover:text-white'
              }`}
          >
            <GraduationCap size={20} className={isStudent ? 'text-white' : 'text-[#38BDF8]'} />
            <span>Acceso de Alumnos</span>
          </button>
        </div>

        <div>
          <p className="mb-2 px-4 text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate-400">ADMINISTRACIÓN</p>
          <button
            onClick={() => onNavigate('teacher-login')}
            className={`flex w-full items-center gap-3.5 rounded-2xl px-4 py-3.5 text-left text-sm font-bold transition ${isTeacher ? 'bg-[#EA580C] text-white shadow-lg shadow-[#EA580C]/25' : 'text-slate-200 hover:bg-white/5 hover:text-white'
              }`}
          >
            <Settings size={20} className={isTeacher ? 'text-white' : 'text-[#F59E0B]'} />
            <span>Configuración / Docente</span>
          </button>
        </div>
      </nav>

      <div className="border-t border-white/10 px-6 py-4 text-center">
        <p className="text-xs font-extrabold text-slate-300">Campus Zimapán</p>
        <p className="mt-0.5 text-[11px] font-medium text-slate-400">Plataforma de Evaluación</p>
      </div>
    </aside>
  );
}

function Home() {
  return (
    <section className="flex w-full items-center justify-center">
      <div className="w-full max-w-3xl rounded-3xl border border-slate-200/80 bg-white px-6 py-7 text-center shadow-card sm:px-10 sm:py-9">
        <img
          src="/CIC_LOGO.jpg"
          alt="Logotipo oficial del Colegio Iberoamericano en Computación"
          className="mx-auto h-36 w-36 rounded-none object-contain shadow-xl ring-4 ring-white sm:h-40 sm:w-40"
        />

        <div className="mt-5">
          <span className="inline-block rounded-full bg-[#FEF3C7] px-4 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#92400E]">
            PORTAL OFICIAL DE EVALUACIONES
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Colegio Iberoamericano en Computación</h1>

        <p className="mt-1.5 text-sm font-bold text-[#0288D1] sm:text-base">Campus Zimapán — Sistema de Evaluación Práctica y Teórica</p>

        <div className="mx-auto mt-5 max-w-2xl rounded-2xl border border-[#FDE68A] bg-[#FFFBEB]/80 px-5 py-4 sm:px-8">
          <p className="mt-1 text-sm font-bold italic leading-relaxed text-slate-800 sm:text-base">
            “No importa en la vida cuánto sabes, sino cuánto aplicas lo que sabes.”
          </p>
        </div>
      </div>
    </section>
  );
}

function Notice({ message }: { message: string }) {
  return (
    <div className="mb-5 flex items-center gap-3 rounded-2xl border border-[#4CAF50]/30 bg-[#4CAF50]/10 px-4 py-3 text-sm font-semibold text-[#2E7D32]">
      <Check size={17} />
      {message}
    </div>
  );
}

function TeacherLogin({
  staffUsers,
  onLogin,
}: {
  staffUsers: StaffUser[];
  onLogin: (admin: StaffUser) => void;
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setChecking(true);
    const found = await authenticateStaff(username, password, staffUsers);
    setChecking(false);
    if (found) onLogin(found);
    else setError('Usuario o contraseña administrativos incorrectos.');
  }

  return (
    <AuthCard
      icon={<ShieldCheck size={25} />}
      title="Acceso Administrativo y Docente"
      description="Ingresa tu usuario y contraseña institucional."
      onSubmit={submit}
      buttonLabel={checking ? 'Verificando...' : 'Acceder a Gestión Académica'}
      error={error}
    >
      <label className="field-label" htmlFor="admin-user">Usuario</label>
      <input id="admin-user" className="field-input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="maestra, director, recepcion..." />
      <label className="field-label mt-4" htmlFor="admin-password">Contraseña</label>
      <input id="admin-password" className="field-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
    </AuthCard>
  );
}

function StudentLogin({ students, onLogin }: { students: Student[]; onLogin: (student: Student) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanUser = username.toLowerCase();
    let student = students.find((item) => item.username === cleanUser && item.password === password);

    if (!student && supabase) {
      setChecking(true);
      const { data } = await supabase.from('cic_students').select('*').eq('username', cleanUser).eq('password', password).maybeSingle();
      setChecking(false);
      if (data) {
        student = fromDbStudent(data);
      }
    }

    if (!student) {
      setError('Usuario o contraseña incorrectos. Solicita tus accesos al docente.');
      return;
    }

    if (student.status === 'baja') {
      setError('Esta cuenta se encuentra dada de baja. Acude a control escolar para más información.');
      return;
    }
    onLogin(student);
  }

  return (
    <AuthCard icon={<KeyRound size={25} />} title="Acceso de Alumnos" description="Usa el usuario y contraseña entregados por tu docente." onSubmit={submit} buttonLabel={checking ? 'Verificando...' : 'Ingresar al portal'} error={error}>
      <label className="field-label" htmlFor="student-user">Usuario</label>
      <input id="student-user" className="field-input uppercase" maxLength={4} value={username} onChange={(event) => setUsername(event.target.value.replace(/[^a-z]/gi, '').slice(0, 4))} placeholder="abcd" />
      <label className="field-label mt-4" htmlFor="student-password">Contraseña</label>
      <input id="student-password" className="field-input" inputMode="numeric" maxLength={4} type="password" value={password} onChange={(event) => setPassword(event.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="0000" />
    </AuthCard>
  );
}

function AuthCard({
  icon,
  title,
  description,
  children,
  onSubmit,
  buttonLabel,
  error,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  buttonLabel: string;
  error: string;
}) {
  return (
    <section className="mx-auto flex max-w-md justify-center py-10">
      <div className="w-full rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 text-[#FBC02D]">{icon}</div>
        <h1 className="mt-5 text-center text-2xl font-extrabold text-slate-900">{title}</h1>
        <p className="mt-2 text-center text-sm leading-relaxed text-slate-500">{description}</p>
        <form onSubmit={onSubmit} className="mt-7">
          <div>{children}</div>
          {error && <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-700">{error}</p>}
          <button className="primary-button mt-6 w-full" type="submit">
            {buttonLabel}
            <ArrowRight size={17} />
          </button>
        </form>
      </div>
    </section>
  );
}

function StudentDashboard({
  student,
  modules,
  grades,
  resultViews,
  refreshing,
  onRefresh,
  onStart,
  onViewResult,
  onDismissNotification,
}: {
  student: Student;
  modules: Module[];
  grades: Grade[];
  resultViews: Record<string, number>;
  refreshing: boolean;
  onRefresh: () => void;
  onStart: (moduleId: string, enteredCode?: string) => Promise<string | null>;
  onViewResult: (gradeId: string) => void;
  onDismissNotification: (gradeId: string) => void;
}) {
  const [codeInputs, setCodeInputs] = useState<Record<string, string>>({});
  const [startErrors, setStartErrors] = useState<Record<string, string>>({});
  const [startingId, setStartingId] = useState<string | null>(null);

  async function handleStartClick(module: Module) {
    setStartingId(module.id);
    setStartErrors((prev) => ({ ...prev, [module.id]: '' }));
    const err = await onStart(module.id, codeInputs[module.id]);
    setStartingId(null);
    if (err) {
      setStartErrors((prev) => ({ ...prev, [module.id]: err }));
    }
  }

  const myGrades = grades.filter((g) => g.studentId === student.id);

  return (
    <section className="space-y-6">
      <div className="rounded-3xl bg-slate-950 p-6 text-white shadow-card sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FBC02D]">Portal del alumno</p>
        <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">Hola, {student.fullName}</h1>
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-300">
          <span><b className="text-white">Usuario:</b> {student.username}</span>
          <span><b className="text-white">Matrícula:</b> {student.credential}</span>
          <span><b className="text-white">Turno:</b> {student.shift}</span>
        </div>
      </div>

      {grades
        .filter((g) => g.studentId === student.id && g.answers.__teacher_reviewed && g.answers.__student_notified !== 'true')
        .map((g) => (
          <div
            key={`notif-${g.id}`}
            className="flex flex-col gap-3 rounded-2xl border-2 border-[#FBC02D] bg-[#FFFBEB] p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#92400E]">
                ¡Calificación actualizada por tu docente!
              </p>
              <p className="mt-1 text-sm font-bold text-slate-800">
                Tu calificación de <span className="text-[#01579B]">{g.moduleName}</span> fue actualizada. Tu calificación final es{' '}
                <span className="rounded-md bg-[#4CAF50]/20 px-2 py-0.5 text-[#2E7D32]">
                  {g.answers.__manual_entry === 'true' ? g.answers.__final : `${g.score}/100`}
                </span>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDismissNotification(g.id)}
              className="secondary-button shrink-0 border-[#FBC02D] bg-white px-4 py-2 text-xs text-[#92400E] hover:bg-[#FEF3C7]"
            >
              <Check size={14} /> Entendido
            </button>
          </div>
        ))}

      {myGrades.length > 0 && (
        <div className="panel-card">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="eyebrow">Boleta académica</p>
              <h2 className="section-subtitle">Mis Calificaciones</h2>
            </div>
            <span className="count-pill">{myGrades.length}</span>
          </div>

          <div className="responsive-table">
            <table>
              <thead>
                <tr>
                  <th>Módulo</th>
                  <th className="text-center">Teórico</th>
                  <th className="text-center">Práctico</th>
                  <th className="text-center">Final</th>
                </tr>
              </thead>
              <tbody>
                {myGrades.map((g) => {
                  const isManual = g.answers.__manual_entry === 'true';
                  const teorico = isManual ? g.answers.__teorico : `${g.score}/100`;
                  const practico = isManual ? g.answers.__practico : '—';
                  const finalVal = isManual ? g.answers.__final : `${g.score}/100`;

                  return (
                    <tr key={`boleta-${g.id}`}>
                      <td className="font-bold text-slate-900">{g.moduleName}</td>
                      <td className="text-center font-semibold text-slate-700">{teorico}</td>
                      <td className="text-center font-semibold text-slate-700">{practico}</td>
                      <td className="text-center">
                        <span
                          className={`inline-block rounded-lg px-2.5 py-1 text-sm font-extrabold ${
                            g.score >= 60 ? 'bg-[#4CAF50]/15 text-[#2E7D32]' : 'bg-[#E65100]/15 text-[#E65100]'
                          }`}
                        >
                          {finalVal}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Módulos disponibles</p>
            <h2 className="section-title">Elige una evaluación</h2>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onRefresh} disabled={refreshing} className="secondary-button px-3.5 py-2 text-xs">
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
              {refreshing ? 'Actualizando...' : 'Actualizar'}
            </button>
            <span className="rounded-full bg-[#0288D1]/10 px-3 py-1 text-xs font-bold text-[#01579B]">{modules.length} módulos</span>
          </div>
        </div>

        {modules.length === 0 ? (
          <EmptyState icon={<BookOpen size={25} />} title="No hay módulos disponibles" description="Solicita al docente que publique un módulo." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {modules.map((module) => {
              const latest = grades.find((grade) => grade.studentId === student.id && grade.moduleId === module.id);
              const usedViews = latest ? resultViews[latest.id] || 1 : 0;
              const remainingViews = Math.max(0, MAX_RESULT_VIEWS - usedViews);

              return (
                <div key={module.id} className="flex flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-[#0288D1]/50">
                  <div className="flex items-start gap-3">
                    <div className={`icon-tile ${module.locked ? 'bg-slate-200 text-slate-600' : 'bg-[#E65100]/10 text-[#E65100]'}`}>
                      {module.locked ? <Lock size={20} /> : <BookOpen size={20} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-extrabold text-slate-900">{module.name}</h3>
                        {module.locked && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-extrabold text-red-700">
                            <Lock size={11} /> Bloqueado
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-slate-500">{module.description}</p>
                    </div>
                  </div>

                  {!module.locked && module.accessCode.trim() !== '' && (
                    <div className="mt-4 rounded-2xl border border-[#0288D1]/20 bg-[#0288D1]/5 p-3">
                      <label className="block text-xs font-bold text-[#01579B]" htmlFor={`code-${module.id}`}>
                        Código de acceso del docente
                      </label>
                      <input
                        id={`code-${module.id}`}
                        className="field-input mt-1.5 text-center font-mono text-base font-extrabold tracking-widest uppercase"
                        maxLength={8}
                        value={codeInputs[module.id] || ''}
                        onChange={(e) => setCodeInputs((prev) => ({ ...prev, [module.id]: e.target.value.toUpperCase() }))}
                        placeholder="Ingresa el código"
                      />
                    </div>
                  )}

                  {startErrors[module.id] && (
                    <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                      {startErrors[module.id]}
                    </p>
                  )}

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <span className="text-xs font-bold text-slate-500">
                      {module.questions.length} preguntas · {module.teacher}
                    </span>

                    {latest ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#4CAF50]/10 px-3 py-1 text-xs font-extrabold text-[#2E7D32]">
                          Finalizado · {latest.score}/100
                        </span>
                        {remainingViews > 0 ? (
                          <button
                            type="button"
                            onClick={() => onViewResult(latest.id)}
                            className="secondary-button px-3 py-1.5 text-xs"
                          >
                            <Eye size={14} /> Ver comprobante ({usedViews}/{MAX_RESULT_VIEWS})
                          </button>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-500">
                            Comprobante visto (10/10)
                          </span>
                        )}
                        {!module.locked && (
                          <button
                            type="button"
                            className="primary-button px-3.5 py-1.5 text-xs"
                            disabled={startingId === module.id}
                            onClick={() => handleStartClick(module)}
                          >
                            {startingId === module.id ? 'Cargando...' : 'Volver a contestar'} <ArrowRight size={14} />
                          </button>
                        )}
                      </div>
                    ) : module.locked ? (
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-extrabold text-slate-600">
                        <Lock size={14} /> Esperando autorización del docente
                      </span>
                    ) : (
                      <button
                        className="primary-button px-4 py-2.5 text-sm"
                        disabled={startingId === module.id}
                        onClick={() => handleStartClick(module)}
                      >
                        {startingId === module.id ? 'Verificando...' : 'Iniciar examen'} <ArrowRight size={15} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

function TeacherWorkspace({
  admin,
  tab,
  setTab,
  students,
  setStudents,
  modules,
  setModules,
  grades,
  setGrades,
  staffUsers,
  setStaffUsers,
  refreshingGrades,
  onRefreshGrades,
  onViewExam,
  onNotice,
}: {
  admin: StaffUser;
  tab: TeacherTab;
  setTab: (tab: TeacherTab) => void;
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  modules: Module[];
  setModules: React.Dispatch<React.SetStateAction<Module[]>>;
  grades: Grade[];
  setGrades: React.Dispatch<React.SetStateAction<Grade[]>>;
  staffUsers: StaffUser[];
  setStaffUsers: React.Dispatch<React.SetStateAction<StaffUser[]>>;
  refreshingGrades: boolean;
  onRefreshGrades: () => void;
  onViewExam: (gradeId: string) => void;
  onNotice: (message: string) => void;
}) {
  const p = admin.permissions;
  const allTabs: { id: TeacherTab; label: string; icon: typeof Users; allowed: boolean }[] = [
    { id: 'students', label: 'Alumnos', icon: Users, allowed: p.canManageStudents },
    { id: 'modules', label: 'Módulos', icon: BookOpen, allowed: p.canViewModules },
    { id: 'questions', label: 'Banco de Preguntas', icon: BrainCircuit, allowed: p.canManageQuestions },
    { id: 'grades', label: 'Calificaciones', icon: ClipboardCheck, allowed: p.canViewGrades },
    { id: 'staff', label: 'Personal y Roles', icon: UserCog, allowed: p.canManageStaff },
  ];
  const visibleTabs = allTabs.filter((t) => t.allowed);
  const activeTab = visibleTabs.some((t) => t.id === tab) ? tab : visibleTabs[0]?.id || 'grades';

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-1">
        <p className="eyebrow">Panel de {admin.role} · {admin.name}</p>
        <h1 className="section-title text-3xl sm:text-4xl">Gestión Académica</h1>
      </div>
      <div className="tab-strip">
        {visibleTabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)} className={`tab-button ${activeTab === id ? 'tab-active' : ''}`}>
            <Icon size={17} />
            <span>{label}</span>
          </button>
        ))}
      </div>
      {activeTab === 'students' && p.canManageStudents && <StudentsTab students={students} setStudents={setStudents} onNotice={onNotice} />}
      {activeTab === 'modules' && p.canViewModules && <ModulesTab modules={modules} setModules={setModules} canEdit={p.canEditModules} onNotice={onNotice} />}
      {activeTab === 'questions' && p.canManageQuestions && <QuestionsTab modules={modules} setModules={setModules} onNotice={onNotice} />}
      {activeTab === 'grades' && p.canViewGrades && (
        <GradesTab
          modules={modules}
          grades={grades}
          setGrades={setGrades}
          students={students}
          refreshing={refreshingGrades}
          onRefresh={onRefreshGrades}
          onViewExam={onViewExam}
          onNotice={onNotice}
        />
      )}
      {activeTab === 'staff' && p.canManageStaff && <StaffTab currentAdminId={admin.id} staffUsers={staffUsers} setStaffUsers={setStaffUsers} onNotice={onNotice} />}
    </section>
  );
}

function StudentsTab({ students, setStudents, onNotice }: { students: Student[]; setStudents: React.Dispatch<React.SetStateAction<Student[]>>; onNotice: (message: string) => void }) {
  const emptyForm: StudentForm = { fullName: '', credential: '', shift: SHIFTS[0] };
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState<StudentForm>(emptyForm);
  const [generated, setGenerated] = useState<{ username: string; password: string } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'activo' | 'baja'>('all');
  const [dropTarget, setDropTarget] = useState<Student | null>(null);
  const [dropDate, setDropDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dropNotes, setDropNotes] = useState('');

  const filteredStudents = students.filter((s) => {
    const isDropped = s.status === 'baja';
    if (statusFilter === 'activo') return !isDropped;
    if (statusFilter === 'baja') return isDropped;
    return true;
  });

  function openNew() {
    setEditingId(null);
    setForm(emptyForm);
    setGenerated(null);
    setDrawerOpen(true);
  }

  function closeDrawer() {
    setDrawerOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setGenerated(null);
  }

  function updateField(event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value } as StudentForm));
  }

  function generateAccess() {
    if (!form.fullName.trim() || !form.credential.trim() || !form.shift) {
      onNotice('Completa nombre, credencial y turno antes de generar accesos.');
      return;
    }
    setGenerated({
      username: editingId ? students.find((student) => student.id === editingId)?.username || makeUsername(form.fullName, students) : makeUsername(form.fullName, students),
      password: makePassword(),
    });
  }

  async function saveStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!generated) {
      onNotice('Primero genera los accesos del alumno.');
      return;
    }
    const existing = editingId ? students.find((s) => s.id === editingId) : undefined;
    const targetStudent: Student = {
      id: editingId || uid('student'),
      fullName: form.fullName.trim(),
      credential: form.credential.trim().toUpperCase(),
      shift: form.shift,
      username: generated.username,
      password: generated.password,
      status: existing?.status || 'activo',
      dropDate: existing?.dropDate,
      dropNotes: existing?.dropNotes,
    };

    if (editingId) {
      setStudents((current) => current.map((student) => (student.id === editingId ? targetStudent : student)));
    } else {
      setStudents((current) => [...current, targetStudent]);
    }
    if (supabase) {
      await supabase.from('cic_students').upsert(toDbStudent(targetStudent));
    }
    onNotice(editingId ? 'Datos del alumno actualizados.' : 'Cuenta de alumno creada correctamente.');
    closeDrawer();
  }

  function editStudent(student: Student) {
    setEditingId(student.id);
    setForm({ fullName: student.fullName, credential: student.credential, shift: student.shift });
    setGenerated({ username: student.username, password: student.password });
    setDrawerOpen(true);
  }

  async function regeneratePassword(studentId: string) {
    const newPass = makePassword();
    setStudents((current) => current.map((student) => (student.id === studentId ? { ...student, password: newPass } : student)));
    if (supabase) {
      await supabase.from('cic_students').update({ password: newPass }).eq('id', studentId);
    }
    onNotice('Contraseña regenerada correctamente.');
  }

  async function confirmDropStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dropTarget) return;
    const updated: Student = {
      ...dropTarget,
      status: 'baja',
      dropDate,
      dropNotes: dropNotes.trim(),
    };
    setStudents((current) => current.map((s) => (s.id === updated.id ? updated : s)));
    if (supabase) {
      await supabase
        .from('cic_students')
        .update({ status: 'baja', drop_date: updated.dropDate, drop_notes: updated.dropNotes })
        .eq('id', updated.id);
    }
    setDropTarget(null);
    setDropNotes('');
    onNotice(`Alumno "${updated.fullName}" dado de baja. Su historial se conservó.`);
  }

  async function reactivateStudent(student: Student) {
    const updated: Student = { ...student, status: 'activo', dropDate: undefined, dropNotes: undefined };
    setStudents((current) => current.map((s) => (s.id === student.id ? updated : s)));
    if (supabase) {
      await supabase
        .from('cic_students')
        .update({ status: 'activo', drop_date: null, drop_notes: null })
        .eq('id', student.id);
    }
    onNotice(`Alumno "${student.fullName}" reactivado.`);
  }

  async function deleteStudent(studentId: string) {
    setStudents((current) => current.filter((student) => student.id !== studentId));
    if (supabase) {
      await supabase.from('cic_students').delete().eq('id', studentId);
    }
    onNotice('Alumno eliminado de la lista.');
  }

  return (
    <>
      <div className="panel-card overflow-hidden">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div>
              <p className="eyebrow">Roster oficial</p>
              <h2 className="section-subtitle">Alumnos registrados</h2>
            </div>
            <span className="count-pill">{filteredStudents.length}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="field-input w-auto py-2 text-xs font-bold"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'activo' | 'baja')}
            >
              <option value="all">Todos ({students.length})</option>
              <option value="activo">Activos ({students.filter((s) => s.status !== 'baja').length})</option>
              <option value="baja">Bajas ({students.filter((s) => s.status === 'baja').length})</option>
            </select>
            <button type="button" onClick={openNew} className="primary-button px-4 py-2.5 text-sm">
              <UserPlus size={16} /> Nuevo alumno
            </button>
          </div>
        </div>

        {filteredStudents.length === 0 ? (
          <EmptyState icon={<Users size={25} />} title="Sin alumnos en esta vista" description="Cambia el filtro o presiona «Nuevo alumno» para registrar uno." />
        ) : (
          <div className="responsive-table">
            <table>
              <thead>
                <tr>
                  <th>Alumno</th>
                  <th>Credencial</th>
                  <th>Turno</th>
                  <th>Estado</th>
                  <th>Accesos</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((student) => {
                  const isDropped = student.status === 'baja';
                  return (
                    <tr key={student.id} className={isDropped ? 'bg-slate-50/80 opacity-80' : ''}>
                      <td>
                        <p className="font-bold text-slate-900">{student.fullName}</p>
                        <p className="text-xs text-slate-500">{student.username}</p>
                      </td>
                      <td className="font-mono text-xs font-bold text-[#01579B]">{student.credential}</td>
                      <td>
                        <span className="soft-badge">{student.shift}</span>
                      </td>
                      <td>
                        {isDropped ? (
                          <div className="space-y-0.5">
                            <span className="inline-block rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-extrabold text-red-700">
                              Baja · {student.dropDate || 'Sin fecha'}
                            </span>
                            {student.dropNotes && (
                              <p className="max-w-[200px] text-[11px] text-slate-500" title={student.dropNotes}>
                                {student.dropNotes}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="soft-badge success">Activo</span>
                        )}
                      </td>
                      <td className="font-mono text-xs">{student.password}</td>
                      <td>
                        <div className="flex gap-1.5">
                          <button className="mini-button" title="Editar datos" onClick={() => editStudent(student)}>
                            <Pencil size={14} />
                          </button>
                          <button className="mini-button" title="Regenerar contraseña" onClick={() => regeneratePassword(student.id)}>
                            <RefreshCw size={14} />
                          </button>
                          {isDropped ? (
                            <button
                              type="button"
                              className="mini-button text-[#2E7D32]"
                              title="Reactivar alumno"
                              onClick={() => reactivateStudent(student)}
                            >
                              <Unlock size={14} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="mini-button text-[#E65100]"
                              title="Dar de baja (conserva historial)"
                              onClick={() => {
                                setDropTarget(student);
                                setDropDate(new Date().toISOString().slice(0, 10));
                                setDropNotes(student.dropNotes || '');
                              }}
                            >
                              <Lock size={14} />
                            </button>
                          )}
                          <button className="mini-button danger" title="Eliminar permanentemente" onClick={() => deleteStudent(student.id)}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <SideDrawer
        open={drawerOpen}
        title={editingId ? 'Editar alumno' : 'Crear cuenta de alumno'}
        subtitle="Genera credenciales de acceso institucional."
        icon={<UserPlus size={19} />}
        onClose={closeDrawer}
      >
        <form onSubmit={saveStudent} className="space-y-4">
          <div>
            <label className="field-label" htmlFor="student-name">Nombre Completo</label>
            <input id="student-name" name="fullName" className="field-input" value={form.fullName} onChange={updateField} placeholder="Nombre y apellidos" />
          </div>
          <div>
            <label className="field-label" htmlFor="student-credential">No. de Credencial</label>
            <input id="student-credential" name="credential" className="field-input uppercase" value={form.credential} onChange={updateField} placeholder="CIC-2026-001" />
          </div>
          <div>
            <label className="field-label" htmlFor="student-shift">Turno</label>
            <select id="student-shift" name="shift" className="field-input" value={form.shift} onChange={updateField}>
              {SHIFTS.map((shift) => (
                <option key={shift}>{shift}</option>
              ))}
            </select>
          </div>
          <button type="button" className="secondary-button w-full" onClick={generateAccess}>
            <KeyRound size={16} />
            Generar Accesos
          </button>
          {generated && (
            <div className="rounded-2xl border border-[#0288D1]/20 bg-[#0288D1]/5 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#01579B]">Accesos generados</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[11px] text-slate-500">Usuario</p>
                  <p className="font-mono text-lg font-extrabold uppercase text-slate-900">{generated.username}</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Contraseña</p>
                  <p className="font-mono text-lg font-extrabold text-slate-900">{generated.password}</p>
                </div>
              </div>
            </div>
          )}
          <button type="submit" className="primary-button w-full">
            <Save size={16} />
            {editingId ? 'Guardar cambios' : 'Crear Cuenta de Alumno'}
          </button>
          <button type="button" className="text-button w-full" onClick={closeDrawer}>
            Cancelar
          </button>
        </form>
      </SideDrawer>

      <SideDrawer
        open={Boolean(dropTarget)}
        title="Dar de baja alumno"
        subtitle={dropTarget ? `${dropTarget.fullName} · ${dropTarget.credential}` : ''}
        icon={<Lock size={19} />}
        onClose={() => setDropTarget(null)}
      >
        <form onSubmit={confirmDropStudent} className="space-y-4">
          <div className="rounded-2xl border border-[#FBC02D]/40 bg-[#FFFBEB] p-3.5 text-xs text-[#92400E]">
            El historial de exámenes y calificaciones se conservará intacto. El alumno ya no podrá iniciar sesión hasta que lo reactives.
          </div>
          <div>
            <label className="field-label" htmlFor="drop-date">Fecha de baja</label>
            <input
              id="drop-date"
              type="date"
              required
              className="field-input"
              value={dropDate}
              onChange={(e) => setDropDate(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="drop-notes">Motivo / Observaciones</label>
            <textarea
              id="drop-notes"
              className="field-input min-h-28 resize-y"
              value={dropNotes}
              onChange={(e) => setDropNotes(e.target.value)}
              placeholder="Ej. Baja temporal por motivos laborales, cambio de turno, etc."
            />
          </div>
          <button type="submit" className="primary-button w-full">
            <Save size={16} /> Confirmar baja
          </button>
          <button type="button" className="text-button w-full" onClick={() => setDropTarget(null)}>
            Cancelar
          </button>
        </form>
      </SideDrawer>
    </>
  );
}

function ModulesTab({
  modules,
  setModules,
  canEdit = true,
  onNotice,
}: {
  modules: Module[];
  setModules: React.Dispatch<React.SetStateAction<Module[]>>;
  canEdit?: boolean;
  onNotice: (message: string) => void;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', teacher: '', description: '', locked: false, accessCode: '' });

  function openNew() {
    setEditingId(null);
    setForm({ name: '', teacher: '', description: '', locked: false, accessCode: '' });
    setDrawerOpen(true);
  }

  function closeDrawer() {
    setDrawerOpen(false);
    setEditingId(null);
    setForm({ name: '', teacher: '', description: '', locked: false, accessCode: '' });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canEdit) return;
    if (!form.name.trim() || !form.teacher.trim() || !form.description.trim()) {
      onNotice('Completa todos los campos del módulo.');
      return;
    }
    if (editingId) {
      const updated = modules.map((module) =>
        module.id === editingId
          ? {
            ...module,
            name: form.name.trim(),
            teacher: form.teacher.trim(),
            description: form.description.trim(),
            locked: form.locked,
            allowRetake: !form.locked,
            accessCode: form.accessCode.trim().toUpperCase(),
          }
          : module
      );
      setModules(updated);
      const target = updated.find((m) => m.id === editingId);
      if (supabase && target) {
        await supabase.from('cic_modules').upsert(toDbModule(target));
      }
      onNotice('Módulo actualizado correctamente.');
    } else {
      const newMod: Module = {
        id: uid('module'),
        name: form.name.trim(),
        teacher: form.teacher.trim(),
        description: form.description.trim(),
        locked: form.locked,
        allowRetake: !form.locked,
        accessCode: form.accessCode.trim().toUpperCase(),
        questions: [],
      };
      setModules((current) => [...current, newMod]);
      if (supabase) {
        await supabase.from('cic_modules').upsert(toDbModule(newMod));
      }
      onNotice('Módulo creado correctamente.');
    }
    closeDrawer();
  }

  async function toggleLock(module: Module) {
    if (!canEdit) return;
    const nextLocked = !module.locked;
    const updatedMod: Module = { ...module, locked: nextLocked, allowRetake: !nextLocked };
    setModules((prev) => prev.map((m) => (m.id === module.id ? updatedMod : m)));

    if (supabase) {
      const { error } = await supabase
        .from('cic_modules')
        .update({ locked: nextLocked, allow_retake: !nextLocked })
        .eq('id', module.id);

      if (error) {
        onNotice(`No se pudo guardar en Supabase: ${error.message}`);
        return;
      }
    }

    onNotice(
      nextLocked
        ? `Examen bloqueado: "${module.name}" cerrado para todos los alumnos.`
        : `Examen habilitado: "${module.name}" abierto.`
    );
  }

  function editModule(module: Module) {
    setEditingId(module.id);
    setForm({
      name: module.name,
      teacher: module.teacher,
      description: module.description,
      locked: Boolean(module.locked),
      accessCode: module.accessCode || '',
    });
    setDrawerOpen(true);
  }

  return (
    <>
      <div className="space-y-4">
        <div className="panel-card flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div>
              <p className="eyebrow">Evaluaciones</p>
              <h2 className="section-subtitle">Módulos registrados</h2>
            </div>
            <span className="count-pill">{modules.length}</span>
          </div>
          {canEdit && (
            <button type="button" onClick={openNew} className="primary-button px-4 py-2.5 text-sm">
              <Plus size={16} /> Nuevo módulo
            </button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {modules.map((module) => (
            <div key={module.id} className="panel-card flex flex-col">
              <div className="flex items-start gap-3">
                <div className={`icon-tile ${module.locked ? 'bg-red-100 text-red-700' : 'bg-[#FBC02D]/20 text-[#9A6B00]'}`}>
                  {module.locked ? <Lock size={18} /> : <BookOpen size={18} />}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-extrabold text-slate-900">{module.name}</h2>
                  <p className="mt-1 text-xs font-bold text-[#E65100]">{module.teacher}</p>
                </div>
                {canEdit && (
                  <button type="button" className="mini-button ml-auto" title="Editar módulo" onClick={() => editModule(module)}>
                    <Pencil size={14} />
                  </button>
                )}
              </div>

              <p className="mt-4 flex-1 text-sm leading-relaxed text-slate-500">{module.description}</p>

              {module.accessCode && (
                <p className="mt-3 rounded-xl bg-slate-100 px-3 py-1.5 font-mono text-xs font-bold text-slate-700">
                  Código de acceso: <span className="text-[#01579B]">{module.accessCode}</span>
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs font-bold text-slate-500">
                <span>{module.questions.length} preguntas</span>
                {canEdit ? (
                  <button
                    type="button"
                    onClick={() => toggleLock(module)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${module.locked
                      ? 'bg-red-100 text-red-700 hover:bg-red-200'
                      : 'bg-[#4CAF50]/15 text-[#2E7D32] hover:bg-[#4CAF50]/25'
                      }`}
                  >
                    {module.locked ? (
                      <>
                        <Lock size={14} /> Bloqueado (Clic para habilitar)
                      </>
                    ) : (
                      <>
                        <Unlock size={14} /> Habilitado (Clic para bloquear)
                      </>
                    )}
                  </button>
                ) : (
                  <span className={`soft-badge ${module.locked ? 'warning' : 'success'}`}>
                    {module.locked ? 'Bloqueado' : 'Habilitado'}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <SideDrawer
        open={drawerOpen && canEdit}
        title={editingId ? 'Editar módulo' : 'Nuevo módulo'}
        subtitle="Configura los datos y el acceso de la evaluación."
        icon={editingId ? <Pencil size={19} /> : <Plus size={19} />}
        onClose={closeDrawer}
      >
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="field-label" htmlFor="module-name">Nombre del Módulo</label>
            <input id="module-name" className="field-input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </div>
          <div>
            <label className="field-label" htmlFor="module-teacher">Profesor Asignado</label>
            <input id="module-teacher" className="field-input" value={form.teacher} onChange={(event) => setForm({ ...form, teacher: event.target.value })} />
          </div>
          <div>
            <label className="field-label" htmlFor="module-description">Descripción del Módulo</label>
            <textarea id="module-description" className="field-input min-h-24 resize-y" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold text-slate-900">Candado del examen</p>
                <p className="text-xs text-slate-500">Impide iniciar hasta que lo habilites</p>
              </div>
              <input
                type="checkbox"
                checked={form.locked}
                onChange={(e) => setForm({ ...form, locked: e.target.checked })}
                className="h-5 w-5 accent-[#E65100]"
              />
            </label>
            <div>
              <label className="field-label" htmlFor="module-code">
                Código de inicio <span className="font-normal text-slate-400">(opcional)</span>
              </label>
              <input
                id="module-code"
                className="field-input font-mono uppercase"
                maxLength={8}
                placeholder="Ej. CIC26"
                value={form.accessCode}
                onChange={(e) => setForm({ ...form, accessCode: e.target.value.toUpperCase() })}
              />
            </div>
          </div>

          <button className="primary-button w-full" type="submit">
            {editingId ? <Save size={16} /> : <Plus size={16} />}
            {editingId ? 'Guardar cambios' : 'Crear Módulo'}
          </button>
          <button type="button" className="text-button w-full" onClick={closeDrawer}>
            Cancelar
          </button>
        </form>
      </SideDrawer>
    </>
  );
}

function QuestionsTab({ modules, setModules, onNotice }: { modules: Module[]; setModules: React.Dispatch<React.SetStateAction<Module[]>>; onNotice: (message: string) => void }) {
  const [selectedId, setSelectedId] = useState(modules[0]?.id || '');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<QuestionForm>({ type: 'multiple', prompt: '', image: '', options: '', correctAnswer: '', keywords: '' });
  const selectedModule = modules.find((module) => module.id === selectedId);

  function openNew() {
    setEditingId(null);
    setForm({ type: 'multiple', prompt: '', image: '', options: '', correctAnswer: '', keywords: '' });
    setDrawerOpen(true);
  }

  function closeDrawer() {
    setDrawerOpen(false);
    setEditingId(null);
    setForm({ type: 'multiple', prompt: '', image: '', options: '', correctAnswer: '', keywords: '' });
  }

  function handleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onNotice('La imagen debe pesar menos de 2 MB.');
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm((current) => ({ ...current, image: String(reader.result) }));
    reader.readAsDataURL(file);
  }

  function improveWithAI() {
    if (!form.prompt.trim()) {
      onNotice('Escribe primero el enunciado que quieres mejorar.');
      return;
    }
    setForm((current) => ({
      ...current,
      prompt: current.prompt.trim().replace(/\.$/, '') + '. Selecciona la respuesta más adecuada y aplica el concepto en un caso práctico.',
      options: current.type === 'multiple' && !current.options.trim() ? 'Respuesta correcta\nDistractor relacionado\nDistractor común\nDistractor incorrecto' : current.options,
    }));
    onNotice('El asistente mejoró la redacción y preparó una estructura de respuestas.');
  }

  async function saveQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedModule || !form.prompt.trim()) {
      onNotice('Selecciona un módulo y escribe la pregunta.');
      return;
    }
    const question: Question = {
      id: editingId || uid('question'),
      type: form.type,
      prompt: form.prompt.trim(),
      image: form.image,
      options: form.options.split('\n').map((value) => value.trim()).filter(Boolean),
      correctAnswer: form.correctAnswer.trim(),
      keywords: form.keywords.split(',').map((value) => value.trim()).filter(Boolean),
    };
    const updatedModules = modules.map((module) =>
      module.id === selectedModule.id
        ? { ...module, questions: editingId ? module.questions.map((item) => (item.id === editingId ? question : item)) : [...module.questions, question] }
        : module
    );
    setModules(updatedModules);
    const updatedMod = updatedModules.find((m) => m.id === selectedModule.id);
    if (supabase && updatedMod) {
      await supabase.from('cic_modules').upsert(toDbModule(updatedMod));
    }
    onNotice(editingId ? 'Pregunta actualizada.' : 'Pregunta agregada al banco.');
    closeDrawer();
  }

  function editQuestion(question: Question) {
    setEditingId(question.id);
    setForm({ type: question.type, prompt: question.prompt, image: question.image || '', options: question.options.join('\n'), correctAnswer: question.correctAnswer, keywords: question.keywords.join(', ') });
    setDrawerOpen(true);
  }

  async function deleteQuestion(questionId: string) {
    if (!selectedModule) return;
    const updatedModules = modules.map((module) =>
      module.id === selectedModule.id ? { ...module, questions: module.questions.filter((question) => question.id !== questionId) } : module
    );
    setModules(updatedModules);
    const updatedMod = updatedModules.find((m) => m.id === selectedModule.id);
    if (supabase && updatedMod) {
      await supabase.from('cic_modules').upsert(toDbModule(updatedMod));
    }
    onNotice('Pregunta eliminada del banco.');
  }

  return (
    <>
      <div className="space-y-6">
        <div className="panel-card flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="field-label" htmlFor="question-module">Módulo del examen</label>
            <select
              id="question-module"
              className="field-input"
              value={selectedId}
              onChange={(event) => {
                setSelectedId(event.target.value);
                closeDrawer();
              }}
            >
              <option value="">Selecciona un módulo</option>
              {modules.map((module) => (
                <option key={module.id} value={module.id}>
                  {module.name}
                </option>
              ))}
            </select>
          </div>
          {selectedModule && (
            <button type="button" onClick={openNew} className="primary-button px-5 py-3 text-sm">
              <Plus size={16} /> Nueva pregunta
            </button>
          )}
        </div>

        {selectedModule && (
          <div className="panel-card">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div>
                  <p className="eyebrow">{selectedModule.name}</p>
                  <h2 className="section-subtitle">Preguntas del examen</h2>
                </div>
                <span className="count-pill">{selectedModule.questions.length}</span>
              </div>
            </div>

            {selectedModule.questions.length === 0 ? (
              <EmptyState icon={<CircleHelp size={25} />} title="Banco vacío" description="Presiona «Nueva pregunta» para agregar reactivos a este módulo." />
            ) : (
              <div className="space-y-3">
                {selectedModule.questions.map((question, index) => (
                  <div key={question.id} className="rounded-2xl border border-slate-200 p-4">
                    <div className="flex items-start gap-3">
                      <span className="number-dot">{index + 1}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="soft-badge">{questionTypeLabel(question.type)}</span>
                        </div>
                        <p className="mt-2 font-bold text-slate-900">{question.prompt}</p>
                        {question.image && <img src={question.image} alt="Imagen adjunta" className="mt-3 max-h-28 w-full rounded-xl border border-slate-200 object-contain" />}
                        <p className="mt-1 text-xs text-slate-500">{question.type === 'open' ? `${question.keywords.length} palabras clave` : `${question.options.length} opciones`}</p>
                      </div>
                      <div className="flex gap-1.5">
                        <button className="mini-button" title="Editar pregunta" onClick={() => editQuestion(question)}>
                          <Pencil size={14} />
                        </button>
                        <button className="mini-button danger" title="Eliminar pregunta" onClick={() => deleteQuestion(question.id)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <SideDrawer
        open={drawerOpen && Boolean(selectedModule)}
        title={editingId ? 'Editar pregunta' : 'Nueva pregunta'}
        subtitle={selectedModule?.name || ''}
        icon={<BrainCircuit size={19} />}
        onClose={closeDrawer}
      >
        <div className="mb-4 flex justify-end">
          <button type="button" className="ai-button" onClick={improveWithAI}>
            <BrainCircuit size={15} />
            Mejorar con IA
          </button>
        </div>
        <form onSubmit={saveQuestion} className="space-y-4">
          <div>
            <label className="field-label" htmlFor="question-type">Tipo de pregunta</label>
            <select id="question-type" className="field-input" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as QuestionType })}>
              <option value="multiple">Opción múltiple</option>
              <option value="matching">Relación de columnas</option>
              <option value="ordering">Ordenamiento</option>
              <option value="open">Pregunta abierta</option>
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="question-prompt">Enunciado</label>
            <textarea id="question-prompt" className="field-input min-h-28 resize-y" value={form.prompt} onChange={(event) => setForm({ ...form, prompt: event.target.value })} placeholder="Escribe la pregunta del examen" />
          </div>
          <div>
            <label className="field-label flex items-center gap-2" htmlFor="question-image">
              <ImagePlus size={15} className="text-[#0288D1]" />
              Agregar imagen
            </label>
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-3">
              <input id="question-image" type="file" accept="image/*" onChange={handleImageUpload} className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#0288D1] file:px-3 file:py-2 file:font-bold file:text-white hover:file:bg-[#01579B]" />
              <p className="mt-2 text-xs text-slate-500">JPG, PNG o WEBP · máximo 2 MB</p>
              {form.image && (
                <div className="relative mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <img src={form.image} alt="Vista previa de la pregunta" className="max-h-48 w-full object-contain" />
                  <button type="button" aria-label="Eliminar imagen" className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950/80 text-white hover:bg-red-600" onClick={() => setForm((current) => ({ ...current, image: '' }))}>
                    <X size={15} />
                  </button>
                </div>
              )}
            </div>
          </div>
          {form.type !== 'open' && (
            <div>
              <label className="field-label" htmlFor="question-options">
                Opciones o pasos <span className="font-normal text-slate-400">(una por línea)</span>
              </label>
              <textarea id="question-options" className="field-input min-h-32 resize-y" value={form.options} onChange={(event) => setForm({ ...form, options: event.target.value })} placeholder={'Opción 1\nOpción 2\nOpción 3'} />
            </div>
          )}
          <div>
            <label className="field-label" htmlFor="question-correct">Respuesta correcta</label>
            <input id="question-correct" className="field-input" value={form.correctAnswer} onChange={(event) => setForm({ ...form, correctAnswer: event.target.value })} placeholder={form.type === 'multiple' || form.type === 'matching' ? 'Índice: 0, 1, 2…' : 'Ej. 1,2,3,4'} />
          </div>
          {form.type === 'open' && (
            <div>
              <label className="field-label" htmlFor="question-keywords">
                Palabras clave <span className="font-normal text-slate-400">(separadas por coma)</span>
              </label>
              <input id="question-keywords" className="field-input" value={form.keywords} onChange={(event) => setForm({ ...form, keywords: event.target.value })} placeholder="destornillador, brocha, antivirus" />
            </div>
          )}
          <div className="flex gap-2">
            <button type="submit" className="primary-button flex-1">
              <Save size={16} />
              {editingId ? 'Guardar pregunta' : 'Agregar pregunta'}
            </button>
            <button type="button" className="secondary-button px-4" onClick={closeDrawer}>
              Cancelar
            </button>
          </div>
        </form>
      </SideDrawer>
    </>
  );
}

function GradesTab({
  modules,
  grades,
  setGrades,
  students,
  refreshing,
  onRefresh,
  onViewExam,
  onNotice,
}: {
  modules: Module[];
  grades: Grade[];
  setGrades: React.Dispatch<React.SetStateAction<Grade[]>>;
  students: Student[];
  refreshing: boolean;
  onRefresh: () => void;
  onViewExam: (gradeId: string) => void;
  onNotice: (message: string) => void;
}) {
  const [moduleFilter, setModuleFilter] = useState('all');
  const [shiftFilter, setShiftFilter] = useState('all');
  const [manualOpen, setManualOpen] = useState(false);
  const [mStudentId, setMStudentId] = useState('');
  const [mModuleId, setMModuleId] = useState('');
  const [mTeorico, setMTeorico] = useState('');
  const [mPractico, setMPractico] = useState('');
  const [mFinal, setMFinal] = useState('');

  async function saveManualGrade(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const student = students.find((s) => s.id === mStudentId);
    const selectedModule = modules.find((m) => m.id === mModuleId);
    if (!student || !selectedModule || !mFinal.trim()) {
      onNotice('Selecciona un alumno, un módulo y escribe la calificación final.');
      return;
    }

    const numericFinal = Number(mFinal);
    if (Number.isNaN(numericFinal) || numericFinal < 0 || numericFinal > 100) {
      onNotice('Ingresa una calificación final válida (0–10 o 0–100).');
      return;
    }

    const scoreForStatus = numericFinal <= 10 ? Math.round(numericFinal * 10) : Math.round(numericFinal);

    const grade: Grade = {
      id: uid('grade-manual'),
      studentId: student.id,
      studentName: student.fullName,
      credential: student.credential,
      moduleId: selectedModule.id,
      moduleName: selectedModule.name,
      score: scoreForStatus,
      answers: {
        __manual_entry: 'true',
        __teorico: mTeorico.trim() || '—',
        __practico: mPractico.trim() || '—',
        __final: mFinal.trim(),
        __teacher_reviewed: new Date().toISOString(),
        __student_notified: 'false',
      },
      submittedAt: new Date().toISOString(),
    };

    setGrades((current) => [grade, ...current]);
    if (supabase) {
      await supabase.from('cic_grades').upsert(toDbGrade(grade));
    }

    setManualOpen(false);
    setMStudentId('');
    setMModuleId('');
    setMTeorico('');
    setMPractico('');
    setMFinal('');
    onNotice(`Boleta guardada: ${student.fullName} — ${grade.moduleName} (Final: ${grade.answers.__final}).`);
  }

  const filtered = grades.filter((grade) => {
    const matchesModule = moduleFilter === 'all' || grade.moduleId === moduleFilter;
    const student = students.find((s) => s.id === grade.studentId);
    const matchesShift = shiftFilter === 'all' || student?.shift === shiftFilter;
    return matchesModule && matchesShift;
  });

  return (
    <>
      <div className="panel-card">
        <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <p className="eyebrow">Seguimiento académico</p>
              <h2 className="section-subtitle">Resultados y boletas</h2>
            </div>
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="secondary-button px-4 py-2.5 text-xs"
            >
              <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
              {refreshing ? 'Recargando...' : 'Recargar'}
            </button>
            <button
              type="button"
              onClick={() => setManualOpen(true)}
              className="primary-button px-4 py-2.5 text-xs"
            >
              <Plus size={15} /> Registrar boleta manual
            </button>
          </div>

          <div className="grid w-full gap-3 sm:grid-cols-2 lg:max-w-xl">
            <div>
              <label className="field-label" htmlFor="shift-filter">Filtrar por grupo / turno</label>
              <select id="shift-filter" className="field-input" value={shiftFilter} onChange={(event) => setShiftFilter(event.target.value)}>
                <option value="all">Todos los grupos</option>
                {SHIFTS.map((shift) => (
                  <option key={shift} value={shift}>
                    {shift}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="grade-filter">Filtrar por módulo</label>
              <select id="grade-filter" className="field-input" value={moduleFilter} onChange={(event) => setModuleFilter(event.target.value)}>
                <option value="all">Todos los módulos</option>
                {modules.map((module) => (
                  <option key={module.id} value={module.id}>
                    {module.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={<ClipboardCheck size={25} />} title="Sin calificaciones" description="No hay resultados registrados para los filtros seleccionados." />
        ) : (
          <div className="responsive-table">
            <table>
              <thead>
                <tr>
                  <th>Alumno</th>
                  <th>Grupo / Turno</th>
                  <th>Módulo</th>
                  <th>Calificación</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((grade) => {
                  const student = students.find((s) => s.id === grade.studentId);
                  const isManual = grade.answers.__manual_entry === 'true';
                  return (
                    <tr key={grade.id}>
                      <td>
                        <p className="font-bold text-slate-900">{grade.studentName}</p>
                        <p className="font-mono text-xs text-slate-500">{grade.credential}</p>
                      </td>
                      <td>
                        <span className="soft-badge">{student?.shift || 'Sin grupo'}</span>
                      </td>
                      <td className="max-w-xs text-sm">{grade.moduleName}</td>
                      <td>
                        {isManual ? (
                          <div className="text-xs leading-relaxed">
                            <span className="text-slate-500">T:</span> <b>{grade.answers.__teorico}</b> ·{' '}
                            <span className="text-slate-500">P:</span> <b>{grade.answers.__practico}</b> ·{' '}
                            <span className={`font-extrabold ${grade.score >= 60 ? 'text-[#2E7D32]' : 'text-[#E65100]'}`}>
                              F: {grade.answers.__final}
                            </span>
                          </div>
                        ) : (
                          <span className={`text-lg font-extrabold ${grade.score >= 60 ? 'text-[#2E7D32]' : 'text-[#E65100]'}`}>
                            {grade.score}
                            <span className="text-xs text-slate-400">/100</span>
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap text-xs text-slate-500">{new Date(grade.submittedAt).toLocaleDateString('es-MX')}</td>
                      <td>
                        <span className={`soft-badge ${grade.score >= 60 ? 'success' : 'warning'}`}>{grade.score >= 60 ? 'Aprobado' : 'Reforzar'}</span>
                      </td>
                      <td>
                        {isManual ? (
                          <span className="soft-badge">Boleta manual</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onViewExam(grade.id)}
                            className="secondary-button px-3 py-1.5 text-xs"
                          >
                            <Eye size={14} /> Ver examen
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <SideDrawer
        open={manualOpen}
        title="Registrar boleta manual"
        subtitle="Captura Teórico, Práctico y Final según tu criterio."
        icon={<ClipboardCheck size={19} />}
        onClose={() => setManualOpen(false)}
      >
        <form onSubmit={saveManualGrade} className="space-y-4">
          <div>
            <label className="field-label" htmlFor="manual-student">Alumno</label>
            <select
              id="manual-student"
              className="field-input"
              value={mStudentId}
              onChange={(e) => setMStudentId(e.target.value)}
            >
              <option value="">Selecciona un alumno</option>
              {students
                .filter((s) => s.status !== 'baja')
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.credential})
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="manual-module">Módulo</label>
            <select
              id="manual-module"
              className="field-input"
              value={mModuleId}
              onChange={(e) => setMModuleId(e.target.value)}
            >
              <option value="">Selecciona un módulo</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="field-label" htmlFor="manual-teorico">Teórico</label>
              <input
                id="manual-teorico"
                className="field-input text-center"
                value={mTeorico}
                onChange={(e) => setMTeorico(e.target.value)}
                placeholder="8.5"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="manual-practico">Práctico</label>
              <input
                id="manual-practico"
                className="field-input text-center"
                value={mPractico}
                onChange={(e) => setMPractico(e.target.value)}
                placeholder="9.0"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="manual-final">Final *</label>
              <input
                id="manual-final"
                className="field-input text-center font-extrabold"
                value={mFinal}
                onChange={(e) => setMFinal(e.target.value)}
                placeholder="9.0"
              />
            </div>
          </div>
          <button type="submit" className="primary-button w-full">
            <Save size={16} /> Guardar boleta
          </button>
        </form>
      </SideDrawer>
    </>
  );
}

function ExamView({
  module,
  student,
  answers,
  setAnswers,
  onFinish,
}: {
  module: Module;
  student: Student;
  answers: Record<string, string>;
  setAnswers: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onFinish: () => void;
}) {
  const [attempted, setAttempted] = useState(false);
  const answered = module.questions.filter((question) => answers[question.id]?.trim()).length;
  function updateAnswer(questionId: string, value: string) {
    setAnswers((current) => ({ ...current, [questionId]: value }));
  }
  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-3xl bg-slate-950 p-6 text-white shadow-card sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FBC02D]">Evaluación asignada</p>
        <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{module.name}</h1>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-300">
          <span>{student.fullName}</span>
          <span>{module.questions.length} preguntas</span>
          <span>
            {answered}/{module.questions.length} contestadas
          </span>
        </div>
        <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-[#FBC02D] transition-all" style={{ width: `${module.questions.length ? (answered / module.questions.length) * 100 : 0}%` }} />
        </div>
      </div>
      <div className="space-y-4">
        {module.questions.map((question, index) => (
          <QuestionCard key={question.id} question={question} index={index} value={answers[question.id] || ''} onChange={(value) => updateAnswer(question.id, value)} />
        ))}
      </div>
      {attempted && answered < module.questions.length && (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">Contesta todas las preguntas para finalizar la evaluación.</p>
      )}
      <button
        className="primary-button w-full justify-center py-4 text-base"
        onClick={() => {
          if (answered < module.questions.length) setAttempted(true);
          else onFinish();
        }}
      >
        Finalizar evaluación <Check size={18} />
      </button>
    </section>
  );
}

function QuestionCard({ question, index, value, onChange }: { question: Question; index: number; value: string; onChange: (value: string) => void }) {
  return (
    <article className="panel-card">
      <div className="mb-4 flex items-start gap-3">
        <span className="number-dot">{index + 1}</span>
        <div className="flex-1">
          <span className="soft-badge">{questionTypeLabel(question.type)}</span>
          <h2 className="mt-2 text-base font-extrabold text-slate-900 sm:text-lg">{question.prompt}</h2>
        </div>
      </div>

      {question.image && (
        <img src={question.image} alt="Imagen de apoyo" className="mb-4 max-h-72 w-full rounded-2xl border border-slate-200 object-contain" />
      )}

      {question.type === 'multiple' || question.type === 'matching' ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {question.options.map((option, optionIndex) => (
            <label key={option} className={`choice-card ${value === String(optionIndex) ? 'choice-selected' : ''}`}>
              <input type="radio" name={question.id} checked={value === String(optionIndex)} onChange={() => onChange(String(optionIndex))} />
              <span className="choice-marker">{String.fromCharCode(65 + optionIndex)}</span>
              <span>{option}</span>
            </label>
          ))}
        </div>
      ) : question.type === 'ordering' ? (
        <div className="space-y-4">
          {question.options.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Elementos a ordenar:
              </p>
              <ol className="space-y-2">
                {question.options.map((option, optionIndex) => (
                  <li
                    key={`${question.id}-opt-${optionIndex}`}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 shadow-sm"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0288D1]/10 font-mono text-xs font-extrabold text-[#01579B]">
                      {optionIndex + 1}
                    </span>
                    <span>{option}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <div>
            <label className="field-label" htmlFor={`order-${question.id}`}>
              Escribe los números en el orden correcto, separados por comas:
            </label>
            <input
              id={`order-${question.id}`}
              className="field-input font-mono"
              value={value}
              onChange={(event) => onChange(event.target.value)}
              placeholder="Ej. 1,2,3,4"
            />
          </div>
        </div>
      ) : (
        <textarea
          className="field-input min-h-28 resize-y"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Escribe tu respuesta"
        />
      )}
    </article>
  );
}

function ResultView({
  grade,
  module,
  viewsUsed,
  isTeacher = false,
  onSaveReview,
  onBack,
}: {
  grade: Grade;
  module: Module | undefined;
  viewsUsed: number;
  isTeacher?: boolean;
  onSaveReview?: (gradeId: string, updatedAnswers: Record<string, string>, newScore: number) => Promise<void>;
  onBack: () => void;
}) {
  const answeredQuestions = module?.questions || [];
  const remaining = Math.max(0, MAX_RESULT_VIEWS - viewsUsed);
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>(grade.answers);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraftAnswers(grade.answers);
  }, [grade.id, grade.answers]);

  const currentAnswers = isTeacher ? draftAnswers : grade.answers;
  const computedScore = answeredQuestions.length
    ? Math.round(
      (answeredQuestions.reduce((total, question) => total + scoreQuestion(question, currentAnswers[question.id], currentAnswers), 0) /
        answeredQuestions.length) *
      100
    )
    : grade.score;

  const hasChanges = isTeacher && computedScore !== grade.score;

  function setManualStatus(questionId: string, isCorrect: boolean) {
    setDraftAnswers((prev) => ({
      ...prev,
      [`__override_${questionId}`]: isCorrect ? '1' : '0',
    }));
  }

  async function handleSave() {
    if (!onSaveReview) return;
    setSaving(true);
    await onSaveReview(grade.id, draftAnswers, computedScore);
    setSaving(false);
  }

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      {isTeacher ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#4CAF50]/30 bg-[#4CAF50]/10 px-4 py-3 text-xs font-bold text-[#2E7D32] sm:flex-row sm:items-center sm:justify-between print:hidden">
          <span>
            Modo revisión docente · Puedes marcar preguntas como Correctas o Incorrectas para recalcular la calificación.
          </span>
          {onSaveReview && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="primary-button shrink-0 px-4 py-2 text-xs"
            >
              <Save size={14} />
              {saving ? 'Guardando...' : hasChanges ? `Guardar (${computedScore}/100) y notificar` : 'Guardar revisión y notificar'}
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#0288D1]/20 bg-[#0288D1]/5 px-4 py-3 text-center text-xs font-bold text-[#01579B] print:hidden">
          Visualización {viewsUsed} de {MAX_RESULT_VIEWS} permitidas ({remaining > 0 ? `te queda ${remaining} vista adicional desde tu panel` : 'última visualización disponible — descárgalo en PDF ahora'}).
        </div>
      )}

      <div id="printable-result" className="space-y-6">
        <div className="rounded-3xl bg-slate-950 p-7 text-white shadow-card sm:p-10">
          <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
            <img src="/CIC_LOGO.jpg" alt="Logotipo CIC" className="h-24 w-24 rounded-none object-contain ring-4 ring-white/10" />
            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FBC02D]">Comprobante oficial · Examen finalizado</p>
              <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{grade.moduleName}</h1>
              <p className="mt-2 text-sm text-slate-300">Colegio Iberoamericano en Computación · Campus Zimapán</p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {hasChanges ? 'Calificación recalculada' : 'Calificación final'}
              </p>
              <p className="text-6xl font-extrabold text-[#FBC02D]">
                {computedScore}
                <span className="text-2xl text-white/50">/100</span>
              </p>
            </div>
          </div>
          <div className="mt-7 grid gap-3 border-t border-white/10 pt-5 text-sm text-slate-300 sm:grid-cols-3">
            <span><b className="text-white">Alumno:</b> {grade.studentName}</span>
            <span><b className="text-white">Matrícula:</b> {grade.credential}</span>
            <span><b className="text-white">Fecha:</b> {new Date(grade.submittedAt).toLocaleString('es-MX')}</span>
          </div>
        </div>

        <div className="panel-card">
          <div className="mb-5 flex items-center gap-3">
            <div className="icon-tile bg-[#0288D1]/10 text-[#01579B]">
              <FileText size={19} />
            </div>
            <div>
              <p className="eyebrow">Examen contestado</p>
              <h2 className="section-subtitle">Desglose de respuestas</h2>
            </div>
          </div>

          <div className="space-y-3">
            {answeredQuestions.map((question, index) => {
              const answer = currentAnswers[question.id] || 'Sin respuesta';
              const correct = scoreQuestion(question, currentAnswers[question.id], currentAnswers) === 1;
              const isOverridden = currentAnswers[`__override_${question.id}`] !== undefined;
              const answerLabel =
                question.type === 'multiple' || question.type === 'matching'
                  ? question.options[Number(answer)] || answer
                  : answer;
              const expectedLabel =
                question.type === 'open'
                  ? question.keywords.join(', ')
                  : question.type === 'multiple' || question.type === 'matching'
                    ? question.options[Number(question.correctAnswer)]
                    : question.correctAnswer;

              return (
                <div
                  key={question.id}
                  className={`rounded-2xl border p-4 ${correct ? 'border-[#4CAF50]/40 bg-[#4CAF50]/5' : 'border-[#E65100]/30 bg-[#E65100]/5'
                    }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-white ${correct ? 'bg-[#4CAF50]' : 'bg-[#E65100]'
                        }`}
                    >
                      {correct ? <Check size={14} /> : index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold text-slate-900">
                          {index + 1}. {question.prompt}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${correct ? 'bg-[#4CAF50]/15 text-[#2E7D32]' : 'bg-[#E65100]/15 text-[#E65100]'
                              }`}
                          >
                            {correct ? 'Correcta' : 'Incorrecta'}
                            {isOverridden ? ' (Revisada por docente)' : ''}
                          </span>
                          {isTeacher && (
                            <div className="flex gap-1 print:hidden">
                              <button
                                type="button"
                                onClick={() => setManualStatus(question.id, true)}
                                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${correct
                                  ? 'bg-[#4CAF50] text-white'
                                  : 'border border-[#4CAF50]/40 bg-white text-[#2E7D32] hover:bg-[#4CAF50]/10'
                                  }`}
                              >
                                Marcar correcta
                              </button>
                              <button
                                type="button"
                                onClick={() => setManualStatus(question.id, false)}
                                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${!correct
                                  ? 'bg-[#E65100] text-white'
                                  : 'border border-[#E65100]/40 bg-white text-[#E65100] hover:bg-[#E65100]/10'
                                  }`}
                              >
                                Marcar incorrecta
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-slate-700">
                        <b>Respuesta del alumno:</b> {answerLabel}
                      </p>
                      {!correct && expectedLabel && (
                        <p className="mt-1 text-xs font-semibold text-[#E65100]">
                          <b>Respuesta esperada / palabras clave:</b> {expectedLabel}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 print:hidden">
        {isTeacher && onSaveReview && (
          <button type="button" className="primary-button" disabled={saving} onClick={handleSave}>
            <Save size={17} />
            {saving ? 'Guardando...' : `Guardar revisión (${computedScore}/100) y notificar`}
          </button>
        )}
        <button type="button" className="secondary-button" onClick={() => window.print()}>
          <FileText size={17} />
          Imprimir / Descargar PDF
        </button>
        <button type="button" className="secondary-button" onClick={onBack}>
          {isTeacher ? 'Volver a calificaciones' : 'Volver a mis módulos'}
        </button>
      </div>
    </section>
  );
}

function EmptyState({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#0288D1] shadow-sm">{icon}</div>
      <h3 className="mt-3 font-extrabold text-slate-800">{title}</h3>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  );
}

function SideDrawer({
  open,
  title,
  subtitle,
  icon,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Cerrar panel"
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />
      <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="icon-tile bg-[#0288D1]/10 text-[#01579B]">{icon}</div>
            <div>
              <h2 className="font-extrabold text-slate-900">{title}</h2>
              <p className="text-xs text-slate-500">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Cerrar"
            onClick={onClose}
            className="icon-button text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

function StaffTab({
  currentAdminId,
  staffUsers,
  setStaffUsers,
  onNotice,
}: {
  currentAdminId: string;
  staffUsers: StaffUser[];
  setStaffUsers: React.Dispatch<React.SetStateAction<StaffUser[]>>;
  onNotice: (message: string) => void;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [role, setRole] = useState<StaffRole>('Recepción');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [permissions, setPermissions] = useState<StaffPermissions>(ROLE_PRESETS['Recepción']);

  function handleRoleChange(nextRole: StaffRole) {
    setRole(nextRole);
    setPermissions(ROLE_PRESETS[nextRole]);
  }

  function openNew() {
    setEditingId(null);
    setRole('Recepción');
    setName('');
    setUsername('');
    setPassword('');
    setPermissions(ROLE_PRESETS['Recepción']);
    setDrawerOpen(true);
  }

  function closeDrawer() {
    setDrawerOpen(false);
    setEditingId(null);
    setRole('Recepción');
    setName('');
    setUsername('');
    setPassword('');
    setPermissions(ROLE_PRESETS['Recepción']);
  }

  async function saveUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !username.trim() || !password.trim()) {
      onNotice('Completa nombre, usuario y contraseña.');
      return;
    }
    const cleanUser = username.trim().toLowerCase();
    const duplicate = staffUsers.some((u) => u.username.toLowerCase() === cleanUser && u.id !== editingId);
    if (duplicate) {
      onNotice('Ese nombre de usuario ya existe.');
      return;
    }

    const target: StaffUser = {
      id: editingId || uid('staff'),
      role,
      name: name.trim(),
      username: cleanUser,
      password: password.trim(),
      permissions,
    };

    setStaffUsers((prev) =>
      editingId ? prev.map((u) => (u.id === editingId ? target : u)) : [...prev, target]
    );
    await upsertStaffUser(target);
    onNotice(editingId ? 'Usuario actualizado.' : 'Usuario administrativo creado.');
    closeDrawer();
  }

  function editUser(user: StaffUser) {
    setEditingId(user.id);
    setRole(user.role);
    setName(user.name);
    setUsername(user.username);
    setPassword(user.password);
    setPermissions(user.permissions);
    setDrawerOpen(true);
  }

  async function removeUser(id: string) {
    if (id === currentAdminId) {
      onNotice('No puedes eliminar tu propia cuenta activa.');
      return;
    }
    setStaffUsers((prev) => prev.filter((u) => u.id !== id));
    await deleteStaffUserFromCloud(id);
    onNotice('Usuario eliminado.');
  }

  const permissionLabels: { key: keyof StaffPermissions; label: string }[] = [
    { key: 'canManageStudents', label: 'Crear y editar alumnos' },
    { key: 'canViewModules', label: 'Ver módulos' },
    { key: 'canEditModules', label: 'Crear/editar módulos y candado' },
    { key: 'canManageQuestions', label: 'Gestionar banco de preguntas' },
    { key: 'canViewGrades', label: 'Ver calificaciones' },
    { key: 'canManageStaff', label: 'Administrar personal y roles' },
  ];

  return (
    <>
      <div className="panel-card overflow-hidden">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div>
              <p className="eyebrow">Control de accesos</p>
              <h2 className="section-subtitle">Personal registrado</h2>
            </div>
            <span className="count-pill">{staffUsers.length}</span>
          </div>
          <button type="button" onClick={openNew} className="primary-button px-4 py-2.5 text-sm">
            <UserCog size={16} /> Nuevo usuario
          </button>
        </div>

        <div className="responsive-table">
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Rol</th>
                <th>Usuario / Clave</th>
                <th>Permisos</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {staffUsers.map((u) => (
                <tr key={u.id}>
                  <td className="font-bold text-slate-900">{u.name}</td>
                  <td><span className="soft-badge">{u.role}</span></td>
                  <td className="font-mono text-xs">{u.username} / {u.password}</td>
                  <td className="text-xs text-slate-500">
                    {Object.values(u.permissions).filter(Boolean).length} de 6 activos
                  </td>
                  <td>
                    <div className="flex gap-1.5">
                      <button type="button" className="mini-button" title="Editar" onClick={() => editUser(u)}>
                        <Pencil size={14} />
                      </button>
                      {u.id !== currentAdminId && (
                        <button type="button" className="mini-button danger" title="Eliminar" onClick={() => removeUser(u.id)}>
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <SideDrawer
        open={drawerOpen}
        title={editingId ? 'Editar cuenta' : 'Nuevo usuario de personal'}
        subtitle="Define el rol y los permisos de acceso."
        icon={<UserCog size={19} />}
        onClose={closeDrawer}
      >
        <form onSubmit={saveUser} className="space-y-4">
          <div>
            <label className="field-label" htmlFor="staff-role">Rol</label>
            <select id="staff-role" className="field-input" value={role} onChange={(e) => handleRoleChange(e.target.value as StaffRole)}>
              <option value="Recepción">Recepción (Solo consulta)</option>
              <option value="Docente">Docente auxiliar</option>
              <option value="Maestra">Maestra (Administrador)</option>
              <option value="Director">Director (Administrador)</option>
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="staff-name">Nombre completo</label>
            <input id="staff-name" className="field-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre del personal" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label" htmlFor="staff-user">Usuario</label>
              <input id="staff-user" className="field-input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="recepcion" />
            </div>
            <div>
              <label className="field-label" htmlFor="staff-pass">Contraseña</label>
              <input id="staff-pass" className="field-input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="1234" />
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Permisos habilitados</p>
            {permissionLabels.map(({ key, label }) => (
              <label key={key} className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold text-slate-700">
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={permissions[key]}
                  onChange={(e) => setPermissions((prev) => ({ ...prev, [key]: e.target.checked }))}
                  className="h-4 w-4 accent-[#E65100]"
                />
              </label>
            ))}
          </div>

          <button type="submit" className="primary-button w-full">
            <Save size={16} />
            {editingId ? 'Guardar cambios' : 'Crear usuario'}
          </button>
          <button type="button" className="text-button w-full" onClick={closeDrawer}>
            Cancelar
          </button>
        </form>
      </SideDrawer>
    </>
  );
}

export default App;