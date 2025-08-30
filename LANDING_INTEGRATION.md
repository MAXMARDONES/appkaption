# 🔗 Kaption.live - Integración Landing Page + App

## 📋 Flujo Unificado de Usuarios

### **Dos Tipos de Usuarios:**

1. **🛒 Pago desde Landing** → Usuario sin cuenta que paga primero
2. **🎯 Trial desde App** → Usuario que crea cuenta y usa demo, luego paga

---

## 🚀 Configuración del Landing Page

### 1. **Webhook Endpoint para Stripe**

Tu landing debe enviar webhooks a:
```
POST https://app.kaption.live/api/stripe/webhook
```

### 2. **Configuración de Stripe Checkout**

En tu checkout de Stripe, asegúrate de incluir:

```javascript
// En tu función de checkout del landing
const session = await stripe.checkout.sessions.create({
  payment_method_types: ['card'],
  line_items: [{
    price_data: {
      currency: 'usd',
      product_data: {
        name: `Kaption.live Translation Service - ${hours} hour${hours > 1 ? 's' : ''}`,
        description: buildDescription(includesQR, includesBranding, includesRecording)
      },
      unit_amount: Math.round(totalPrice * 100), // En centavos
    },
    quantity: 1,
  }],
  mode: 'payment',
  
  // 🔑 URLs CRÍTICAS - Redirigen a la app
  success_url: 'https://app.kaption.live/onboarding?payment_success=true&session_id={CHECKOUT_SESSION_ID}',
  cancel_url: 'https://kaption.live/pricing?canceled=true',
  
  // 🔑 CRÍTICO: Capturar email del cliente
  customer_email: customerEmail, // Debe ser obligatorio
  
  // 🔑 Metadata para procesar el pago
  metadata: {
    source: 'landing_page',
    hours: hours.toString(),
    includesQR: includesQR.toString(),
    includesBranding: includesBranding.toString(),
    includesRecording: includesRecording.toString(),
    pricePerHour: pricePerHour.toString()
  }
})
```

### 3. **Función Helper para Descripción**

```javascript
function buildDescription(includesQR, includesBranding, includesRecording) {
  const features = []
  if (includesQR) features.push('QR access')
  if (includesBranding) features.push('custom branding')
  if (includesRecording) features.push('recording & transcription')
  
  return features.length > 0 
    ? `Live translation service with ${features.join(', ')}`
    : 'Live translation service'
}
```

---

## 🔄 Flujos de Usuario Implementados

### **Flujo A: Pago desde Landing (Sin Cuenta)**

```mermaid
graph TD
    A[Usuario en Landing] --> B[Completa Checkout Stripe]
    B --> C[Pago Exitoso]
    C --> D[Redirect a /onboarding?payment_success=true]
    D --> E[App detecta pago pendiente]
    E --> F[Prompt: Crear contraseña]
    F --> G[Cuenta creada + Horas asignadas]
    G --> H[Redirect a /admin]
```

### **Flujo B: Trial desde App (Con Cuenta)**

```mermaid
graph TD
    A[Usuario crea cuenta] --> B[5 min demo gratis]
    B --> C[Demo expira]
    C --> D[Redirect a /pricing]
    D --> E[Usuario paga]
    E --> F[Horas añadidas automáticamente]
    F --> G[Continúa usando app]
```

---

## 📱 Implementación en la App

### 1. **Página de Onboarding** (Ya implementada)

```typescript
// /src/pages/Onboarding.tsx
// Detecta si hay pagos pendientes y guía al usuario
```

### 2. **Webhook Handler** (Ya implementado)

```javascript
// /server/routes/stripe.js
// Procesa pagos y almacena info para usuarios futuros
```

### 3. **Base de Datos** (Ya configurada)

```sql
-- Tabla stripe_payments almacena pagos sin usuario
-- Función apply_pending_payments() los asigna cuando se crea cuenta
```

---

## 🛠️ Cambios Requeridos en el Landing

### **1. Modificar Success URL**

**Antes:**
```javascript
success_url: 'https://kaption.live/success'
```

**Después:**
```javascript
success_url: 'https://app.kaption.live/onboarding?payment_success=true&session_id={CHECKOUT_SESSION_ID}'
```

### **2. Capturar Email Obligatorio**

