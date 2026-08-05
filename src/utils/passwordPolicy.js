/*
 passwordPolicy
 Política de contraseñas del registro.

 Es un espejo de src/utils/validation.ts del backend: si una regla cambia allá,
 tiene que cambiar aquí. Esta copia existe para poder mostrarle al usuario qué le
 falta mientras escribe; la que realmente protege la cuenta es la del servidor.
*/

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 64

export const passwordRules = [
  {
    id: 'length',
    label: `Al menos ${PASSWORD_MIN_LENGTH} caracteres`,
    test: (value) => value.length >= PASSWORD_MIN_LENGTH,
  },
  {
    id: 'lower',
    label: 'Una letra minúscula',
    test: (value) => /[a-z]/.test(value),
  },
  {
    id: 'upper',
    label: 'Una letra mayúscula',
    test: (value) => /[A-Z]/.test(value),
  },
  {
    id: 'number',
    label: 'Un número',
    test: (value) => /[0-9]/.test(value),
  },
  {
    id: 'symbol',
    label: 'Un símbolo (! @ # $ %)',
    test: (value) => /[^A-Za-z0-9]/.test(value),
  },
]

// Estado de cada regla para pintar la lista de requisitos.
export function checkPassword(value = '') {
  return passwordRules.map((rule) => ({
    id: rule.id,
    label: rule.label,
    ok: rule.test(value),
  }))
}

export function isPasswordValid(value = '') {
  return value.length <= PASSWORD_MAX_LENGTH && passwordRules.every((rule) => rule.test(value))
}

/*
 Fuerza de 0 a 5 según cuántas reglas cumple, con una etiqueta legible.
 No es un medidor de entropía: es una señal visual de progreso.
*/
export function getPasswordStrength(value = '') {
  const passed = passwordRules.filter((rule) => rule.test(value)).length

  if (!value) return { score: 0, label: '', tone: 'empty' }
  if (passed <= 2) return { score: passed, label: 'Débil', tone: 'weak' }
  if (passed <= 4) return { score: passed, label: 'Aceptable', tone: 'medium' }

  return { score: passed, label: 'Segura', tone: 'strong' }
}

// Primer requisito que falta, con el mismo texto que devolvería el backend.
export function getPasswordError(value = '') {
  if (!value) return 'La contraseña es obligatoria.'

  if (value.length > PASSWORD_MAX_LENGTH) {
    return `La contraseña no puede superar los ${PASSWORD_MAX_LENGTH} caracteres.`
  }

  const failed = passwordRules.find((rule) => !rule.test(value))

  return failed ? `Falta un requisito de la contraseña: ${failed.label.toLowerCase()}.` : ''
}

export function isEmailValid(value = '') {
  return /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(value.trim())
}
