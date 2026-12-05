import { defaultLocale } from '../data/routes';
import { messages as ptBR, translateApiError as translatePtBrApiError } from './pt-BR';

const catalogs = { 'pt-BR': ptBR };
const errorTranslators = { 'pt-BR': translatePtBrApiError };

export const messages = catalogs[defaultLocale];
export const translateApiError = errorTranslators[defaultLocale];
