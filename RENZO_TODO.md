# Lo único que necesito de ti, Renzo (1 cosa, ~3 min)

La app **DoseProof v0 está construida y compilando en la nube** (build lo lancé yo, no-interactivo,
minté el certificado + perfil con tu ASC API key). Casi todo está automatizado.

**Apple NO tiene API para crear el registro de una app** (solo deja gestionar apps ya existentes).
Por eso este único paso es manual. Apenas lo hagas, yo sigo solo hasta App Review.

---

## ✅ ÚNICO PASO — Crear el app record en App Store Connect (~3 min)
1. Entra a https://appstoreconnect.apple.com → **My Apps** → botón **"+"** → **New App**.
2. Llena:
   - **Platform:** iOS
   - **Name:** `DoseProof`  (verificado libre ✅)
   - **Primary Language:** English (U.S.)
   - **Bundle ID:** elige `com.perufitlife.doseproof` (ya está en la lista, lo registré yo)
   - **SKU:** `doseproof`
   - **User Access:** Full Access
3. Click **Create**.
4. Abre la app creada → **App Information** → copia el número **"Apple ID"**
   (un número tipo `6xxxxxxxxx`, también está en la URL). **Pégamelo en el chat.**

---

### Con ese número, yo continúo solo (sin ti):
- `eas submit` → subir el build a **TestFlight**
- Suscripciones $39.99/año · $4.99/mes + IAP
- **RevenueCat** (cobro real) cableado
- **Metadata** + keywords ASO, **screenshots**, app privacy, age rating
- Las **3 Custom Product Pages** para el A/B de ángulos (self / loved-one / family)
- Enviar a **App Review**

## ⚡ Opcional ya mismo — ver la app en tu iPhone (2 min)
Instala **Expo Go**, luego:
```powershell
cd C:\Users\renzo\Dev\doseproof
$env:EXPO_TOKEN = (Select-String C:\Users\renzo\Backups\env\expo.env -Pattern "^EXPO_TOKEN=").Line -replace "^EXPO_TOKEN=",""
npx expo start
```
Escanea el QR. Funciona todo menos el cobro (RevenueCat no corre en Expo Go).
