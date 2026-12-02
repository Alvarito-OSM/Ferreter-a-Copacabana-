import { Injectable, signal } from '@angular/core';

export type TipoNotificacion = 'exito' | 'error' | 'aviso' | 'info';

export interface LineaNotificacion {
  etiqueta: string;
  valor: string;
}

export interface Confirmacion {
  titulo: string;
  mensaje: string;
  textoConfirmar: string;
  resolver: (ok: boolean) => void;
}

export interface Notificacion {
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string;
  lineas: LineaNotificacion[];
}

@Injectable({ providedIn: 'root' })
export class NotificacionService {
  readonly actual = signal<Notificacion | null>(null);
  readonly confirmacion = signal<Confirmacion | null>(null);
  private cola: Notificacion[] = [];
  private temporizador: any = null;

  exito(titulo: string, mensaje = '', lineas: LineaNotificacion[] = []): void {
    this.encolar({ tipo: 'exito', titulo, mensaje, lineas });
  }

  error(titulo: string, mensaje = ''): void {
    this.encolar({ tipo: 'error', titulo, mensaje, lineas: [] });
  }

  aviso(titulo: string, mensaje = ''): void {
    this.encolar({ tipo: 'aviso', titulo, mensaje, lineas: [] });
  }

  info(titulo: string, mensaje = ''): void {
    this.encolar({ tipo: 'info', titulo, mensaje, lineas: [] });
  }

  confirmar(titulo: string, mensaje = '', textoConfirmar = 'Eliminar'): Promise<boolean> {
    return new Promise<boolean>(resolver => {
      this.confirmacion.set({ titulo, mensaje, textoConfirmar, resolver });
    });
  }

  responderConfirmacion(ok: boolean): void {
    const c = this.confirmacion();
    this.confirmacion.set(null);
    if (c) c.resolver(ok);
  }

  mostrar(texto: string): void {
    const t = (texto || '').trim();
    const baja = t.toLowerCase();
    if (/^error|no se pudo|fall[oó]|rechaz/.test(baja)) {
      const limpio = t.replace(/^error( al [^:]+)?:?\s*/i, '');
      this.error(t.startsWith('Error') ? 'Ocurrió un error' : 'No se pudo completar', limpio || t);
    } else if (/(exito|éxito|correctamente|registrad|actualizad|anulad|ingresado|guardad|creado)/.test(baja)) {
      this.exito(t);
    } else {
      this.aviso(t);
    }
  }

  cerrar(): void {
    if (this.temporizador) { clearTimeout(this.temporizador); this.temporizador = null; }
    this.actual.set(this.cola.shift() ?? null);
    this.programarCierre();
  }

  private encolar(n: Notificacion): void {
    if (this.actual() === null) {
      this.actual.set(n);
      this.programarCierre();
    } else {
      this.cola.push(n);
    }
  }

  private programarCierre(): void {
    const n = this.actual();
    if (n && n.tipo === 'exito' && n.lineas.length === 0) {
      this.temporizador = setTimeout(() => this.cerrar(), 4000);
    }
  }
}
