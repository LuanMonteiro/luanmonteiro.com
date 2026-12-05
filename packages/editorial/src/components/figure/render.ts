import { h } from 'hastscript';
import type { FigureProperties } from './schema';
type ImageResolver = (path: string) => string;

export function renderFigure(properties: FigureProperties, resolveImage: ImageResolver = (path) => path) {
  const {
    imagem: imagePath,
    alt,
    legenda: caption,
    credito: credit,
    descricao_longa: longDescription,
    largura: width,
  } = properties;
  const widthClass = { texto: 'text', larga: 'wide', total: 'full' }[width];

  return h('figure', { className: ['editorial-figure', `figure-${widthClass}`] }, [
    h('img', { src: resolveImage(imagePath), alt, loading: 'lazy' }),
    h('figcaption', [
      h('span', { className: ['figure-caption'] }, caption),
      ...(credit ? [h('span', { className: ['figure-credit'] }, `Crédito: ${credit}`)] : []),
      ...(longDescription ? [h('details', { className: ['figure-description'] }, [
        h('summary', 'Descrição detalhada'),
        h('p', longDescription),
      ])] : []),
    ]),
  ]);
}
