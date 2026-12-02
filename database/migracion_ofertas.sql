CREATE TABLE IF NOT EXISTS public.oferta (
    id_oferta serial PRIMARY KEY,
    id_producto integer NOT NULL REFERENCES public.producto(id_producto) ON DELETE CASCADE,
    porcentaje_descuento numeric(5,2) NOT NULL CHECK (porcentaje_descuento > 0 AND porcentaje_descuento <= 100),
    fecha_inicio date NOT NULL,
    fecha_vencimiento date NOT NULL,
    estado boolean NOT NULL DEFAULT true,
    fecha_creacion timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT oferta_fechas_chk CHECK (fecha_vencimiento >= fecha_inicio)
);
CREATE INDEX IF NOT EXISTS idx_oferta_producto ON public.oferta(id_producto);
CREATE INDEX IF NOT EXISTS idx_oferta_vigencia ON public.oferta(fecha_inicio, fecha_vencimiento);
