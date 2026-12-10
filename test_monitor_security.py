from modules.monitor import get_all_alerts

print("===== TEST GLOBAL AVEC SECURITY =====")

alerts = get_all_alerts()

for alert in alerts:
    print(f"[{alert['type']}] {alert['message']}")

print(f"\nNombre total d'alertes : {len(alerts)}")

print("\n===== FIN DU TEST =====")
