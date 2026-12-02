import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Oferta {
  idOferta?: number;
  idProducto: number;
  porcentajeDescuento: number;
  fechaInicio: string;
  fechaVencimiento: string;
  estado: boolean;
}

@Injectable({ providedIn: 'root' })
export class OfertaService {
  private apiUrl = 'http://localhost:8080/api/ofertas';

  constructor(private http: HttpClient) { }

  vigentes(): Observable<Oferta[]> {
    return this.http.get<Oferta[]>(`${this.apiUrl}/vigentes`);
  }

  listar(): Observable<Oferta[]> {
    return this.http.get<Oferta[]>(this.apiUrl);
  }

  crear(oferta: Oferta): Observable<Oferta> {
    return this.http.post<Oferta>(this.apiUrl, oferta);
  }

  actualizar(id: number, oferta: Oferta): Observable<Oferta> {
    return this.http.put<Oferta>(`${this.apiUrl}/${id}`, oferta);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
