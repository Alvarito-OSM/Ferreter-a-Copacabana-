package com.ferreteria.copacabana.repository;

import com.ferreteria.copacabana.model.Oferta;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface OfertaRepository extends JpaRepository<Oferta, Integer> {

    List<Oferta> findByEstadoTrueAndFechaInicioLessThanEqualAndFechaVencimientoGreaterThanEqual(
            LocalDate inicio, LocalDate vencimiento);

    List<Oferta> findByIdProductoOrderByFechaInicioDesc(Integer idProducto);
}
