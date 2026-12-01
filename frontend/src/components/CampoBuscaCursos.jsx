import { TbSearch } from "react-icons/tb";

/* Campo "Pesquisar cursos" do professor (pendencia 6 de 30/11), igual ao da
   tela Cursos do Admin/Coordenador (SecaoCursos.jsx, .campo-busca), a direita
   do titulo de Cursos, Avaliacoes e Progresso. Quem filtra e a
   GradeCursosProfessor, pela prop `busca`. */
export default function CampoBuscaCursos({ id = "busca-cursos-professor", onChange, valor }) {
  return (
    <div className="campo-busca campo-busca--cabecalho">
      <label className="visualmente-oculto" htmlFor={id}>
        Buscar curso
      </label>
      <TbSearch aria-hidden="true" className="campo-busca__icone" size={15} />
      <input
        className="campo__entrada"
        id={id}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Pesquisar cursos"
        type="search"
        value={valor}
      />
    </div>
  );
}

