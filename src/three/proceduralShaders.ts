import * as THREE from 'three';

/**
 * Atmospheric Sky Dome Gradient Shader with high-altitude horizon haze & subtle cirrus wisps
 */
export function createSkyDomeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uZenithColor: { value: new THREE.Color(0x0d1218) },
      uHorizonColor: { value: new THREE.Color(0x1b2432) },
      uSunDir: { value: new THREE.Vector3(0.55, 0.35, -0.75).normalize() },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform float uTime;
      varying vec3 vWorldDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
        float horizonBand = smoothstep(0.30, 0.80, h);
        vec3 col = mix(uHorizonColor, uZenithColor, horizonBand);

        // Soft atmospheric sun-scatter halo near horizon
        float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
        float horizonScatter = pow(sunDot, 5.0) * (1.0 - horizonBand * 0.65) * 0.32;
        col += mix(uHorizonColor, vec3(1.0, 0.86, 0.66), 0.55) * horizonScatter;

        // Subtle high-altitude cirrus cloud wisps drifting slowly
        float az = atan(dir.z, dir.x);
        float wispNoise =
          sin(az * 4.0 + uTime * 0.03 + dir.y * 12.0) *
          cos(az * 7.0 - uTime * 0.02 + dir.y * 18.0);
        float skyMask = smoothstep(0.06, 0.45, dir.y) * smoothstep(0.85, 0.25, dir.y);
        float cirrus = smoothstep(0.25, 0.85, wispNoise * 0.5 + 0.5) * skyMask * 0.085;
        col += mix(uHorizonColor, vec3(0.88, 0.84, 0.78), 0.4) * cirrus;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
}

/**
 * Orbital Earth Limb Atmosphere + Night City Grid Shader for Epoch IX
 */
export function createEarthLimbMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uOpacity: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform float uTime;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec2 vUv;

      void main() {
        vec3 viewDir = normalize(vViewPos);
        float ndotv = clamp(dot(normalize(vNormalView), viewDir), 0.0, 1.0);
        float rim = pow(1.0 - ndotv, 2.6);

        // Subtle procedural cloud bands & twilight city sparkle clusters on dark side
        float swirl = sin(vUv.x * 28.0 + uTime * 0.05) * cos(vUv.y * 22.0);
        float cloud = smoothstep(0.15, 0.75, swirl * 0.5 + 0.5) * 0.24;

        float cityMask =
          step(0.72, sin(vUv.x * 95.0) * cos(vUv.y * 72.0)) *
          smoothstep(0.25, 0.85, ndotv) *
          0.38;

        vec3 deepOcean = vec3(0.03, 0.08, 0.18);
        vec3 limbCyan = vec3(0.24, 0.58, 0.96);
        vec3 cityAmber = vec3(0.96, 0.72, 0.34);

        vec3 col = mix(deepOcean + cloud * vec3(0.32, 0.45, 0.62), limbCyan, rim * 1.15);
        col += cityAmber * cityMask;
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
    transparent: true,
    depthWrite: true,
  });
}

/**
 * Procedural GLSL Living Hearth Flame Material
 */
export function createFlameShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1 },
      uTint: { value: new THREE.Color(0xff9b38) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float sway = sin(uTime * 6.5 + pos.y * 5.0) * 0.06 * uv.y;
        float swayZ = cos(uTime * 5.2 + pos.y * 4.0) * 0.05 * uv.y;
        pos.x += sway;
        pos.z += swayZ;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uTint;
      varying vec2 vUv;

      void main() {
        float n1 = sin(vUv.y * 10.0 - uTime * 9.0 + sin(vUv.x * 8.0 + uTime * 3.0)) * 0.5 + 0.5;
        float n2 = cos(vUv.y * 16.0 - uTime * 13.0) * 0.5 + 0.5;
        float core = (1.0 - vUv.y) * (0.65 + n1 * 0.35);
        float tipFade = smoothstep(1.0, 0.15, vUv.y);
        float edgeFade = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);

        vec3 hotCore = mix(vec3(1.0, 0.94, 0.68), uTint, 0.25);
        vec3 flameMid = uTint * vec3(1.0, 0.65, 0.45);
        vec3 col = mix(flameMid, hotCore, smoothstep(0.35, 0.85, core * n2 + 0.2));

        float alpha = tipFade * edgeFade * (0.45 + n1 * 0.55) * uIntensity;
        gl_FragColor = vec4(col * 1.45, clamp(alpha, 0.0, 0.95));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Curling Translucent Hearth Smoke Plume Shader (for Paleolithic & Nordic ridge vents)
 */
export function createSmokePlumeShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.26 },
      uColor: { value: new THREE.Color(0xd5dbe4) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float curl = sin(uTime * 2.1 + uv.y * 5.2) * 0.12 * uv.y;
        float spread = 1.0 + uv.y * 1.4;
        pos.x = pos.x * spread + curl;
        pos.z += cos(uTime * 1.7 + uv.y * 4.5) * 0.08 * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;

      void main() {
        float w1 = sin(vUv.y * 8.0 - uTime * 2.4 + vUv.x * 5.0) * 0.5 + 0.5;
        float w2 = cos(vUv.y * 13.0 - uTime * 3.1 - vUv.x * 4.0) * 0.5 + 0.5;
        float radial = smoothstep(0.0, 0.36, vUv.x) * smoothstep(1.0, 0.64, vUv.x);
        float vertical = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float alpha = radial * vertical * (0.45 + w1 * w2 * 0.55) * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/**
 * Soft Floating Water-Channel Shoreline Mist Ring Shader
 */
export function createMoatMistShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color(0xaec6de) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;

      void main() {
        vec2 centered = vUv - 0.5;
        float r = length(centered) * 2.0;
        float ang = atan(centered.y, centered.x);
        float wisp = sin(ang * 5.0 + uTime * 0.25) * cos(ang * 3.0 - uTime * 0.18) * 0.5 + 0.5;
        float ring = smoothstep(0.58, 0.78, r) * smoothstep(1.0, 0.80, r);
        float alpha = ring * (0.35 + wisp * 0.65) * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/**
 * Volumetric God Ray Light Shaft Material
 */
export function createGodRayMaterial(colorHex: number, baseOpacity = 0.2): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: baseOpacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(abs(dot(vNormalView, viewDir)), 1.6);
        float verticalFade = smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.2, vUv.y);
        float alpha = fresnel * verticalFade * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Animated Water Caustics Shader Ring Material
 */
export function createWaterCausticsMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 14.0;
        float w1 = sin(p.x * 1.4 + uTime * 1.2 + cos(p.y * 1.7 - uTime * 0.9));
        float w2 = cos(p.y * 1.9 - uTime * 1.1 + sin(p.x * 1.3 + uTime * 1.4));
        float caustic = pow(max(0.0, 1.0 - abs(w1 + w2) * 0.65), 3.0);
        vec3 col = mix(vec3(0.22, 0.74, 0.88), vec3(0.95, 0.82, 0.55), caustic * 0.5);
        gl_FragColor = vec4(col, caustic * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}
