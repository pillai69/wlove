import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { Float, OrbitControls, Sparkles } from '@react-three/drei'
import { gsap } from 'gsap'
import * as THREE from 'three'

const petalLayers = [
  { count: 15, radius: 0.16, width: 0.39, length: 0.95, depth: 0.11, z: -0.07 },
  { count: 12, radius: 0.11, width: 0.35, length: 0.79, depth: 0.1, z: 0.03 },
  { count: 9, radius: 0.055, width: 0.29, length: 0.63, depth: 0.09, z: 0.14 },
]
const petalPalette = ['#ed668e', '#ff9bb2', '#de507b', '#ffc0c6', '#f27c9d']

class SrgbTextureLoader extends THREE.TextureLoader {
  load(url, onLoad, onProgress, onError) {
    return super.load(
      url,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace
        texture.needsUpdate = true
        onLoad?.(texture)
      },
      onProgress,
      onError,
    )
  }
}

function makePetalGeometry(width, length, thickness) {
  const uSegments = 32
  const vSegments = 20
  const rowSize = vSegments + 1
  const positions = []
  const indices = []

  for (const back of [false, true]) {
    const offset = positions.length / 3
    for (let uIndex = 0; uIndex <= uSegments; uIndex += 1) {
      const u = uIndex / uSegments
      const longitudinal = Math.sin(Math.PI * u) ** 0.72
      const halfWidth = width * longitudinal * (0.74 + u * 0.34)
      for (let vIndex = 0; vIndex <= vSegments; vIndex += 1) {
        const v = (vIndex / vSegments) * 2 - 1
        const crossSection = 1 - v * v
        const curve = Math.sin(Math.PI * u)
        const cup = crossSection * thickness * curve
        const ridge = Math.exp(-v * v * 20) * thickness * 0.17 * curve
        const backOffset = back ? -0.035 - thickness * 0.32 * curve : 0
        positions.push(
          v * halfWidth,
          u * length,
          thickness * 0.3 * curve + cup + ridge + backOffset,
        )
      }
    }

    for (let uIndex = 0; uIndex < uSegments; uIndex += 1) {
      for (let vIndex = 0; vIndex < vSegments; vIndex += 1) {
        const a = offset + uIndex * rowSize + vIndex
        const b = a + rowSize
        const c = b + 1
        const d = a + 1
        if (back) indices.push(a, b, d, b, c, d)
        else indices.push(a, d, b, b, d, c)
      }
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function makePetals() {
  let index = 0
  return petalLayers.flatMap((layer, layerIndex) =>
    Array.from({ length: layer.count }, (_, petalIndex) => {
      const angle = (petalIndex / layer.count) * Math.PI * 2 + layerIndex * 0.24
      const currentIndex = index
      index += 1
      return {
        key: currentIndex,
        x: Math.sin(angle) * layer.radius,
        y: Math.cos(angle) * layer.radius,
        z: layer.z,
        angle,
        width: layer.width,
        length: layer.length,
        depth: layer.depth,
        layer: layerIndex,
        color: petalPalette[(petalIndex + layerIndex * 2) % petalPalette.length],
        openX: Math.sin(angle) * (0.28 + layerIndex * 0.12),
        openY: Math.cos(angle) * (0.28 + layerIndex * 0.12),
      }
    }),
  )
}

function Petals({ inside, onPetalClick }) {
  const refs = useRef([])
  const petals = useMemo(() => makePetals(), [])
  const geometries = useMemo(
    () => petalLayers.map((layer) => makePetalGeometry(layer.width, layer.length, layer.depth)),
    [],
  )

  useEffect(() => {
    const tweens = refs.current.flatMap((petalGroup, index) => {
      if (!petalGroup) return []
      const petal = petals[index]
      const delay = inside ? petal.layer * 0.08 : 0
      return [
        gsap.to(petalGroup.position, {
          x: petal.x + (inside ? petal.openX : 0),
          y: petal.y + (inside ? petal.openY : 0),
          z: petal.z + (inside ? 0.13 : 0),
          duration: inside ? 1.25 : 0.8,
          delay,
          ease: inside ? 'power3.inOut' : 'power2.out',
          overwrite: true,
        }),
        gsap.to(petalGroup.rotation, {
          x: inside ? 0.42 + petal.layer * 0.32 : 0.12 + petal.layer * 0.12,
          duration: inside ? 1.25 : 0.8,
          delay,
          ease: 'power3.inOut',
          overwrite: true,
        }),
      ]
    })
    return () => tweens.forEach((tween) => tween.kill())
  }, [inside, petals])

  return petals.map((petal, index) => (
    <group
      key={petal.key}
      ref={(group) => {
        refs.current[index] = group
      }}
      position={[petal.x, petal.y, petal.z]}
      rotation={[0.12 + petal.layer * 0.12, 0, -petal.angle]}
      onClick={(event) => {
        event.stopPropagation()
        if (!inside) onPetalClick()
      }}
      onPointerOver={(event) => {
        event.stopPropagation()
        if (!inside) document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = ''
      }}
    >
      <mesh geometry={geometries[petal.layer]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={petal.color}
          emissive={petal.color}
          emissiveIntensity={0.075}
          roughness={0.28}
          metalness={0.04}
          clearcoat={0.92}
          clearcoatRoughness={0.2}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  ))
}

function StamenCluster() {
  const stamens = useMemo(
    () =>
      Array.from({ length: 24 }, (_, index) => {
        const angle = index * 2.399
        const radius = 0.055 + Math.sqrt(index / 24) * 0.19
        return {
          key: index,
          position: [
            Math.cos(angle) * radius,
            Math.sin(angle) * radius,
            0.36 + (1 - radius / 0.25) * 0.08,
          ],
          scale: 0.018 + (index % 3) * 0.004,
        }
      }),
    [],
  )

  return (
    <group>
      <mesh position={[0, 0, 0.31]} scale={[0.3, 0.3, 0.16]}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshPhysicalMaterial
          color="#e9a94f"
          emissive="#b8612b"
          emissiveIntensity={0.22}
          roughness={0.33}
          metalness={0.12}
          clearcoat={0.8}
        />
      </mesh>
      {stamens.map((stamen) => (
        <mesh key={stamen.key} position={stamen.position} scale={stamen.scale}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial
            color="#ffe5a0"
            emissive="#ffb951"
            emissiveIntensity={0.65}
            roughness={0.3}
          />
        </mesh>
      ))}
    </group>
  )
}

function StemAndLeaves() {
  const stemGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.3, 0),
      new THREE.Vector3(0.035, -0.85, 0.01),
      new THREE.Vector3(-0.02, -1.5, 0.035),
      new THREE.Vector3(-0.16, -2.22, 0.08),
    ])
    return new THREE.TubeGeometry(curve, 32, 0.045, 12, false)
  }, [])
  const leafGeometry = useMemo(() => makePetalGeometry(0.25, 0.76, 0.075), [])

  return (
    <>
      <mesh geometry={stemGeometry} castShadow>
        <meshStandardMaterial
          color="#3b8c68"
          emissive="#124b39"
          emissiveIntensity={0.24}
          roughness={0.42}
        />
      </mesh>
      {[-1, 1].map((side, index) => (
        <group
          key={side}
          position={[side * 0.09, -1.12 - index * 0.42, 0.03]}
          rotation={[side * 0.18, 0, side * (index ? 1.08 : -0.88)]}
        >
          <mesh geometry={leafGeometry} castShadow>
            <meshPhysicalMaterial
              color={index ? '#387d5b' : '#4e9a6d'}
              emissive="#163e2c"
              emissiveIntensity={0.15}
              roughness={0.34}
              clearcoat={0.72}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}
    </>
  )
}

function Bloom({ inside, onPetalClick }) {
  const group = useRef(null)

  useFrame(({ clock }) => {
    if (!group.current) return
    group.current.rotation.z = Math.sin(clock.elapsedTime * 0.3) * 0.018
  })

  return (
    <Float speed={0.65} rotationIntensity={0.025} floatIntensity={0.045}>
      <group
        ref={group}
        position={[0, -0.05, 0]}
      >
        <StemAndLeaves />
        <group position={[0, 0.82, 0]}>
          <Petals inside={inside} onPetalClick={onPetalClick} />
          <StamenCluster />
          <mesh position={[0, -0.08, -0.12]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.24, 0.47, 7, 1]} />
            <meshPhysicalMaterial
              color="#438861"
              roughness={0.4}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      </group>
    </Float>
  )
}

