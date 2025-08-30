# 🔧 Arreglar Error RLS: "new row violates row-level security policy"

## 🚨 **Problema:**
```
new row violates row-level security policy for table "users"
```

## 🔍 **Causa:**
Las políticas de Row Level Security (RLS) están muy restrictivas y no permiten la creación automática de perfiles de usuario.

## ✅ **Solución:**

### **Paso 1: Ejecutar Script de Corrección**

1. **Ve a Supabase Dashboard:**
   ```
   https://orqghcrjotxkebvlfdri.supabase.co/project/default/sql
   ```

2. **Copia y pega el contenido de:**
   ```
   fix-rls-policies.sql
   ```

3. **Haz clic en "Run"**

### **Paso 2: Verificar que Funciona**

1. **Ir a la app:** http://localhost:5173/login
2. **Crear cuenta nueva** con cualquier email/password
3. **Debería funcionar sin errores**

---

## 🔧 **Lo que Hace el Script:**

### **1. Arregla las Políticas RLS:**
```sql
-- Permite insertar usuarios cuando están autenticados
CREATE POLICY "Enable insert for authentication users only" ON public.users
    FOR INSERT WITH CHECK (auth.uid() = id);
```

### **2. Crea Trigger Automático:**
```sql
-- Crea perfil automáticamente cuando se registra usuario
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE handle_new_user();
```

### **3. Aplica Pagos Pendientes:**
```sql
-- Aplica pagos de Stripe automáticamente
CREATE TRIGGER on_user_created_apply_payments
  AFTER INSERT ON public.users
  FOR EACH ROW EXECUTE PROCEDURE apply_pending_payments_trigger();
```

---

## 🧪 **Testing Después del Fix:**

### **Test 1: Registro Normal**
1. Ir a `/login`
2. Crear cuenta nueva: `test@example.com` / `password123`
3. **Resultado:** Cuenta creada con 5 min demo

### **Test 2: Usuario de Prueba**
1. Ir a `/login` 
2. Login: `testuser@kaption.live` / `testuserpass`
3. **Resultado:** 2 horas disponibles

### **Test 3: Flujo de Demo**
1. Crear cuenta nueva
2. Ir a `/admin` - ver "5 minutes remaining"
3. Esperar 5 minutos
4. **Resultado:** Redirect a `/pricing`

---

## 🔄 **Flujos Ahora Funcionando:**

### **A. Registro desde App:**
```
Signup → Trigger crea perfil → 5min demo → Paywall → Pricing
```

### **B. Registro desde Landing:**
```
Landing Stripe → /onboarding → Signup → Trigger aplica pago → Admin
```

### **C. Usuario Existente:**
```
Login → Admin (horas disponibles)
```

---

## 🚨 **Si Sigue Fallando:**

### **Verificar en Supabase Dashboard:**

1. **Authentication > Policies:**
   - Verificar que existen las políticas nuevas
   - "Enable insert for authentication users only"

2. **Database > Functions:**
   - Verificar que existe `handle_new_user()`
   - Verificar que existe `apply_pending_payments_trigger()`

3. **Database > Triggers:**
   - Verificar que existe `on_auth_user_created`
   - Verificar que existe `on_user_created_apply_payments`

### **Test Manual en SQL Editor:**
```sql
-- Verificar que las políticas funcionan
SELECT * FROM auth.users LIMIT 1;
SELECT * FROM public.users LIMIT 1;

-- Verificar que los triggers existen
SELECT * FROM information_schema.triggers 
WHERE trigger_name LIKE '%auth_user_created%';
```

---

## ✅ **Resultado Final:**

Después de ejecutar `fix-rls-policies.sql`:

- ✅ Registro de usuarios funciona
- ✅ Demo de 5 minutos activado automáticamente
- ✅ Pagos de Stripe se aplican automáticamente
- ✅ Usuario de prueba sigue funcionando
- ✅ Todas las políticas de seguridad mantienen la protección

**¡El sistema estará completamente funcional!** 🎉
