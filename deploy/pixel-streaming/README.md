# UE 5.8 Cloud Pixel Streaming (GTA V Fidelity in Any Browser)

To deliver full **Unreal Engine 5.8** fidelity (Nanite, Lumen GI, Megascans 4K PBR, Chaos Vehicles, Cesium/OSM Srinagar) inside Chrome, Edge, or Safari without client downloads:

1. **Package `SrinagarCity.uproject` for Linux (or Windows) with `PixelStreaming` enabled:**
   ```bash
   RunUAT.sh BuildCookRun \
     -project="$PWD/SrinagarCity.uproject" \
     -noP4 -platform=Linux -clientconfig=Shipping \
     -cook -allmaps -build -stage -pak -archive \
     -archivedirectory="$PWD/Saved/Linux"
   ```
2. **Deploy on a GPU Node (NVIDIA L4 / A10G / RTX 4080+) with Docker + NVIDIA Container Toolkit:**
   ```bash
   cd deploy/pixel-streaming
   docker compose up -d
   ```
3. **Play in Browser:** Open `http://<GPU_SERVER_IP>:8080` (behind HTTPS/reverse-proxy Caddy or Nginx for WebRTC production).