function makeHeartGeometry() {
  const shape = new THREE.Shape()
  shape.moveTo(0, 0.42)
  shape.bezierCurveTo(0.1, 0.82, 0.72, 0.94, 1.03, 0.48)
  shape.bezierCurveTo(1.38, -0.06, 0.52, -0.75, 0, -1.08)
  shape.bezierCurveTo(-0.52, -0.75, -1.38, -0.06, -1.03, 0.48)
  shape.bezierCurveTo(-0.72, 0.94, -0.1, 0.82, 0, 0.42)
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.045,
    bevelThickness: 0.04,
    curveSegments: 18,
  })
  geometry.center()
  return geometry
}

function FloatingHearts({ inside }) {
  const group = useRef(null)
  const geometry = useMemo(() => makeHeartGeometry(), [])
  const colors = ['#ff6c9b', '#ffc0cf', '#ff8bba', '#e7a9ff', '#ffd17e']

  useFrame(({ clock }) => {
    if (group.current) group.current.rotation.y = Math.sin(clock.elapsedTime * 0.12) * 0.08
  })

  return (
    <group
      ref={group}
      position={inside ? [0, 0, -3.05] : [0, 0.65, 0]}
    >
      {Array.from({ length: 10 }, (_, index) => {
        const angle = (index / 10) * Math.PI * 2
        const scale = 0.075 + (index % 3) * 0.018
        const radiusX = inside ? 0.83 : 1.62
        const radiusY = inside ? 1.52 : 1.55
        return (
          <Float
            key={index}
            speed={0.45 + (index % 4) * 0.12}
            rotationIntensity={0.16}
            floatIntensity={0.17}
            position={[
              Math.sin(angle) * radiusX,
              Math.cos(angle) * radiusY,
              inside ? 0 : Math.cos(angle * 2) * 0.45,
            ]}
          >
            <mesh
              geometry={geometry}
              scale={scale}
              rotation={[0.05, 0, angle * 0.22]}
            >
              <meshPhysicalMaterial
                color={colors[index % colors.length]}
                emissive={colors[index % colors.length]}
                emissiveIntensity={0.16}
                roughness={0.24}
                metalness={0.08}
                clearcoat={1}
              />
            </mesh>
          </Float>
        )
      })}
    </group>
  )
}

