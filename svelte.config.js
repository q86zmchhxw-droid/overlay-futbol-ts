// Configuración de Svelte (la usan la compilación y la revisión de tipos).
export default {
  compilerOptions: {
    // Las etiquetas <label> del marcado heredado no están unidas a su campo con "for": se ignora ese aviso
    // hasta que cada sección pase a ser un componente con su propia lógica.
    warningFilter: w => w.code !== 'a11y_label_has_associated_control',
  },
};
