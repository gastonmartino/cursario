// Las piezas de Three.js que usa Shaders.astro. Importarlas por nombre desde
// un módulo propio (en lugar de todo 'three') deja afuera del paquete lo que
// no se usa.
export {
  WebGLRenderer,
  OrthographicCamera,
  PlaneGeometry,
  TextureLoader,
  Vector2,
  Vector3,
  Vector4,
  Scene,
  Mesh,
  ShaderMaterial,
  NearestFilter,
  DataTexture,
  RGBAFormat,
  RepeatWrapping,
} from 'three';
