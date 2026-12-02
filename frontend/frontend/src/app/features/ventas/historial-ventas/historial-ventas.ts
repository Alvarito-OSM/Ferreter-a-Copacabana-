import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { NotificacionService } from '../../../core/services/notificacion.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-historial-ventas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './historial-ventas.html',
  styleUrls: ['./historial-ventas.css']
})
export class HistorialVentasComponent implements OnInit {
  private notif = inject(NotificacionService);
  
  ventas: any[] = []; 
  cargando: boolean = true;
  apiUrl = 'http://localhost:8080/api';

  totalUnidadesStock: number = 0;

  ventaSeleccionada: any = null;
  detallesVentaSeleccionada: any[] = [];
  textoBusqueda: string = '';
  filtroEstado: string = 'TODAS';
  modalDetalleAbierto: boolean = false; 
  modalQrAbierto: boolean = false;

  modalAbierto: boolean = false;
  productos: any[] = [];
  productosFiltrados: any[] = [];
  clientes: any[] = [];
  carrito: any[] = [];
  
  busquedaCliente: string = '';
  clientesFiltrados: any[] = [];
  mostrarDropdownClientes: boolean = false;
  idCliente: number | null = null;
  clienteSeleccionado: any = null;

  busquedaProducto: string = '';
  
  metodoPago: 'EFECTIVO' | 'QR' = 'EFECTIVO';
  montoRecibido: number = 0;
  cambio: number = 0;
  
  total: number = 0;

  creandoCliente: boolean = false;
  nuevoCliente: any = { nombre: '', apellido: '', cedulaNit: '', telefono: '' };

  constructor(
    private http: HttpClient, 
    public authService: AuthService,
    private cdRef: ChangeDetectorRef 
  ) {}

  ngOnInit(): void {
    this.cargarVentas();
    this.cargarClientes();
    this.cargarProductos(); 
  }

  cargarVentas() {
    this.cargando = true;
    this.http.get<any[]>(`${this.apiUrl}/ventas`).subscribe({
      next: (data) => {
        this.ventas = data.reverse(); 
        this.cargando = false; 
        this.cdRef.detectChanges(); 
      },
      error: (err) => {
        console.error('Error al cargar ventas:', err);
        this.cargando = false; 
        this.cdRef.detectChanges();
      }
    });
  }

  verDetalle(venta: any) {
    this.ventaSeleccionada = venta;
    this.modalDetalleAbierto = true;
    this.http.get<any[]>(`${this.apiUrl}/ventas/${venta.idVenta}/detalles`).subscribe({
      next: (detalles) => {
        this.detallesVentaSeleccionada = detalles;
        this.cdRef.detectChanges();
      },
      error: (err) => console.error('Error al cargar detalles', err)
    });
  }

  cerrarModalDetalle() {
    this.modalDetalleAbierto = false;
    this.ventaSeleccionada = null;
    this.detallesVentaSeleccionada = [];
  }

  get ventasFiltradas() {
    return this.ventas.filter(v => {
      const clienteNombre = this.obtenerNombreCliente(v.idCliente).toLowerCase();
      const matchBusqueda = this.textoBusqueda === '' || 
                            v.idVenta.toString().includes(this.textoBusqueda) || 
                            clienteNombre.includes(this.textoBusqueda.toLowerCase());
      const matchEstado = this.filtroEstado === 'TODAS' || v.estado === this.filtroEstado;
      return matchBusqueda && matchEstado;
    });
  }

  anularVenta(idVenta: number) {
    this.notif.confirmar('Anular venta', '¿Anular esta venta? El stock será devuelto.', 'Anular').then(ok => {
    if (!ok) return;
    this.http.put(`${this.apiUrl}/ventas/${idVenta}/anular`, {}).subscribe({
      next: () => {
        this.notif.exito('Venta anulada', 'La venta fue anulada y el stock fue devuelto al inventario.');
        this.cargarVentas();
        this.cargarProductos();
      },
      error: (err) => this.notif.error('No se pudo anular la venta', err.message)
    });
    });
  }

  esAdmin(): boolean {
    return (this.authService.getRol() || '').includes('ADMIN');
  }

  abrirModal() {
    this.modalAbierto = true;
    this.limpiarPOS();
  }

  cerrarModal() {
    this.modalAbierto = false;
  }

  cargarProductos() {
    forkJoin({
      productos: this.http.get<any[]>(`${this.apiUrl}/productos`),
      inventarios: this.http.get<any[]>(`${this.apiUrl}/inventario`)
    }).subscribe({
      next: (data) => {
        this.productos = data.productos.map(prod => {
          const inv = data.inventarios.find(i => i.producto?.idProducto === prod.idProducto);
          return { ...prod, inventario: inv || null };
        }).filter(p => p.estado);

        this.filtrarProductos(); 
        
        this.totalUnidadesStock = this.productos.reduce((acc, prod) => {
          return acc + (prod.inventario?.stockActual || 0);
        }, 0);
        
        this.cdRef.detectChanges();
      },
      error: (err) => console.error('Error al cargar productos e inventario', err)
    });
  }

  cargarClientes() {
    this.http.get<any[]>(`${this.apiUrl}/clientes`).subscribe(data => {
      this.clientes = data;
      this.clientesFiltrados = data;
      this.cdRef.detectChanges();
    });
  }

