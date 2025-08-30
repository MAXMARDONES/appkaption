# 🚀 Kaption.live - Guía Completa de Configuración

## 📋 Prerrequisitos

1. **Cuenta de Supabase** (supabase.com)
2. **Azure AI Speech Service** (portal.azure.com)
3. **Cuenta de Stripe** (stripe.com)
4. **Node.js 16+** instalado

## 🔧 Paso 1: Configurar Supabase

### 1.1 Crear Proyecto en Supabase
1. Ve a [supabase.com](https://supabase.com)
2. Crea un nuevo proyecto
3. Guarda la URL del proyecto y la clave anon

### 1.2 Ejecutar Schema SQL
1. Ve a tu proyecto Supabase > SQL Editor
2. Copia y pega el contenido completo de `supabase-schema.sql`
3. Ejecuta el script (esto creará todas las tablas y funciones)

### 1.3 Crear Usuario de Prueba
1. Ve a Authentication > Users en Supabase
2. Crea un nuevo usuario:
   - **Email:** `testuser@kaption.live`
   - **Password:** `testuserpass`
3. Ejecuta en SQL Editor: `SELECT setup_test_user();`

## 🔑 Paso 2: Configurar Variables de Entorno

### 2.1 Crear archivo .env
Crea un archivo `.env` en la raíz del proyecto:

```bash
# Azure AI Speech Service
AZURE_SPEECH_KEY=tu_azure_speech_key_aqui
AZURE_SPEECH_KEY_2=tu_azure_speech_key_2_aqui  
AZURE_SPEECH_REGION=eastus
AZURE_SPEECH_ENDPOINT=https://eastus.api.cognitive.microsoft.com/

# Supabase Configuration
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu_supabase_anon_key_aqui

# Stripe Configuration
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Server Configuration
SERVER_PORT=3001
JWT_SECRET=tu_jwt_secret_muy_seguro_aqui
```

### 2.2 Obtener las Claves

#### Azure Speech Service:
1. Ve a [portal.azure.com](https://portal.azure.com)
2. Busca "Speech Services" y crea un recurso
3. Ve a "Keys and Endpoint"
4. Copia KEY 1, KEY 2 y REGION

#### Stripe:
1. Ve a [dashboard.stripe.com](https://dashboard.stripe.com)
2. Developers > API Keys
3. Copia Publishable key y Secret key
4. Para webhooks: Developers > Webhooks > Add endpoint

## 🏗️ Paso 3: Configurar Stripe Webhooks

### 3.1 Crear Endpoint de Webhook
1. En Stripe Dashboard > Developers > Webhooks
2. Add endpoint: `https://tu-dominio.com/api/stripe/webhook`
3. Eventos a escuchar:
   - `payment_intent.succeeded`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`

### 3.2 Implementar Webhook Handler
Crea `server/routes/stripe.js`:

```javascript
import express from 'express'
import Stripe from 'stripe'
import { supabase } from '../lib/supabase.js'

const router = express.Router()
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)

router.post('/webhook', express.raw({type: 'application/json'}), async (req, res) => {
  const sig = req.headers['stripe-signature']
  let event

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET)
  } catch (err) {
    console.log(`Webhook signature verification failed.`, err.message)
    return res.status(400).send(`Webhook Error: ${err.message}`)
  }

  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object
    const customerEmail = paymentIntent.receipt_email || paymentIntent.customer?.email
    
    // Determinar horas basado en el monto
    const hoursMap = {
      999: 1,    // $9.99 = 1 hora
      2999: 5,   // $29.99 = 5 horas  
      4999: 10,  // $49.99 = 10 horas
      9999: 25   // $99.99 = 25 horas
    }
    
    const hours = hoursMap[paymentIntent.amount] || 0
    
    if (hours > 0 && customerEmail) {
      // Llamar función de Supabase para procesar el pago
      await supabase.rpc('handle_stripe_payment_success', {
        p_stripe_customer_email: customerEmail,
        p_stripe_payment_intent_id: paymentIntent.id,
        p_amount: paymentIntent.amount,
        p_currency: paymentIntent.currency,
        p_hours_purchased: hours,
        p_metadata: paymentIntent.metadata || {}
      })
    }
  }

  res.json({received: true})
})

