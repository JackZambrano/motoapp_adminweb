# Panel web de empresas

Aplicación Angular separada de la app móvil. Permite el ingreso de administradores de empresa y superadministradores; el servidor verifica el rol en cada operación.

## Prueba local

1. Iniciar la base de datos y el backend de YaVoy en el puerto 3000.
2. Ejecutar `npm install` y `npm start` desde esta carpeta.
3. Abrir `http://localhost:4300` e ingresar con la cuenta existente de administrador de la empresa.

La dirección de la API en `src/app/app.component.ts` es solo para desarrollo local. Antes de publicar hay que configurar una URL HTTPS y revisar la seguridad del despliegue. La sesión del panel se conserva únicamente durante la sesión del navegador.

El informe agrupa servicios finalizados por fecha de finalización en UTC y muestra tarifas acordadas, no pagos confirmados. Desactivar a un conductor conserva su historial y está bloqueado mientras tenga un servicio activo.

El superadministrador puede registrar empresas y cuentas de administrador, editar datos de empresa y suspender o reactivar sin borrar registros. La suspensión se rechaza mientras haya servicios activos para evitar interrumpirlos. La contraseña temporal del administrador debe entregarse por un canal seguro; los administradores creados después de este cambio deben sustituirla antes de acceder al panel.

También puede eliminar definitivamente una empresa suspendida sin servicios activos, confirmando su identificación. Se eliminan sus administradores, conductores, servicios y datos asociados, incluyendo ofertas de sus conductores en solicitudes de terceros; no se eliminan cuentas de pasajeros. La operación es irreversible y debe hacerse con un respaldo disponible.
