import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface LineaAviso {
  etiqueta: string;
  valor: string;
}

@Component({
  selector: 'app-aviso-exito',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './aviso-exito.component.html',
  styleUrls: ['./aviso-exito.component.css']
})
export class AvisoExitoComponent {
  @Input() visible = false;
  @Input() titulo = 'Operación exitosa';
  @Input() mensaje = '';
  @Input() lineas: LineaAviso[] = [];
  @Input() textoBoton = 'Aceptar';
  @Output() cerrar = new EventEmitter<void>();
}