export default router
```

## 🚀 Paso 4: Instalar y Ejecutar

### 4.1 Instalar Dependencias
```bash
# Dependencias principales
npm install

# Dependencias del servidor
cd server && npm install && cd ..
```

### 4.2 Ejecutar en Desarrollo
```bash
# Opción 1: Ejecutar ambos servidores
npm run dev:all

# Opción 2: Ejecutar por separado
npm run dev          # Frontend (puerto 5173)
npm run dev:server   # Backend (puerto 3001)
```

### 4.3 Verificar que Todo Funciona
```bash
# Verificar frontend
curl http://localhost:5173

# Verificar backend
curl http://localhost:3001/api/health
```

## 🧪 Paso 5: Probar con Usuario de Prueba

### 5.1 Login de Prueba
1. Ve a `http://localhost:5173/login`
2. Usa las credenciales:
   - **Email:** `testuser@kaption.live`
   - **Password:** `testuserpass`

### 5.2 Verificar Funcionalidades
1. **Panel Admin:** Ve a `/admin` - deberías ver 2 horas disponibles
2. **Crear Sesión:** Crea una nueva sesión de traducción
3. **QR Code:** Verifica que se genere el código QR
4. **Traducción:** Inicia una sesión y prueba el micrófono

### 5.3 Probar Demo de 5 Minutos
1. Crea una cuenta nueva (no uses testuser)
2. Deberías ver "5 minutes demo remaining"
3. Usa la traducción por 5 minutos
4. Después debería redirigir a `/pricing`

## 💳 Paso 6: Integrar con tu Landing de Stripe

### 6.1 Modificar tu Checkout de Stripe
En tu landing actual, asegúrate de que el checkout incluya:

```javascript
// En tu checkout de Stripe
const session = await stripe.checkout.sessions.create({
  payment_method_types: ['card'],
  line_items: [{
    price_data: {
      currency: 'usd',
      product_data: {
        name: 'Kaption.live Hours',
      },
      unit_amount: 999, // $9.99 para 1 hora
    },
    quantity: 1,
  }],
  mode: 'payment',
  success_url: 'https://kaption.live/admin?success=true',
  cancel_url: 'https://kaption.live/pricing?canceled=true',
  customer_email: customerEmail, // IMPORTANTE: capturar el email
})
```

### 6.2 URLs de Redirección
- **Success:** `https://kaption.live/admin?success=true`
- **Cancel:** `https://kaption.live/pricing?canceled=true`

## 🔄 Paso 7: Flujo Completo de Usuario

### Nuevo Usuario (Demo):
1. Registro → 5 minutos demo
2. Demo expira → Redirect a `/pricing`
3. Compra → Horas añadidas automáticamente

### Usuario Existente con Pago:
1. Pago en landing → Webhook procesa
2. Login → Horas disponibles automáticamente
3. Uso normal de la plataforma

## 🐛 Troubleshooting

### Error: "Address already in use"
```bash
# Matar procesos en puertos
pkill -f "node.*server"
pkill -f "vite"

# O cambiar puerto en .env
SERVER_PORT=3002
```

### Error: Supabase Connection
1. Verifica que las URLs y keys estén correctas
2. Asegúrate de que RLS esté configurado
3. Verifica que el usuario tenga permisos

### Error: Azure Speech
1. Verifica que las keys de Azure estén correctas
2. Asegúrate de que la región sea correcta
3. Verifica que el micrófono tenga permisos

## 📊 Monitoreo y Analytics

### Supabase Dashboard
- Ve usage logs en tiempo real
- Monitorea usuarios activos
- Revisa pagos de Stripe

### Logs del Sistema
```bash
# Ver logs del servidor
tail -f server/logs/app.log

# Ver logs de Supabase
# Disponible en Supabase Dashboard > Logs
```

## 🚀 Deploy a Producción

### Frontend (Vercel/Netlify):
```bash
npm run build
# Subir carpeta dist/
```

### Backend (Railway/Heroku):
```bash
# Configurar variables de entorno
# Subir carpeta server/
```

### Variables de Entorno de Producción:
- Cambiar todas las URLs a producción
- Usar keys de Stripe en modo live
- Configurar CORS correctamente

¡Tu sistema Kaption.live está listo! 🎉
