const St = imports.gi.St;
const GLib = imports.gi.GLib;
const Gio = imports.gi.Gio;

const Desklet = imports.ui.desklet;
const Mainloop = imports.mainloop;

class EpoptesStatusDesklet extends Desklet.Desklet {
    constructor(metadata, desklet_id) {
        super(metadata, desklet_id);

        this._refreshTimeoutId = 0;
        this._state = "unknown";
        this._startInProgress = false;
        this._stopInProgress = false;
        this._button = new St.Button({
            style_class: "epoptes-status-button unknown",
            reactive: false,
            can_focus: false,
            track_hover: false
        });
        this._button.set_child(new St.Label({
            text: "👁️",
            style_class: "epoptes-status-icon"
        }));
        this.setContent(this._button);
    }

    on_desklet_clicked(event) {
        if (event.get_button() === 1)
            this._onClicked();
    }

    on_desklet_added_to_desktop() {
        if (this._refreshTimeoutId !== 0)
            return;

        this._updateStatus();
        this._refreshTimeoutId = Mainloop.timeout_add(2000, () => {
            this._updateStatus();
            return true;
        });
    }

    on_desklet_removed() {
        if (this._refreshTimeoutId !== 0) {
            Mainloop.source_remove(this._refreshTimeoutId);
            this._refreshTimeoutId = 0;
        }
    }

    _checkState() {
        let state = "unknown";

        try {
            let process = Gio.Subprocess.new(
                ["/usr/bin/pgrep", "-x", "epoptes-client"],
                Gio.SubprocessFlags.STDOUT_SILENCE | Gio.SubprocessFlags.STDERR_SILENCE
            );
            process.wait(null);

            if (!process.get_if_exited()) {
                global.logError("Indicador de proceso: pgrep no terminó normalmente.");
            } else {
                let exitStatus = process.get_exit_status();
                if (exitStatus === 0) {
                    state = "active";
                } else if (exitStatus === 1) {
                    state = "stopped";
                } else {
                    global.logError(
                        "Indicador de proceso: pgrep terminó con el código " +
                        exitStatus + "."
                    );
                }
            }
        } catch (error) {
            global.logError("Indicador de proceso: " + error.message);
        }

        return state;
    }

    _setState(state) {
        this._button.remove_style_class_name("active");
        this._button.remove_style_class_name("stopped");
        this._button.remove_style_class_name("unknown");
        this._button.add_style_class_name(state);
        this._state = state;
    }

    _updateStatus() {
        // Mientras se detiene el proceso se mantiene el rojo, aunque
        // pgrep todavía lo vea durante unos instantes.
        if (this._stopInProgress)
            return;

        let state = this._checkState();
        this._setState(state);

        if (state === "active")
            this._startInProgress = false;
    }

    _onClicked() {
        if (this._startInProgress || this._stopInProgress)
            return;

        if (this._state === "active")
            this._stopProcess();
        else
            this._startProcess();
    }

    _stopProcess() {
        this._stopInProgress = true;
        this._setState("stopped");

        if (!GLib.file_test("/usr/bin/systemctl", GLib.FileTest.IS_EXECUTABLE)) {
            this._killProcess();
            return;
        }

        this._runCommand(
            ["/usr/bin/systemctl", "show", "--property=LoadState", "--value",
                "epoptes-client.service"],
            (exitStatus, stdout, stderr) => {
                let unitState = stdout.trim();
                if (exitStatus === 0 && unitState === "loaded") {
                    this._stopSystemdService();
                } else {
                    this._killProcess();
                }
            }
        );
    }

    _stopSystemdService() {
        this._runCommand(
            ["/usr/bin/systemctl", "stop", "epoptes-client.service"],
            (exitStatus, stdout, stderr) => {
                if (exitStatus !== 0) {
                    let details = stderr.trim() || stdout.trim() || "error desconocido";
                    global.logError(
                        "Indicador de proceso: no se pudo detener el servicio: " + details
                    );
                }

                // Si el proceso se lanzó fuera del servicio, sigue vivo: se mata directamente.
                if (this._checkState() === "active")
                    this._killProcess();
                else
                    this._finishStop();
            }
        );
    }

