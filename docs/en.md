# e-distribuzione Portale

Hourly electricity consumption of Italian meters, read from the e-distribuzione customer portal.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **e-distribuzione Portale** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

The integration works in Italy only and needs an internet connection (cloud).

- **Portal username / password**: your e-distribuzione customer area login. The password is stored as a secret.
- **POD of the meters**: one or several POD (on your bill, e.g. `IT001E12345678`), separated by commas.
- **Refresh interval**: how often the portal is read (15 minutes minimum, one hour by default).

Save, then press **Test the connection and refresh**: the message tells how many hourly readings were received.

## Usage

One meter device is created per POD (scan, then add). It has two consumption features in kWh: 30 minutes and daily. The portal publishes data after the fact, so values appear with a delay. Each completed hour is split into two half-hours (the portal gives no finer detail), and a daily total is only published for a complete day, in the Italian time zone.

## Scenes and dashboards

- Trigger **New hourly consumption**: a new hour was published for a meter (filter by meter; variables `pod`, `kwh`, `hour`). It does not fire for the history read at startup.
- Trigger **Portal unreachable**: reading the portal failed (once per outage; variable `error`).
- Action **Refresh the consumption**: reads the portal now (output `hours`).
- Widget **Electricity consumption**: yesterday's consumption, portal status, last hour read and a refresh button.

## Limits

The portal has no documented public API: if e-distribuzione changes its site, the integration can stop working until it is updated.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-e-distribuzione-portale-consumi/issues).