function PhotoFrame({ memory }) {
  const texture = useLoader(SrgbTextureLoader, memory.src)
  const { size } = useThree()
  const maxSize = size.width < 700 ? [0.86, 1.18] : [1.32, 1.48]
  const aspect = texture.image?.width && texture.image?.height
    ? texture.image.width / texture.image.height
    : 0.75
  const width = Math.min(maxSize[0], maxSize[1] * aspect)
  const height = width / aspect

  return (
    <Float
      speed={0.28}
      rotationIntensity={0.015}
      floatIntensity={0.035}
      position={[0, 0, -3.48]}
    >
      <group rotation={[0, 0, 0.012]}>
        <mesh position={[0, 0, -0.045]}>
          <planeGeometry args={[width + 0.15, height + 0.15]} />
          <meshPhysicalMaterial
            color="#d9b479"
            metalness={0.64}
            roughness={0.22}
            clearcoat={1}
          />
        </mesh>
        <mesh position={[0, 0, -0.026]}>
          <planeGeometry args={[width + 0.055, height + 0.055]} />
          <meshBasicMaterial color="#6d3347" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, -0.01]}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
        <mesh position={[0, -height / 2 - 0.055, 0.015]} scale={0.035}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshPhysicalMaterial
            color="#ffe1a3"
            emissive="#d89a4e"
            emissiveIntensity={0.3}
            metalness={0.45}
            roughness={0.22}
          />
        </mesh>
      </group>
    </Float>
  )
}

function MemoryPetals() {
  const { size } = useThree()
  const isMobile = size.width < 700
  const geometry = useMemo(() => makePetalGeometry(0.19, 0.68, 0.05), [])
  const colors = ['#ed668e', '#ff9bb2', '#de507b', '#ffd0be']
  const radiusX = isMobile ? 0.4 : 0.72
  const radiusY = isMobile ? 0.46 : 0.78

  return Array.from({ length: 8 }, (_, index) => {
    const angle = (index / 8) * Math.PI * 2
    return (
      <Float
        key={index}
        speed={0.24 + (index % 3) * 0.06}
        rotationIntensity={0.025}
        floatIntensity={0.02}
        position={[
          Math.sin(angle) * radiusX,
          Math.cos(angle) * radiusY,
          -3.72,
        ]}
      >
        <mesh
          geometry={geometry}
          rotation={[0.1, 0, -angle]}
          castShadow
        >
          <meshPhysicalMaterial
            color={colors[index % colors.length]}
            emissive={colors[index % colors.length]}
            emissiveIntensity={0.07}
            roughness={0.3}
            metalness={0.04}
            clearcoat={0.95}
            side={THREE.DoubleSide}
          />
        </mesh>
      </Float>
    )
  })
}

