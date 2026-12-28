# Interface and interaction

The visual reference is the [Orbit stylesheet](https://github.com/CheongZhiTeng/orbit/blob/111cd33fcd6bcead149f7d6d75199208bb00d7ac/styles.css). The original switch logo, octagonal chassis, inset keycap and signal display belong to Project Buttons. The shell uses Inter, Share Tech Mono, graphite panels and #ffeb00 highlights.

Grid columns increase from one to seven at 360, 600, 900, 1200, 1500 and 1800 CSS pixels. A list view uses the same controls. The mobile header separates navigation from the brand. The fixed volume dock reserves space for scroll and keyboard focus.

- Switch travel is 4px over 65ms with a 240ms release and 320ms local ripple. Hover adds 2px of lift and one 380ms sweep. The star has its own 220ms transition.
- Loading starts on activation. The media playing event lights the rim. The progress track uses currentTime and a finite duration. Completion releases resources and returns to idle. A failed request offers a retry. The static signal shape in development comes from the synthesis envelope.
- Reduced motion disables transforms and decorative animations. Playback state, progress and text remain available. Focus uses a 3px outline. Busy and failure messages use live regions.
- Review keyboard focus, zoom, reduced motion, touch and actual audio on physical iOS and Android devices before release. Profile scrolling and repeated activations on representative hardware. Target 60 FPS, LCP at most 2.5s, CLS at most 0.1 and INP at most 200ms. Automated checks enforce the static asset budgets.
