import { h } from 'hastscript';
import { editorialMessages, type EditorialLocale } from '../../locales/pt-BR';
import type { FigureProperties } from './schema';
type ImageResolver = (path: string) => string;

export function renderFigure(properties: FigureProperties, resolveImage: ImageResolver = (path) => path, locale: EditorialLocale) {
  const {
    image: imagePath,
    alt,
    caption,
    credit,
    longDescription,
    width,
  } = properties;
  const widthClass = { reading: 'reading', wide: 'wide', full: 'full' }[width];

  return h('figure', { className: ['editorial-figure', `figure-${widthClass}`] }, [
    h('img', { src: resolveImage(imagePath), alt, loading: 'lazy' }),
    h('figcaption', [
      h('span', { className: ['figure-caption'] }, caption),
      ...(credit ? [h('span', { className: ['figure-credit'] }, `${editorialMessages[locale].figure.credit}: ${credit}`)] : []),
      ...(longDescription ? [h('details', { className: ['figure-description'] }, [
        h('summary', editorialMessages[locale].figure.detailedDescription),
        h('p', longDescription),
      ])] : []),
    ]),
  ]);
}
