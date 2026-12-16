# e-distribuzione Portale

Consommation électrique horaire des compteurs italiens, lue sur le portail client e-distribuzione.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **e-distribuzione Portale** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

L'intégration ne fonctionne qu'en Italie et demande une connexion internet (cloud).

- **Identifiant / mot de passe du portail** : ceux de votre espace client e-distribuzione. Le mot de passe est stocké comme un secret.
- **POD des compteurs** : un ou plusieurs POD (sur votre facture, ex. `IT001E12345678`), séparés par des virgules.
- **Intervalle de rafraîchissement** : fréquence de lecture du portail (15 minutes minimum, une heure par défaut).

Enregistrez, puis cliquez sur **Tester la connexion et actualiser** : le message indique combien de relevés horaires ont été reçus.

## Utilisation

Un appareil compteur est créé par POD (scan, puis ajout). Il porte deux mesures de consommation en kWh : 30 minutes et journalière. Le portail publie les données après coup : les valeurs arrivent avec du retard. Chaque heure terminée est coupée en deux demi-heures (le portail n'est pas plus précis), et un total journalier n'est publié que pour un jour complet, dans le fuseau horaire italien.

## Scènes et tableaux de bord

- Déclencheur **Nouvelle consommation horaire** : une nouvelle heure a été publiée pour un compteur (filtre par compteur ; variables `pod`, `kwh`, `hour`). Il ne se déclenche pas pour l'historique lu au démarrage.
- Déclencheur **Portail en erreur** : la lecture du portail a échoué (une fois par panne ; variable `error`).
- Action **Actualiser la consommation** : lit le portail tout de suite (sortie `hours`).
- Widget **Consommation électrique** : consommation de la veille, état du portail, dernière heure lue et bouton d'actualisation.

## Limites

Le portail n'a pas d'API publique documentée : si e-distribuzione modifie son site, l'intégration peut cesser de fonctionner jusqu'à sa mise à jour.

## Aide

Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-e-distribuzione-portale-consumi/issues).
