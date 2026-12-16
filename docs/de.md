# e-distribuzione Portale

Stündlicher Stromverbrauch italienischer Zähler, gelesen aus dem Kundenportal von e-distribuzione.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **e-distribuzione Portale** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Die Integration funktioniert nur in Italien und braucht eine Internetverbindung (Cloud).

- **Benutzername / Passwort des Portals**: Ihre Zugangsdaten für den Kundenbereich von e-distribuzione. Das Passwort wird als Geheimnis gespeichert.
- **POD der Zähler**: ein oder mehrere POD (auf Ihrer Rechnung, z. B. `IT001E12345678`), durch Kommas getrennt.
- **Aktualisierungsintervall**: wie oft das Portal gelesen wird (mindestens 15 Minuten, standardmäßig eine Stunde).

Speichern Sie und klicken Sie dann auf **Verbindung testen und aktualisieren**: Die Meldung nennt die Zahl der empfangenen Stundenwerte.

## Verwendung

Für jeden POD wird ein Zähler-Gerät angelegt (Suchlauf, dann hinzufügen). Es hat zwei Verbrauchswerte in kWh: 30 Minuten und täglich. Das Portal veröffentlicht die Daten nachträglich, die Werte erscheinen daher mit Verzögerung. Jede abgeschlossene Stunde wird in zwei halbe Stunden geteilt (das Portal liefert keine feineren Daten); eine Tagessumme gibt es nur für einen vollständigen Tag in der italienischen Zeitzone.

## Szenen und Dashboards

- Auslöser **Neuer Stundenverbrauch**: für einen Zähler wurde eine neue Stunde veröffentlicht (Filter nach Zähler; Variablen `pod`, `kwh`, `hour`). Er löst nicht für den beim Start gelesenen Verlauf aus.
- Auslöser **Portal nicht erreichbar**: Das Lesen des Portals ist fehlgeschlagen (einmal pro Ausfall; Variable `error`).
- Aktion **Verbrauch aktualisieren**: liest das Portal sofort (Ausgabe `hours`).
- Widget **Stromverbrauch**: Verbrauch von gestern, Portalstatus, zuletzt gelesene Stunde und ein Aktualisierungsknopf.

## Grenzen

Das Portal hat keine dokumentierte öffentliche API: Ändert e-distribuzione seine Seite, kann die Integration bis zu einem Update ausfallen.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-e-distribuzione-portale-consumi/issues).
