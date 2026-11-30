export { isCursoVisivelNoCatalogoPublico } from "../../../shared/catalogoVisibilidade.js";

export const MANAGER_ROLES = new Set(["Admin", "Coordenador"]);

export const APP_SECTIONS = [
  { key: "dashboard", label: "Dashboard", roles: ["Admin", "Coordenador", "Professor", "Aluno"] },
  { key: "alunos", label: "Alunos", roles: ["Admin"] },
  { key: "professores", label: "Professores", roles: ["Admin"] },
  { key: "coordenadores", label: "Coordenadores", roles: ["Admin"] },
  { key: "cursos", label: "Cursos", roles: ["Admin", "Coordenador"] },
  { key: "chamados", label: "Chamados", roles: ["Admin", "Coordenador"] },
  // Professor/Aluno veem "Cursos" (decisao G1 da auditoria de 26/11): so o
  // texto muda - a chave/rota continua "conteudos" (/app/conteudos), porque
  // "cursos" (/app/cursos) ja e a secao do Admin/Coordenador.
  { key: "conteudos", label: "Cursos", roles: ["Professor", "Aluno"] },
  { key: "avaliacoes", label: "Avaliações", roles: ["Professor", "Aluno"] },
  { key: "matriculas", label: "Inscrições", roles: ["Admin", "Aluno"] },
  { key: "turmas", label: "Turmas", roles: ["Professor"] },
  { key: "meus-cursos", label: "Progresso", roles: ["Aluno"] },
  { key: "cursos-matriculados", label: "Meus cursos", roles: ["Aluno"], showInSidebar: false },
  { key: "certificados", label: "Certificados", roles: ["Aluno"], showInSidebar: false }
];

export const PUBLIC_PILLARS = [
  {
    title: "Cursos orientados a projeto",
    text: "Trilhas práticas com conteúdos e progresso por turma."
  },
  {
    title: "Inscrição acompanhada",
    text: "Solicitação online com status visível no painel."
  },
  {
    title: "Sala digital por perfil",
    text: "Aluno, professor e coordenação com acessos próprios."
  }
];

export const PUBLIC_NAV_LINKS = [
  { href: "#cursos", label: "Cursos" }
];

export const CURATED_COURSES = [
  {
    id: "programacao",
    titulo: "Programação Aplicada",
    descricao: "Projetos guiados, fundamentos sólidos e prática com problemas reais.",
    preco: 189.9
  },
  {
    id: "dados",
    titulo: "Banco de Dados",
    descricao: "Modelagem, SQL e estruturação de consultas para produtos de verdade.",
    preco: 169.9
  },
  {
    id: "analytics",
    titulo: "Análise de Dados",
    descricao: "Indicadores, leitura de cenários e decisão apoiada por evidências.",
    preco: 209.9
  }
];

export const SIGNUP_INITIAL_STATE = {
  nome: "",
  email: "",
  cpf: "",
  telefone: "",
  cep: "",
  rua: "",
  numero: "",
  bairro: "",
  cidade: "",
  estado: "",
  cursoId: "",
  senha: "",
  confirmarSenha: ""
};

export const EMPTY_SNAPSHOT = {
  cursos: [],
  modulos: [],
  conteudos: [],
  avaliacoes: [],
  alunos: [],
  coordenadores: [],
  professores: [],
  turmas: [],
  matriculas: [],
  pagamentos: [],
  progressos: {
    conteudos: [],
    modulos: [],
    cursos: []
  }
};

export function getSectionMeta(section, role) {
  const bySection = {
    dashboard: {
      title: `Panorama de ${role}`,
      description: "Resumo central do workspace React com dados reais do backend."
    },
    "meus-cursos": {
      title: "Progresso",
      description: "Acompanhe o andamento dos seus cursos ativos, módulo a módulo."
    },
    "cursos-matriculados": {
      title: "Meus cursos",
      description: "Cursos em que você está efetivamente inscrito."
    },
    alunos: {
      title: "Gestao de alunos",
      description: "Consulta rápida da base acadêmica para operação e apoio."
    },
    professores: {
      title: "Corpo docente",
      description: "Visão dos professores disponíveis para o ecossistema de cursos e turmas."
    },
    coordenadores: {
      title: "Coordenadores",
      description: "Consulta dos coordenadores responsaveis pela supervisão acadêmica dos cursos."
    },
    cursos: {
      title: role === "Coordenador" || role === "Admin" ? "Cursos" : "Catálogo acadêmico",
      description:
        role === "Coordenador"
          ? "Cursos ativos sob sua coordenação - escolha um para ver módulos, avaliações e professores."
          : role === "Admin"
            ? "Escolha um curso para ver módulos, avaliações, professores e coordenador."
            : "A mesma base de cursos alimenta a home, o cadastro e o painel."
    },
    conteudos: {
      title: "Cursos",
      description:
        role === "Professor"
          ? "Escolha um curso para estruturar e gerenciar conteúdos por módulo."
          : "Conteúdos, quizzes e progresso organizados por curso."
    },
    avaliacoes: {
      title: "Avaliações",
      description:
        role === "Aluno"
          ? "Avaliações publicadas pelos professores para os seus cursos aprovados."
          : "Escolha um curso para preparar provas, quizzes e exercícios."
    },
    matriculas: {
      // PROMPT-agente-tela-inscricoes.md: "Matriculas" vira "Inscricoes" so
      // pra quem o Admin ve - aluno continua igual.
      title: role === "Aluno" ? "Catálogo de cursos" : "Inscrições",
      description:
        role === "Aluno"
          ? "Cursos disponíveis para inscrição, ainda não cursados por você."
          : "O aluno entra no curso sozinho, de graca ou comprando. Acompanhe quem entrou, quem terminou e o que foi vendido."
    },
    turmas: {
      title: "Progresso",
      description: "Acompanhe o desempenho dos seus cursos e avaliações."
    },
    chamados: {
      title: "Chamados de suporte",
      description:
        role === "Coordenador"
          ? "Chamados do Assistente CodeRyse encaminhados para os cursos que você coordena."
          : "Todos os chamados abertos pelos alunos pelo Assistente CodeRyse."
    },
    certificados: {
      title: "Meus certificados",
      description: "Diplomas digitais e conquistas desbloqueadas pelo seu progresso nos cursos."
    }
  };

  return bySection[section] || bySection.dashboard;
}
