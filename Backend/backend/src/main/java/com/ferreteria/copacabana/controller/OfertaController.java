package com.ferreteria.copacabana.controller;

import com.ferreteria.copacabana.model.Oferta;
import com.ferreteria.copacabana.repository.OfertaRepository;
import com.ferreteria.copacabana.repository.ProductoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/ofertas")
public class OfertaController {

    @Autowired
    private OfertaRepository ofertaRepository;

    @Autowired
    private ProductoRepository productoRepository;

    @GetMapping("/vigentes")
    public List<Oferta> vigentes() {
        LocalDate hoy = LocalDate.now();
        return ofertaRepository
                .findByEstadoTrueAndFechaInicioLessThanEqualAndFechaVencimientoGreaterThanEqual(hoy, hoy);
    }

    @GetMapping
    public List<Oferta> listar() {
        return ofertaRepository.findAll();
    }

    @GetMapping("/producto/{idProducto}")
    public List<Oferta> porProducto(@PathVariable Integer idProducto) {
        return ofertaRepository.findByIdProductoOrderByFechaInicioDesc(idProducto);
    }

    @PostMapping
    public ResponseEntity<?> crear(@RequestBody Oferta oferta) {
        oferta.setIdOferta(null);
        return guardar(oferta);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> actualizar(@PathVariable Integer id, @RequestBody Oferta oferta) {
        if (!ofertaRepository.existsById(id)) return ResponseEntity.notFound().build();
        oferta.setIdOferta(id);
        return guardar(oferta);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer id) {
        if (!ofertaRepository.existsById(id)) return ResponseEntity.notFound().build();
        ofertaRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private ResponseEntity<?> guardar(Oferta o) {
        if (o.getIdProducto() == null || !productoRepository.existsById(o.getIdProducto())) {
            return ResponseEntity.badRequest().body(Map.of("message", "El producto no existe"));
        }
        if (o.getFechaInicio() == null || o.getFechaVencimiento() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Indica la fecha de inicio y de vencimiento"));
        }
        if (o.getFechaVencimiento().isBefore(o.getFechaInicio())) {
            return ResponseEntity.badRequest().body(Map.of("message", "La fecha de vencimiento no puede ser anterior a la de inicio"));
        }
        BigDecimal p = o.getPorcentajeDescuento();
        if (p == null || p.signum() <= 0 || p.compareTo(new BigDecimal("100")) > 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "El descuento debe estar entre 1 y 100"));
        }
        return ResponseEntity.ok(ofertaRepository.save(o));
    }
}
