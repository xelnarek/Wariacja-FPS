# Render and class polish — 2027-01-01

Baseline: Main 8a6cb79; retains imported Ossuarium centipede and brute.
- Rendering: explicit 70–150% scale presets, device pixel ceilings, measured frame-time governor with hysteresis, adaptive shadow resolution; F3 reports render scale and shadow resolution. Software rendering stays at a conservative budget.
- Post: bounded four-neighbor detail sharpening before bloom/FXAA; restrained chromatic aberration and grain; reduced-motion support. Detailed 1024px stone color, roughness and normal textures.
- Weapon view: damped look/velocity sway with interpolation of viewmodel pose between fixed simulation updates; no camera/ground height change.
- Five existing class talents gain natural activation ranks at 3 and 7 triggers. Class-specific bonuses and duration are capped; relic refreshes do not count. Checkpoint compatibility and visible mastery progress preserved.
- Verification: TypeScript, 43 unit tests, production/PWA build. Controlled WebGL2 software browser test verified hunter rank III, checkpoint persistence, effective projectile crit and high post graph. Hardware GPU, WebGPU and Android performance require device validation.