Asegúrate de que el checkout **siempre** capture el email:

```javascript
// Opción 1: Campo requerido en el checkout
customer_email: customerEmail, // Obligatorio

// Opción 2: Si usas customer existente
customer: customerId, // Donde customer ya tiene email
```

### **3. Agregar Metadata Completa**

```javascript
metadata: {
  source: 'landing_page',
  hours: hours.toString(),
  includesQR: includesQR.toString(),
  includesBranding: includesBranding.toString(), 
  includesRecording: includesRecording.toString(),
  pricePerHour: pricePerHour.toString(),
  // Agregar cualquier otro dato relevante
  utm_source: utmSource,
  utm_campaign: utmCampaign
}
```

---

## 🔐 Página de Onboarding (Nueva)

Voy a crear esta página para manejar usuarios que vienen del landing:

```typescript
// /src/pages/Onboarding.tsx
interface OnboardingProps {
  // Detecta payment_success=true en URL
  // Verifica si hay pagos pendientes para el email
  // Guía al usuario a crear contraseña
}
```

---

## 🎯 Testing del Flujo

### **Test A: Pago desde Landing**

1. **Landing:** Usuario paga $156 (2 horas)
2. **Redirect:** Va a `app.kaption.live/onboarding?payment_success=true`
3. **Onboarding:** Pide email + contraseña
4. **Resultado:** Usuario con 2 horas en /admin

### **Test B: Trial desde App**

1. **App:** Usuario se registra
2. **Demo:** Usa 5 minutos gratis
3. **Paywall:** Redirect a /pricing
4. **Pago:** Compra horas
5. **Resultado:** Horas añadidas automáticamente

---

## 📊 Mapeo de Precios

```javascript
// Usar en ambos lados (landing + app)
const PRICE_MAPPING = {
  base: 78,        // $78/hora base
  qr: 20,          // +$20/hora QR access
  branding: 35,    // +$35/hora custom branding  
  recording: 25    // +$25/hora recording
}

// Ejemplo: 2 horas + QR + Branding = (78 + 20 + 35) * 2 = $266
```

---

## 🔧 Variables de Entorno Requeridas

### **Landing Page:**
```bash
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### **App Backend:**
```bash
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
SUPABASE_SERVICE_ROLE_KEY=service_role_key_here
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

---

## 🚨 Puntos Críticos

### **1. Email Obligatorio**
```javascript
// CRÍTICO: Sin email no podemos asociar el pago
customer_email: customerEmail, // NUNCA debe ser null/undefined
```

### **2. URLs Correctas**
```javascript
// CRÍTICO: Debe redirigir a la app, no al landing
success_url: 'https://app.kaption.live/onboarding?payment_success=true&session_id={CHECKOUT_SESSION_ID}'
cancel_url: 'https://kaption.live/pricing?canceled=true' // Puede ser landing
```

### **3. Webhook Endpoint**
```javascript
// CRÍTICO: Webhook debe ir al backend de la app
webhook_endpoint: 'https://app.kaption.live/api/stripe/webhook'
```

---

## 📋 Checklist para el Dev del Landing

- [ ] ✅ Modificar `success_url` para redirigir a `/onboarding`
- [ ] ✅ Asegurar que `customer_email` sea obligatorio
- [ ] ✅ Agregar metadata completa con horas y addons
- [ ] ✅ Configurar webhook endpoint a la app
- [ ] ✅ Usar mapeo de precios consistente
- [ ] ✅ Testear flujo completo end-to-end
- [ ] ✅ Verificar que funciona en modo live de Stripe

---

## 🔗 URLs Importantes

- **App Principal:** `https://app.kaption.live`
- **Onboarding:** `https://app.kaption.live/onboarding`
- **Admin Panel:** `https://app.kaption.live/admin`
- **Pricing:** `https://app.kaption.live/pricing`
- **Webhook:** `https://app.kaption.live/api/stripe/webhook`

---

## 📞 Soporte

Si hay problemas con la integración:

1. **Verificar logs** en Stripe Dashboard > Developers > Webhooks
2. **Revisar base de datos** para pagos pendientes
3. **Testear en modo test** antes de ir a live
4. **Validar emails** se están capturando correctamente

¡El flujo está diseñado para ser completamente fluido entre landing y app! 🚀