    _killProcess() {
        this._runCommand(
            ["/usr/bin/pkexec", "/usr/bin/pkill", "-x", "epoptes-client"],
            (exitStatus, stdout, stderr) => {
                // pkill devuelve 1 si no había ningún proceso: no es un error.
                if (exitStatus !== 0 && exitStatus !== 1) {
                    let details = stderr.trim() || stdout.trim() || "error desconocido";
                    global.logError(
                        "Indicador de proceso: no se pudo detener epoptes-client: " + details
                    );
                }
                this._finishStop();
            }
        );
    }

    _finishStop() {
        this._stopInProgress = false;
        // Refleja el estado real (si se canceló la autorización volverá a verde).
        this._updateStatus();
    }

    _startProcess() {
        if (this._state === "active" || this._startInProgress)
            return;

        this._startInProgress = true;
        if (!GLib.file_test("/usr/bin/systemctl", GLib.FileTest.IS_EXECUTABLE)) {
            this._startDirectProcess();
            return;
        }

        this._runCommand(
            ["/usr/bin/systemctl", "show", "--property=LoadState", "--value",
                "epoptes-client.service"],
            (exitStatus, stdout, stderr) => {
                let unitState = stdout.trim();
                if (exitStatus !== 0) {
                    global.logError("Indicador de proceso: no se pudo comprobar el servicio: " +
                        (stderr.trim() || "error desconocido"));
                    this._startInProgress = false;
                } else if (unitState === "loaded") {
                    this._startSystemdService();
                } else if (unitState === "not-found") {
                    this._startDirectProcess();
                } else {
                    global.logError("Indicador de proceso: no se iniciará el proceso; " +
                        "el estado del servicio systemd es " + (unitState || "desconocido") + ".");
                    this._startInProgress = false;
                }
            }
        );
    }

    _startSystemdService() {
        this._runCommand(
            ["/usr/bin/systemctl", "start", "epoptes-client.service"],
            (exitStatus, stdout, stderr) => {
                if (exitStatus !== 0) {
                    let details = stderr.trim() || stdout.trim() || "error desconocido";
                    global.logError(
                        "Indicador de proceso: no se pudo iniciar el servicio: " + details
                    );
                    this._startInProgress = false;
                }
            }
        );
    }

    _startDirectProcess() {
        let process;

        try {
            process = Gio.Subprocess.new(
                ["/usr/bin/pkexec", "/usr/bin/epoptes-client"],
                Gio.SubprocessFlags.STDOUT_SILENCE | Gio.SubprocessFlags.STDERR_SILENCE
            );
        } catch (error) {
            global.logError("Indicador de proceso: no se pudo iniciar pkexec: " + error.message);
            this._startInProgress = false;
            return;
        }

        process.wait_check_async(null, (subprocess, result) => {
            try {
                subprocess.wait_check_finish(result);
            } catch (error) {
                global.logError("Indicador de proceso: no se pudo iniciar epoptes-client: " +
                    error.message);
            }
            this._startInProgress = false;
        });
    }

    _runCommand(argv, callback) {
        let process;

        try {
            process = Gio.Subprocess.new(
                argv,
                Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE
            );
        } catch (error) {
            global.logError("Indicador de proceso: no se pudo ejecutar " + argv[0] +
                ": " + error.message);
            callback(-1, "", error.message);
            return;
        }

        process.communicate_utf8_async(null, null, (subprocess, result) => {
            let exitStatus = -1;
            let stdout = "";
            let stderr = "";

            try {
                let [communicated, output, errors] = subprocess.communicate_utf8_finish(result);
                stdout = output || "";
                stderr = errors || "";
                if (communicated)
                    exitStatus = subprocess.get_exit_status();
            } catch (error) {
                stderr = error.message;
                global.logError("Indicador de proceso: error ejecutando " + argv[0] +
                    ": " + error.message);
            }

            callback(exitStatus, stdout, stderr);
        });
    }
}

function main(metadata, desklet_id) {
    return new EpoptesStatusDesklet(metadata, desklet_id);
}
