import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SuperPanelComponent } from './super-panel.component';

type Conductor = { id: number; numero_unidad: string | null; placa: string; color: string; identificacion: string; licencia: string; matricula_vehiculo: string; estado_aprobacion: string; usuario: { nombres: string; apellidos: string; email: string; telefono: string }; calificacion: { promedio: number; cantidad: number } | null };
type Reporte = { id: number; nombre: string; placa: string; viajes: number; encomiendas: number; total: number };
type Formulario = { nombres: string; apellidos: string; Email: string; telefono: string; Password: string; identificacion: string; licencia: string; matricula_vehiculo: string; placa: string; color: string; numero_unidad: string };

@Component({ selector: 'app-root', standalone: true, imports: [CommonModule, FormsModule, SuperPanelComponent], templateUrl: './app.component.html', styleUrl: './app.component.scss' })
export class AppComponent implements OnInit {
  private readonly api = 'http://localhost:3000/api'; // Solo desarrollo local; configurar HTTPS antes de distribuir.
  token = sessionStorage.getItem('panel_empresa_token') || '';
  nombreAdmin = sessionStorage.getItem('panel_empresa_nombre') || '';
  rol = sessionStorage.getItem('panel_web_rol') || 'administrador';
  cambioObligatorio = sessionStorage.getItem('panel_cambio_obligatorio') === 'true';
  actual = ''; nueva = ''; confirmar = '';
  email = ''; password = ''; error = ''; aviso = ''; ocupado = false; cargando = false;
  empresa = ''; conductores: Conductor[] = []; valorMes = 0;
  filtro: 'todos' | 'activos' | 'desactivados' = 'todos'; busqueda = '';
  seccion: 'conductores' | 'reportes' = 'conductores'; mes = new Date().toISOString().slice(0, 7); reportes: Reporte[] = [];
  modal = false; editando: Conductor | null = null; formulario: Formulario = this.vacio();
  ngOnInit() { if (this.token && this.rol === 'administrador' && !this.cambioObligatorio) void this.cargar(); }
  vacio(): Formulario { return { nombres: '', apellidos: '', Email: '', telefono: '', Password: '', identificacion: '', licencia: '', matricula_vehiculo: '', placa: '', color: '', numero_unidad: '' }; }
  async peticion(ruta: string, opciones: RequestInit = {}) {
    const respuesta = await fetch(`${this.api}${ruta}`, { ...opciones, headers: { 'Content-Type': 'application/json', ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}), ...opciones.headers } });
    const datos = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) { if (respuesta.status === 401 && this.token) this.cerrarSesion(); if (datos.codigo === 'CAMBIO_PASSWORD_OBLIGATORIO') { this.cambioObligatorio = true; sessionStorage.setItem('panel_cambio_obligatorio', 'true'); } throw new Error(datos.message || datos.error || 'No se pudo completar la operación'); }
    return datos;
  }
  async entrar() {
    this.error = ''; this.ocupado = true;
    try {
      const datos = await this.peticion('/usuarios/login', { method: 'POST', body: JSON.stringify({ Email: this.email.trim(), Password: this.password }) });
      if (!['administrador', 'superadministrador'].includes(datos.usuario?.rol)) throw new Error('Esta cuenta no tiene acceso al panel administrativo.');
      this.token = datos.token; this.nombreAdmin = datos.usuario.nombre || 'Administrador';
      this.rol = datos.usuario.rol;
      this.cambioObligatorio = this.rol === 'administrador' && !!datos.usuario.cambio_password_obligatorio;
      sessionStorage.setItem('panel_cambio_obligatorio', String(this.cambioObligatorio));
      sessionStorage.setItem('panel_web_rol', this.rol);
      sessionStorage.setItem('panel_empresa_token', this.token); sessionStorage.setItem('panel_empresa_nombre', this.nombreAdmin); this.password = '';
      if (this.rol === 'administrador' && !this.cambioObligatorio) await this.cargar();
    } catch (error) { this.error = this.mensaje(error); } finally { this.ocupado = false; }
  }
  cerrarSesion() { this.token = ''; this.empresa = ''; this.conductores = []; this.reportes = []; this.rol = 'administrador'; this.cambioObligatorio = false; this.actual = ''; this.nueva = ''; this.confirmar = ''; sessionStorage.removeItem('panel_empresa_token'); sessionStorage.removeItem('panel_empresa_nombre'); sessionStorage.removeItem('panel_web_rol'); sessionStorage.removeItem('panel_cambio_obligatorio'); }
  async cambiarPassword() {
    this.error = '';
    if (this.ocupado) return;
    if (!this.actual || this.nueva.length < 8 || new TextEncoder().encode(this.nueva).length > 72 || this.actual === this.nueva) { this.error = 'Usa una contraseña nueva distinta, de al menos 8 caracteres y hasta 72 bytes.'; return; }
    if (this.nueva !== this.confirmar) { this.error = 'Las contraseñas nuevas no coinciden.'; return; }
    this.ocupado = true;
    try {
      const datos = await this.peticion('/usuarios/cambiar-password-temporal', { method: 'POST', body: JSON.stringify({ actual: this.actual, nueva: this.nueva }) });
      this.token = datos.token; sessionStorage.setItem('panel_empresa_token', this.token);
      this.cambioObligatorio = false; sessionStorage.removeItem('panel_cambio_obligatorio');
      this.actual = ''; this.nueva = ''; this.confirmar = ''; this.aviso = 'Contraseña actualizada.';
      await this.cargar();
    } catch (error) { this.error = this.mensaje(error); } finally { this.ocupado = false; }
  }
  async cargar() {
    this.cargando = true; this.error = '';
    try { const datos = await this.peticion('/panel-empresa/resumen'); this.empresa = datos.empresa.nombre; this.conductores = datos.conductores; this.valorMes = datos.valor_servicios_mes; }
    catch (error) { this.error = this.mensaje(error); } finally { this.cargando = false; }
  }
  get activos() { return this.conductores.filter(c => c.estado_aprobacion === 'aprobado').length; }
  get visibles() { const texto = this.busqueda.trim().toLocaleLowerCase(); return this.conductores.filter(c => (this.filtro === 'todos' || (this.filtro === 'activos') === (c.estado_aprobacion === 'aprobado')) && [c.usuario.nombres, c.usuario.apellidos, c.usuario.email, c.placa, c.numero_unidad].some(v => (v || '').toLocaleLowerCase().includes(texto))); }
  iniciales(c: Conductor) { return `${c.usuario.nombres?.[0] || ''}${c.usuario.apellidos?.[0] || ''}`.toUpperCase(); }
  abrirNuevo() { this.editando = null; this.formulario = this.vacio(); this.error = ''; this.modal = true; }
  abrirEditar(c: Conductor) { this.editando = c; this.formulario = { nombres: c.usuario.nombres, apellidos: c.usuario.apellidos || '', Email: c.usuario.email, telefono: c.usuario.telefono, Password: '', identificacion: c.identificacion, licencia: c.licencia, matricula_vehiculo: c.matricula_vehiculo, placa: c.placa, color: c.color, numero_unidad: c.numero_unidad || '' }; this.error = ''; this.modal = true; }
  async guardar() {
    this.error = ''; this.ocupado = true;
    try {
      const f = this.formulario;
      if (this.editando) await this.peticion(`/panel-empresa/conductores/${this.editando.id}`, { method: 'PUT', body: JSON.stringify(f) });
      else await this.peticion('/usuarios/crear-conductor', { method: 'POST', body: JSON.stringify({ ...f, Phone: f.telefono }) });
      this.modal = false; this.aviso = this.editando ? 'Conductor actualizado.' : 'Conductor creado.'; await this.cargar();
    } catch (error) { this.error = this.mensaje(error); } finally { this.ocupado = false; }
  }
  async cambiarEstado(c: Conductor) {
    const activar = c.estado_aprobacion !== 'aprobado';
    if (!confirm(`${activar ? '¿Activar' : '¿Desactivar'} a ${c.usuario.nombres}?`)) return;
    this.error = ''; this.ocupado = true;
    try { const datos = await this.peticion(`/panel-empresa/conductores/${c.id}/estado`, { method: 'PATCH', body: JSON.stringify({ activo: activar }) }); this.aviso = datos.message; await this.cargar(); }
    catch (error) { this.error = this.mensaje(error); } finally { this.ocupado = false; }
  }
  async mostrarReportes() { this.seccion = 'reportes'; await this.cargarReportes(); }
  async cargarReportes() { this.error = ''; this.cargando = true; try { const datos = await this.peticion(`/panel-empresa/reportes?mes=${encodeURIComponent(this.mes)}`); this.reportes = datos.reportes; } catch (error) { this.error = this.mensaje(error); } finally { this.cargando = false; } }
  private mensaje(error: unknown) { return error instanceof Error ? error.message : 'No se pudo conectar al servidor.'; }
}
