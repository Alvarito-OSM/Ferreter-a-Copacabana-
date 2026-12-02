import { Component, OnInit, inject } from '@angular/core';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EmpleadoService } from '../../../../core/services/empleado.service';

@Component({
  selector: 'app-empleado-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './empleado-form.component.html',
  styleUrls: ['./empleado-form.component.css']
})
export class EmpleadoFormComponent implements OnInit {
  private notif = inject(NotificacionService);
  formEmpleado: FormGroup;
  esEdicion: boolean = false;
  idEmpleado?: number;

  constructor(
    private fb: FormBuilder,
    private empleadoService: EmpleadoService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.formEmpleado = this.fb.group({
      nombres: ['', Validators.required],
      apellidos: ['', Validators.required],
      ci: ['', Validators.required],
      telefono: [''],
      email: ['', [Validators.email]],
      cargo: ['', Validators.required],
      estado: [true],
      usuario: ['', Validators.required],
      contrasena: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.idEmpleado = +idParam;
      this.esEdicion = true;
      
      // Si estamos editando, la contraseña no es obligatoria
      this.formEmpleado.get('contrasena')?.clearValidators();
      this.formEmpleado.get('contrasena')?.updateValueAndValidity();

      this.empleadoService.obtenerEmpleadoPorId(this.idEmpleado).subscribe((emp) => {
        this.formEmpleado.patchValue({
          nombres: emp.nombre,
          apellidos: emp.apellido,
          ci: emp.cedula,
          telefono: emp.telefono,
          email: emp.email,
          cargo: emp.cargo,
          estado: emp.estado,
          usuario: emp.usuario,
          contrasena: '' // No mostramos la contraseña encriptada
        });
      });
    }
  }

  guardar(): void {
    if (this.formEmpleado.invalid) return;

    const valores = { ...this.formEmpleado.value };
    valores.usuario = (valores.usuario || '').trim();
    valores.ci = (valores.ci || '').toString().trim();
    
    const datos: any = {
      nombre: valores.nombres,
      apellido: valores.apellidos,
      cedula: valores.ci,
      telefono: valores.telefono,
      email: valores.email,
      cargo: valores.cargo,
      estado: valores.estado,
      usuario: valores.usuario,
      fechaIngreso: new Date().toISOString().split('T')[0],
      administrador: { idAdministrador: 1 }
    };

    // Solo enviamos la contraseña si escribió una nueva
    if (valores.contrasena) {
      datos.contrasena = valores.contrasena;
    }

    if (this.esEdicion && this.idEmpleado) {
      this.empleadoService.actualizarEmpleado(this.idEmpleado, datos).subscribe({
        next: () => this.router.navigate(['/admin/empleados'], { state: { editado: true } }),
        error: (err) => this.notif.error('No se pudo actualizar el empleado', this.motivoError(err))
      });
    } else {
      this.empleadoService.crearEmpleado(datos).subscribe({
        next: () => this.router.navigate(['/admin/empleados'], { state: { creado: true } }),
        error: (err) => this.notif.error('No se pudo crear el empleado', this.motivoError(err))
      });
    }
  }

  private motivoError(err: any): string {
    if (err?.error?.message) return err.error.message;
    switch (err?.status) {
      case 0: return 'No hay conexión con el servidor. Verifica que el backend esté en ejecución.';
      case 401:
      case 403: return 'Tu sesión expiró o no tienes permiso. Cierra sesión e ingresa de nuevo como administrador.';
      case 400: return 'Algún dato es inválido o falta. Revisa el formulario.';
      case 409:
      case 500: return 'No se pudo guardar. Es probable que la cédula o el usuario ya estén registrados en otro empleado.';
      default: return 'Error del servidor (' + (err?.status ?? '?') + '). Revisa la consola del backend.';
    }
  }
}
