import type { Analyzer } from "../types";
import { tecnico } from "./tecnico";
import { onPage } from "./on-page";
import { conteudo } from "./conteudo";
import { imagens } from "./imagens";
import { links } from "./links";
import { rastreabilidade } from "./rastreabilidade";
import { dadosEstruturados } from "./dados-estruturados";
import { social } from "./social";

/**
 * Registro dos módulos de análise. Cada tópico do curso de SEO vira um analisador
 * (ou amplia um existente). A ordem aqui é a ordem em que aparecem no relatório.
 */
export const analyzers: Analyzer[] = [
  onPage,
  conteudo,
  tecnico,
  rastreabilidade,
  imagens,
  links,
  dadosEstruturados,
  social,
];
