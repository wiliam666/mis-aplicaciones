# Firebase - SILAB OS JAE (PREPARADO, NO HABILITADO)

## Proyecto destino (confirmar antes de cualquier acción)
- **projectId:** `laboratorios-jae`
- **authDomain:** `laboratorios-jae.firebaseapp.com`
- **storageBucket:** `laboratorios-jae.firebasestorage.app`

**No desplegar reglas ni habilitar conexión sin confirmar que el proyecto GCP/Firebase seleccionado es `laboratorios-jae`.**

## Estado actual
- `FIREBASE_ENABLED = false` en `SILAB_OS_JAE.html`.
- El bridge `window.__fb` existe con API compatible, pero no inicia sync clínico sin auth.
- Migración automática local->nube **desactivada** por seguridad.
- La base SIS/afiliados **permanece local en IndexedDB** y no debe subirse a Firestore.

## Archivos relevantes
- `../SILAB_OS_JAE.html`: config Firebase, bridge `window.__fb`, Auth gate, migración desactivada.
- `firestore.rules`: reglas de mínimo privilegio (deny-by-default, requiere Auth + authorizedUsers).
- `firestore.indexes.json`: índices (vacío por ahora).

## Colecciones cubiertas por reglas
| Colección | Lectura | Escritura | Notas |
|---|---:|---:|---|
| `resultados/{id}` | autorizado | autorizado | Datos clínicos sensibles |
| `config/{docId}` | autorizado | autorizado | customCatalog, listas, bkExternos. Excluir SIS/afiliados |
| `usuarios/{id}` | autorizado | admin | Perfil operativo; no usar como sustituto de Auth |
| `authorizedUsers/{uid}` | propio uid | admin | Control de acceso por UID Firebase Auth |
| `**` (resto) | denegado | denegado | Denegación por defecto |

## Requisitos antes de habilitar `FIREBASE_ENABLED=true`
1. **Firebase Authentication**: habilitar Email/Password (u otro proveedor aprobado). Crear usuarios Auth.
2. **authorizedUsers**: crear documentos `authorizedUsers/{uid}` con `{ active: true, role: "admin"|"staff" }`.
3. **Reglas**: revisar y desplegar `firestore.rules` al proyecto `laboratorios-jae` confirmado.
4. **Sin acceso público**: verificar que anónimo recibe `permission-denied` en todas las colecciones.
5. **Migración explícita**: no automática. Requiere respaldo, vista previa de cantidades/tipos, confirmación de usuario, y exclusión de SIS.
6. **Pruebas**: CRUD, transacciones, sync entre dos sesiones, desconexión/reconexión, modo local. Sin datos reales de pacientes.

## Migración explícita (propuesta, NO implementada como automática)
Antes de ejecutar cualquier migración:
- Confirmar `projectId === laboratorios-jae`.
- Exportar respaldo local (IndexedDB/JSON) con timestamp.
- Mostrar vista previa: cantidad de `resultados`, `usuarios`, tamaño estimado, rango de fechas, campos sensibles.
- **Excluir**: `directory`/SIS afiliados (local-only).
- Doble confirmación del usuario en UI.
- Ejecutar por lotes con log de auditoría y posibilidad de abortar.
- No borrar local en caso de error de red.

## Despliegue (manual, no automático)
```bash
# Confirmar proyecto
firebase use laboratorios-jae
firebase projects:list

# Revisar diff antes de desplegar
firebase deploy --only firestore:rules --project laboratorios-jae --dry-run # si CLI lo soporta

# Desplegar reglas (solo tras confirmación)
firebase deploy --only firestore:rules --project laboratorios-jae
```

## Pruebas mínimas requeridas
- [ ] Anónimo: lectura/escritura denegada en `resultados`, `config`, `usuarios`, `authorizedUsers`.
- [ ] Usuario Auth no autorizado: denegado.
- [ ] Usuario autorizado: CRUD en `resultados` y `config`.
- [ ] Admin: puede escribir `usuarios` y `authorizedUsers`.
- [ ] No-admin: no puede escribir `usuarios`/`authorizedUsers`.
- [ ] Transacción `runTransaction` en contador de códigos.
- [ ] Sync entre dos sesiones autenticadas.
- [ ] Desconexión/reconexión: modo local sigue funcionando, sin pérdida de datos.
- [ ] `FIREBASE_ENABLED=false`: app funciona 100% local.
- [ ] SIS/afiliados: no se sube a Firestore.

## Nota de seguridad
La `apiKey` de Firebase es un identificador público del cliente. **No es una contraseña ni otorga autorización**. La seguridad depende de:
- Firebase Authentication (identidad verificada)
- Firestore Security Rules (mínimo privilegio)
- No exponer secretos de servidor en frontend
