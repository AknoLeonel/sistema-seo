import type { Analyzer } from "../types";
import { conteudo } from "./conteudo";
import { conversao } from "./conversao";
import { dadosEstruturados } from "./dados-estruturados";
import { hospedagem } from "./hospedagem";
import { ia } from "./ia";
import { idioma } from "./idioma";
import { imagens } from "./imagens";
import { links } from "./links";
import { local } from "./local";
import { navegacao } from "./navegacao";
import { onPage } from "./on-page";
import { performance } from "./performance";
import { presenca } from "./presenca";
import { qualidadeConteudo } from "./qualidade-conteudo";
import { rastreabilidade } from "./rastreabilidade";
import { redirecionamentos } from "./redirecionamentos";
import { setup } from "./setup";
import { social } from "./social";
import { tecnico } from "./tecnico";
import { urls } from "./urls";

/**
 * Registro dos módulos de análise. Cada aula/tópico do curso vira um analisador
 * (ou amplia um existente). A ordem aqui é a ordem em que aparecem no relatório.
 * Mapa completo aula → analisador: docs/curso/README.md
 */
export const analyzers: Analyzer[] = [
  // Setup
  setup,
  rastreabilidade,
  // Onpage
  onPage,
  conteudo,
  urls,
  navegacao,
  redirecionamentos,
  links,
  imagens,
  idioma,
  dadosEstruturados,
  social,
  tecnico,
  performance,
  hospedagem,
  // Conteúdo
  qualidadeConteudo,
  // Offpage / SERP Domination
  presenca,
  // SEO para IA
  ia,
  // SEO local
  local,
  // Gestão de tráfego
  conversao,
];