function CameraFlight({ inside, controlsRef }) {
  const camera = useThree((state) => state.camera)

  useEffect(() => {
    const controls = controlsRef.current
    if (!controls) return undefined

    controls.enabled = false
    controls.autoRotate = false
    const position = inside
      ? { x: 0, y: 0.02, z: -1.3 }
      : { x: 0, y: 0.02, z: 8.8 }
    const target = inside
      ? { x: 0, y: -0.05, z: -3.8 }
      : { x: 0, y: -0.1, z: 0 }

    const timeline = gsap.timeline({
      onComplete: () => {
        controls.enabled = !inside
        controls.autoRotate = !inside
        controls.update()
      },
    })
    timeline.to(camera.position, {
      ...position,
      duration: inside ? 1.8 : 1.45,
      ease: inside ? 'power4.inOut' : 'power3.inOut',
    })
    timeline.to(
      camera,
      {
        fov: inside ? 78 : 38,
        duration: inside ? 1.8 : 1.45,
        ease: inside ? 'power3.inOut' : 'power2.inOut',
        onUpdate: () => camera.updateProjectionMatrix(),
      },
      0,
    )
    timeline.to(
      controls.target,
      {
        ...target,
        duration: inside ? 1.8 : 1.45,
        ease: 'power3.inOut',
        onUpdate: () => controls.update(),
      },
      0,
    )

    return () => timeline.kill()
  }, [camera, controlsRef, inside])

  return null
}

function Scene({ inside, onPetalClick, selectedMemory }) {
  const controlsRef = useRef(null)

  return (
    <>
      <ambientLight color="#ffe2e7" intensity={1.45} />
      <directionalLight color="#fff4e8" intensity={3.1} position={[-3, 5, 6]} />
      <pointLight color="#ff6c9b" intensity={12} distance={16} position={[3, 1, 3]} />
      <pointLight color="#ffd18a" intensity={8} distance={13} position={[-3, -2, 4]} />
      <Bloom inside={inside} onPetalClick={onPetalClick} />
      <FloatingHearts inside={inside} />
      <Sparkles
        count={inside ? 52 : 76}
        scale={inside ? [4, 4.5, 5] : [6, 6, 5]}
        size={inside ? 1.5 : 1.8}
        speed={inside ? 0.18 : 0.24}
        color="#ffd8e4"
      />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        autoRotate={!inside}
        autoRotateSpeed={0.22}
        enableDamping
        dampingFactor={0.07}
        enablePan={false}
        enableZoom={false}
        minPolarAngle={0.12}
        maxPolarAngle={Math.PI - 0.12}
      />
      <CameraFlight inside={inside} controlsRef={controlsRef} />
      {inside && selectedMemory && (
        <Suspense fallback={null}>
          <MemoryPetals />
          <PhotoFrame memory={selectedMemory} />
        </Suspense>
      )}
    </>
  )
}

function configureRenderer({ gl }) {
  gl.setClearColor(0x000000, 0)
  gl.toneMapping = THREE.ACESFilmicToneMapping
  gl.toneMappingExposure = 1.05
}

export default function FlowerCanvas({ inside, onPetalClick, selectedMemory }) {
  return (
    <Canvas
      camera={{ position: [0, 0.02, 8.8], fov: 38, near: 0.1, far: 60 }}
      dpr={[1, 1.35]}
      gl={{ alpha: true, antialias: false, powerPreference: 'high-performance' }}
      fallback={<div className="scene-fallback">This little world needs WebGL to bloom.</div>}
      onCreated={configureRenderer}
    >
      <Scene
        inside={inside}
        onPetalClick={onPetalClick}
        selectedMemory={selectedMemory}
      />
    </Canvas>
  )
}
