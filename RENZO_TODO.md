# Lo que necesito que hagas, Renzo (y yo sigo)

Estado: la app **DoseProof v0 está construida, verificada y casi lista para TestFlight**.
Yo ya hice todo lo automatizable (EAS project, PostHog, bundle ID, git, config). Faltan
**3 cosas que SOLO se pueden hacer con tus manos** (Apple bloquea hacerlas por API/no-interactivo).

---

## ⚡ OPCIONAL — Ver la app YA en tu iPhone (2 min, no bloquea nada)
1. Instala **Expo Go** desde el App Store en tu iPhone.
2. En PowerShell:
   ```powershell
   cd C:\Users\renzo\Dev\doseproof
   $env:EXPO_TOKEN = (Select-String C:\Users\renzo\Backups\env\expo.env -Pattern "^EXPO_TOKEN=").Line -replace "^EXPO_TOKEN=",""
   npx expo start
   ```
3. Escanea el QR con la cámara → se abre en Expo Go. Funciona TODO menos el cobro
   (RevenueCat no existe en Expo Go; el resto —foto-prueba, recordatorios, Face ID, compartir— sí).

---

## ✅ PASO 1 — Compilar iOS / credenciales (1 vez, ~5-10 min tú + 30 min nube)
Esto crea el certificado/perfil de Apple para este bundle nuevo (Apple exige hacerlo interactivo 1 vez).
1. En PowerShell:
   ```powershell
   cd C:\Users\renzo\Dev\doseproof
   ./build-ios.ps1
   ```
2. Responde los prompts (casi todo **ENTER / Yes**). Gracias a la ASC API key **no debería pedirte
   contraseña ni 2FA de Apple**. Si te ofreciera "Use App Store Connect API Key" → elígelo.
3. Cuando veas `Build details: https://expo.dev/...` ya está corriendo en la nube. Puedes cerrar.
   **Avísame** y yo vigilo el build y sigo.

## ✅ PASO 2 — Crear el registro de la app en App Store Connect (~3 min)
La API de Apple NO puede crear apps; este registro es manual.
1. Entra a https://appstoreconnect.apple.com → **My Apps** → botón **"+"** → **New App**.
2. Llena:
   - **Platform:** iOS
   - **Name:** `DoseProof`  (está libre ✅)
   - **Primary Language:** English (U.S.)
   - **Bundle ID:** elige `com.perufitlife.doseproof` (ya está en la lista, lo registré yo)
   - **SKU:** `doseproof`
   - **User Access:** Full Access
3. Click **Create**.
4. Entra a la app creada → **App Information** → copia el número **"Apple ID"**
   (un número como `6xxxxxxxxx`, también sale en la URL). **Pégamelo en el chat.**

## ✅ PASO 3 — Confirmarme el nombre público
"DoseProof" está libre en el App Store. Si te gusta, no hagas nada (sigo con ese).
Si prefieres otro, dímelo y lo cambio antes de subir metadata.

---

### Con el PASO 1 (build listo) + PASO 2 (Apple ID number), yo continúo solo con:
- `eas submit` → subir a **TestFlight**
- Configurar **suscripciones** ($39.99/año · $4.99/mes) + IAP en App Store Connect
- Crear/cablear **RevenueCat** (cobro real)
- **Metadata** (descripción, keywords ASO), **screenshots**, app privacy, age rating
- Las **3 Custom Product Pages** para el A/B de ángulos (self / loved-one / family)
- Enviar a **App Review**

No tienes que esperar despierto: los PASOS 1 y 2 son independientes, hazlos cuando puedas y avísame.
