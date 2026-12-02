import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificacionService } from '../../../core/services/notificacion.service';

@Component({
  selector: 'app-notificaciones',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './notificaciones.component.html',
  styleUrls: ['./notificaciones.component.css']
})
export class NotificacionesComponent {
  readonly servicio = inject(NotificacionService);

  icono(tipo: string): string {
    switch (tipo) {
      case 'exito': return 'bi-check-lg';
      case 'error': return 'bi-x-lg';
      case 'aviso': return 'bi-exclamation-lg';
      default: return 'bi-info-lg';
    }
  }
}
