import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import ptBR from './locales/pt.json';
import enUS from './locales/en.json';
import esES from './locales/es.json';

i18n
    .use(initReactI18next)
    .init({
        resources: {
            pt: { translation: ptBR },
            en: { translation: enUS },
            es: { translation: esES }
        },
        lng: 'pt', // Initial language
        fallbackLng: 'pt',
        interpolation: {
            escapeValue: false // React already safes from xss
        }
    });

export default i18n;
