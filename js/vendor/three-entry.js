// Source of js/vendor/three.min.js: only the parts of three.js the site uses.
// To rebuild after adding an export (from any folder outside the site):
//   npm i three@0.187.0 esbuild
//   npx esbuild three-entry.js --bundle --minify --format=esm --legal-comments=inline --outfile=three.min.js
export {
  WebGLRenderer, WebGLRenderTarget, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, LineSegments, Line, Points, Sprite,
  BufferGeometry, BufferAttribute, Float32BufferAttribute, BoxGeometry, PlaneGeometry, CylinderGeometry,
  SphereGeometry, LatheGeometry, ExtrudeGeometry, TorusGeometry, CircleGeometry, RingGeometry,
  Shape, Path, Vector2, Vector3, Quaternion, Matrix4, Euler, Color, Fog, Raycaster,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, LineBasicMaterial, SpriteMaterial, PointsMaterial,
  DirectionalLight, HemisphereLight, PointLight, SpotLight, PMREMGenerator, CanvasTexture, TextureLoader,
  SRGBColorSpace, ACESFilmicToneMapping, AgXToneMapping, NeutralToneMapping, PCFSoftShadowMap, PCFShadowMap,
  AdditiveBlending, DoubleSide, BackSide, DynamicDrawUsage, RepeatWrapping, HalfFloatType,
  EquirectangularReflectionMapping, MathUtils,
} from 'three';
export { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
export { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
export { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
export { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
export { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
