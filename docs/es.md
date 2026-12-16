# e-distribuzione Portale

Consumo eléctrico horario de contadores italianos, leído en el portal de clientes de e-distribuzione.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **e-distribuzione Portale** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

La integración solo funciona en Italia y necesita conexión a internet (nube).

- **Usuario / contraseña del portal**: los de su área cliente de e-distribuzione. La contraseña se guarda como secreto.
- **POD de los contadores**: uno o varios POD (en su factura, p. ej. `IT001E12345678`), separados por comas.
- **Intervalo de actualización**: cada cuánto se lee el portal (mínimo 15 minutos, una hora por defecto).

Guarde y pulse **Probar la conexión y actualizar**: el mensaje indica cuántas lecturas horarias se recibieron.

## Uso

Se crea un contador por POD (escaneo y luego añadir). Tiene dos medidas de consumo en kWh: 30 minutos y diario. El portal publica los datos a posteriori, así que los valores llegan con retraso. Cada hora completada se divide en dos medias horas (el portal no da más detalle) y el total diario solo se publica para un día completo, en la zona horaria italiana.

## Escenas y paneles

- Disparador **Nuevo consumo horario**: se publicó una nueva hora de un contador (filtro por contador; variables `pod`, `kwh`, `hour`). No se dispara con el historial leído al arrancar.
- Disparador **Portal con error**: falló la lectura del portal (una vez por avería; variable `error`).
- Acción **Actualizar el consumo**: lee el portal ahora (salida `hours`).
- Widget **Consumo eléctrico**: consumo de ayer, estado del portal, última hora leída y botón de actualización.

## Límites

El portal no tiene una API pública documentada: si e-distribuzione cambia su sitio, la integración puede dejar de funcionar hasta que se actualice.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-e-distribuzione-portale-consumi/issues).
