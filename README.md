# FORM / Audio Visual Lab

An experimental browser-based mathematical audio visualizer built with React, Three.js and custom GLSL shaders.

## Run locally

```bash
npm install
npm run dev
```

## Features
- Three procedural field modes: radial singularity, wave displacement, vortex lattice
- Real-time audio analysis with Web Audio API (audio stays in the browser)
- GPU shader rendering with adjustable scale, warp and interference density
- Responsive interface and fullscreen canvas

The initial shader is a procedural interpretation of the supplied vector-field idea. The exact vector update equation is reserved for a follow-up implementation after the dimensions and meanings of r, r-hat, r-hat-z and n are specified.
