// Texts shown by the code (action messages, widget rows) in the four languages
// of the integration. The SDK and the core pick the viewer's language and fall
// back to English.

export const LANGUAGES = ['en', 'fr', 'de', 'es'];

const TEXTS = {
  connection_ok: {
    en: 'Connection OK: {hours} hourly readings received for {pods} meter(s).',
    fr: 'Connexion OK : {hours} relevés horaires reçus pour {pods} compteur(s).',
    de: 'Verbindung OK: {hours} Stundenwerte für {pods} Zähler empfangen.',
    es: 'Conexión correcta: {hours} lecturas horarias recibidas de {pods} contador(es).',
  },
  not_configured: {
    en: 'Fill in the portal username, password and at least one POD first.',
    fr: "Renseignez d'abord l'identifiant, le mot de passe du portail et au moins un POD.",
    de: 'Tragen Sie zuerst Benutzername, Passwort des Portals und mindestens einen POD ein.',
    es: 'Indique primero el usuario, la contraseña del portal y al menos un POD.',
  },
  refreshed: {
    en: 'Consumption refreshed ({hours} hourly readings).',
    fr: 'Consommation actualisée ({hours} relevés horaires).',
    de: 'Verbrauch aktualisiert ({hours} Stundenwerte).',
    es: 'Consumo actualizado ({hours} lecturas horarias).',
  },
  portal_error: {
    en: 'The portal answered with an error: {error}',
    fr: 'Le portail a répondu par une erreur : {error}',
    de: 'Das Portal hat mit einem Fehler geantwortet: {error}',
    es: 'El portal respondió con un error: {error}',
  },
  init_failed: {
    en: 'Initialization failed, check the integration logs.',
    fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
    de: 'Initialisierung fehlgeschlagen, prüfen Sie die Logs der Integration.',
    es: 'La inicialización falló, consulte los registros de la integración.',
  },
  portal_ok: {
    en: 'Reachable',
    fr: 'Joignable',
    de: 'Erreichbar',
    es: 'Accesible',
  },
  portal_ko: {
    en: 'In error',
    fr: 'En erreur',
    de: 'Fehler',
    es: 'Con error',
  },
  portal_waiting: {
    en: 'Waiting',
    fr: 'En attente',
    de: 'Wartet',
    es: 'En espera',
  },
  label_portal: {
    en: 'Portal',
    fr: 'Portail',
    de: 'Portal',
    es: 'Portal',
  },
  label_last_hour: {
    en: 'Last hour read',
    fr: 'Dernière heure lue',
    de: 'Zuletzt gelesene Stunde',
    es: 'Última hora leída',
  },
  label_daily: {
    en: 'Yesterday',
    fr: 'Hier',
    de: 'Gestern',
    es: 'Ayer',
  },
  label_refresh: {
    en: 'Refresh now',
    fr: 'Actualiser maintenant',
    de: 'Jetzt aktualisieren',
    es: 'Actualizar ahora',
  },
  no_meter: {
    en: 'No meter yet: add your POD in the integration settings.',
    fr: "Aucun compteur : ajoutez votre POD dans la configuration de l'intégration.",
    de: 'Noch kein Zähler: POD in den Einstellungen der Integration eintragen.',
    es: 'Sin contador: añada su POD en la configuración de la integración.',
  },
};

/**
 * Multi-language object for a text key, with `{name}` placeholders replaced.
 * @param {string} key key of TEXTS
 * @param {Record<string, string|number>} values placeholder values
 */
export function t(key, values = {}) {
  const entry = TEXTS[key];
  return Object.fromEntries(
    LANGUAGES.map((lang) => [
      lang,
      entry[lang].replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? '')),
    ]),
  );
}
