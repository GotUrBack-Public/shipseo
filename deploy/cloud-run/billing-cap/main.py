"""Turn billing off for the ShipSEO checker's project as soon as it costs anything.

A Cloud Billing budget publishes the month's cost to a Pub/Sub topic several times a day. This function reads each
message and, once the cost after credits (the free tier included) reaches COST_CAP, unlinks the project from its billing
account. Everything in the project stops; nothing more can be charged. Re-link billing by hand to bring it back.

Settings (environment variables):
  PROJECT_ID  the project to switch off (set by the setup script)
  COST_CAP    cost in the billing account's currency that trips the switch. Default 0.01
  DRY_RUN     "1" logs what would happen without switching anything off
"""

import base64
import json
import os

import functions_framework
from google.cloud import billing_v1

PROJECT_ID = os.environ["PROJECT_ID"]
COST_CAP = float(os.environ.get("COST_CAP", "0.01"))
DRY_RUN = os.environ.get("DRY_RUN", "") == "1"


@functions_framework.cloud_event
def stop_billing(cloud_event):
    message = json.loads(base64.b64decode(cloud_event.data["message"]["data"]).decode("utf-8"))
    cost = float(message.get("costAmount", 0))
    currency = message.get("currencyCode", "")
    print(json.dumps({"costAmount": cost, "currency": currency, "cap": COST_CAP, "dryRun": DRY_RUN}))
    if cost < COST_CAP:
        return

    client = billing_v1.CloudBillingClient()
    name = f"projects/{PROJECT_ID}"
    if not client.get_project_billing_info(name=name).billing_enabled:
        print("billing is already off")
        return
    if DRY_RUN:
        print(f"DRY_RUN: cost {cost} {currency} reached the cap; would turn billing off for {PROJECT_ID}")
        return
    client.update_project_billing_info(name=name, project_billing_info=billing_v1.ProjectBillingInfo(billing_account_name=""))
    print(f"cost {cost} {currency} reached the cap; billing turned off for {PROJECT_ID}")