  filtrarClientes() {
    const term = this.busquedaCliente.toLowerCase().trim();
    if (!term) {
      this.clientesFiltrados = this.clientes;
    } else {
      this.clientesFiltrados = this.clientes.filter(c => 
        c.nombre.toLowerCase().includes(term) || 
        (c.apellido && c.apellido.toLowerCase().includes(term)) ||
        c.cedulaNit.includes(term)
      );
    }
  }

  seleccionarCliente(c: any) {
    this.idCliente = c.idCliente;
    this.clienteSeleccionado = c;
    this.busquedaCliente = `${c.nombre} ${c.apellido || ''}`;
    this.mostrarDropdownClientes = false;
  }

  filtrarProductos() {
    if (!this.busquedaProducto) {
      this.productosFiltrados = this.productos;
      return;
    }
    const term = this.busquedaProducto.toLowerCase();
    this.productosFiltrados = this.productos.filter(p => 
      p.nombre.toLowerCase().includes(term) || 
      (p.codigoBarras && p.codigoBarras.includes(term))
    );
  }

  agregarAlCarrito(producto: any) {
    const stockDisponible = producto.inventario?.stockActual || 0;
    if (stockDisponible <= 0) return this.notif.error('Producto sin stock', 'No hay unidades disponibles de este producto.');

    const item = this.carrito.find(c => c.idProducto === producto.idProducto);
    if (item) {
      if (item.cantidad + 1 > stockDisponible) return this.notif.error('Stock máximo alcanzado', 'No hay más unidades disponibles de este producto.');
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
    this.total = this.carrito.reduce((acc, item) => acc + (item.precioUnitario * item.cantidad), 0);
    this.calcularCambio(); 
  }

  calcularCambio() {
    if (this.metodoPago === 'EFECTIVO' && this.montoRecibido > 0) {
      this.cambio = this.montoRecibido - this.total;
    } else {
      this.cambio = 0;
    }
  }

  guardarNuevoCliente() {
    if (!this.nuevoCliente.nombre || !this.nuevoCliente.cedulaNit) {
      return this.notif.aviso('Datos incompletos', 'El nombre y la Cédula/NIT son obligatorios.');
    }
    this.http.post(`${this.apiUrl}/clientes`, this.nuevoCliente).subscribe({
      next: (res: any) => {
        this.notif.exito('Cliente registrado', 'El cliente fue añadido y quedó seleccionado para la venta.');
        this.cargarClientes();
        this.idCliente = res.idCliente; 
        this.clienteSeleccionado = res;
        this.busquedaCliente = res.nombre;
        this.creandoCliente = false;
        this.nuevoCliente = { nombre: '', apellido: '', cedulaNit: '', telefono: '' };
      },
      error: () => this.notif.error('No se pudo registrar el cliente', 'Revisa los datos e inténtalo de nuevo.')
    });
  }

  finalizarVenta() {
    if (this.carrito.length === 0) return this.notif.aviso('Carrito vacío', 'Agrega al menos un producto para registrar la venta.');
    if (!this.idCliente) return this.notif.aviso('Falta el cliente', 'Selecciona o registra un cliente para continuar.');

    const idEmpleadoLogueado = this.authService.getId();
    if (!idEmpleadoLogueado) {
      return this.notif.error('Sesión no válida', 'No se pudo identificar al empleado. Vuelve a iniciar sesión.');
    }

    if (this.metodoPago === 'EFECTIVO' && this.montoRecibido < this.total) {
      return this.notif.aviso('Monto insuficiente', 'El monto recibido es menor al total de la venta.');
    }

    const ventaData = {
      idCliente: Number(this.idCliente),
      idEmpleado: Number(idEmpleadoLogueado), 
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
        this.cerrarModal();
        this.cargarVentas(); 
        this.cargarProductos();
      },
      error: (err) => this.notif.error('No se pudo registrar la venta', err.error?.message || 'Verifica el stock disponible e inténtalo de nuevo.')
    });
  }

  limpiarPOS() {
    this.carrito = [];
    this.total = 0;
    this.idCliente = null;
    this.clienteSeleccionado = null;
    this.busquedaCliente = '';
    this.busquedaProducto = '';
    this.creandoCliente = false;
    this.metodoPago = 'EFECTIVO';
    this.montoRecibido = 0;
    this.cambio = 0;
  }

  calcularTotalVentas(): number {
    if (!this.ventas) return 0; 
    return this.ventas
      .filter(v => v.estado === 'COMPLETADA')
      .reduce((acc, v) => acc + Number(v.total), 0);
  }

  ventasCompletadas(): number {
    if (!this.ventas) return 0; 
    return this.ventas.filter(v => v.estado === 'COMPLETADA').length;
  }

  calcularTicketPromedio(): number {
    const total = this.calcularTotalVentas();
    const cantidad = this.ventasCompletadas();
    return cantidad > 0 ? (total / cantidad) : 0;
  }

  obtenerNombreCliente(idCliente: number): string {
    if (!this.clientes || this.clientes.length === 0) return 'Cargando...';
    const cliente = this.clientes.find(c => c.idCliente === idCliente);
    if (cliente) return `${cliente.nombre} ${cliente.apellido || ''}`.trim();
    return 'Cliente Desconocido';
  }
}
