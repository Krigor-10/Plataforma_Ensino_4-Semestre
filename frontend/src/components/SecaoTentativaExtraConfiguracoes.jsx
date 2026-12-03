import { useEffect, useState } from "react";
import { TbCheck, TbRefresh } from "react-icons/tb";
import Botao from "./Botao.jsx";
import { InlineMessage } from "./Primitives.jsx";
import { useToast } from "../hooks/useToast.jsx";
import { ApiError } from "../lib/api.js";
import { atualizarPrecoTentativaExtra, obterPrecoTentativaExtra } from "../lib/tentativaExtraApi.js";

/**
 * Preco da tentativa extra paga (30/11, docs/historico/tentativa-extra/): valor unico
 * para a plataforma toda, que so o Admin define (Meu perfil > Configuracoes,
 * junto com o Assistente). Vale para as proximas compras.
 */
export default function SecaoTentativaExtraConfiguracoes({ onSessionExpired }) {
  const { mostrarToast } = useToast();
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [precoTexto, setPrecoTexto] = useState("");
  const [maximo, setMaximo] = useState(2);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    let efeitoAtivo = true;
    obterPrecoTentativaExtra()
      .then((dados) => {
        if (!efeitoAtivo) return;
        setPrecoTexto(String(dados.preco));
        setMaximo(dados.maximoPorAvaliacao || 2);
      })
      .catch((err) => {
        if (!efeitoAtivo) return;
        if (err instanceof ApiError && err.status === 401) {
          onSessionExpired?.();
          return;
        }
        setErro(err.message || "Não foi possível carregar o preço da tentativa extra agora.");
      })
      .finally(() => {
        if (efeitoAtivo) setCarregando(false);
      });

    return () => {
      efeitoAtivo = false;
    };
  }, [onSessionExpired]);

  async function salvar(evento) {
    evento.preventDefault();
    const preco = Number(String(precoTexto).replace(",", "."));
    if (!preco || preco <= 0) {
      mostrarToast("Informe um preço maior que zero.", "erro");
      return;
    }

    setSalvando(true);
    try {
      const dados = await atualizarPrecoTentativaExtra(preco);
      setPrecoTexto(String(dados.preco));
      mostrarToast("Preço da tentativa extra atualizado.", "sucesso");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.();
        return;
      }
      mostrarToast(err.message || "Não foi possível atualizar o preço agora.", "erro");
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return (
      <div className="perfil-seguranca-item">
        <p className="texto-vazio">Carregando preço da tentativa extra...</p>
      </div>
    );
  }

  if (erro) {
    return (
      <div className="perfil-seguranca-item">
        <InlineMessage tone="error">{erro}</InlineMessage>
      </div>
    );
  }

  return (
    <div className="perfil-seguranca-item perfil-seguranca-item--formulario">
      <div className="perfil-seguranca-item__cabecalho">
        <div className="perfil-seguranca-item__info">
          <TbRefresh aria-hidden="true" size={22} />
          <div>
            <strong>Tentativa extra paga</strong>
            <p>
              Quem fica abaixo de 7,0 numa prova ou exercício e usa todas as tentativas pode comprar até {maximo} tentativas a mais.
              O preço vale para todos os cursos e para as próximas compras.
            </p>
          </div>
        </div>
      </div>

      <form className="assistente-config__teto" onSubmit={salvar}>
        <label htmlFor="tentativa-extra-preco">Preço por tentativa (R$)</label>
        <div className="assistente-config__teto-campo">
          <input
            disabled={salvando}
            id="tentativa-extra-preco"
            max="999.99"
            min="0.01"
            onChange={(evento) => setPrecoTexto(evento.target.value)}
            step="0.01"
            type="number"
            value={precoTexto}
          />
          <Botao disabled={salvando} tamanho="pequeno" type="submit" variante="secundario">
            <TbCheck aria-hidden="true" size={15} /> {salvando ? "Salvando..." : "Salvar preço"}
          </Botao>
        </div>
      </form>
    </div>
  );
}
