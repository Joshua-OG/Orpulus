// Source of js/vendor/three.min.js: only the parts of three.js the site uses.
// To rebuild after adding an export (from any folder outside the site):
//   npm i three@0.187.0 esbuild
//   npx esbuild three-entry.js --bundle --minify --format=esm --legal-comments=inline --outfile=three.min.js
export {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, LineSegments, Line, Points, Sprite,
  BufferGeometry, BufferAttribute, Float32BufferAttribute, BoxGeometry, PlaneGeometry, CylinderGeometry,
  SphereGeometry, LatheGeometry, ExtrudeGeometry, TorusGeometry, CircleGeometry, RingGeometry,
  Shape, Path, Vector2, Vector3, Quaternion, Matrix4, Euler, Color, Fog, Raycaster,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, LineBasicMaterial, SpriteMaterial, PointsMaterial,
  DirectionalLight, HemisphereLight, PointLight, SpotLight, PMREMGenerator, CanvasTexture,
  SRGBColorSpace, ACESFilmicToneMapping, NeutralToneMapping, PCFSoftShadowMap, PCFShadowMap,
  AdditiveBlending, DoubleSide, BackSide, DynamicDrawUsage, MathUtils,
} from 'three';
