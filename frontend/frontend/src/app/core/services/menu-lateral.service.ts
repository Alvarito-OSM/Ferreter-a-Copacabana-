import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class MenuLateralService {
  private readonly clave = 'menuLateralVisible';
  readonly visible = signal<boolean>(this.leer());

  alternar(): void {
    const nuevo = !this.visible();
    this.visible.set(nuevo);
    try { localStorage.setItem(this.clave, nuevo ? '1' : '0'); } catch { }
  }

  private leer(): boolean {
    try { return localStorage.getItem(this.clave) !== '0'; } catch { return true; }
  }
}
