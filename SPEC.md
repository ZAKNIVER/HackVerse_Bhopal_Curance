# NAGAR-SYNC — Hackathon Build Spec

## Core Concept
Closed-loop, two-way civic incident ecosystem built on one Next.js platform:
1. **Public Portal (`/`)**: Explains the closed-loop ecosystem, offers 1-click PWA install, and links to the WhatsApp Bot + Live App.
2. **Unified App (`/app`)** with instant role switcher:
   - **Citizen**: Voice + Live Camera + 3 instant sample cases -> Gemini `gemini-2.5-flash` verifies issue, scores severity, and returns immediate safety/quick-fix advice; also receives live Resolution + Feedback + Share card when fixed.
   - **Coordinator (Dept-Specific)**: Auto-routed queues (`ELECTRICITY_BOARD`, `SANITATION_NAGAR_NIGAM`, `PWD_DRAINAGE`), `<CivicPulsePrism />` Three.js 3D severity core, **MapLibre GL JS 3D God's Eye Map** (OpenFreeMap dark/3D extruded buildings in Bhopal), and 1-click **Assign Field Worker**.
   - **Field Worker**: Sees assigned ticket, live 3D route polyline from Dept Depot to Incident Pin, required gear checklist from Gemini, and **Mark Resolved** button that closes the loop back to the Citizen & WhatsApp.
3. **WhatsApp Bot (`/api/whatsapp`)**: Twilio Sandbox webhook + in-app live WhatsApp Simulator so incoming WhatsApp text/photo reports go straight through Gemini into the Coordinator queue.
