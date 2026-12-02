import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { NotificacionService } from '../../core/services/notificacion.service';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { CategoriaService } from '../../core/services/categoria.service';
import { AuthService } from '../../core/services/auth.service';
import { Categoria } from '../../core/models/categoria';

@Component({
  selector: 'app-categorias',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './categorias.component.html',
  styleUrls: ['./categorias.component.css']
})
export class CategoriasComponent implements OnInit {
  private notif = inject(NotificacionService);
  readonly esAdmin = inject(AuthService).isAdministrador();
  categorias: Categoria[] = [];
  categoriasFiltradas: Categoria[] = [];
  formCategoria: FormGroup;
  esEdicion = false;
  idEdicion?: number;
  mostrarFormulario = false;
  busqueda = '';
  mensajeExito = '';

  constructor(
    private categoriaService: CategoriaService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef
  ) {
    this.formCategoria = this.fb.group({
      nombre: ['', Validators.required],
      descripcion: ['']
    });
  }

  ngOnInit(): void {
    this.cargarCategorias();
  }

  cargarCategorias(): void {
    this.categoriaService.obtenerCategorias().subscribe({
      next: (data: Categoria[]) => {
        this.categorias = data;
        this.categoriasFiltradas = data;
        this.cdr.detectChanges();
      },
      error: (err: any) => console.error('Error al cargar categorías', err)
    });
  }

  buscar(): void {
    if (!this.busqueda.trim()) {
      this.categoriasFiltradas = this.categorias;
      return;
    }
    const busquedaLower = this.busqueda.toLowerCase();
    this.categoriasFiltradas = this.categorias.filter(c => 
      c.nombre.toLowerCase().includes(busquedaLower)
    );
    this.cdr.detectChanges();
  }

  abrirFormulario(categoria?: Categoria): void {
    this.mostrarFormulario = true;
    if (categoria) {
      this.esEdicion = true;
      this.idEdicion = categoria.idCategoria;
      this.formCategoria.patchValue({
        nombre: categoria.nombre,
        descripcion: categoria.descripcion
      });
    } else {
      this.esEdicion = false;
      this.idEdicion = undefined;
      this.formCategoria.reset();
    }
  }

  cerrarFormulario(): void {
    this.mostrarFormulario = false;
    this.formCategoria.reset();
  }

  guardar(): void {
    if (this.formCategoria.invalid) return;

    const valores = this.formCategoria.value;

    if (this.esEdicion && this.idEdicion) {
      this.categoriaService.actualizar(this.idEdicion, valores).subscribe({
        next: () => this.finalizarGuardado('Categoría actualizada correctamente'),
        error: (err: any) => this.notif.mostrar('Error al actualizar: ' + (err.error?.message || 'Revisa la consola'))
      });
    } else {
      this.categoriaService.crear(valores).subscribe({
        next: () => this.finalizarGuardado('Categoría creada correctamente'),
        error: (err: any) => this.notif.mostrar('Error al crear: ' + (err.error?.message || 'Revisa la consola'))
      });
    }
  }

  finalizarGuardado(mensaje: string): void {
    this.mensajeExito = mensaje;
    this.cerrarFormulario();
    this.cargarCategorias();
    setTimeout(() => this.mensajeExito = '', 3000);
  }

  eliminar(id?: number): void {
    if (id) {
      this.notif.confirmar('Eliminar categoría', '¿Estás seguro de eliminar esta categoría?').then(ok => {
      if (!ok) return;
      this.categoriaService.eliminar(id).subscribe({
        next: () => {
          this.mensajeExito = 'Categoría eliminada correctamente';
          this.cargarCategorias();
          setTimeout(() => this.mensajeExito = '', 3000);
        },
        error: (err: any) => this.notif.mostrar('Error al eliminar: ' + (err.error?.message || 'Error del servidor'))
      });
      });
    }
  }
}
