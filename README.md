# Srinagar: Valley of Reflections (UE 5.8 AAA)

Photorealistic open-world Unreal Engine 5.8 project set in **Srinagar, Kashmir** (`34.074744° N, 74.820444° E`).

## Structure
- `SrinagarCity.uproject` — UE 5.8 project with `EnhancedInput`, `Niagara`, `ChaosVehiclesPlugin`, `Water`, `MassGameplay`, `ZoneGraph`, `PCG`.
- `Source/SrinagarCity/` — Core C++20 gameplay framework:
  - `Core/SrinagarTypes.h` — Districts, 4 Kashmir seasons (*Sonth*, *Retkol*, *Harud*, *Wandah*), WGS84-to-UE5 centimeter projection.
  - `Player/SrinagarCharacter.*` — Enhanced Input setup (`PawnClientRestart` + `SetupPlayerInputComponent`).
  - `World/SrinagarWeatherSubsystem.*` — Dynamic seasonal snow, rain, mist, tire grip, and Srinagar solar elevation.
  - `Missions/SrinagarMissionSubsystem.*` — Real-life emergency, Dal Lake rescue, logistics, and tactical scenario state machine.
  - `AI/SrinagarPatrolAIController.*` — Behavior Tree + Blackboard AI controller.
  - `Tests/SrinagarCoreTests.cpp` — Headless UE5 automation tests.
- `tools/gis/` — Verified Srinagar landmark coordinates & WGS84/GeoJSON -> UE5 converter.
- `tools/blender/` — Procedural Kashmiri modular building kit (*Taq*, *Dhajji-Dewari*, Houseboats, *Shikara*) + UE5 FBX exporter with `UCX_` validation.

## Quick Verification
1. **GIS Pipeline (Local Python):**
   ```bash
   python3 -m unittest discover -s tools/gis -p "test_*.py" -v
   python3 tools/gis/srinagar_gis_to_ue.py --out data/ue_srinagar_landmarks.json
   ```
2. **Blender Kit + FBX Export (Requires Blender 4.x):**
   ```bash
   blender -b --python tools/blender/srinagar_kit_generator.py -- --save-blend exports/srinagar_modular_kit.blend
   blender -b exports/srinagar_modular_kit.blend --python tools/blender/ue5_fbx_exporter.py -- --out exports/fbx
   ```
3. **UE 5.8 C++ Build & Headless Tests (On UE 5.8 Workstation):**
   ```bash
   Engine/Build/BatchFiles/Linux/Build.sh SrinagarCityEditor Linux Development -Project="$PWD/SrinagarCity.uproject" -WaitMutex
   UnrealEditor-Cmd "$PWD/SrinagarCity.uproject" -ExecCmds="Automation RunTest SrinagarCity;Quit" -unattended -nullrhi -nosplash -ReportExportPath="$PWD/Saved/TestReports"
   ```
