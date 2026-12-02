import { Component, OnInit, inject } from '@angular/core';
import { NotificacionService } from '../../../core/services/notificacion.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-pos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './pos.html', // Asegúrate de que coincida con tu nombre de archivo
  styleUrls: ['./pos.css']   // Asegúrate de que coincida con tu nombre de archivo
})
export class PosComponent implements OnInit {
  private notif = inject(NotificacionService);
  
  productos: any[] = [];
  busqueda: string = '';
  categoriaFiltro: string = '';
  carrito: any[] = [];
  
  clientes: any[] = [];
  idCliente: number | null = null;
  metodoPago: string = 'EFECTIVO';
  montoRecibido: number = 0;
  
  subtotal: number = 0;
  total: number = 0;
  cambio: number = 0;

  apiUrl = 'http://localhost:8080/api';

  constructor(private http: HttpClient, private authService: AuthService) {}

  ngOnInit(): void {
    this.cargarProductos();
    this.cargarClientes();
  }

  cargarClientes() {
    this.http.get<any[]>(`${this.apiUrl}/clientes`).subscribe({
      next: (data) => {
        this.clientes = data.filter(c => c.estado !== false);
        if (this.clientes.length > 0 && this.idCliente === null) {
          this.idCliente = this.clientes[0].idCliente;
        }
      },
      error: (err) => console.error('Error cargando clientes', err)
    });
  }

  cargarProductos() {
    this.http.get<any[]>(`${this.apiUrl}/productos`).subscribe({
      next: (data) => this.productos = data,
      error: (err) => console.error('Error cargando productos', err)
    });
  }

  get categorias(): string[] {
    const nombres = this.productos
      .map(p => p.categoria?.nombre)
      .filter((n: string | undefined): n is string => !!n);
    return Array.from(new Set(nombres)).sort();
  }

  filtrarProductos() {
    const termino = this.busqueda.trim().toLowerCase();
    return this.productos.filter(p => {
      const coincideTexto = !termino
        || p.nombre.toLowerCase().includes(termino)
        || (p.codigoBarras ?? '').includes(termino);
      const coincideCategoria = !this.categoriaFiltro || p.categoria?.nombre === this.categoriaFiltro;
      return coincideTexto && coincideCategoria && p.estado !== false;
    });
  }

  seleccionarCategoria(nombre: string) {
    this.categoriaFiltro = nombre;
  }

  stockDe(producto: any): number {
    return producto.inventario?.stockActual ?? 0;
  }

  sinStock(producto: any): boolean {
    return this.stockDe(producto) <= 0;
  }

  get totalArticulos(): number {
    return this.carrito.reduce((acc, item) => acc + item.cantidad, 0);
  }

  get clienteSeleccionado(): any {
    return this.clientes.find(c => c.idCliente === this.idCliente) ?? null;
  }

  get montosRapidos(): number[] {
    const total = Math.ceil(this.total);
    const opciones = [total, 10, 20, 50, 100, 200].filter(m => m >= total && m > 0);
    return Array.from(new Set(opciones)).sort((a, b) => a - b).slice(0, 4);
  }

  fijarMonto(monto: number) {
    this.montoRecibido = monto;
    this.calcularCambio();
  }

  aumentar(index: number) {
    const item = this.carrito[index];
    const producto = this.productos.find(p => p.idProducto === item.idProducto);
    if (producto && item.cantidad + 1 > this.stockDe(producto)) {
      return this.notif.error('Stock máximo alcanzado', 'No hay más unidades disponibles de este producto.');
    }
    item.cantidad++;
    this.calcularTotales();
  }

  disminuir(index: number) {
    const item = this.carrito[index];
    if (item.cantidad > 1) {
      item.cantidad--;
    } else {
      this.carrito.splice(index, 1);
    }
    this.calcularTotales();
  }

  vaciarCarrito() {
    this.carrito = [];
    this.calcularTotales();
  }

  agregarAlCarrito(producto: any) {
    if (this.stockDe(producto) <= 0) {
      return this.notif.error('Producto sin stock', 'No hay unidades disponibles de este producto.');
    }
    const item = this.carrito.find(c => c.idProducto === producto.idProducto);
    if (item) {
      if (item.cantidad + 1 > this.stockDe(producto)) {
        return this.notif.error('Stock máximo alcanzado', 'No hay más unidades disponibles de este producto.');
      }
      item.cantidad++;
    } else {
      this.carrito.push({
        idProducto: producto.idProducto,
        nombre: producto.nombre,
        precioUnitario: producto.precioVenta,
        cantidad: 1
      });
    }
    this.calcularTotales();
  }

  quitarDelCarrito(index: number) {
    this.carrito.splice(index, 1);
    this.calcularTotales();
  }

  calcularTotales() {
    this.subtotal = this.carrito.reduce((acc, item) => acc + (item.precioUnitario * item.cantidad), 0);
    this.total = this.subtotal; // El total es igual al subtotal, sin IVA
    this.calcularCambio();
  }

  calcularCambio() {
    if (this.metodoPago === 'EFECTIVO' && this.montoRecibido > 0) {
      this.cambio = this.montoRecibido - this.total;
    } else {
      this.cambio = 0;
    }
  }

  finalizarVenta() {
    if (this.carrito.length === 0) return this.notif.aviso('Carrito vacío', 'Agrega al menos un producto para registrar la venta.');

    const idEmpleado = this.authService.getId();
    if (idEmpleado === null) return this.notif.aviso('Sesión no válida', 'Vuelve a iniciar sesión como empleado para registrar ventas.');
    if (this.idCliente === null) return this.notif.aviso('Falta el cliente', 'Selecciona un cliente para continuar.');

    const ventaData = {
      idCliente: this.idCliente,
      idEmpleado: idEmpleado,
      metodoPago: this.metodoPago,
      montoRecibido: this.montoRecibido,
      detalles: this.carrito.map(c => ({
        idProducto: c.idProducto,
        cantidad: c.cantidad
      }))
    };

    this.http.post(`${this.apiUrl}/ventas`, ventaData).subscribe({
      next: (res: any) => {
        const cambio = this.metodoPago === 'EFECTIVO' ? Math.max(this.cambio, 0) : 0;
        this.notif.exito('Venta registrada con éxito', 'El stock fue actualizado.', [
          { etiqueta: 'N° de venta', valor: '#' + (res.idVenta ?? '') },
          { etiqueta: 'Método de pago', valor: this.metodoPago },
          { etiqueta: 'Total', valor: 'Bs. ' + Number(res.total).toFixed(2) },
          { etiqueta: 'Cambio', valor: 'Bs. ' + cambio.toFixed(2) }
        ]);
        this.limpiarFormulario();
      },
      error: (err) => {
        this.notif.error('No se pudo registrar la venta', typeof err.error === 'string' ? err.error : 'Verifica el stock disponible e inténtalo de nuevo.');
      }
    });
  }

  limpiarFormulario() {
    this.carrito = [];
    this.subtotal = 0;
    this.total = 0;
    this.montoRecibido = 0;
    this.cambio = 0;
    this.cargarProductos(); 
  }
}
