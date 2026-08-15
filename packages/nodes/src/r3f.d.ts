/**
 * R3F JSX intrinsic element declarations for three.js primitives.
 * Same reason as packages/viewer/src/r3f.d.ts: composite tsc --build
 * does not reliably see @react-three/fiber's JSX augmentations.
 */

export {}

interface ThreeJSXElements {
  group: any
  scene: any
  boxGeometry: any
  planeGeometry: any
  circleGeometry: any
  cylinderGeometry: any
  sphereGeometry: any
  extrudeGeometry: any
  shapeGeometry: any
  bufferGeometry: any
  edgesGeometry: any
  ringGeometry: any
  mesh: any
  instancedMesh: any
  line: any
  lineSegments: any
  lineLoop: any
  points: any
  meshStandardMaterial: any
  meshBasicMaterial: any
  meshPhongMaterial: any
  meshLambertMaterial: any
  meshPhysicalMaterial: any
  meshNormalMaterial: any
  shadowMaterial: any
  lineBasicMaterial: any
  lineBasicNodeMaterial: any
  lineDashedMaterial: any
  pointsMaterial: any
  shaderMaterial: any
  rawShaderMaterial: any
  spriteMaterial: any
  ambientLight: any
  directionalLight: any
  pointLight: any
  spotLight: any
  hemisphereLight: any
  rectAreaLight: any
  perspectiveCamera: any
  orthographicCamera: any
  gridHelper: any
  axesHelper: any
  arrowHelper: any
  sprite: any
  lOD: any
  fog: any
  color: any
  bufferAttribute: any
  instancedBufferAttribute: any
  primitive: any
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements extends ThreeJSXElements {}
  }
}

declare module 'react/jsx-runtime' {
  namespace JSX {
    interface IntrinsicElements extends ThreeJSXElements {}
  }
}

declare module 'react/jsx-dev-runtime' {
  namespace JSX {
    interface IntrinsicElements extends ThreeJSXElements {}
  }
}
