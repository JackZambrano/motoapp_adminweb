import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

type Empresa = { id: number; nombre: string; identificacion: string; direccion: string | null; telefono: string | null; correo: string | null; estado: string; conductores_total: number; conductores_habilitados: number; administrador: { nombres: string; apellidos: string; email: string } | null };
type Formulario = { nombre: string; identificacion: string; direccion: string; telefono: string; correo: string; admin_nombres: string; admin_apellidos: string; admin_telefono: string; admin_email: string; admin_password: string };

@Component({ selector: 'app-super-panel', standalone: true, imports: [CommonModule, FormsModule], templateUrl: './super-panel.component.html', styleUrl: './super-panel.component.scss' })
export class SuperPanelComponent implements OnInit {
  @Input({ required: true }) token = '';
  @Input() nombre = '';
  @Output() salir = new EventEmitter<void>();
  empresas: Empresa[] = []; pasajeros = 0; cargando = false; ocupado = false; error = ''; aviso = '';
  vista: 'empresas' | 'resumen' = 'empresas'; modal = false; editando: Empresa | null = null;
  formulario: Formulario = this.vacio();
  private api = 'http://localhost:3000/api/superadmin'; // Solo pruebas locales.
  ngOnInit() { void this.cargar(); }
  vacio(): Formulario { return { nombre: '', identificacion: '', direccion: '', telefono: '', correo: '', admin_nombres: '', admin_apellidos: '', admin_telefono: '', admin_email: '', admin_password: '' }; }
  get activas() { return this.empresas.filter(e => e.estado === 'activo').length; }
  get flota() { return this.empresas.reduce((suma, e) => suma + e.conductores_total, 0); }
  async peticion(ruta: string, opciones: RequestInit = {}) {
    const r = await fetch(`${this.api}${ruta}`, { ...opciones, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.token}` } });
    const datos = await r.json().catch(() => ({}));
    if (!r.ok) { if (r.status === 401) this.salir.emit(); throw new Error(datos.message || 'No se pudo completar la operación.'); }
    return datos;
  }
  async cargar() {
    this.cargando = true; this.error = '';
    try { const datos = await this.peticion('/empresas'); this.empresas = datos.empresas; this.pasajeros = datos.pasajeros_habilitados; }
    catch (error) { this.error = this.mensaje(error); } finally { this.cargando = false; }
  }
  nuevo() { this.editando = null; this.formulario = this.vacio(); this.error = ''; this.modal = true; }
  editar(e: Empresa) { this.editando = e; this.formulario = { ...this.vacio(), nombre: e.nombre, identificacion: e.identificacion, direccion: e.direccion || '', telefono: e.telefono || '', correo: e.correo || '' }; this.error = ''; this.modal = true; }
  async guardar() {
    this.error = ''; this.ocupado = true;
    try {
      const datos = await this.peticion(this.editando ? `/empresas/${this.editando.id}` : '/empresas', { method: this.editando ? 'PUT' : 'POST', body: JSON.stringify(this.formulario) });
      this.formulario.admin_password = ''; this.modal = false; this.aviso = datos.message; await this.cargar();
    } catch (error) { this.error = this.mensaje(error); } finally { this.ocupado = false; }
  }
  async cambiarEstado(e: Empresa) {
    const activa = e.estado !== 'activo';
    if (!confirm(`${activa ? '¿Reactivar' : '¿Suspender'} ${e.nombre}? No se borrará su historial.`)) return;
    this.error = ''; this.ocupado = true;
    try { const datos = await this.peticion(`/empresas/${e.id}/estado`, { method: 'PATCH', body: JSON.stringify({ activa }) }); this.aviso = datos.message; await this.cargar(); }
    catch (error) { this.error = this.mensaje(error); } finally { this.ocupado = false; }
  }
  async eliminar(e: Empresa) {
    const confirmacion = prompt(`Eliminar ${e.nombre} es irreversible. Se borrarán su administrador, conductores, viajes, encomiendas y datos asociados; las cuentas de pasajeros se conservan. La empresa debe estar suspendida y no tener servicios activos.\n\nEscribe su identificación exactamente para confirmar: ${e.identificacion}`);
    if (confirmacion === null) return;
    if (confirmacion !== e.identificacion) { this.error = 'La identificación no coincide. No se eliminó la empresa.'; return; }
    this.error = ''; this.ocupado = true;
    try { const datos = await this.peticion(`/empresas/${e.id}`, { method: 'DELETE', body: JSON.stringify({ confirmacion }) }); this.aviso = datos.message; await this.cargar(); }
    catch (error) { this.error = this.mensaje(error); } finally { this.ocupado = false; }
  }
  private mensaje(error: unknown) { return error instanceof Error ? error.message : 'No se pudo conectar al servidor.'; }
}
