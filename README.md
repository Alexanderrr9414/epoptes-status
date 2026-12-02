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

El desklet requiere Cinnamon. Clónalo directamente en la carpeta con el UUID que
Cinnamon espera:

```sh
git clone https://github.com/Alexanderrr9414/epoptes-status.git \
  ~/.local/share/cinnamon/desklets/epoptes-status@local
```

Si ya descargaste el repositorio en otra carpeta, copia su contenido a
`~/.local/share/cinnamon/desklets/epoptes-status@local`. Asegúrate de que
`metadata.json` quede directamente dentro de esa carpeta.

## Activar y colocar

1. Abre **Configuración del sistema → Desklets**.
2. En la pestaña **Gestionar**, actualiza la lista si el desklet no aparece.
3. Añade **Indicador de proceso** al escritorio.
4. Arrastra el desklet hasta la posición deseada.

Si Cinnamon no lo detecta, cierra y vuelve a abrir la ventana de Desklets o
reinicia la sesión de Cinnamon.

Para moverlo, mantén pulsado el botón izquierdo sobre el ojo y arrástralo.
Un clic izquierdo sin arrastrar sigue iniciando o deteniendo `epoptes-client`.

## Solución de problemas

- **El botón queda gris:** el desklet no pudo determinar si `epoptes-client`
  está activo. Comprueba que `pgrep` está instalado y que existe
  `/usr/bin/pgrep` (en Debian y Ubuntu forma parte del paquete `procps`).
  Ejecuta `pgrep -x epoptes-client; echo $?`: el código `0` significa que está
  activo y `1` que está detenido. Cualquier otro resultado indica un error
  que se registra en el log de Cinnamon.
- **Al pulsar no se inicia:** el botón gris también intenta iniciar el cliente.
  Si el sistema pide autorización, acepta el diálogo. Si no aparece o el
  proceso termina, consulta el log de Cinnamon y verifica la configuración del
  servidor Epoptes y la resolución DNS.

## Desinstalar

Primero quita el desklet del escritorio desde **Configuración del sistema →
Desklets**. Después elimina su carpeta instalada:

```sh
rm -r ~/.local/share/cinnamon/desklets/epoptes-status@local
```
