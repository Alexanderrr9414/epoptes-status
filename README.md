# Indicador de proceso para Cinnamon

Desklet nativo de Cinnamon que muestra el estado de `epoptes-client`. Consulta
`pgrep -x epoptes-client` cada dos segundos. Al pulsar el ojo en rojo o gris, intenta
iniciar el servicio `epoptes-client` con systemd si está instalado; si no,
ejecuta `pkexec epoptes-client`. Al pulsarlo en verde, se pone en rojo y detiene
el proceso: primero con `systemctl stop epoptes-client.service` y, si el proceso
sigue vivo (o no existe el servicio), con `pkexec pkill -x epoptes-client`.
Ambas acciones pueden solicitar autorización administrativa; si se cancela, el
botón vuelve a reflejar el estado real.

- Verde: el proceso está activo.
- Rojo: `pgrep` confirma que no está activo.
- Gris: no se pudo determinar el estado.

El color verde aparece cuando la comprobación detecta el proceso activo, no
simplemente al pulsar el botón.

## Instalar

Desde una terminal, copia la carpeta del proyecto al directorio de desklets:

```sh
mkdir -p ~/.local/share/cinnamon/desklets
cp -r ~/epoptes-status@local ~/.local/share/cinnamon/desklets/
```

Si guardaste el proyecto en otra ubicación, sustituye la ruta de origen.

## Activar y colocar

1. Abre **Configuración del sistema → Desklets**.
2. En la pestaña **Gestionar**, actualiza la lista si el desklet no aparece.
3. Añade **Indicador de proceso** al escritorio.
4. Arrastra el desklet hasta la posición deseada.

Si Cinnamon no lo detecta, cierra y vuelve a abrir la ventana de Desklets o
reinicia la sesión de Cinnamon.

## Desinstalar

Primero quita el desklet del escritorio desde **Configuración del sistema →
Desklets**. Después elimina su carpeta instalada:

```sh
rm -r ~/.local/share/cinnamon/desklets/epoptes-status@local
```
