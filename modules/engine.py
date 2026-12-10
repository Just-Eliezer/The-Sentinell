
import time
from datetime import datetime

from modules.monitor import get_all_alerts
from config import load_config


def start_monitoring():
    """Lance la surveillance continue de SENTINELLE."""

    config = load_config()
    interval = config["monitoring"]["refresh_interval"]

    print("===================================")
    print("       SENTINELLE DEMARREE")
    print("===================================")
    print(f"Intervalle de surveillance : {interval} secondes")
    print("Appuie sur CTRL+C pour arrêter.\n")

    try:
        while True:
            alerts = get_all_alerts()

            timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

            print(f"\n[{timestamp}] Vérification effectuée")

            if alerts:
                print("!!! ANOMALIES DETECTEES !!!")

                for alert in alerts:
                    print(f"- {alert['message']}")

            else:
                print("Aucune anomalie détectée.")

            time.sleep(interval)

    except KeyboardInterrupt:
        print("\nArrêt de SENTINELLE.")
