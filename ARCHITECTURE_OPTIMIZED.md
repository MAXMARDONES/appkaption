# 🏗️ KAPTION.LIVE - ARQUITECTURA OPTIMIZADA

## ✅ ARQUITECTURA IMPLEMENTADA

### 🎯 **PRINCIPIO CLAVE: 1 INSTANCIA AZURE = 1 PAR DE IDIOMAS**

```
MASTER SESSION
    ↓
Admin configura: EN → ES (solo un idioma de destino)
    ↓
Backend crea: AzureInstance("session1-en-es")
    ↓
Master Session se conecta a esta instancia

MOBILE SESSIONS
    ↓
Mobile User 1 selecciona ES → Se conecta a instancia existente "session1-en-es"
Mobile User 2 selecciona ES → Se conecta a instancia existente "session1-en-es" ✅ MISMO COSTO
Mobile User 3 selecciona FR → Backend crea nueva AzureInstance("session1-en-fr") ✅ NUEVA INSTANCIA
Mobile User 4 selecciona FR → Se conecta a instancia existente "session1-en-fr" ✅ MISMO COSTO
```

## 🔧 COMPONENTES IMPLEMENTADOS

### **1. AzureInstance Class**
- **Propósito**: Una instancia por par de idiomas (source → target)
- **Costo**: Una instancia Azure = Múltiples usuarios mismo idioma
- **Optimización**: `participants: Set()` - múltiples usuarios, un costo

```javascript
class AzureInstance {
  constructor(sessionId, sourceLanguage, targetLanguage) {
    this.instanceKey = `${sessionId}-${sourceLanguage}-${targetLanguage}`
    this.participants = new Set() // Múltiples usuarios, un costo Azure
  }
}
```

### **2. MasterSession Class**
- **Propósito**: Controla la sesión principal
- **Restricción**: SOLO UN idioma de destino (configurado por admin)
- **Responsabilidad**: Iniciar/parar grabación

```javascript
class MasterSession {
  constructor(sessionId, sourceLanguage, targetLanguage, socketId) {
    this.targetLanguage = targetLanguage // SOLO UNO
  }
}
```

### **3. MobileParticipant Class**
- **Propósito**: Usuarios móviles que seleccionan idioma
- **Inteligencia**: Se conecta a instancia existente O crea nueva
- **Optimización**: Reutiliza instancias existentes

```javascript
class MobileParticipant {
  connectToAzureInstance() {
    let instance = azureInstances.get(this.instanceKey)
    
    if (!instance) {
      // Crear nueva instancia solo si no existe
      instance = new AzureInstance(...)
    } else {
      // Reutilizar instancia existente ✅ AHORRO
    }
  }
}
```

## 💰 OPTIMIZACIÓN DE COSTOS

### **ESCENARIO 1: Evento con 100 personas**
```
Master Session: EN → ES (1 instancia Azure)
50 Mobile Users: Seleccionan ES → Misma instancia (COSTO: 1 instancia)
30 Mobile Users: Seleccionan FR → Nueva instancia (COSTO: +1 instancia)
20 Mobile Users: Seleccionan PT → Nueva instancia (COSTO: +1 instancia)

TOTAL: 3 instancias Azure para 100 usuarios ✅
SIN OPTIMIZACIÓN: 100 instancias Azure ❌
AHORRO: 97% menos costo
```

### **ESCENARIO 2: Múltiples salas**
```
Sala 1: Master(EN→ES) + 20 Mobile(ES) + 10 Mobile(FR) = 2 instancias
Sala 2: Master(EN→PT) + 15 Mobile(PT) + 5 Mobile(ES) = 2 instancias  
Sala 3: Master(FR→EN) + 30 Mobile(EN) = 1 instancia

TOTAL: 5 instancias para 3 salas con 80+ usuarios ✅
```

## 🔌 FLUJO DE CONEXIÓN

### **Master Session**
1. Admin crea sesión con idioma destino (ej: EN → ES)
2. Master se conecta: `join-master-session`
3. Backend crea `AzureInstance("session1-en-es")`
4. Master presiona micrófono → `start-recording`
5. Azure procesa audio → envía a todos participants de esa instancia

### **Mobile Session**
1. Usuario escanea QR → selecciona idioma (ej: FR)
2. Mobile se conecta: `join-mobile-session`
3. Backend busca `AzureInstance("session1-en-fr")`
4. Si existe → se conecta (AHORRO)
5. Si no existe → crea nueva instancia
6. Recibe traducciones en tiempo real

## 🎯 ENDPOINTS DE MONITOREO

### **GET /api/health**
```json
{
  "status": "ok",
  "architecture": "optimized",
  "activeAzureInstances": 3,
  "activeMasterSessions": 2,
  "activeMobileParticipants": 45,
  "instances": [
    {
      "instanceKey": "session1-en-es",
      "participantCount": 25,
      "isActive": true
    }
  ]
}
```

### **GET /api/sessions/:sessionId/stats**
```json
{
  "sessionId": "session1",
  "masterSession": true,
  "azureInstances": [
    {
      "instanceKey": "session1-en-es",
      "participantCount": 20
    },
    {
      "instanceKey": "session1-en-fr", 
      "participantCount": 15
    }
  ],
  "totalParticipants": 35
}
```

## ✅ BENEFICIOS IMPLEMENTADOS

1. **💰 Costo Optimizado**: Múltiples usuarios → Una instancia Azure
2. **🚀 Escalabilidad**: Nuevos idiomas crean nuevas instancias automáticamente  
3. **🔍 Monitoreo**: APIs para ver instancias activas y participantes
4. **🧹 Auto-cleanup**: Instancias vacías se eliminan automáticamente
5. **📊 Analytics**: Tracking de QR scans y uso por idioma
6. **⚡ Performance**: WebSocket real-time para todas las conexiones

## 🎉 RESULTADO FINAL

**✅ ARQUITECTURA COMPLETAMENTE OPTIMIZADA PARA COSTOS**
**✅ 1 INSTANCIA AZURE = 1 PAR DE IDIOMAS**  
**✅ MÚLTIPLES USUARIOS = MISMO COSTO**
**✅ NUEVOS IDIOMAS = NUEVAS INSTANCIAS AUTOMÁTICAS**
