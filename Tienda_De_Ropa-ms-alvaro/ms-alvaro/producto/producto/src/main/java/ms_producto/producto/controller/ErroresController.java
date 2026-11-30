package ms_producto.producto.controller;

import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class ErroresController {

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> argumentoInvalido(IllegalArgumentException error) {
        String mensaje = error.getMessage() != null ? error.getMessage() : "Parámetro inválido.";
        return ResponseEntity.badRequest().body(Map.of("mensaje", mensaje));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> cuerpoInvalido(HttpMessageNotReadableException error) {
        return ResponseEntity.badRequest().body(Map.of("mensaje", "El formato de los datos enviados no es válido."));
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, String>> tipoInvalido(MethodArgumentTypeMismatchException error) {
        return ResponseEntity.badRequest().body(Map.of("mensaje", "El identificador o parámetro proporcionado no tiene un formato válido."));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> errorControlado(ResponseStatusException error) {
        String mensaje = error.getReason() != null ? error.getReason() : "Error al procesar el producto.";
        return ResponseEntity.status(error.getStatusCode()).body(Map.of("mensaje", mensaje));
    }
}
