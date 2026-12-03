import { APP_ANDROID, APP_WINDOWS, ROTA_BAIXAR } from "../data/apps.js";

/* Rodape das paginas publicas (Home e /cursos). Docs/home-publica: "Cursos"
   leva para o catalogo completo e entra "Verificar certificado". Coluna "Legal"
   com Termos de Uso e Politica de Privacidade (docs/termos, 02/12/2026). Coluna "Apps" com o
   download do app Android e do app para Windows (docs/historico/baixar-app). */
export default function RodapePublico({ onNavigate }) {
  return (
    <footer className="rodape-publico" role="contentinfo">
      <div className="rodape-publico__inner">
        <div className="rodape-publico__marca-bloco">
          <p className="rodape-publico__marca">CodeRyse Academy</p>
          <p className="rodape-publico__direitos">Cursos digitais e gestão acadêmica em uma única plataforma.</p>
        </div>

        <nav className="rodape-publico__nav" aria-label="Links do rodapé">
          <p className="rodape-publico__nav-titulo">Plataforma</p>
          <ul className="rodape-publico__nav-lista">
            <li>
              <button className="rodape-publico__nav-link" onClick={() => onNavigate("/cursos")} type="button">
                Cursos
              </button>
            </li>
            <li>
              <button className="rodape-publico__nav-link" onClick={() => onNavigate("/verificar")} type="button">
                Verificar certificado
              </button>
            </li>
            <li>
              <button className="rodape-publico__nav-link" onClick={() => onNavigate("/login")} type="button">
                Entrar
              </button>
            </li>
            <li>
              <button className="rodape-publico__nav-link" onClick={() => onNavigate("/cadastro")} type="button">
                Criar conta
              </button>
            </li>
          </ul>
        </nav>

        <nav className="rodape-publico__nav" aria-label="Apps">
          <p className="rodape-publico__nav-titulo">Apps</p>
          <ul className="rodape-publico__nav-lista">
            <li>
              <a className="rodape-publico__nav-link" href={APP_ANDROID.url} rel="noopener">
                App para Android
              </a>
            </li>
            <li>
              <a className="rodape-publico__nav-link" href={APP_WINDOWS.url} rel="noopener">
                App para Windows
              </a>
            </li>
            <li>
              <button className="rodape-publico__nav-link" onClick={() => onNavigate(ROTA_BAIXAR)} type="button">
                Como instalar
              </button>
            </li>
          </ul>
        </nav>

        <nav className="rodape-publico__nav" aria-label="Documentos legais">
          <p className="rodape-publico__nav-titulo">Legal</p>
          <ul className="rodape-publico__nav-lista">
            <li>
              <button className="rodape-publico__nav-link" onClick={() => onNavigate("/termos")} type="button">
                Termos de Uso
              </button>
            </li>
            <li>
              <button className="rodape-publico__nav-link" onClick={() => onNavigate("/privacidade")} type="button">
                Política de Privacidade
              </button>
            </li>
          </ul>
        </nav>
      </div>

      <div className="rodape-publico__barra-inferior">
        <p className="rodape-publico__copyright">© {new Date().getFullYear()} CodeRyse Academy. Todos os direitos reservados.</p>
      </div>
    </footer>
  );
}
