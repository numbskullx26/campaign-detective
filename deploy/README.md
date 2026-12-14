# Deploy on Oracle Always Free

Use an Ubuntu 24.04 Arm VM.Standard.A1.Flex instance in your Oracle home region,
within the Always Free allowance shown in your console. The documented allowance
as of December 2026 is 2 OCPUs and 12 GB RAM, with 200 GB total block storage.
A 50 GB boot volume is a reasonable starting allocation. Check the console cost
estimate and your account's remaining allowance before creating resources.
Capacity is region dependent and idle instances can be reclaimed.

Oracle signup requires account and card verification. Create the VM with a public
IP and your SSH public key. Allow inbound TCP 80 and 443 in its network security
rules and restrict TCP 22 to your own IP. Open these ports in the OS firewall too.
Keep API port 8000 and Ollama port 11434 private.

Install Docker Engine and its Compose plugin using Docker's Ubuntu instructions.
On the VM, clone this repository and run from its root.

```bash
git clone https://github.com/numbskullx26/campaign-detective.git
cd campaign-detective
sudo docker compose up -d --build
sudo docker compose logs -f model-init api
```

Deploy a commit containing the deployment files. First startup downloads the
Ollama model and MiniLM weights and indexes the demo. It can take several minutes.
Once the API log reports startup complete, visit http://YOUR_VM_PUBLIC_IP.
The frontend proxies API requests through Caddy on the same origin, and supports
refreshing /compare, /investigate and /data directly.

For HTTPS, point a hostname you control at the VM's public IP, then run the
following with your actual hostname. A custom hostname may have a registration cost.

```bash
SITE_ADDRESS=campaign.example.com sudo -E docker compose up -d web
```

Caddy obtains and renews the certificate automatically when DNS and ports 80/443
are reachable. Store SITE_ADDRESS in a root .env file for future invocations.

The data volume holds both uploads.sqlite3 and Chroma collections. Other volumes
hold MiniLM weights, Ollama models, and Caddy certificates. Ordinary container
restarts and rebuilds preserve volumes. Back up volumes to recover from disk loss
or VM reclamation. Stop writes while taking a consistent SQLite/Chroma backup.
The command docker compose down --volumes removes persistent data.

Verify through the public URL.
1. Load the Meadow demo, investigate, and open the November 16 citation.
2. Upload the sample CSV and notes from sample-campaign-notes.
3. Investigate the imported campaign and open its citation.
4. Run sudo docker compose restart api and confirm the upload remains available.
5. Check an invalid CSV and an unrelated question.
6. Restart the VM and confirm services and volumes recover.

All uploads currently use a shared workspace. Anyone reaching this application
can browse uploaded datasets. Use fictional or public campaign data when exposing
this build. Separate user accounts and ownership enforcement require another
application change.

CPU inference supports a small portfolio demo. Measure response times and resource
use on the VM before describing capacity. Concurrent visitors can exhaust a small
instance. HTTP model timeouts and the existing model-unavailable state still apply.

References
- https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm
- https://docs.docker.com/engine/install/ubuntu/
