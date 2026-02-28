# 🔍 Implementación del API de Búsqueda de Médicos

## Tabla de Contenidos
- [Descripción General](#descripción-general)
- [Especificación del API](#especificación-del-api)
- [Lógica de Búsqueda](#lógica-de-búsqueda)
- [Estructura del Código](#estructura-del-código)
- [Patrones Aplicados](#patrones-aplicados)
- [Decisiones de Diseño](#decisiones-de-diseño)
- [Guía de Testing](#guía-de-testing)
- [Mejoras Futuras](#mejoras-futuras)

---

## Descripción General

Este documento describe la implementación de un **endpoint de búsqueda de médicos** para el proyecto Training API. El endpoint permite buscar médicos por nombre, apellido o especialidad usando una búsqueda case-insensitive y coincidencia parcial.

**Endpoint:** `GET /api/search/:q`

**Tecnologías:** Node.js, Express, Sequelize, MySQL

---

## Detalles de Implementación

### Archivos Creados/Modificados

```
controllers/
└── searchController.js          # NUEVO - Manejador de request HTTP
routes/
└── searchRoutes.js              # NUEVO - Definición de ruta API
services/
└── search/
    └── index.js                 # NUEVO - Lógica de búsqueda
server.js                        # MODIFICADO - Registro de nueva ruta
models/
└── doctorbilling.js             # MODIFICADO - Asociación con User
```

---

## Especificación del API

### Endpoint

```
GET /api/search/:q
```

### Parámetros

| Parámetro | Tipo   | Ubicación | Requerido | Descripción                          |
|-----------|--------|-----------|-----------|--------------------------------------|
| q         | string | URL       | Sí        | Término de búsqueda (nombre o especialidad) |

### Ejemplos de Request

```bash
# Búsqueda por especialidad
GET /api/search/cardio

# Búsqueda por nombre
GET /api/search/juan

# Búsqueda por apellido
GET /api/search/perez
```

### Formato de Respuesta

**Éxito (200 OK)**

```json
{
  "total": 2,
  "results": [
    {
      "id": 1,
      "firstName": "Juan",
      "lastName": "Pérez",
      "specialty": "Cardiología",
      "address": "Av. Principal 123",
      "phoneNumber": "555-1234",
      "billing": {
        "cost": 500.00,
        "currency": "MXN"
      },
      "availabilities": [
        {
          "day": "Monday",
          "startTime": "09:00:00",
          "endTime": "17:00:00"
        }
      ]
    }
  ]
}
```

**Sin Resultados (200 OK)**

```json
{
  "total": 0,
  "results": []
}
```

**Bad Request (400)**

```json
{
  "message": "Query parameter 'q' is required"
}
```

**Error del Servidor (500)**

```json
{
  "message": "Error searching doctors: [detalles]"
}
```

### Códigos de Estado HTTP

| Código | Escenario                           |
|--------|-------------------------------------|
| 200    | Búsqueda exitosa (con o sin resultados) |
| 400    | Parámetro de búsqueda vacío o inválido      |
| 500    | Error interno del servidor              |

---

## Lógica de Búsqueda

### Campos de Búsqueda

El endpoint busca en tres campos:

1. **User.firstName** - Nombre del médico
2. **User.lastName** - Apellido del médico
3. **Specialty.specialtyName** - Nombre de la especialidad

### ¿Por qué Case-Insensitive?

Los usuarios pueden buscar con cualquier capitalización:
- "cardio", "Cardio", "CARDIO" → todos encuentran "Cardiología"

Esto proporciona mejor UX y es práctica estándar en funcionalidades de búsqueda.

### Implementación con Sequelize

```javascript
// Usando Op.or para búsqueda en múltiples campos
const { Op } = require("sequelize");

where: {
  role: "Doctor",                    // Solo médicos
  [Op.or]: [                         // Buscar en CUALQUIERA de estos campos
    { firstName: { [Op.like]: `%${query}%` } },
    { lastName: { [Op.like]: `%${query}%` } },
    { "$Specialty.specialtyName$": { [Op.like]: `%${query}%` } }
  ]
}
```

### Conceptos Clave de Sequelize Utilizados

- **`Op.or`**: OR lógico entre condiciones
- **`Op.like`**: Coincidencia de patrón con wildcards `%`
- **`$Model.column$`**: Referenciando columnas de modelos relacionados en WHERE
- **`include`**: Carga eager de relaciones
- **`required: false`**: LEFT JOIN (médicos sin especialidad también aparecen)

---

## Estructura del Código

### 1. searchController.js

**Responsabilidad:** Capa HTTP - validación, manejo de errores, formateo de respuestas

```javascript
const searchService = require("../services/search");

class SearchController {
  search = async (req, res) => {
    try {
      const { q } = req.params;

      // Validar parámetro de búsqueda
      if (!q || q.trim() === "") {
        return res.status(400).json({
          message: "Query parameter 'q' is required"
        });
      }

      // Delegar a la capa de servicio
      const result = await searchService.searchDoctors(q);

      // Retornar respuesta exitosa
      res.status(200).json(result);

    } catch (error) {
      // Log para debugging
      console.error("Error in search:", error);

      // Retornar respuesta de error
      res.status(500).json({ message: error.message });
    }
  };
}

module.exports = new SearchController();
```

**Puntos Clave:**
- ✅ Valida input antes de procesar
- ✅ Delega lógica de negocio al service
- ✅ Maneja errores graciosamente
- ✅ Usa códigos de status HTTP apropiados
- ✅ Exporta instancia singleton (patrón del proyecto)

---

### 2. searchRoutes.js

**Responsabilidad:** Definición de endpoint API

```javascript
const express = require("express");
const router = express.Router();
const searchController = require("../controllers/searchController");

// Definir ruta
router.get("/search/:q", searchController.search);

// Exportar función de registro (patrón del proyecto)
module.exports = (app) => app.use("/api", router);
```

**Puntos Clave:**
- ✅ Usa Express Router
- ✅ Parámetro de ruta `:q` captura el término de búsqueda
- ✅ Exporta función de registro para consistencia
- ✅ Prefija con `/api`

---

### 3. services/search/index.js

**Responsabilidad:** Lógica de negocio - query a base de datos, transformación de datos

```javascript
const { User, Specialty, DoctorBilling, DoctorAvailability } = require("../../models");
const { Op } = require("sequelize");

const searchDoctors = async (query) => {
  try {
    const searchTerm = query.trim();

    // Construir query con Sequelize
    const doctors = await User.findAll({
      where: {
        role: "Doctor",
        [Op.or]: [
          { firstName: { [Op.like]: `%${searchTerm}%` } },
          { lastName: { [Op.like]: `%${searchTerm}%` } },
          { "$Specialty.specialtyName$": { [Op.like]: `%${searchTerm}%` } },
        ],
      },
      include: [
        {
          model: Specialty,
          attributes: ["id", "specialtyName", "specialtyDescription"],
          required: false,
        },
        {
          model: DoctorBilling,
          attributes: ["id", "totalAmount"],
          required: false,
        },
        {
          model: DoctorAvailability,
          attributes: ["id", "dayOfWeek", "startTime", "endTime"],
          required: false,
        },
      ],
    });

    // Transformar resultados al formato requerido
    const results = doctors.map((doctor) => {
      const plainDoctor = doctor.toJSON();

      return {
        id: plainDoctor.id,
        firstName: plainDoctor.firstName,
        lastName: plainDoctor.lastName,
        specialty: plainDoctor.Specialty?.specialtyName || null,
        address: plainDoctor.clinicAddress || null,
        phoneNumber: plainDoctor.phoneNumber || null,
        billing: plainDoctor.DoctorBillings?.[0] ? {
          cost: plainDoctor.DoctorBillings[0].totalAmount,
          currency: "MXN",
        } : null,
        availabilities: plainDoctor.DoctorAvailabilities?.map((a) => ({
          day: a.dayOfWeek,
          startTime: a.startTime,
          endTime: a.endTime,
        })) || [],
      };
    });

    return {
      total: results.length,
      results,
    };

  } catch (error) {
    console.error("Error searching doctors:", error);
    throw new Error("Error searching doctors: " + error.message);
  }
};

module.exports = { searchDoctors };
```

**Desglose de la Query:**

```
1. Filtrar por role = "Doctor"
   ↓
2. Buscar en firstName OR lastName OR specialtyName
   ↓
3. Incluir relación Specialty (LEFT JOIN)
   ↓
4. Incluir relación DoctorBilling (LEFT JOIN)
   ↓
5. Incluir relación DoctorAvailability (LEFT JOIN)
   ↓
6. Transformar al formato de respuesta
```

---

## Patrones Aplicados

### 1. Separación de Responsabilidades (MVC)

```
Request → Controller (HTTP) → Service (Negocio) → Model (Datos)
                  ↓                   ↓                 ↓
            Validación          Query Lógica      Base de datos
            Manejo Errores      Transformación     ORM
            Formato Respuesta
```

**Beneficios:**
- Fácil de probar cada capa independientemente
- Lógica de negocio reutilizable
- Responsabilidades claras

### 2. Manejo Consistente de Errores

```javascript
// Todos los controllers siguen este patrón
try {
  // ... lógica
} catch (error) {
  console.error("Contexto:", error);
  res.status(500).json({ message: error.message });
}
```

### 3. Estructura de Respuesta

**Éxito:** Formato específico del dominio (ej: `{ total, results }`)
**Error:** Estándar `{ message: string }`

### 4. Async/Await en Todo

Todas las operaciones de base de datos y lógica async usan async/await para consistencia y legibilidad.

### 5. Validación de Parámetros

Validar temprano, fallar rápido:
```javascript
if (!q || q.trim() === "") {
  return res.status(400).json({ message: "..." });
}
```

---

## Decisiones de Diseño

### 1. Array Vacío vs 404 para Sin Resultados

**Decisión:** Retornar `{ total: 0, results: [] }` con 200 OK

**Razonamiento:**
- La búsqueda es una consulta, no una búsqueda de recurso
- Resultados vacíos es un resultado válido, no un error
- Consistente con APIs de búsqueda (Google, Elasticsearch, etc.)
- El cliente puede manejar ambos casos de la misma manera

**Alternativa rechazada:** 404 Not Found
- Implica que algo está mal
- Requiere lógica diferente en el cliente

---

### 2. Validar Query Vacío

**Decisión:** Retornar 400 si el query está vacío o es solo espacios

**Razonamiento:**
- Previene queries innecesarias a la base de datos
- Falla rápido con mensaje de error claro
- La validación del lado del cliente puede ser bypasseda

**Implementación:**
```javascript
if (!q || q.trim() === "") {
  return res.status(400).json({
    message: "Query parameter 'q' is required"
  });
}
```

---

### 3. Query Única con Includes

**Decisión:** Cargar todas las relaciones en una sola query

**Razonamiento:**
- Menos roundtrips a la base de datos (1 vs 4)
- Mejor performance que queries N+1
- Sequelize maneja JOINs eficientemente
- Los datos son lo suficientemente pequeños para una sola query

**Trade-off:** Query ligeramente más compleja, pero vale la pena para el performance

**Alternativa rechazada:** Queries separadas para cada relación
```javascript
// No hacer esto (problema N+1)
const doctors = await User.findAll({ where: ... });
for (const doctor of doctors) {
  doctor.billing = await DoctorBilling.findOne({ ... });
  doctor.availabilities = await DoctorAvailability.findAll({ ... });
}
```

---

## Guía de Testing

### Prerrequisitos

1. **Base de datos corriendo:**
   ```bash
   # Verificar que MySQL está corriendo
   mysql -u root -p
   ```

2. **Migraciones ejecutadas:**
   ```bash
   npx sequelize-cli db:migrate
   ```

3. **Datos de prueba cargados:**
   ```bash
   npx sequelize-cli db:seed:all
   ```

4. **Servidor corriendo:**
   ```bash
   npm start
   # El servidor corre en http://localhost:4000
   ```

### Escenarios de Prueba

#### 1. Búsqueda Exitosa - Especialidad

```bash
curl http://localhost:4000/api/search/cardio
```

**Esperado:** Médicos con "cardio" en el nombre de especialidad (ej: Cardiología)

---

#### 2. Búsqueda Exitosa - Nombre

```bash
curl http://localhost:4000/api/search/juan
```

**Esperado:** Médicos llamados Juan, Juan Carlos, etc.

---

#### 3. Búsqueda Exitosa - Apellido

```bash
curl http://localhost:4000/api/search/perez
```

**Esperado:** Médicos con apellido Pérez, Perez, etc.

---

#### 4. Sin Resultados

```bash
curl http://localhost:4000/api/search/xyz123noexiste
```

**Esperado:**
```json
{
  "total": 0,
  "results": []
}
```

---

#### 5. Query Vacío

```bash
curl http://localhost:4000/api/search/
# o
curl http://localhost:4000/api/search/%20%20%20
```

**Esperado:** 400 Bad Request
```json
{
  "message": "Query parameter 'q' is required"
}
```

---

#### 6. Prueba Case-Insensitive

```bash
# Todos deben retornar los mismos resultados
curl http://localhost:4000/api/search/CARDIO
curl http://localhost:4000/api/search/cardio
curl http://localhost:4000/api/search/CardIo
```

---

#### 7. Prueba de Coincidencia Parcial

```bash
# Debe encontrar "Cardiología", "Cardiología Pediátrica", etc.
curl http://localhost:4000/api/search/car
```

---

### Checklist de Testing Manual

- [ ] Búsqueda por nombre funciona
- [ ] Búsqueda por apellido funciona
- [ ] Búsqueda por especialidad funciona
- [ ] Búsqueda case-insensitive funciona
- [ ] Coincidencia parcial funciona
- [ ] Query vacío retorna 400
- [ ] Sin resultados retorna array vacío
- [ ] Médico sin especialidad todavía aparece
- [ ] Datos de billing incluidos cuando existen
- [ ] Array de availabilities poblado correctamente

---

## Mejoras Futuras

### 1. Paginación

**Actual:** Retorna todos los médicos que coinciden
**Propuesto:** Agregar paginación para sets de resultados grandes

```javascript
// Request
GET /api/search/cardio?page=1&limit=20

// Response
{
  "total": 150,
  "page": 1,
  "limit": 20,
  "results": [...]
}
```

**Beneficios:**
- Tiempos de respuesta más rápidos
- Menos ancho de banda
- Mejor UX para datasets grandes

---

### 2. Filtros Avanzados

**Propuesto:** Agregar criterios de búsqueda adicionales

```javascript
GET /api/search/cardio?day=Monday&minPrice=200&maxPrice=1000
```

**Beneficios:**
- Búsquedas más precisas
- Mejor experiencia de usuario

---

### 3. Puntaje de Relevancia

**Propuesto:** Ordenar resultados por relevancia

```javascript
// Coincidencias exactas primero
// Luego coincidencias que empiezan con
// Luego coincidencias parciales
```

**Implementación:** Usar `col` de Sequelize con scoring o múltiples queries

---

### 4. Búsqueda Difusa (Fuzzy)

**Propuesto:** Manejar typos con fuzzy matching

```javascript
// "cardioloyg" encuentra "Cardiología"
// "smig" encuentra "Sánchez"
```

**Librería:** `fuzzysearch` o PostgreSQL `pg_trgm`

---

### 5. Caching

**Propuesto:** Cachear búsquedas comunes

```javascript
// Usar Redis
const cacheKey = `search:${query}`;
const cached = await redis.get(cacheKey);
if (cached) return JSON.parse(cached);
```

**Beneficios:**
- Respuesta más rápida para queries comunes
- Menos carga en la base de datos

---

## Conclusión

Esta implementación sigue los patrones establecidos en el proyecto Training API, proporcionando un endpoint de búsqueda de médicos limpio, mantenible y extensible. La separación de responsabilidades, manejo consistente de errores y adherencia a las convenciones del proyecto lo hacen fácil de entender y mantener.

**Archivos implementados:**
- `controllers/searchController.js` - Manejador HTTP
- `routes/searchRoutes.js` - Definición de ruta
- `services/search/index.js` - Lógica de búsqueda
- `server.js` - Registro de ruta (modificado)
- `models/doctorbilling.js` - Asociación agregada (modificado)
