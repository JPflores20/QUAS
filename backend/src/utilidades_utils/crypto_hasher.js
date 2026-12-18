/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * crypto_hasher.js
 * Utilidad criptográfica pura para cálculo de hash SHA-256 sin exponer claves.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

/**
 * Calcula la rotación a la derecha de un entero de 32 bits.
 * @param {number} valor_entero - Valor a rotar
 * @param {number} cantidad_rotacion - Bits a desplazar
 * @returns {number}
 */
function rotar_derecha(valor_entero, cantidad_rotacion) {
  return (valor_entero >>> cantidad_rotacion) | (valor_entero << (32 - cantidad_rotacion));
}

/**
 * Genera el hash criptográfico SHA-256 en formato hexadecimal de una cadena de texto.
 * Permite verificar contraseñas maestras sin guardar texto plano en el repositorio.
 * @param {string} texto_entrada - Cadena a procesar
 * @returns {string} Hash SHA-256 en minúsculas
 */
export function calcular_hash_sha256(texto_entrada) {
  if (typeof texto_entrada !== 'string') return '';

  const constante_palabra_maxima = Math.pow(2, 32);
  let resultado_hexadecimal = '';
  const palabras_bloque = [];
  const longitud_bits_cadena = texto_entrada.length * 8;
  let valores_hash = [];
  const constantes_k = [];
  let contador_primos = 0;
  const mapa_compuestos = {};

  for (let candidato_primo = 2; contador_primos < 64; candidato_primo += 1) {
    if (!mapa_compuestos[candidato_primo]) {
      for (let indice_multiplo = 0; indice_multiplo < 313; indice_multiplo += candidato_primo) {
        mapa_compuestos[indice_multiplo] = candidato_primo;
      }
      valores_hash[contador_primos] = (Math.pow(candidato_primo, 0.5) * constante_palabra_maxima) | 0;
      constantes_k[contador_primos] = (Math.pow(candidato_primo, 1 / 3) * constante_palabra_maxima) | 0;
      contador_primos += 1;
    }
  }

  valores_hash = valores_hash.slice(0, 8);
  let cadena_rellena = texto_entrada + '\x80';

  while ((cadena_rellena.length % 64) - 56) {
    cadena_rellena += '\x00';
  }

  for (let indice_caracter = 0; indice_caracter < cadena_rellena.length; indice_caracter += 1) {
    const codigo_caracter = cadena_rellena.charCodeAt(indice_caracter);
    palabras_bloque[indice_caracter >> 2] |= codigo_caracter << ((3 - indice_caracter) % 4) * 8;
  }

  palabras_bloque[palabras_bloque.length] = (longitud_bits_cadena / constante_palabra_maxima) | 0;
  palabras_bloque[palabras_bloque.length] = longitud_bits_cadena | 0;

  for (let indice_palabra = 0; indice_palabra < palabras_bloque.length;) {
    const sub_bloque_trabajo = palabras_bloque.slice(indice_palabra, indice_palabra += 16);
    const valores_hash_previos = valores_hash;
    valores_hash = valores_hash.slice(0, 8);

    for (let paso_ronda = 0; paso_ronda < 64; paso_ronda += 1) {
      const palabra_15 = sub_bloque_trabajo[paso_ronda - 15];
      const palabra_2 = sub_bloque_trabajo[paso_ronda - 2];
      const sigma_cero = rotar_derecha(palabra_15, 7) ^ rotar_derecha(palabra_15, 18) ^ (palabra_15 >>> 3);
      const sigma_uno = rotar_derecha(palabra_2, 17) ^ rotar_derecha(palabra_2, 19) ^ (palabra_2 >>> 10);
      const eleccion_ch = (valores_hash[4] & valores_hash[5]) ^ (~valores_hash[4] & valores_hash[6]);

      const valor_extendido = (paso_ronda < 16)
        ? sub_bloque_trabajo[paso_ronda]
        : (sub_bloque_trabajo[paso_ronda - 16] + sigma_cero + sub_bloque_trabajo[paso_ronda - 7] + sigma_uno) | 0;
      sub_bloque_trabajo[paso_ronda] = valor_extendido;

      const temporal_uno = valores_hash[7] + (rotar_derecha(valores_hash[4], 6) ^ rotar_derecha(valores_hash[4], 11) ^ rotar_derecha(valores_hash[4], 25)) + eleccion_ch + constantes_k[paso_ronda] + valor_extendido;
      const mayoria_maj = (valores_hash[0] & valores_hash[1]) ^ (valores_hash[0] & valores_hash[2]) ^ (valores_hash[1] & valores_hash[2]);
      const temporal_dos = (rotar_derecha(valores_hash[0], 2) ^ rotar_derecha(valores_hash[0], 13) ^ rotar_derecha(valores_hash[0], 22)) + mayoria_maj;

      valores_hash = [(temporal_uno + temporal_dos) | 0].concat(valores_hash);
      valores_hash[4] = (valores_hash[4] + temporal_uno) | 0;
    }

    for (let indice_registro = 0; indice_registro < 8; indice_registro += 1) {
      valores_hash[indice_registro] = (valores_hash[indice_registro] + valores_hash_previos[indice_registro]) | 0;
    }
  }

  for (let indice_final = 0; indice_final < 8; indice_final += 1) {
    for (let byte_posicion = 3; byte_posicion >= 0; byte_posicion -= 1) {
      const valor_byte = (valores_hash[indice_final] >> (8 * byte_posicion)) & 255;
      resultado_hexadecimal += (valor_byte < 16 ? '0' : '') + valor_byte.toString(16);
    }
  }

  return resultado_hexadecimal;
}
